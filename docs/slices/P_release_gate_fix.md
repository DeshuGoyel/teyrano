# Release gate repair — 2026-11-17

Base: `slice/P-prod-release-safety` at `da9c265`.

## Scope and plan

1. Repair the deployment workflow expression errors without deploying.
2. Make existing map browser journeys independent of CDN availability, and align
   the calculator fixture with the explicit sale/rental contract.
3. Repair panel heading hierarchy so the existing design guard passes.
4. Run the backend and frontend release checks and a local browser-to-API smoke check.

No routes, tables, migrations, pricing rules, payment flows, or listing data change.
Production credentials and deployment approval remain external requirements.

## Changes

- `.github/workflows/deploy.yml`: GitHub Actions disallows `secrets` directly in
  a step's `if` expression. Bind the credential through job `env`, use the permitted
  context, and explicitly fail if it is absent rather than skip deployment and
  report a misleading success. Actionlint reproduces both errors in the original
  workflow and reports no errors in the repaired workflows.
- `frontend/e2e/helpers/leaflet.ts` and the map journeys: serve the exact Leaflet
  1.9.4 dependency bytes to the page's existing CDN requests. Real Leaflet runs,
  including the map page's SRI checks; tile failures and retries remain tested.
  The modal layering journey now asserts map controls are present instead of
  skipping when the CDN is unreachable. Production asset URLs are unchanged.
- `buyer-cost-estimator.spec.ts`: explicitly identify its fixture as a sale.
  Unknown transaction types correctly omit purchase estimates in the application.
- `AgentLicenseReviewPanel.tsx` and `ListingPhotoPicker.tsx`: use section-level
  h2 headings and h3 child headings without changing appearance or actions.

## Verification

- Backend default mode: 478 passed.
- Backend buyer-only mode (`LABS_MODULES=''`): 417 passed, 61 labs cases
  intentionally skipped.
- Frontend: 147 unit tests passed; lint and TypeScript/Vite build passed.
- Full browser suite: 189 passed, 3 conditional inventory cases skipped because
  this local database has no ACTIVE listings. The map layering case runs and passes.
- Design audit: 0 findings. SEO audit: 0 warnings, 0 failures.
- Actionlint: clean. CI hygiene commands: clean. `git diff --check`: clean.
- Alembic: one head (`021_google_oauth`); all migrations applied to a fresh local
  SQLite database. Inventory dump: 0 ACTIVE listings, no fabricated market pages.
- OpenAPI regenerated: both committed copies already match; no contract change.
- Unstubbed local browser smoke: catalogue request returns HTTP 200 with
  `demo:false`, `total:0`, and `results:[]`; the empty state is visible, no listing
  cards appear, and there are no JavaScript page errors. `/api/v1/health` reports
  a connected database and local storage in development mode.

The local checks do not establish production coverage, real inventory, valid cloud
credentials, or a successful hosted deployment. No push, merge, or deploy was run.
