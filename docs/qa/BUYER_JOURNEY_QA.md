# Teyrano buyer journey QA

## Result

The combined B1–B5 buyer journey passed the final local checks after focused fixes. This is evidence for the tested local behavior—not a claim of perfection, global live inventory, or production integration readiness.

## Dependency migration validation history (15 Nov 2026)

The initial dependency migration validation passed on Node **20.19.0**. `frontend/package.json` and `frontend/package-lock.json` used Vite **7.3.8** and Vitest **4.1.12**; the lockfile resolved `@vitejs/plugin-react` to **4.7.0** (the manifest range remained `^4.2.1`). A clean install, frontend unit tests (**117 passed**), lint, production build, design audit (**0 findings**), SEO audit (**0 warnings, 0 failures**), built-output checks, and full Playwright E2E (**174 passed / 3 skipped**) all passed. That install emitted a non-blocking `@axe-core/playwright` engine warning requiring Node **>=22.12.0**. Seven moderate npm advisories remained in TypeScript-ESLint/minimatch; no forced override or prerelease was applied. The dependency migration itself changed no source or test code.

### Latest dependency follow-up (15 Nov 2026)

`frontend/package.json` and `frontend/package-lock.json` now pin both `@axe-core/playwright` and `axe-core` to **4.13.0**, removing the earlier Node **>=22.12.0** engine warning on the repository’s Node **20.19.0** CI runtime. Under Node 20.19.0, a clean install with `--engine-strict`, lint, all **117** frontend unit tests, production build, production dependency audit, full Playwright E2E (**174 passed / 3 skipped**, with axe tests active), design audit (**0 findings**), and SEO audit (**0 warnings, 0 failures**) all passed. The full audit still reports **seven moderate TypeScript-ESLint/minimatch advisories**; these remain unresolved, so not all advisories are fixed.

The backend results on record are **421 passed** with Labs enabled; with Labs disabled, **359 passed / 61 intentionally skipped**. These and the dated earlier counts below remain recorded results, not replacements for the frontend migration validation above.

Buyer country/area filters use **250 GeoNames options**, and city suggestions use **33,111 deduplicated major cities across 244 country codes**, with **CC BY 4.0** attribution. These directory options do not imply that Teyrano has listings or service support in those places. Sample property imagery is used only in the clearly labelled sample preview, not the live catalogue.

The CI binary scan now permits only screenshots under `docs/slices/assets/` that are explicitly referenced by D1 or D2; there are no unreferenced tracked binaries. A public check still returned **NXDOMAIN** for `teyrano.com`, so these local changes are not live.

Work stayed on `slice/P-prod-release-safety`. Existing changes were preserved and remain uncommitted. Nothing was pushed or deployed. No backend schema, production data, or security guard was changed.

## Focused release-safety follow-up

- Frontend unit tests: **109 passed**. Focused Chromium buyer-catalogue and SEO tests: **26 passed**. Backend rate-limit/CORS tests: **7 passed**.
- Frontend lint and production build passed. The design audit reported **0 findings**. The SEO audit reported **0 failures and 4 warnings**.
- HTTP 429 now has its own accessible message and manual retry state. A valid `Retry-After` is honored if supplied; no automatic retries or limit-policy changes were added. CORS exposes that response header to the browser. The current API does not itself send `Retry-After`.
- The four missing share-image warnings noted above were resolved in the follow-up below. The card uses the existing Teyrano logo mark and brand colors, not property photos, listing mockups, or inventory claims.

### Share-card SEO follow-up (14 Nov 2026)

- Created `frontend/public/share/teyrano-social-card.png`: a valid 1200×630 PNG, 102,482 bytes. The production build copied it to `frontend/dist/share/teyrano-social-card.png`.
- Added the same absolute `og:image` URL, PNG type, 1200×630 dimensions, alt text, and `twitter:card=summary_large_image` to the homepage, Founding 50, Labs, and Catalogue Map. Existing page-specific titles and descriptions were retained.
- `npm run build`: **passed** (TypeScript check and Vite production build). `python3 scripts/seo_audit.py`: **0 warnings, 0 failures**; `HEAD, CANONICAL, SHARE CARD - clean (7 page(s))`.
- `npm run lint`: **passed**. `npx playwright test e2e/seo.spec.ts --project=chromium`: **6 passed**; the added built-output regression confirmed all four page tags and that the image is served as `image/png` with valid PNG signature and 1200×630 dimensions. `git diff --check`: **passed**.
- The preview logged non-blocking `ECONNREFUSED` proxy messages for API requests because the backend was not running. All six SEO tests passed; this run did not validate API integration.

## Integrated B1–B5 baseline results (before this focused follow-up)

| Check | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Full backend pytest suite | 419 | 0 | 0 |
| Frontend Vitest suite | 106 | 0 | 0 |
| Full built-app Playwright suite, Chromium | 153 | 0 | 3 |
| Supplemental local API/browser checks | 17 | 0 | 0 |
| Complementary sample-inventory prerender run | 3 | 0 | 2 |

These runs overlap; do not add them into a unique-test total. The normal browser build had no inventory snapshot, so three inventory-dependent prerender checks skipped. A separate, explicitly sample-labelled build exercised those three successfully. Its two mutually exclusive skips had already run in the normal suite.

