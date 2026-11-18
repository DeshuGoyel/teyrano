# Teyrano — Deployment & Infrastructure Guide

For the prepared Cloudflare Pages → FastAPI/Render → Supabase staging route,
use [the current provider setup guide](CLOUDFLARE_RENDER_SUPABASE.md). It includes
the same-origin API proxy and separates free test staging from production gates.

For a small self-hosted pilot using a persistent local volume, follow
[the encrypted file-recovery runbook](STORAGE_RECOVERY.md). A container filesystem
alone is not persistent storage. File archives do not replace PostgreSQL backups.

## Recovery email setup (S29)

Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM`,
`SMTP_TLS_MODE=starttls` (or `ssl`) and `PASSWORD_RESET_URL` through the host's
secret/config manager. The URL must be the actual console URL ending in
`#/reset-password`, for example `https://YOUR-DOMAIN/app.html#/reset-password`.
No plaintext SMTP mode is supported. Blank SMTP configuration disables delivery;
it does not print reset tokens. The API response remains account-neutral.

Before launch, test a real mailbox: request, receive, reset, sign in with the new
password, then confirm link replay fails. Record the evidence privately under
`LAUNCH_RECOVERY_TEST_REFERENCE`. SMTP acceptance alone does not prove inbox
delivery. The current background task is best effort in-process; process loss can
require another reset request. No real delivery was tested during local preparation.

This is the recommended way to run the FastAPI backend in production. It was
written together with a storage audit of the repo (see "Where data lives").

## TL;DR decision

**Do not move this app to Supabase.** Supabase's core value (its Auth + Row-Level-Security
+ browser-to-DB SDK) is aimed at thin-backend apps. This is a deep, multi-tenant,
financial server-side app whose authentication and tenancy are already implemented
and hardened in application code. Adopting Supabase Auth would mean ripping out a
tested security layer and running two identity/authorization systems at once.

Use **best-of-breed managed services, one per concern**, and keep your own backend:

| Concern | Recommended | Why |
|---|---|---|
| Relational DB (+ embeddings) | **Neon** (Postgres 15) or AWS RDS | Same `asyncpg` driver the app already uses; HA, PITR backups. Embeddings ride along as JSON, so no vector-specific service is required |
| Object/file storage | **Cloudflare R2** (or any S3) | Intended target, but the S3 client is not implemented yet. Selecting `STORAGE_BACKEND=s3` fails closed on storage operations; it never writes to local disk instead |
| Cache / queue / rate-limits | **Upstash Redis** | `rediss://` TLS; matches `REDIS_URL` |
| Compute (API) | **Fly.io / Railway / Render** | Runs the existing `backend/Dockerfile` unchanged |
| Frontend | **Vercel** | already configured (`frontend/vercel.json`) |
| Auth & tenancy | **your own FastAPI code** | JWT + rotating refresh, lockout, RBAC, `is_admin`, workspace scoping |

A full **self-host** alternative is provided in `docker-compose.prod.yml` (bottom of
this file) — same image, your own Postgres/Redis/MinIO.

**Static host rule:** `frontend/dist` carries the site *and* its crawl contract —
`robots.txt`, `sitemap.xml` and `404.html` are produced by the `seoAssets` plugin in
`frontend/vite.config.ts`. Do not add a catch-all rewrite to `vercel.json` or
`public/_redirects`: the app is `appType: 'mpa'` with `#/hash` routing, so a
fallback to `index.html` turns every mistyped path into a second homepage and
`frontend/scripts/seo_audit.py` fails the build on it.
**Build order for the market pages (S23):** the `/buy/<city>/` and `/homes/<id>.html`
files are prerendered from `frontend/prerender/inventory.json`, which
`backend/dump_inventory.py` writes by reading the same `DATABASE_URL` the API serves.
So a deploy builds the frontend *after* the migration, from a machine that can reach
the production database:

```bash
cd backend && alembic upgrade head && python dump_inventory.py && cd ../frontend && npm run build
```

**Vercel snapshot limitation:** `frontend/vercel.json` currently runs only `npm run build`; it does not run `backend/dump_inventory.py` or connect to the database. Unless an authorized pre-build process supplies the generated, gitignored snapshot at `frontend/prerender/inventory.json` (or the path selected by `INVENTORY_SNAPSHOT`), that Vercel build will ship the static pages without market or listing pages. The repo has no Vercel/CI step that creates this snapshot. Configure a trusted build input separately before expecting inventory URLs in the deployed sitemap; do not commit the snapshot or expose production database credentials in frontend files.

`inventory.json` is a generated build input and is gitignored — commit it and the next
checkout publishes whatever dev database happened to be on the laptop. If the file is
missing, or lists no ACTIVE listing, the build publishes no market pages and the
sitemap keeps only the static entries: that is the correct output for an empty
catalogue, not a failure, and `seo_audit.py` checks the built pages against the
sitemap that shipped with them. Set `INVENTORY_IS_DEMO=1` when generating the feed from
sample rows: every page then carries `noindex` plus a visible "Sample inventory" notice
and stays out of the sitemap.

