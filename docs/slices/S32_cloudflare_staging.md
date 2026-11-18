# S32 — Cloudflare frontend and Render/Supabase staging preparation

User approved proceeding with React on Cloudflare Pages, the existing FastAPI
backend on Render/Railway and Supabase PostgreSQL. Render is documented as the
first backend target; no Rust rewrite. The earlier ₹0 budget is preserved:
synthetic-data staging only, no paid resource, account creation, push or deployment.
No hosting account connection or private database settings were available.

Plan: inspect same-origin callers; add a Pages API function and route restriction;
test proxy identity/body/error/cache handling; prepare server-only environment
templates and provider steps; run all repository checks and a real local proxy
integration. No DB models, migrations or backend routes change.

## Implementation

- `frontend/functions/api/[[path]].js`: fixed server-configured HTTPS API_ORIGIN,
  API paths only; preserve bearer/workspace/body/multipart, strip spoofed forwarding
  and hop headers, never follow redirects with caller credentials, rewrite
  same-upstream redirects to the frontend, preserve backend denial/cookies, 25s
  request timeout and honest failures. API responses have no-store caching.
- `frontend/public/_routes.json`: only `/api` and `/api/*` invoke Functions.
  Static assets stay static; no SPA catch-all or auth/data fixture fallback.
- Eighteen additional unit cases exercise upstream validation, path/query/body,
  authorization, multipart, denial/cookies/cache, redirects and network errors.
  Functions are included in the lint scope.
- `deploy/backend.staging.env.example` and
  `deploy/cloudflare-pages.staging.env.example`: separate private backend values,
  public Vite settings and Pages runtime origin. One backend worker; no real AI,
  SMTP, OAuth or payments implied. Staging local uploads are explicitly ephemeral.
- `docs/CLOUDFLARE_RENDER_SUPABASE.md`: provider setup, Supabase session pooler
  (asyncpg/TLS), Data API exposure controls, Functions deployment requirement,
  no automatic production cutover, hosted smoke sequence and remaining release gates.

## Verification

- Backend: **547 passed**, zero failed; two dependency deprecation warnings.
- Frontend unit: **166 passed**; browser: **190 passed**, three conditional skips.
  Lint/build/design/SEO and workflow syntax checks passed. Single schema head 023.
- Actual local HTTPS proxy → running FastAPI → isolated SQLite: **8/8 passed**:
  empty consent catalogue, no-store, signup POST, bearer identity, workspace scope,
  multipart upload, backend 404 and admin denial. The test used an explicitly
  trusted one-day local certificate; no TLS verification was disabled. Redirects
  were tested independently with controlled upstream responses. No real user data.

The 8 checks run the actual function logic through standard Fetch APIs in Node;
they do not establish a deployed Cloudflare runtime, Render health or Supabase
connectivity. Live project details and host-side configuration are still needed.
No static-only ZIP is represented as an already deployed Pages Function.

## Operational limits

Free Render sleeps and has no persistent disk; use synthetic files only. Current
production guards, real durable evidence storage, actual SMTP/model providers,
restore proof, legacy consent parity and legal/inventory readiness remain gates.
Staging headers/rate-limiter client-IP behavior must be checked on the actual host;
the proxy deliberately does not trust caller-supplied forwarding identities.
Existing Vercel/Cloudflare/Supabase services were not removed or changed.
