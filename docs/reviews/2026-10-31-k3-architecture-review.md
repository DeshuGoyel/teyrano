# K3 — Architecture / security review (2026-10-31)

Scope: the repo as it stands after K1 (inspection) and K2 (rule docs), reviewed
with the prompt-pack review lens. **This is an in-repo review, not an output of a
separate model** — no second model was invoked; the findings are evidence from
this codebase (file:line cited) so they can be checked.

Verdict: **CHANGES REQUIRED** (two High findings touch the product's core promise).

## Findings

| ID | Severity | Area | Problem | Why it matters | Concrete fix |
|---|---|---|---|---|---|
| A1 | **High** | Listing lifecycle | `create_listing` sets `status=ListingStatus.ACTIVE` immediately (`backend/app/api/v1/listings.py:49-53`); there is no check gate before a listing is public. | The promise is "know everything before you pay" and search is meant to rank *verified* homes. As built, any owner publishes instantly with 0/7 checks — the exact failure the product exists to prevent. (Pack S10 AC4 / S12 AC4.) | New listings start `IN_REVIEW`; go-live only when all required checks are `verified`/`not_applicable` (add a `POST /listings/{id}/go-live` gated on the check count). Add a test: ACTIVE-with-open-checks must be impossible. |
| A2 | **High** | Privacy | Public, unauthenticated `GET /listings/` and `/featured` return `ListingResponse`, which includes `seller_id` (`schemas/property_os.py:420-424`); the embedded brief also exposes `society_name` and `rera_id` (`:345-367`). | Hard rule #4: owner identity / exact location are never public. A stable `seller_id` lets anyone correlate a seller's whole portfolio; `society_name`+city is often the building. (Pack S03 AC2 exact-key-list.) | Add a dedicated public `ListingPublicItem` whitelist (drop `seller_id`, `society_name`; keep coarse `city`/`area`). Assert the exact key set in a test. |
| A3 | **High** | Audit integrity | `audit_logs` has no hash chain (`models/models.py:299-310`) — rows can be altered/deleted undetected. | The trust product's audit trail should be tamper-evident; "immutable" is claimed in the API description but not enforced. (Pack S00 AC3.) | Migration adding `prev_hash`,`hash`; `writeAudit()` computes `sha256(prev||canonical_row)`; `verifyAuditChain()` names the first broken row; REVOKE UPDATE/DELETE on Postgres. Test: tamper a row → verifier points at it. |
| A4 | Medium | Rate limiting | Limiter is per-process in-memory with a dict that never evicts (`core/middleware.py:8-9,29-39`); comment calls it "backed by Redis in production" but it is not. | Multi-instance deploys bypass limits; the dict grows unbounded (slow memory DoS); the comment is a false claim. | Wire the existing `REDIS_URL` client (or document in-memory as dev-only and evict stale IPs). Fix the comment. |
| A5 | Medium | Honesty/copy | `GET /health` reports `redis="not_configured"` (`admin.py:50`) while middleware claims Redis backing. | Copy must match code (honesty doctrine). | Align both: either configure Redis or label it dev-only in both places. |
| A6 | Medium | SEO / GTM | Public pages are a client-rendered, hash-routed SPA (`frontend/index.html`, `#root`); crawlers get no city/listing HTML. | S23 (city pages, sitemap, JSON-LD) is effectively Blocked; organic acquisition fails. | Smallest fix: pre-render the city/listing pages to static HTML at build (SSG), add `sitemap.xml`/`robots.txt` routes; or a server template for `/buy/:city`. |
| A7 | Medium | Test system | No eslint, no e2e (Playwright/Vitest) in `frontend/`; CI runs tsc+build+design-audit only (`.github/workflows/ci.yml`). | S00 AC1 ("lint, typecheck, unit, integration, e2e") is only partially met. | Add ESLint (flat config) + Vitest for pure logic; add Playwright for one happy path per critical journey. CI runs them. |
| A8 | Low | Escrow wording | `payments/escrow/*` models a `hold` with integrity-gated release (`payments.py`), no real money movement. | Correct (Teyrano never holds funds) — but ensure no UI/toast implies funds moved. | Keep display-only; verify `design_audit.py` still blocks "deposit paid" phrasing. |

## Top 5 changes before the next slice

1. **A1** — gate go-live on verified checks (core promise).
2. **A2** — public listing whitelist (privacy hard rule).
3. **A3** — tamper-evident audit chain (trust).
4. **A4/A5** — honest, multi-instance-safe rate limiting + matching copy.
5. **A6** — a real indexable path for at least city pages (GTM).

## Acceptance-criteria check (S00)

- AC1 lint/typecheck/unit/integration/e2e — **Met** (2026-10-31): eslint, tsc,
  Vitest, pytest, Playwright. See the A7 entry for the e2e scope.
- AC2 secret scan / `.env.example` lists vars — **Met** (2026-10-31): every
  `core/config.py` setting is now documented, including the nine that were missing.
- AC3 tamper-evident audit — **Met** (A3).
- AC4 404 / friendly error — **Met**: structured `not_found` and `internal_error`
  envelopes for the API.
- AC5 docs exist — **Met** (K2: AGENTS, ARCHITECTURE, DESIGN, AUTHZ, DECISIONS,
  BACKLOG, CHANGELOG).

## Questions for the owner

1. Should new listings be `IN_REVIEW` by default (A1), even before the review
   queue UX exists — i.e. accept that publishing needs an ops step now?
2. Is `society_name`/`rera_id` acceptable in public search, or must the public
   brief be city/area only (A2)?
3. Prefer static SSG for city pages, or keep SPA and accept S23 stays blocked (A6)?
4. Add eslint+Playwright now (slower CI) or after the first real slice (A7)?
5. Wire Redis now, or mark the limiter dev-only and defer (A4/A5)?

## Status after the guardrails slice (2026-10-31)

The three High findings were fixed together, with tests, on the same day:

- **A1 fixed** — listings are created as `draft`. `POST /listings/{id}/go-live`,
  `PUT /listings/{id}` and `PUT /listings/{id}/status` all return **409** for a
  home with no verification evidence (`property.is_verified` or
  `verification_level >= document_uploaded`); admins may override, and the
  override is audited. → answers Q1: draft is the default, not `in_review`.
- **A2 fixed, more strictly than filed** — public payloads are whitelisted DTOs:
  search drops `seller_id`; detail serialises `PublicSellerBrief` (id + name) and
  `ListingPropertyBrief` (no `owner_id`, exact address, postal code, `geo_lat/lng`,
  `society_name`). The pre-fix detail endpoint was returning seller **email,
  phone and `is_admin`** plus the full property record. `rera_id` stays public as
  a public permit number. → answers Q2: `society_name` removed, `rera_id` kept.
- **A3 fixed** — `audit_logs` carries `prev_hash`/`hash` (migration
  `013_audit_chain`), rows are append-only through the ORM and
  `REVOKE UPDATE, DELETE` on Postgres, and `GET /admin/audit/verify` reports the
  first broken row. Pre-existing rows stay `unchained` rather than being
  retroactively hashed.
- **AC2 met** — `backend/.env.example` now documents every `core/config.py`
  setting, including the nine keys that were missing.
- **AC4 met** — unknown routes answer `{"error": {"code": "not_found", …}}` and
  unhandled exceptions are logged and returned as `internal_error` (no traceback
  in the body).
- Tests: `backend/tests/test_guardrails_public_audit_publish.py`.

Partly open: **A6** (crawl surface fixed, indexable city pages still not — see below).
Q3–Q4 are unanswered.

### A4/A5 — fixed the same day (documented, not hidden)

The limiter stays in-process, and now says so everywhere instead of claiming a
Redis backing it does not have:

- The false comment (`# ... backed by Redis in production`) is gone; the module
  docstring states that N workers/replicas each enforce their own budget and a
  restart forgets the window.
- `consume()` sweeps expired keys once the table passes 4 096 entries, so a
  stream of unique IPs can no longer grow memory without bound.
- Production logs the limitation **once** at the first request
  (`note_production_limitation`).
- `/health` already reported `redis="not_configured"`; `docs/ARCHITECTURE.md` and
  `docs/DEPLOYMENT.md` now match it (they previously claimed Redis for rate
  windows).
- Tests: `backend/tests/test_rate_limiter.py` (budget, window reset, sweep,
  one-time warning, 429).

→ answers Q5: neither wire nor defer silently — the limit is honest and
bounded, and a shared store remains a named prerequisite for horizontal
scaling.

### A7 — fixed: lint, unit and e2e

- **ESLint 9 (flat config)** over `src/` and `e2e/`: `npm run lint`. 20 real errors
  were found on the first run — all unused imports/vars (lucide icons, a
  destructured `selectedCurrency`, two unused mock parameters). All fixed; the gate
  is now **0 errors**, with 112 warnings kept visible (mostly `no-explicit-any` at
  the API boundary and `react-hooks/exhaustive-deps`).
- **Vitest 3 + jsdom**: `npm run test`. First run: 4 tests over the two decisions
  made at module load — the API base resolves against the page (no baked-in host) and
  the mock flag is off unless it is exactly `"true"`. S21 took it to 10 by adding the
  privacy client contract (bearer attached, `acknowledge` sent verbatim, an empty
  reason omitted, a refused call never softened by the mock layer, an expired download
  produces no object URL).
- **Playwright 1.x**: `npm run e2e`, journeys against the **built bundle**
  (`webServer` builds and previews it): the sign-in gate renders real labelled
  inputs with no demo banner; a sign-in whose API call is **aborted** shows the
  error, keeps the user on the gate and stores no token; the public page renders
  its promise with no placeholder copy; plus the four crawl assertions under A6.
  S21 added 8 more over the console Privacy tab, so the suite is **15**.
  `tsconfig` now typechecks `e2e/` too.
- CI runs `npm run lint`, `npm run test`, `npm run build`, then
  `npx playwright install --with-deps chromium` + `npm run e2e`.
- **AC1 is now met in form** (lint · typecheck · unit · integration · e2e). Scope
  note, so this is not overread: the browser journeys cover the sign-in gate, the
  public page and the console Privacy tab — not each console view; backend
  integration lives in pytest.
- Dependency note: `npm audit --omit=dev` reports **0** vulnerabilities in shipped
  dependencies. The advisories that remain (incl. critical in `tinypool` via
  vitest) are dev-only and need a vite/vitest major bump to clear.

### A6 — crawl surface fixed; indexable city pages are not

Fixed 2026-10-31. What a crawler can now read without running any script:

- **`robots.txt` and `sitemap.xml` are generated at build** by a Vite plugin
  (`seoAssets` in `vite.config.ts`) from the pages that actually ship, so neither
  can rot: a deleted page cannot keep its entry and a new one cannot be forgotten.
  The console (`/app.html`) and the API (`/api/`) are disallowed. `lastmod` is
  deliberately absent — git does not preserve per-file mtimes, so any value would
  be the build time, which trains crawlers to ignore it.
- **Every public page has a real head**: description, canonical, `og:*`, a
  `twitter:card` and a static Organization + WebSite JSON-LD block. The previous
  JSON-LD was injected at runtime and carried a `logo` URL that 404s, two social
  profiles nobody verified, and a `SearchAction` pointing at `/search` — a path the
  site does not serve. It now claims only what is true.
- **The console is `noindex`** (a `Disallow` only stops the crawl, not the index),
  and there is a real `404.html` that is `noindex` too.
- **No more soft 404s**: `_redirects` answered `/*` with `/index.html 200`, so every
  mistyped path returned a second copy of the homepage. It now returns a 404, and
  `appType: 'mpa'` stops Vite's dev/preview server doing the same thing. This is
  safe because in-page routing is `#/hash` and never reaches the server.
- **Gated**: `frontend/scripts/seo_audit.py` (runs in CI) fails a page with no
  description, no canonical, a duplicate description, a canonical that disagrees
  with the file's own path, or a `200` catch-all. Warnings it keeps visible rather
  than failing: no `og:image` (the repo ships no share image) and thin static body.
  Four Playwright assertions check the same contract in the built bundle.

**Still open, and not fixable with meta tags:** `index.html` and `labs.html`
serve **49 words** of static body — the catalogue, city pages and listing pages are
built by script from a `#/buy/:city` hash route, so they are not separately
indexable, and the audit reports exactly that on every run. The fix is
pre-rendering real inventory to static HTML (SSG, with a backend job feeding it),
which belongs to S23 proper and needs live listings to be more than a design
preview. Writing fifty city pages by hand would be worse than the gap.