---

## Where data lives today (verified from source)

| Data | Dev (`.env`) | Production |
|---|---|---|
| Relational rows (users, workspaces, memberships, properties, listings, offers/deals, CRM, chat, tasks, memory, jobs, audit, escrow, AI conversations/actions) | SQLite `backend/teyrano_dev.db` | Postgres |
| Embeddings / RAG vectors | inside the DB (JSON arrays) | same tables, `chunks.embedding` JSON + cosine in application code |
| Uploaded files & media | local `./storage_data/` | S3-compatible object store |
| Cache / queue | not used by the app | not used by the app |
| Rate-limit windows | **in-process memory**, per worker, swept of stale IPs | same — a shared store is **not** wired, so run one instance or add one before scaling out |
| Schema | **Alembic** `001..017` (single head) | same (`alembic upgrade head`) |

Config is read from `backend/.env` via `app/core/config.py`; Alembic's `env.py`
uses `settings.DATABASE_URL`, so migrations follow the same URL the app uses.
The public market map (`GET /markets/map`) needs no configuration to work — it uses
the OpenStreetMap default — but `MAP_TILES_URL`/`MAP_ATTRIBUTION` let an operator repoint
the basemap at a keyed provider without a code change; no home location ever depends on it.

---

## Option A — Managed stack (recommended)

1. **Provision** Neon (Postgres + `CREATE EXTENSION vector;`), an R2 bucket, an
   Upstash Redis. Copy their connection strings.
2. **Configure**
   ```bash
   cp backend/.env.production.example backend/.env.production
   # fill DATABASE_URL (pooler + ssl=require), REDIS_URL, S3_* (R2),
   # SECRET_KEY (random 32+), CORS_ORIGINS (real domain), provider keys.
   ```
   `SECRET_KEY` generator:
   ```bash
   python -c "import secrets; print(secrets.token_urlsafe(48))"
   ```
3. **Migrate**
   ```bash
   cd backend && alembic upgrade head
   ```
   Use Neon's **direct** connection for the migration run if the pooler rejects
   DDL; the app itself can use the `-pooler` URL on port 6543.
4. **Bootstrap one admin** using the operator CLI. Register the account normally,
   then run `cd backend && python bootstrap_admin.py --email you@company.com` with
   the production environment loaded. It promotes only an existing account and
   appends an audit event. Production refuses `BOOTSTRAP_ADMIN_EMAILS` because
   public registration does not verify mailbox ownership.
5. **Labs modules ship on by default (R1b).** `LABS_MODULES` (backend, comma or
   JSON list) and `VITE_LABS_MODULES` (frontend build) gate the youtube / knowledge /
   memory / tasks / reports / automations routers and views. Their default is the full
   set, and the committed `openapi.json` is generated from exactly that all-on
   configuration (145 paths / 185 handlers). An operator opts out by setting an empty
   or partial value — but both halves must be changed together (there is no handshake):
   enabling or disabling one side without rebuilding the other shows refusal states
   (the structured 404 / "This module is not enabled"), not half-loaded views. An
   unknown module name aborts the boot/build.
6. **Deploy the container** (Fly/Railway/Render) pointing at the image built from
   `backend/Dockerfile`, with env injected from `.env.production` (as platform
   secrets, not committed). Health check: `GET /api/v1/health`.

### asyncpg ↔ Supabase/Neon gotchas (if you ever do use their Postgres)
- Use the **pooler** host/port, not the IPv6-only direct host, from a VM/CI.
- `?ssl=require` is mandatory.
- Alembic + PgBouncer: run migrations over a **session-mode** connection.

---

## Option B — Self-host with Docker

Everything in one Docker host using `docker-compose.prod.yml`:

```bash
# root .env just for compose interpolation (secrets, not committed):
cat > .env <<'EOF'
POSTGRES_PASSWORD=change-me-strong
MINIO_ROOT_USER=teyranoadmin
MINIO_ROOT_PASSWORD=change-me-strong
EOF

cp backend/.env.production.example backend/.env.production   # set SECRET_KEY, CORS, keys
docker compose -f docker-compose.prod.yml up -d --build
```

The `backend` service runs `alembic upgrade head` before serving. Postgres uses the
`pgvector/pgvector:pg15` image, so the `vector` extension is available - but nothing
queries it yet: embeddings are JSON arrays compared in Python.

---

## ⚠️ Security checklist (do these before going live)

- [x] **`.gitignore` added** — ensures `backend/.env`, `venv/`, `*.db`, `storage_data/`
      are never committed. If a real `.env` was already committed, purge it:
      `git rm --cached backend/.env` and **rotate every secret in it**.
