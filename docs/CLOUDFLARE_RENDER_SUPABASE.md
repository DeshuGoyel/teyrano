# Cloudflare Pages → FastAPI on Render → Supabase PostgreSQL

Prepared on 18 November 2026. No accounts, paid resources, deployment, DNS change
or Git push has been performed. This uses the existing Python/FastAPI backend;
there is no Rust rewrite and Supabase Auth does not replace the app's JWT auth.

The prepared changes are local. Git-connected hosting cannot use them until a
reviewed source push is separately authorized. No existing project has been
repointed to the new branch by this work.

The first target is **synthetic-data staging**, consistent with the operator's ₹0
hosting budget. Provider quotas/availability must be checked in the operator's
account. Render documents free services as unsuitable for production: they sleep
on idle and lose local files on restart/redeploy. This setup does not promise free
durable production storage, email, AI, availability or backups.

## Architecture and API paths

```text
Browser → https://YOUR-STAGING-PROJECT.pages.dev
          /app.html, /browse.html, /map.html and static assets
          /api/* → Pages Function → https://YOUR-STAGING-BACKEND.onrender.com/api/*
                                   FastAPI → Supabase session pooler → PostgreSQL
```

The same-origin function is necessary because public map/marketing scripts also
call `/api/...`; a React-only VITE_API_URL override leaves those pages disconnected.
`frontend/functions/api/[[path]].js` preserves method, body, bearer and workspace
headers. API_ORIGIN is operator configuration, not request input. Proxy errors
return real failure statuses; no fixtures are used. API traffic is not cached.
Only `/api` and `/api/*` invoke the function via `_routes.json`; static assets stay
static. The existing 404 page remains; do not add a SPA catch-all redirect.

## 1. Prepare a dedicated Supabase staging database

1. Create/select an operator-owned, dedicated staging project. Do not migrate an
   existing production project merely to test this setup. Keep its region close to
   the eventual backend region.
2. Because the app uses its own API and JWT auth, it does not need Supabase browser
   anon/service-role keys. Do not add them to React. **Disable Supabase Data API
   access to this app's tables or use a non-exposed schema with appropriate access
   controls before migrating.** Newly migrated public-schema tables must not become
   anonymous REST/GraphQL reads. Preserve existing RLS; never disable it to fix an
   application permission failure. Confirm the anon/authenticated Supabase roles
   cannot read app tables, especially users, sessions, audit and documents.
3. In Supabase's Connect dialog choose **Session pooler**, normally port **5432**.
   Copy the operator's actual host/username into Render's private DATABASE_URL.
   Keep driver `postgresql+asyncpg`, database `postgres`, and `?ssl=require`.
   URL-encode the password component; do not encode the entire URL. Do not paste
   connection strings or passwords in chat, Git, screenshots or VITE variables.
4. This repo uses asyncpg prepared statements. Avoid the transaction pooler
   (usually 6543), which requires a different pooling/prepared-statement setup.
   Direct connections may require IPv6; the session pooler is the documented
   persistent-server alternative when IPv4 is required. Follow the exact host
   and port shown by the project instead of guessing regional names.

No hosted database credentials were available to test connectivity or PostgreSQL
migration here. The existing full backend suite runs SQLite; a successful hosted
migration/connection remains a separate check.

## 2. Prepare the backend on Render (manual release only)

Use **New → Web Service → Docker**, with the reviewed source branch/commit.

| Setting | Value |
|---|---|
| Root directory | `backend` |
| Dockerfile path | `./Dockerfile` relative to backend root |
| Docker build context | `.` relative to backend root |
| Health check | `/api/v1/health` |
| Automatic deploy | Off/manual |
| Staging compute | Free only if available; choose no paid upgrade without approval |
| Workers | `WEB_CONCURRENCY=1` |

The existing Docker entrypoint binds the platform PORT and runs Alembic before
serving. Set the variables listed in `deploy/backend.staging.env.example` through
Render's secret/config UI. Generate distinct random SECRET_KEY and
N8N_WEBHOOK_SECRET with the host's generator (not the template values). Keep
DATABASE_URL private. No separate `uvicorn` start override is needed.

`ENVIRONMENT=staging`, DEBUG=false and DEMO_MODE=false do not claim production
hardening. Mock AI is explicit staging configuration: it produces no genuine model
answers, and report generation refuses it. SMTP/OAuth/payment integrations remain
disabled until their actual settings and delivery/provider checks exist.

