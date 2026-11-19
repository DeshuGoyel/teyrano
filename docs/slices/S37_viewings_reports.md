# S37 — Viewing agreement and private listing issue reports

User selected features 2 and 3 and explicitly authorized implementation from scratch.
Branch slice/s37-viewings-and-reports; existing staging source remains s32.

Plan: (1) add private request/report records and a new immutable forward migration;
(2) implement authenticated, consent-only intake, party-scoped time negotiation,
admin-only moderation and audited revision checks; (3) link public listing cards to
signed-in console forms/inboxes and add private admin queue; (4) include records in
privacy export/erasure, test API permissions/state/races/UI states and migrations;
(5) regenerate OpenAPI, run repository gates and push tested staging code.

Tables: viewing_requests and listing_issue_reports. Routes: create per listing,
private paginated mine/incoming viewing inbox, per-request respond; own issue list,
admin-only issue queue/review. No changes to listing visibility as a moderation
side effect; no automatic calendar, CRM visit, email, SMS or payment operation.

Both actions require ACTIVE, operator-consented, non-demo listings. Viewing intake
also refuses an explicit unavailable flag. IDs/roles/reviewer identity come from the
session and current listing parties, not request bodies. Other tenants and unrelated
admins cannot read private viewings. A time is agreed only when the opposite party
accepts the latest proposal; revision mismatches return 409. UTC-aware future dates
are required and the UI names the device timezone. Duplicate open records are bounded
by unique slots; queues are paginated. Free text remains private, is excluded from
general audit metadata and is handled by privacy lifecycle code.

Main risks: stale acceptance, listing consent/owner changes, leaked report text,
invented external booking, and schema drift. Old migrations and RLS are not changed.

Frontend: listing cards/details link to /app.html?listing=ID&form=viewing|report#/listing-requests.
The public ID survives the existing sign-in gate without placing tokens or private
times in URLs. The core Requests & Reports console view supports buyer/manager
inboxes, time proposals, explicit acceptance, decline/cancel and report history.
Admins use Settings → Private listing issue queue; no role is granted automatically.
The buyer tools hub and footnote now identify the available signed-in flows.

Review found and fixed a same-side bug before release: different owner/agent user
IDs must not count as opposite parties. Both response flags and atomic UPDATE
predicates now enforce buyer-versus-representative sides. A regression proves owner
and agent cannot accept each other's proposal. An initial full backend run was
interrupted for this fix and is not used as release evidence; the final run restarts
from the complete suite. Queue payload shape failures render an error, not an empty
success or crash. Mobile report references/descriptions wrap at real UUID lengths.

PostgreSQL enables RLS on both new private tables, without non-owner policies.
The backend/migration role owns them, matching the existing boot architecture;
other database/Data API roles do not gain a public read surface. No existing RLS
setting or policy is disabled. SQLite remains supported. The local PostgreSQL
checker asserts the flags/policy boundary as well as real owner-role API writes.

## Final verification

- Full backend: **600 passed, zero failed**, two dependency deprecation warnings.
- Frontend: **195 unit passed**, **207 browser passed**, three conditional empty-
  inventory skips. Final focused browser run: **6 passed**, including actual public
  card → signed-out gate, buyer/manager negotiations, report privacy/errors, admin
  stale-review response and mobile UUID/long-text wrapping.
- Real PostgreSQL 16 + pgvector 0.8.1: **31 checks passed**, including fresh/repeated
  and legacy upgrades, new private tables/RLS boundary, actual request/report API
  writes and concurrent acceptance/cancellation (one 200, one 409). All records were
  synthetic in disposable local databases, not Supabase business inventory.
- Fresh SQLite upgrade and single head 027_listing_requests passed. Existing
  migration files are unchanged. Root/backend OpenAPI regenerated identically at
  176 paths. Lint/build, design/SEO (zero findings/failures), actionlint, diff check
  and explicit-config Wrangler dry-run passed. Inventory stayed empty.

No hosted accounts were elevated and no real listing was created/consented. No
email, SMS, calendar booking, listing visibility change or paid resource was made.
Hosted rollout must use the new backend migration before these UI operations work;
local tests/dry-run do not prove the Cloudflare/Render deployment completed.