- [ ] **`ENVIRONMENT=production`, `DEBUG=False`, and `DEMO_MODE=False`.** The config refuses to boot in
      production with the development `SECRET_KEY`, with a `SECRET_KEY` under 32
      characters, with an un-edited template placeholder, or with
      `LLM_PROVIDER`/`EMBEDDING_PROVIDER=mock`. A deployment that cannot answer a
      question says so (HTTP 503 for reports/tasks, a labelled "no answer generated"
      chat reply, `status: failed` on indexing) instead of inventing output.
- [ ] **A real AI provider is configured**, with a key that is not the template
      `REPLACE` value. Placeholder keys are treated as unconfigured, so no provider
      request is sent and chat degrades to a labelled no-answer, not to fake prose.
- [ ] **`SECRET_KEY`, DB password, `N8N_WEBHOOK_SECRET`, gateway keys** are all unique
      and come from a secret store / env — never the repo.
- [ ] **`CORS_ORIGINS`** = your real front-end origin(s). No `*`, no `localhost`.
- [ ] **Database is migrated to head.** Startup compares the live schema against the
      models: missing columns are logged with the fix (`alembic upgrade head`), and in
      production the service refuses to boot. `create_all()` cannot repair an existing
      table, so an unmigrated database would otherwise turn each affected write into a
      500.
- [ ] **Payment webhooks** verify signatures (Stripe/Razorpay) before any state change.
- [ ] Run `python scripts/honesty_smoke.py --base-url https://api.<your-domain> --email
      <account> --password <pwd>` against the deployed API. It exits non-zero if answers
      arrive without provenance, if a degraded reply carries citations, or if the public
      listing template asserts title/OC-CC/ROI it never verified.
- [ ] **Consent-only intake, if an owner is going to push a file:** run
      `python scripts/intake_dry_run.py --base-url <staging-api> --admin-email <a
      bootstrapped reviewer> --file <owner file>` on **staging** — it registers throwaway
      owner/stranger/reviewer accounts and leaves their rows behind. It exits non-zero if an
      imported draft is readable anonymously, if the reviewer pile answers an ordinary
      account, if a portal-sourced or consent-less file writes a batch, or if any street
      address from the file reaches the pile. Pushing the bundled sample makes it print
      that the content is synthetic: a pass proves the route works on the running process,
      never that pilot inventory has arrived.
- [ ] **Backups/PITR** enabled on Postgres; lifecycle rule on the object bucket.
- [ ] Re-run the suite: `pytest -q` (should stay green). CI (`.github/workflows/ci.yml`)
      runs it plus `alembic upgrade head`, the frontend typecheck/build, the design audit
      and an OpenAPI drift check on every push to `master`.

---

## ⚠️ About `backend/schema_postgres_rls.sql` (legacy — do NOT apply)

That file is an **early parallel design** and is **not** the deployed schema:

- Its tables (`users` with `hashed_password/full_name`, `workspace_members`, `deals`,
  `escrow_transactions`, `crm_leads`, `document_chunks`, …) **do not match** the real
  models created by Alembic (`User.email/password_hash/is_admin`, `memberships`,
  `offers`, `escrow_holds`, `leads`, `chunks`, …).
- Its **Row-Level-Security** policies require the app to run
  `SET LOCAL app.current_workspace_id = …` on every connection. The application
  enforces tenancy in Python and **never sets that variable** — so enabling these
  policies would make queries return **0 rows** and break the whole app.

Because of this, `docker-compose.prod.yml` intentionally does **not** mount it into
Postgres init. Authorization is enforced server-side in the API (workspace /
party / platform-admin tiers), which is the intended design.

**If you later want RLS as defense-in-depth**, treat it as its own project: rewrite
the policies against the *actual* Alembic schema and add a per-request
`SET LOCAL app.current_workspace_id` (e.g. in the DB session dependency). Do not
enable the current file as-is.

---

## Migrations status

Single head: `017_import_provenance_link`. Chain:
`001_initial_schema → 002_add_storage_path → 003_auth_hardening → 004_platform_admin →
005_agent_actions → 005a_property_os_schema → 006_listing_promotions →
007_escrow_holds → 008_verification_records → 009_wallet → 010_password_reset →
011_payments_reconciliation → 012_message_provenance → 013_audit_chain →
014_privacy_lifecycle → 015_ai_chat_provenance → 016_listing_import_intake →
017_import_provenance_link`.

(`005a_property_os_schema` sits between 005 and 006 in the chain, not in filename
order - see the note below.)

`005a_property_os_schema` was added because revisions 001-005 covered only the
knowledge-work tables: every Property OS, CRM, deal-room and agent-profile model existed
solely because `create_all()` had made it at boot, so `alembic upgrade head` could not
build a usable database (and `006` failed on the missing `listings` table it ALTERs).
The prod compose entrypoint runs `alembic upgrade head`, so that container could not
have started. `test_migrations_match_models.py` now asserts the chain builds exactly the
model schema, and that it still runs on SQLite (`001` no longer issues
`CREATE EXTENSION vector` unguarded).

Always `alembic upgrade head` on deploy; new columns need a migration because dev
`create_all()` never alters existing tables.
