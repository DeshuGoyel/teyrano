# Existing Cloudflare Worker: teyrano1

The supplied logs show Workers Builds, a successful frontend build, then Wrangler
trying to auto-configure an old Vite 5 checkout. This repository now has an explicit
Worker entry and assets config. No automatic framework conversion is needed.

In the existing teyrano1 Worker, open Settings → Builds and edit the Git/build
configuration (dashboard labels may vary):

| Setting | Value |
| --- | --- |
| Git repository | DeshuGoyel/teyrano |
| Production branch | slice/s32-cloudflare-staging |
| Root directory | frontend |
| Build command | npm run build |
| Deploy command | npx wrangler@4.164.0 deploy --config wrangler.worker.jsonc |

Cloudflare installs dependencies before this build command. An existing
`npm ci && npm run build` also works but repeats installation. Use Node 22 or 24.
Start a **new deployment from the latest branch commit** after saving settings;
retrying an old build may retain its old commit. Current source builds with Vite 7,
not the Vite 5 printed in the failing logs.

The non-default config filename deliberately keeps the Pages deployment separate.
Its Worker name matches teyrano1 from the latest operator log. API_ORIGIN is the
public backend URL https://teyrano.onrender.com; it is not a secret. No Supabase
password, service-role key or DATABASE_URL belongs in this frontend project.
Keep VITE_USE_MOCK false/unset and VITE_API_BASE_URL empty for same-origin /api.

The Worker serves real MPA files from dist and forwards /api through the existing
Pages proxy, retaining server auth, backend errors and no-store responses. Missing
files return 404 rather than a fabricated homepage. There is no listing fallback.
The shared _redirects file contains no unsupported 404 redirect rule. Cloudflare
validates redirect metadata during upload even when .assetsignore excludes the
file. Missing-page behavior comes from native Worker 404 routing and 404.html.

After deployment, open the workers.dev URL and check /, /app.html, /browse.html,
/api/v1/health and /api/listings?page=1&limit=20. The health response must be 200
with database connected; an empty authorized inventory must remain empty. A typo
HTML URL must return 404. Share the public URL for a hosted smoke check. A passed
local build/dry-run alone does not establish hosted operation or production readiness.

Local verification used the actual Wrangler/workerd assets runtime for five static
routes (including 404), and the Worker handler under Node with real HTTPS calls to
Render for both API routes. Local workerd outbound HTTPS failed with Network
connection lost in this environment; that edge-runtime API path still needs the
hosted smoke check. No Cloudflare deployment was performed by these checks.
