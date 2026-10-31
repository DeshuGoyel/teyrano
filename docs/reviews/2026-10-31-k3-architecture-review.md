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

- AC1 lint/typecheck/unit/integration/e2e — **Partial** (no lint, no e2e).
- AC2 secret scan / `.env.example` lists vars — **Partial** (`.env.example`
  omits `POSTGRES_*`, `REDIS_HOST/PORT`, `LOCAL_STORAGE_DIR`, `S3_REGION`,
  `OLLAMA_BASE_URL`, `BOOTSTRAP_ADMIN_EMAILS`, `MAX_UPLOAD_SIZE_BYTES`,
  `PASSWORD_RESET_EXPIRE_MINUTES`, `RAZORPAY_WEBHOOK_SECRET`).
- AC3 tamper-evident audit — **Not met** (A3).
- AC4 404 / friendly error — **Not met** for the API (only the SPA has a
  not-found page; no global 500 handler that logs and returns a clean shape).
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