Storage at `/tmp/teyrano-staging-storage` is **ephemeral**. Use synthetic files only.
Do not upload real listing evidence, identity documents or customer records. A
Render free instance cannot supply the persistent disk required for this existing
local-storage adapter. A private Supabase Storage adapter is now available, but a
DB project does not configure it automatically. Follow [private storage setup](PRIVATE_STORAGE_ONBOARDING.md)
before switching the backend. S3/R2 transport remains unsupported. Production needs
actual private upload/download/erasure and restore proof; code tests alone do not
prove hosted storage availability or backup recovery.

## 3. Prepare Cloudflare Pages

Create/select a Pages project connected to the reviewed source, keeping automatic
production deployment off/unconfigured while preparing staging.

| Setting | Value |
|---|---|
| Root directory | `frontend` |
| Build command | `npm ci && npm run build` |
| Build output directory | `dist` |
| Node | 24 |
| Runtime function binding | `API_ORIGIN=https://YOUR-STAGING-BACKEND.onrender.com` |
| Browser API base | `VITE_API_URL=/api/v1` |
| Mock fallback | `VITE_USE_MOCK=false` |

See `deploy/cloudflare-pages.staging.env.example`. API_ORIGIN is an HTTPS origin
with no `/api` suffix, password, query or fragment. Configure it for the **Preview**
deployment environment, together with the public build variables. Never put
DATABASE_URL, SMTP secrets, JWT secrets or provider keys here.

Pages must deploy the **Functions code as well as dist assets**. Git-integrated
builds should detect `functions/` under the frontend project root. A static-only
dashboard drag-and-drop of dist does not establish that the proxy was deployed;
use Git integration or a verified Functions-capable Wrangler deployment process.
After deployment, inspect the Pages Functions/routes view and run the probes below.

Do not import the repo's Vercel rewrite config as Cloudflare configuration. Keep
the old Vercel backend/service running until the new staging path is verified;
no existing service was removed or its DNS changed by this preparation.

Build-time city/home pages need a separately authorized inventory snapshot. The
normal Cloudflare Node build has no production database credentials and does not
run the Python inventory exporter. Without a snapshot it correctly emits only
static pages; live browse still requests the API. Do not commit private dev data
or inject database credentials into the frontend build to fill that gap.

## 4. Hosted smoke after a concrete staging release is approved

1. Backend `/api/v1/health` must return 200 with the intended environment and a
   working DB. Check migrations reached 025; do not expose connection strings in logs.
2. Frontend `/api/v1/health` must reach that backend through the Pages Function.
3. Frontend `/api/listings?page=1&limit=20` must return JSON, not index.html. Empty
   DB must return `items: []` and `no_authorized_listings`; browse shows the honest
   empty state. Backend failure must show the retry error, not demo listings.
4. Use a synthetic account: signup, login, workspace/CRM lead save and reload,
   logout and session restore checks. Check private draft actions stay 404 and
   unsupported country costs stay unavailable. No real payments or emails implied.
5. `/map.html` and console API calls must use the same proxy. An invalid static
   URL must stay 404. Check authenticated API responses are not cached.
6. Confirm direct Supabase anonymous Data API reads are denied, and secrets are
   absent from built assets. Record real hosted outcomes; local tests cannot replace
   these probes. Free-service cold starts can require retry; do not fake “always on”.
7. Verify effective client IPs and auth rate limits through the real edge/host
   chain. Configure trusted platform proxies deliberately; do not accept arbitrary
   browser-supplied X-Forwarded-For as identity. Use a shared limiter before scaling.

## 5. Production is a separate release

Use `ENVIRONMENT=production` only after the existing Settings guards and
`docs/LAUNCH_READINESS.md` requirements are met. That includes real provider
configuration, secure CORS, a permitted map provider, PostgreSQL, durable uploads,
backup restore and operational/legal/consent evidence. Staging values intentionally
do not bypass those guards. The old all-surface consent gap remains a release gate.

Official references checked during preparation:

- https://developers.cloudflare.com/pages/functions/routing/
- https://developers.cloudflare.com/pages/functions/deployment/
- https://render.com/docs/free
- https://supabase.com/docs/guides/database/connecting-to-postgres

## Existing Cloudflare Worker instead of Pages

If the dashboard already created `teyrano1` and runs `wrangler deploy`, use
[CLOUDFLARE_WORKER_SETUP.md](CLOUDFLARE_WORKER_SETUP.md). That explicit adapter
serves this same build and API proxy; it does not require creating a Pages project.