Lint and production build passed. The design audit reported **0 findings**; SEO audit reported **0 failures and 4 warnings**. `git diff --check` passed. Alembic had one head, `020_escrow_milestones`, and all migrations applied to a fresh temporary SQLite database. Backend tests emitted two deprecation warnings.

Axe reported **zero violations of any severity** across six real-local-API screens: catalogue, detail, shortlist, comparison, estimator, and map. Permanent regressions also check unavailable/failed detail accessibility.

## Defects found and fixed

- **Malformed detail URLs crashed React.** Guarded percent-decoding now reaches the existing unavailable-listing state, with navigation still usable.
- **The interactive map library was blocked.** Both pinned Leaflet integrity hashes were incorrect. Corrected them against the [official Leaflet 1.9 guide](https://leafletjs.com/examples-v1/quick-start/) and independently hashed downloaded assets. Actual city markers, a popup, and a public map tile subsequently loaded in the supplemental browser check.
- **Map state could contradict its data.** The sample badge now follows each refreshed snapshot, including sample → non-demo → sample transitions. Sample mode states the 45-second refresh check. An initial feed failure no longer leaves the city list saying “Loading.”
- **Tiny positive interest rates produced infinity or materially incorrect payments.** A numerically stable amortization formula now handles these rates; added unit regressions include subnormal values.
- **Desktop search inputs overlapped.** Scoped border-box sizing keeps padding and borders inside live buyer controls.
- **Accessibility gaps escaped the earlier checks.** Save/remove text now matches accessible names; repeated planning regions have unique names; the map has a main landmark; unavailable/loading/failed details retain a page heading. Existing ranking accessibility coverage was strengthened rather than relaxed.

Regression coverage is in `frontend/e2e/buyer-live-catalogue.spec.ts`, `frontend/e2e/market-map.spec.ts`, and `frontend/src/browse/costEstimator.test.ts`. The focused follow-up adds Retry-After parser tests in `frontend/src/browse/publicCatalogue.test.ts` and a cross-origin header-exposure check in `backend/tests/test_rate_limiting.py`.

## What was actually exercised

**Interactive desktop browser operation:** title/city/country search, bedroom filtering, check-result sorting, pagination, detail pricing and filed checks, saving and reload persistence, mixed-currency comparison, keyboard ranking, private draft save/reload/clear, estimator prefill and entered-currency changes, clearing estimator assumptions by reload, map zoom and city/country navigation, empty search and recovery, and unavailable-service retry. QA-created saved homes and the manual private draft were removed afterward.

**Real local integration:** a migrated, isolated database held 16 clearly labelled sample listings. The extra checks used the real local API, with deliberate browser fault injection for outages and blocked storage. Temporary database changes tested stale entries and currency changes and were restored. Chromium emulation covered 360px catalogue, detail, shortlist, comparison, estimator, and map; the comparison panel also scrolled by keyboard.

Observed privacy/trust behavior:

- API-backed browse did not substitute sample preview homes on empty/error responses; sample data stayed labelled.
- Map wording distinguished a 45-second catalogue refresh from real-time availability and used approximate city centres. Uncurated cities stayed linked but unpinned.
- Estimator assumptions generated no API calls, storage writes, or added URL values in the observed flow. Only public listing price/currency were prefilled in the app fragment. Results used one entered currency without FX conversion.
- Ranking and drafts persisted locally. Request monitoring saw no POST/write request and no draft amount/note transmission. Currency-changed drafts kept their old currency with a warning; missing active listings said availability was unknown, not that they were sold.

## Failures and limits that must not be hidden

The first supplemental run had **13 passed / 4 failed**: three product defects plus one temporary harness setup mistake. A later run had **15 passed / 2 failed** after combined QA traffic hit the unchanged **100 requests/minute** local guard. The UI failed closed without fallback homes. After the window cleared, the final supplemental run passed **17/17**, with no harness retries configured. The buyer catalogue now identifies HTTP 429 separately and offers a manual retry; it disables retry only for a valid server-supplied `Retry-After` and never retries automatically. The current API does not send that header, so no client cooldown is invented. Production load and proxy/IP handling remain untested.

No production deployment, authoritative live inventory, production Postgres/RLS setup, physical phone, Safari/Firefox, touch hardware, or human screen-reader session was tested. Blocked-storage checks simulated browser exceptions. The Leaflet/tile success was a one-time public-network smoke check, not a provider reliability or production-use approval.

Global legal/tax/financing rules and provider-backed verification were not established. A GBP sample listing had a USD reference estimate; the UI explicitly marked that mismatch as not converted. Live viewing, seller-submitted bids, escrow, and payments are not connected by this buyer slice. Private plans are unencrypted browser-local data, not a synced vault.

The earlier SEO audit's four missing-image warnings for `founding50.html`, `index.html`, `labs.html`, and `map.html` are resolved in the current source and build output. The shared card and metadata are local changes only; nothing has been pushed or deployed, so the public production site will not receive the asset until a later deployment. The supplemental real-API harness is temporary, not wired into normal CI. Populated production/non-demo inventory publishing remains a deployment check.

Local supporting evidence is under `/tmp/teyrano-buyer-qa/`: `final-gates.log`, `final-browser.log`, `final-integration.log`, `prerender-checks.log`, and `axe-results.json`. The temporary integration harness/config are there too; permanent defect regressions remain in the repository paths above.
