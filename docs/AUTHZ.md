# Authorization (AUTHZ)

Default-deny. Identity comes **only** from the bearer token
(`get_current_user` in `core/rbac.py`) — never from the request body. Every
tenant/party-scoped route re-checks membership per object; a client-supplied
`workspace_id`/`id` is a lookup key, not a permission.

## Two role systems, honestly separated

1. **Workspace roles** (`RoleEnum`): `owner` · `editor` · `viewer`, stored on
   `Membership(user, workspace, role)`. A user's personal workspace + OWNER
   membership is auto-created at `/auth/register`.
2. **Platform flag** `User.is_admin`: cross-tenant operator, granted at
   registration only for emails in `BOOTSTRAP_ADMIN_EMAILS`. Distinct from
   workspace roles.

The product roles named in the launch plan (`anonymous, buyer, owner,
agent_unverified, agent_verified, reviewer, admin`) are a **UI/business concept**
layered on top (e.g. `agent_verified` ≈ an approved `AgentProfile`/licence). That
mapping is not yet a single enum — see `docs/BACKLOG.md` S01/S02/S12 gaps.

## The four enforcement tiers (from `core/rbac.py`)

| Tier | Helper | Applies to | Rule |
|---|---|---|---|
| 1. Workspace-scoped | `get_active_workspace` → `require_ws_member/editor/owner` | listings, crm, workspaces routers | Resolve ws from `X-Workspace-Id` header → `workspace_id` query → earliest membership; **403** if not a member, **400** if none. Then role gate. |
| 2. Object-derived | `ensure_workspace_member(db,user,ws_id,roles)` | documents, tasks, chat (bare-id routes) | Discover the owning workspace from the object being touched, then verify membership. |
| 3. Party-scoped | inline checks on `{buyer_id, seller_id, agent_id}` / `DealParticipant` | deals, offers | Buyer and seller live in **different** workspaces — authorize on the *parties of the deal*, never on `workspace_id`. A listing read is public marketplace **only once it is ACTIVE** (see "The public read surface"); writes need the owner/agent. |
| 4. Platform admin | `require_platform_admin` (`User.is_admin`) | `/admin/*` jobs, audit, usage, review queues | Cross-tenant only; ordinary authenticated users get 403. |

## Rules of engagement

- Path-param workspace id uses `RoleChecker`; resolved-active-workspace uses
  `WorkspaceRoleChecker`. Don't mix.
- A non-member probing someone else's workspace gets **403** (membership is
  verified before any tenant row is read) — this is the tenancy boundary.
- AI safety firewall: `POST /ai/actions` persists a **PENDING** `AgentAction` with
  **no side effect**; approval runs a whitelisted `EXECUTORS` map; actions are
  strictly per-user (`_action_or_404` filters `user_id`).
- The AI transcript read (`GET /ai/conversations/{id}/messages`) filters
  `AIConversation.user_id` in the query itself and answers **404** for another user's
  id — not 403, because confirming that the thread exists is itself a leak. It returns
  the stored `ai_generated` flag, so a label on reload comes from the row, not from a
  POST response the client no longer has.
- Enum single-source: schemas import the exact enum classes the DB columns use
  (`models.crm/deal/agent_profile`); never redefine them (drift caused real 500s).
- `get_optional_user` answers `None` for a missing, stale or forged token on a route
  that is open to the public. It **relaxes a visibility rule for the row's own owner**
  and nothing else: never use it to decide whether somebody may read or write, because
  a 401 that never fires is the most dangerous kind of passed check.

## Account-scoped self-service (`/privacy/*`, S21)

Tier-4-adjacent, and worth stating because erasure is the one write that cannot be
undone:

- Every `/privacy` route resolves the account from the bearer token
  (`current_user.id`). Path ids are lookup keys filtered by `user_id`, so another
  account's export job or deletion request is a **404**, not someone else's data.
- `GET /privacy/deletion-requests` (the cross-tenant queue) is the only route
  behind `require_platform_admin`.
- `POST /privacy/deletion/{id}/execute` accepts the account holder **or** a
  platform operator, and records which: `executed_by` is set and
  `by_operator` is true only when `record.user_id != current_user.id`. An admin
  erasing their *own* account is not an operator action, and the audit row's actor
  is always the caller — the subject is stored separately as `subject_user_id`.
- Scheduling deletion re-verifies the password server-side, and erasure is refused
  with **409** until `ACCOUNT_DELETION_GRACE_DAYS` has elapsed since the request.
- An erased account is rejected by `get_current_user` (401), and its refresh tokens
  are deleted with it, so neither an access token nor a stolen refresh chain
  survives the erasure.
- Privacy audit metadata carries ids, counts and booleans only — never the typed
  password, the free-text reason, the requester IP (both are nulled at erasure) or
  export contents.

## Imported listings belong to the account that pushed them (`/imports/*`, S25)

Intake is a bulk write driven by a file whose contents are somebody's claims, so the
rule is one sentence: **the file may say anything; only the token attributes.**

