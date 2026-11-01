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
| 3. Party-scoped | inline checks on `{buyer_id, seller_id, agent_id}` / `DealParticipant` | deals, offers | Buyer and seller live in **different** workspaces — authorize on the *parties of the deal*, never on `workspace_id`. Listing read is public marketplace; writes need the owner/agent. |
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
  (no `PropertyMedia` row is created, because `GET /properties/{id}/media` is public).
- Audit metadata for `import.batch_created` / `import.batch_refused` holds ids, the
  source domain, the consent basis and counts. Never a title, an address or a photo URL.

### Known read-path gaps this slice measured and did not change

`GET /properties/{id}` is anonymous and serializes `PropertyResponse`, which includes
`address_line1` and `owner_id`, so the free-text address an import stores is publicly
readable there. `GET /listings/{id}` is anonymous and does **not** filter on `status`,
so a DRAFT (including an imported one) is readable by anyone holding its id - its
`ListingPropertyBrief` still withholds the address, but the row's existence, price and
seller brief are visible. Both predate S25 and both belong to the read path: the fix is
to scope those two routes by the caller (ACTIVE for anonymous, owner-visible otherwise),
not to stop storing the address an owner supplied. Each is pinned by a test in
`test_imports_consent.py` that is written to fail once the route is fixed.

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
