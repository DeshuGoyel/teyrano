# S34 — Explicit deployment for the existing Cloudflare Worker

Branch: slice/s34-cloudflare-worker. Staging destination: slice/s32-cloudflare-staging.
The operator supplied Workers Builds logs: root frontend builds successfully, then
unconfigured wrangler deploy attempts automatic conversion of an old Vite 5 branch.

Plan: add an explicit Worker adapter around the existing API proxy, configure real
MPA assets and API-first routing, exercise requests and errors, run repository checks,
and push the staging fix with exact operator settings. Prior staging push/setup
authorization applies; no main merge, new hosted resource, direct DB write or manual
Cloudflare deployment is part of this slice.

Touched: frontend worker/index.js, wrangler.worker.jsonc, public/.assetsignore,
ESLint config/package lint scope, eight Worker unit cases, .gitignore for Wrangler
local artifacts, setup guide and Pages-guide cross-reference. No backend code,
auth rules, database tables, migrations or API schemas changed. API proxy behavior
is shared with Pages. Risks: incorrect Git branch still builds old code; local edge
outbound network behavior cannot substitute for a hosted deployment smoke check.

Verification actually run:
- Backend: 551 passed, zero failed (two dependency deprecation warnings).
- Frontend: 174 unit passed; 190 browser passed, three conditional inventory skips.
- Lint, TypeScript/Vite build, design and SEO audits passed.
- Fresh SQLite migration upgrade and exactly one head (025_core_enum_labels);
  inventory dump completed with zero active listings. No OpenAPI route change.
- Wrangler 4.164.0 explicit-config deploy dry-run passed; no hosted deployment.
- Actual local workerd: homepage, console, browse, map 200; unknown HTML path 404.
- Actual Worker handler in Node, HTTPS to Render: health 200/database connected;
  public listings 200/items empty/no_authorized_listings.
- Local workerd outbound API calls returned generic 502; debug wrapper outside repo
  exposed Network connection lost. Hosted edge/API operation remains unverified.

Do not describe this staging configuration as production-ready: real consented
inventory, durable upload hosting and other launch requirements remain outstanding.