- `Property.owner_id`, `Listing.seller_id`, `ListingImport.owner_id` and
  `consent_asserted_by` all come from `current_user.id`. The payload's `agent_id` is
  stored verbatim as `source_agent_ref` for traceability and is never a foreign key, so
  a file can name another account without writing a single row onto it. Batch-level
  `owner_id` / `seller_id` / `workspace_id` keys are not on the schema at all
  (`extra="ignore"`): an unknown key is not evidence.
- `consent_basis` is an **assertion**, recorded with the account and the server-side
  instant it was made to us. The file's own `consent.confirmed_by` and timestamps are
  kept as reference text and never overwrite the attribution.
- `GET /imports/{id}` is filtered by `owner_id` in the query and answers **404** for
  another account's batch, never 403.
- The batch `report` is owner-only and holds the things that must not be published: the
  source page URLs and the third-party photo URLs for which no rights were confirmed
  (no `PropertyMedia` row is created, because there is no rights column on it and the
  gallery route serves whoever the visibility rule admits).
- Audit metadata for `import.batch_created` / `import.batch_refused` holds ids, the
  source domain, the consent basis and counts. Never a title, an address or a photo URL.

### The reviewer's read of an import (`GET /imports/pending-review`, S12)

Every home intake stores now carries `properties.listing_import_id` — a pointer to the
assertion that let it in, not a copy of it (one row holds the claim, so the homes that
came from it cannot each keep a drifting version of it). **NULL is the answer
"nobody asserted anything",** which is why a hand-created home is absent from the pile
rather than present with empty provenance: showing a reviewer a blank assertion invites
them to "confirm" a claim that was never made.

The route is tier-4 (`require_platform_admin`), cross-tenant like the rest of `/admin/*`,
and an ordinary account is **403** — this is a statement about the caller's role, not
about any owner's file, so there is nothing to hide behind a 404 here.

What it hands the desk, and what it does not:

- **Given**: the provenance a decision is impossible without (source URL, registrable
  domain, source type, tool, `consent_basis`, the asserting account and instant, the
  file's own `source_agent_ref` as reference text) plus the specific open items on the
  home in front of them — `fields_not_stated`, `warnings`, and the photo URLs intake
  held back, since publishing them is exactly the reviewer's call.
- **Withheld**: the batch's `report` blob itself (it holds the file's other rows), the
  street `address_line1`, and `owner_id`. Each is asserted absent by test on the
  response body.
- `assertion_note` is part of the payload, in every item, because a bare
  `consent_basis: "site_owner"` on a screen reads like a status and a skimming reviewer
  will finish the sentence as "somebody checked it". Nobody has: the domain was never
  queried, no DNS/TXT proof exists in this build, and the word *verified* may not appear
  anywhere in that note.
- `queue_length` counts the rows returned, and `truncated` says whether more exist.
  A number that quietly meant "the first page" is the class of claim this project has
  already had to retract once.

`GET /verifications/queue` carries the same provenance object per row (and `null` for a
home that was not imported). That queue is built from `VerificationRecord` rows, so it
only ever shows a home somebody has already filed a check on — an untouched import is
invisible there by design, which is precisely why the pile needs its own read.

## The public read surface (`/properties/*`, `/listings/{id}`)

Two rules, enforced in the routers and the DTOs at the same time:

1. **A home is public when its owner publishes it.** `GET /properties/`,
   `/properties/{id}`, `/properties/{id}/media` and `/properties/{id}/reviews`, and
   `GET /listings/{id}`, admit a caller for a row that has an ACTIVE listing, or is
   theirs, or they are a platform admin. Anything else is **404, never 403** — "that
   home exists but is not yours" is itself the unpublished fact. A draft, a paused
   home, a sold one and a home an import just stored are invisible by id until the
   owner publishes them.
2. **What leaves the API is a public shape.** `PropertyPublicItem` is the same
   whitelist `dump_inventory.py` applies to the pages it publishes: no
   `owner_id`, `address_line1/2`, `postal_code`, `geo_lat`/`geo_lng`, `society_name`
   or the internal `country_id`/`region_id`. A street address and a stable user id
   are personal data about a person, not facts about a home on the market, and the
   permit number `rera_id` stays because a buyer can look it up at the regulator.
   `PropertyResponse` (owner-facing: the create/update responses) adds the private
   fields back, and the drift guard
   `test_the_owner_shape_is_the_public_shape_plus_the_private_fields` names any new
   field so the choice is made twice rather than once by accident.

The composed passport follows the same split: `documents` is a
`PropertyDocumentPublicBrief` (type, level, source, dates — no `file_url`, no
`file_name`, no `uploaded_by`/`verified_by`, no owner `notes`), `verifications` is a
`VerificationEventPublicItem` (no `raw_data`, no `reviewer_id`), and `reviews` is a
`ResidentReviewPublicItem` — which is what a review ticked **anonymous** needed, because
until it carried no id, `is_anonymous` was a checkbox and not a promise.

