# S38–S40 — Private storage, draft owner intake and opt-in notifications

The user authorized all proposed next steps, then confirmed there is no real
consented listing yet: prepare onboarding, do not invent inventory or contact others.
Branch slice/s38-storage-intake-notifications builds on 3e4e063; staging destination
remains slice/s32-cloudflare-staging. No new paid resource or external outreach.

Plan, in order:
1. Implement opt-in private Supabase Storage REST transport for documents, evidence,
   exports and photo originals/derivatives. Verify private bucket; bounded requests;
   server-only key, no public object URLs, no local fallback on provider failure.
   Persist photo references with a new migration; preserve explicit legacy local
   records. Offload blocking storage/image work from async request handlers.
2. Add a signed-in owner/authorized-agent intake desk: details → DRAFT → private
   authorization evidence/photos → explicit submission → private admin review.
   Approval must not automatically publish. Publishing is a separate deliberate
   admin action; no property check or availability is inferred from an upload.
3. Add transactionally recorded in-app notifications, unread counts and receipt
   controls. Optional email is disabled by default and requires verified mailbox,
   per-account opt-in and configured SMTP. Durable dispatch records distinguish
   pending, accepted and unknown outcomes; no fabricated inbox delivery claim.
4. Integrate privacy export/erasure, migration/OpenAPI guards, meaningful API/provider
   and browser tests, full repository checks and real local PostgreSQL verification.
   Push only tested staging code, with setup instructions and observed limits.

Tables/routes/files touched will be recorded per step. Expected new tables are
owner_intakes, app_notifications, notification_preferences and notification_email_jobs;
photo storage references are nullable for old records. Old migrations/RLS/tests stay
intact. Main risks are public-bucket misconfiguration, provider switching/lost files,
unverified publishing rights, stale reviews, unsolicited mail and duplicate dispatch.

External limits: hosted private bucket/secret setup, real mail acceptance/inbox tests,
real owner content/permission and local legal review are not supplied by code. Never
copy a service-role key into the frontend or claim provider mocks are live evidence.

Implemented boundary for this release:
- Private hosted storage transport, photo references (028), private onboarding
  applications/files/review (029), and transactional in-app notifications (030).
- Onboarding is an application/review desk, not automatic Property/Listing creation.
  Drafts can be saved before permission exists; uploads need a rights assertion and
  submission requires both a photo and private permission file. No fake inventory.
- Owner/admin file downloads are attachments, server storage refs are excluded from
  DTOs, stale edits return 409, self-review is refused, and approval does not publish.
- In-app unread counts/read receipts are implemented. Optional alert email, mailbox
  verification, per-user email consent and a durable mail outbox from plan step 3
  remain unimplemented; the UI explicitly says email alerts are not enabled. The
  existing secure recovery mailer was not changed or used for external dispatch.
- Supabase HTTP is mocked in provider tests. Hosted project/bucket credentials were
  not supplied; no live Storage connection or provider outreach is claimed.

Operator instructions: [private storage and onboarding](../PRIVATE_STORAGE_ONBOARDING.md).

Verification executed in this workspace:
- Full backend suite: **613 passed, 0 failed** (494.13 s). Two dependency
  deprecation warnings. Seven more storage/config/error cases were added while
  that run was in progress; the final focused storage/photo/onboarding/notifications/
  config regression run passed **52 tests**, including those seven. These runs
  overlap; do not sum them as 665 independent tests.
- Frontend: lint clean, **195 unit tests passed**, build passed; full Playwright
  **212 passed, 3 skipped**, including five new onboarding/inbox journeys and a
  360px accessibility check. Browser API responses are intercepted fixtures;
  authorization/persistence is separately exercised by real API tests.
- Real disposable local PostgreSQL: **36 checks passed, 0 failed**, including
  fresh/legacy/repeated migrations, ORM drift, actual API persistence, private
  tables' RLS/no direct policies, and viewing transition concurrency. No hosted
  Supabase data was created by these checks.
- Fresh SQLite migration succeeded; exactly one head `030_app_notifications`.
  Both OpenAPI copies regenerated (185 paths). Inventory dump on the fresh empty
  DB produced zero listings/market pages. Design audit 0 findings; SEO audit 0
  failures; actionlint, diff whitespace and explicit Worker dry-run passed.
- Supabase object API paths were also compared with the official storage-py
  download/remove implementation. HTTP tests remain mocked, not provider proof.

Changed file groups:
- Backend private Storage transport/config and photo refs/callers; three new
  migrations (028–030); owner onboarding, notification models/routes/services;
  privacy export/erasure and PostgreSQL checks; API/provider regression tests.
- Frontend typed client, core navigation, onboarding/inbox views and browser tests.
- OpenAPI copies, backend/staging env examples, architecture/authz/provider setup
  docs and this execution record. Sample data files and master were not changed.

Final follow-up: matched exported file metadata by intake id instead of relying on
unspecified SQL row order. Owner-intake privacy plus the complete privacy export/
delete test file: **14 passed, 0 failed**. No schema/frontend change.

Staging push was accepted. Immediate hosted checks still saw the older frontend
bundle; the backend schema request timed out. New hosted deployment is therefore
not confirmed by this execution record.
