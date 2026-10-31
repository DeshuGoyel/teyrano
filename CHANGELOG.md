# Changelog

All notable changes to Teyrano, newest first. Format follows Keep a Changelog;
this project uses Conventional Commits.

## Unreleased

### Added
- **E2E journeys** (K3 A7, completed): Playwright runs 3 browser tests against the
  **built bundle** (`npm run e2e`). They prove the sign-in gate renders real
  labelled inputs with no demo banner; that a sign-in whose API call is aborted
  shows the error, stays on the gate and stores no token; and that the public page
  renders its promise with no placeholder copy. CI installs chromium and runs
  them. `tsconfig` now typechecks `e2e/` as well.
- **Frontend lint + unit tests** (K3 A7): ESLint 9 flat config
  (`npm run lint`, 0 errors; 112 warnings kept visible) and Vitest 3 + jsdom
  (`npm run test`, 4 tests on API-base resolution and the mock flag). CI runs both
  before the build. Twenty real lint errors — unused imports in five views and two
  unused mock parameters — were fixed, not silenced.
- **Guardrails slice** (closes K3 review findings A1–A3):
  - Tamper-evident audit trail — `audit_logs` gains `prev_hash`/`hash`, rows are
    chained SHA-256 and append-only (ORM listener + Postgres `REVOKE UPDATE,
    DELETE`), and `GET /admin/audit/verify` names the first broken row
    (migration `013_audit_chain`).
  - `POST /listings/{id}/go-live` — the only intended way to publish, gated on
    verification evidence.
  - Structured error envelopes: unknown paths return
    `{"error": {"code": "not_found", …}}`; unhandled exceptions return
    `internal_error` instead of a bare traceback.
  - `backend/tests/test_guardrails_public_audit_publish.py` (5 tests) pins public
    payload privacy, the publish gate and audit tamper detection.
- Project rule and architecture docs: `AGENTS.md`, `docs/ARCHITECTURE.md`,
  `docs/DESIGN.md`, `docs/AUTHZ.md`, `docs/DECISIONS.md`, `docs/BACKLOG.md`,
  `CHANGELOG.md` (kickoff K2). Backlog maps the Qoder×Qwen prompt-pack slices
  S00–S27 onto the actual FastAPI/SQLAlchemy stack with honest Exists/Partial/
  Missing/Blocked status.

### Changed
- **Rate limiting is honest about its scope** (K3 A4/A5). The limiter is still
  in-process, and now: says so instead of claiming a Redis backing; sweeps expired
  keys once the table passes 4 096 entries (no unbounded memory growth); logs the
  per-worker limitation once in production. `docs/ARCHITECTURE.md` and
  `docs/DEPLOYMENT.md` no longer claim Redis for rate windows, and
  migrations are listed as `001..013`.
- **A listing is now created as `draft`, not `active`.** Publishing requires
  verification evidence: `update_listing`, `update_listing_status` and
  `POST /go-live` all answer **409** for a home with no evidence (admins excepted).
  Clients that created and expected an immediately-public listing must call
  `POST /listings/{id}/go-live` after verification.
- Public listing payloads are now whitelisted DTOs: search results no longer
  expose `seller_id`, and detail no longer serializes the seller `User`
  (email/phone/is_admin) or the full property record (exact address, postal
  code, lat/lng, `owner_id`, `society_name`). `rera_id` remains public.
- `backend/.env.example` documents every setting in `core/config.py`
  (`POSTGRES_*`, `REDIS_HOST/PORT`, `LOCAL_STORAGE_DIR`, `S3_REGION`,
  `OLLAMA_BASE_URL`, `BOOTSTRAP_ADMIN_EMAILS`, `MAX_UPLOAD_SIZE_BYTES`,
  `PASSWORD_RESET_EXPIRE_MINUTES`, `RAZORPAY_WEBHOOK_SECRET`).
- Repo: removed the raw imported product bundle (`bundle_extracted/`, 12 files,
  incl. the go-to-market plan) from shipped sources and added it to `.gitignore`.

### Fixed (copy & guardrails, prior work)
- Shipped public pages stopped asserting capabilities the code does not have
  (escrow held, KYC, registry look-ups, "offer sent"/"deposit paid" toasts);
  unbuilt features are now worded "designed to …" with the missing piece named.
- `frontend/scripts/design_audit.py` now scans **every** shipped HTML page for
  capability claims and fixture labels; dead duplicate root HTML files removed.
- Stopped shipping the go-to-market founder docs on the public surface.

## Historical reference (recent commits)
- `c6fd877` chore(repo): remove raw imported product bundle from shipped sources
- `2b6fe06` chore(public): stop shipping the go-to-market founder docs
- `40693ab` fix(audit): public-site guard scans every shipped page; drop dead dupes
- `1f29f23` fix(copy): shipped pages stop asserting capabilities the code lacks