`GET /properties/{id}/documents` — the full vault view, confidential rows included —
is owner/admin only. It used to ask nothing but "are you signed in", which put every
deed pointer in the product one UUID away from every account.

`view_count` moves only on an ACTIVE listing, and only when someone actually reads it:
an owner previewing their own draft, or a stranger probing ids, must not inflate the
number sellers are shown and charged against.

**What was open before this was written down.** All of the above was readable by an
anonymous caller: the bulk list handed over `address_line1` + `owner_id` for every row
twenty at a time, the passport added the deed pointer and the registry `raw_data`, and
both detail routes served an unpublished home to anyone with its id.

## Audit

`log_audit_event(db, user_id, action, entity, metadata_info, ip)` writes an
`AuditLog` row. Call it on every state change.

The trail is **append-only and hash-chained** (`app/core/audit.py`, migration
`013_audit_chain`):

- Each row stores `prev_hash` (GENESIS for the first) and
  `hash = sha256(prev_hash + "\n" + canonical_payload(row))`.
- A SQLAlchemy `before_flush` listener raises `AuditChainViolation` if any
  `AuditLog` row is deleted or modified through the ORM — there is no UPDATE or
  DELETE path in the app for this table.
- `GET /admin/audit/verify` (platform admin) walks the chain and returns
  `{ok, checked, unchained, broken_id, reason}`, naming the first row whose hash
  no longer matches. Rows written before 013 report as `unchained`, not `broken`.
- On Postgres the migration also `REVOKE UPDATE, DELETE ON audit_logs FROM
  PUBLIC`, so a compromised app account cannot rewrite history by raw SQL. SQLite
  (dev/tests) has no grants; the ORM listener is the guard there.

A raw-SQL edit is still detectable by `verify_audit_chain`, which is why the
verifier, not the write path, is the source of truth for tamper evidence.

## Test every endpoint with

one allowed + one denied case per role, plus an **IDOR attempt** (user A uses
user B's id and must get 403/404, never B's data).

## Viewing agreements and listing issue reports (S37)

- Intake requires an authenticated non-party buyer and an ACTIVE, explicitly
  consented, non-demo listing. An explicit unavailable flag refuses viewing intake.
  Private or unconsented IDs return 404; a selected UI persona grants no permission.
- Viewing reads/actions are scoped to the buyer or the listing's **current** seller
  or named agent. Platform admins have no blanket access to private viewing times.
- Buyer and listing representatives are opposite sides. Seller and agent are one
  side: they cannot accept one another's counterproposals on behalf of the buyer.
  The opposite side must accept the latest proposal/version. Atomic version and
  current-party/consent predicates reject stale or conflicting writes with 409.
- A viewing is a stored time agreement, never a calendar booking, CRM SiteVisit,
  email or SMS dispatch. Closed requests cannot be accepted. Parties can cancel;
  owner/agent can decline an open request. Past times cannot become agreements.
- Issue descriptions are visible only to the reporter and platform admins. Listing
  owners/agents cannot read other buyers' reports. Only another platform admin can
  review a reporter-admin's own issue. Private admin notes never appear in reporter
  responses. Moderation status changes do not edit/hide/publish the listing.
- Mutations and audits commit together. Queue pagination is bounded; active slots
  prevent duplicate open viewing requests and duplicate same-category reports.
  Free text and proposed times stay out of general audit metadata.
- Export includes own requests, currently managed requests and own issue reports.
  Erasure removes buyer requests, cancels incoming agreements for erased listing
  managers, and clears own report text/review notes while retaining anonymized
  report metadata. Shared records are not falsely promised absolute deletion.


## Private onboarding and in-app notifications (S38)

Owner/agent applications are separate from public Property/Listing rows. Creation
and reads derive `user_id` solely from the bearer account. Other users receive 404
for application updates and file downloads. A platform administrator may read the
private review queue and evidence, but cannot review their own application. Drafts
can be saved before rights are available. Uploads require an explicit rights
assertion; submission additionally requires one real uploaded photo and permission
file. These are assertions/uploads, not verification events. Review approval never
publishes inventory or creates property checks. Versioned CAS mutations and the
audit entry commit together; stale requests return 409.

The private bucket is verified on every remote operation; server credentials and
object references never enter onboarding/public photo DTOs. All onboarding files
are attachments served through an authorized API with no-store and nosniff. Private
photo originals remain owner/admin-only; published photo derivatives use their
existing visibility rule. Explicit old local references remain local, with path
containment; provider failures never trigger a local fallback.

Notifications are inserted inside the business mutation transaction for current
parties or active platform admins, excluding the actor. Titles contain generic
activity summaries, not addresses, times, report text or evidence. Inbox queries
and read receipts are filtered by the session account; read acknowledgments are
idempotent and audited. Email dispatch is not implemented for these alerts and no
external message is sent. Account exports include own onboarding/notification
metadata; erasure removes own applications, private uploaded files and inbox rows.
New PostgreSQL tables enable RLS with no direct non-owner policies; API/migration
connections must use the protected backend role, never browser service credentials.
