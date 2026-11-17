# S28 — launch operations preparation

Branch: `slice/s28-launch-operations`, based on `1054670`.

## Scope and plan

1. Finish the operator consent-review path: UI → privileged API → DB → audit → public
   browse inclusion/revocation. Do not invent permissions, providers or property checks.
2. Repair concrete container/release issues and verify a local image.
3. Produce a redacted readiness report and an unsent five-provider onboarding kit.
4. Keep hosting, real inventory, legal review, support and hosted release evidence
   explicitly missing. No purchases, provider contact, push or deployment.

## Implemented

- `GET /api/v1/admin/listing-publications` paginates the admin queue.
- `PUT /api/v1/admin/listing-publications/{listing_id}` approves/revokes permission.
  Only a platform admin may act, across tenants. Approval requires an explicit source,
  reviewed-permission acknowledgement, evidence reference and reason. Named-agent and
  owner/seller consistency are checked. Demo/uncurated-location approval is refused.
- Public coordinates are selected server-side from curated city centers. Request bodies
  cannot set reviewer identity, private home coordinates or arbitrary model fields.
- Migration `023_publication_reviews` adds nullable review attribution/reference/reason;
  it does not fabricate history for existing rows. Consent mutation and append-only
  audit commit together. Audit metadata excludes proof references and human notes.
- Settings exposes the review desk only to platform administrators. Loading/empty/error,
  retry, pagination, explicit availability and revocation are supported. Approval neither
  publishes a draft nor creates property-check results.
- Container readiness now uses async SQLAlchemy/asyncpg, with bounded retry and redacted
  driver failures. `.dockerignore` excludes local secrets, database files and uploads.
- The image uses Python 3.12 to match CI. `constraints.txt` records the tested dependency
  versions; CI and the image consume it. An optional build-only CA secret supports
  enterprise trust chains without disabling TLS verification or copying that CA mount
  into the resulting image.
- Asyncpg SSL query options in production examples/Compose use `ssl`, not the unsupported
  direct connection keyword `sslmode`.
- The Cloud Run script requires an explicit project, region, reviewed runtime config and
  Secret Manager binding references. It rejects dirty/untracked backend source, tags the
  image with the commit SHA, validates production/debug/demo values, and reads back the
  actual service URL instead of masking custom-domain failures or promising a domain.
- `release_readiness.py` is read-only and intentionally reports current code/external
  blockers. Production validation errors are reduced to field names; secrets are omitted.
- `docs/AGENT_PILOT_KIT.md` and updated `docs/LAUNCH_READINESS.md` record real missing
  inputs, an unsent invitation draft, proposed terms, intake and withdrawal procedures.

## Validation

- Full backend suite: **519 passed**, 0 failed; 2 dependency deprecation warnings.
- Frontend: **147 unit tests passed**, **185 browser tests passed**, 3 conditional
  inventory skips. Lint, TypeScript/Vite build, design audit (0 findings) and SEO audit
  (0 failures) passed.
- One Alembic head (`023_publication_reviews`); fresh SQLite migration passed. OpenAPI
  copies regenerated. Role denial, forged input, audit failure rollback and revocation
  exclusion are covered by backend tests; UI tests cover approval, revoke, retry and
  the non-admin boundary.
- Actual Docker image built with the explicit host CA supplied as a build secret.
  Initial unconfigured container trust failed TLS validation; verification was not disabled.
- Actual image smoke: healthy development HTTP health, HTTP 200 empty consent catalogue,
  HTTP 401 unauthenticated admin queue. Process UID 999, Python 3.12.16. The build CA,
  local `.env` and test database were absent from the image. Temporary smoke container
  was stopped and removed; no public service was deployed.
- `actionlint`, shell syntax and `git diff --check` passed. The deploy script refused
  missing project configuration before any cloud command. Shipped PostgreSQL URL options
  were validated against the installed asyncpg signature; no hosted PG connection occurred.
- Readiness preflight: **blocked**, as expected. No accounts, real inventory, legal
  sign-off or hosted release evidence were manufactured to turn it green.

## Remaining blockers

Production and market readiness are not complete. Account-recovery mail transport is
still unimplemented. S3 transport is unsupported; a persistent self-hosted local volume
is an alternative only after the operator supplies and restore-tests that hosting/storage
setup. Accounts, production secrets, actual consented providers/listings, legal review,
support, monitoring, backup/rollback evidence and hosted smoke remain missing.

Local Docker/SQLite success does not establish a production Postgres, TLS/domain,
storage, email or third-party integration result. See the launch-readiness matrix.
