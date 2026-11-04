# Changelog

All notable changes to Teyrano, newest first. Format follows Keep a Changelog;
this project uses Conventional Commits.

## Unreleased

### Changed (R1b, labs modules ship ON by default — supersedes R1's empty default)
- The `LABS_MODULES` default flipped from empty to the full six (`youtube`,
  `knowledge`, `memory`, `tasks`, `reports`, `automations`), and `VITE_LABS_MODULES`
  unset now enables every console view. The shipped surface is the buyer/CRM core
  *plus* the labs modules; an operator opts out by setting the flag to a subset or an
  empty string (an unknown name still aborts the boot). Nothing was deleted — R1's
  gate is the mechanism; R1b only changes its default value.
- **Committed `openapi.json` is now the labs-on surface** (145 paths / 185 handlers;
  the fully opted-out surface is 122 paths), regenerated with `dump_openapi.py`.
- **CI** runs the backend suite with the default (labs-on, 341 passed) as the primary
  check and an explicit `LABS_MODULES=""` run (280 passed + 61 skipped) as the opt-out
  surface; the OpenAPI drift check regenerates labs-on to match the committed file.
- **Frontend** `src/lib/labs.ts` gained `resolveEnabledLabs(raw)` so the unset-means-on
  default is a pure, tested function; `labs.test.ts` covers it (unset → all on, `''` →
  opt out, unknown → throws). `e2e/labs-off.spec.ts` became `e2e/labs-on.spec.ts` (the
  gated views render their module, never the refusal) and `mobile-nav.spec.ts` now
  asserts the gated views are present. The opt-out refusal path moved to unit coverage,
  since a single e2e build ships one surface.

### Changed (R1, refocus — labs modules behind a flag, brand cleanup; nothing deleted)
- **`LABS_MODULES` (backend) / `VITE_LABS_MODULES` (frontend build)** now decide
  whether the six knowledge-workspace extras ship: `youtube`, `knowledge`
  (documents + chat + the telemetry dashboard), `memory`, `tasks`, `reports`,
  `automations`. Both default to **empty**, so the default deployment is the
  buyer/CRM platform: the labs routers are not registered (a gated route answers the
  same structured 404 the app already uses — `test_labs_gate.py` probes every module
  in *both* modes, no skip) and the console hides the ten gated views from every
  nav surface (drawer, sidebar, bottom bar — *absent, not dimmed*) and answers a
  direct hash link with “This module is not enabled” (`NotEnabledView`). No model,
  service, router or test was removed: enable a module and its routes come back
  unchanged (15 labs test modules carry a `need(<module>)` skipif; the labs-off run
  skips them instead of failing them). Accepted forms: comma list or JSON, an
  unknown name aborts the boot (and `LABS_MODULES` is `NoDecode`-annotated so the
  comma form survives pydantic-settings' JSON pre-parse instead of crashing it).
  The two frontend-only tokens `invest`/`capital` switch views built on core
  endpoints (fx, wallet) and the backend deliberately refuses them as module names.
- **Brand:** `PROJECT_NAME` is `"Teyrano"` and the “Autonomous AI Real Estate OS &
  Global CRM” subtitle is gone from the API description, seeds, docs and dev
  launcher; `GET /` answers `service: "Teyrano"` plus the live `labs_modules` set; the
  dev database is `teyrano_dev.db` and the session token key `teyrano_token`
  (migrate-on-read adopts a stored `nexus_token` once; logout clears both).
- **Webhook header:** `X-Teyrano-Secret`, with the legacy `X-Nexus-Secret` alias
  accepted only until **2027-02-01** — enforced by `DEPRECATED_HEADER_SUNSET` in the
  handler, not asserted by a docstring, and logged on every legacy use. The secret
  comparison is now constant-time (`hmac.compare_digest`); it was a plain `!=`.
  `N8N_WEBHOOK_SECRET` keeps its env var name (renaming a deployed secret is an
  ops migration, not a rename in this repo).
- **Seed accounts** moved to `@teyrano.example` — RFC-2606 reserved, so a seeded
  address can never route to a real mailbox (`.test`/`.local` are rejected by the
  email validator).
- **Committed `openapi.json` is now the labs-off surface**: 122 path entries / 152
  handlers, down from 145/185 with all six modules enabled — the doc matches what a
  default deployment answers. CI runs the backend suite **twice** (all-on and
  labs-off, pinned in `.github/workflows/ci.yml`), greps `dist/` for any retired
  `nexus` string except the deliberate migrate-on-read key, and the retired-name
  hygiene scan now matches that word case-insensitively and lets the brand survive
  only as the two live wire identifiers it filters by content (`nexus.secret` and
  `nexus_token`) — not as whole files exempted by path, so a bare brand back inside
  webhooks.py or the README still fails — while `docs/`/`CHANGELOG.md` stay
  path-exempt as dated history, with asserts that the shims are still real.
- **Counts, recounted from the code:** 53 tables; 61 backend test modules; backend
  suite all-on **341 passed** / labs-off **280 passed + 61 skipped** (280+61=341, so
  a test cannot vanish between modes); vitest 68 passed (9 new in `src/lib/labs.ts`
  coverage); e2e 14 new/rewritten journeys green at 360px (`e2e/labs-off.spec.ts`
  plus the rewritten `e2e/mobile-nav.spec.ts` — its expectations had silently
  encoded the labs-on nav); `design_audit.py` and `seo_audit.py`: 0 findings.
- **Honesty fixes found on the way:** the webhook shim's sunset date existed only in
  prose until this slice made it a 401; `test_privacy_export_delete` had implicitly
  required the `memory` module (it now branches on the flag and asserts an honest
  empty export section when off); the e2e hash probes needed a
  `?probe=` cache-buster because a hash-only `goto` is a same-document navigation,
  so the initial tab never re-read.
- **Slice record:** `docs/slices/R1.md`; launch config in `README.md`
  (“Labs modules — shipped in the code, off by default”); rationale in
  `docs/DECISIONS.md` (2026-11-04); backlog row R1 in `docs/BACKLOG.md`.

### Added (S04, the public market map — backend feed)
- **`GET /markets/map`** answers a world map of *markets*, not homes, straight from the
  ledger. It reads the same aggregation the prerendered city pages do, because
  `collect_inventory()` moved out of `dump_inventory.py` into
  `app/services/inventory.py` and both `dump_inventory.py` (a thin CLI now, re-exporting
  `collect_inventory`/`slugify` so its 9 tests still import them) and the new route import
  that one function — a pin and a page can no longer report different counts for a market.
  Each market is placed at a **curated approximate city center** from
  `app/services/market_centroids.py` (public geography, hand-keyed like `country_packs`,
  never geocoded and never guessed): a market the ledger has homes in but that has no
  curated center is returned in an `unplaced` list rather than given an invented pin.
  **Zero ACTIVE listings yields zero markers**, exactly like the prerender path.
  The basemap is a config, not a secret: `MAP_TILES_URL`/`MAP_ATTRIBUTION` default to
  OpenStreetMap raster tiles (free, no key, attribution required) and an operator can
  repoint them at a keyed provider without a code change, so nothing that needs a billable
  API key is baked into the repo or the CI build.
  **Private by construction.** The response is a typed schema (`MarketMapResponse`) built
  field-by-field, so the raw aggregation's `listings`, `address_line1`, `geo_lat/geo_lng`,
  `society_name`, `owner_id` and `seller_id` never reach it — the same whitelist the public
  DTOs and the inventory snapshot already hold. 6 new tests (`test_markets_map.py`) assert
  the empty ledger, a known market placed at its centroid (not the home's geo), an
  uncurated market as `unplaced`, no private field on the wire, the demo flag, and centroid
  sanity; the route is registered in the auth-policy `PUBLIC_ALLOWLIST`. Backend suite
  green on this tree: **290 passed** (284 + 6), single Alembic head `017` unchanged (no
  schema move), `openapi.json` regenerated to **145 paths** (+1).
  **What this does not include yet:** the public Leaflet page that renders this feed is the
  next slice; and the honest empty case still stands — no database holds an ACTIVE listing,
  so today the map would draw nothing at all.

### Added (S04, the public market map — the page)
- **`frontend/public/map.html`** renders that feed as a real-time world map: it polls
  `GET /markets/map` every 45s and stamps every screen with "data as of …" from the
  snapshot, so it never looks fresher than it is. Markers are Leaflet `circleMarker`s placed
  at the curated city centres the API returns; the basemap and attribution come from the
  response (`tiles_url`/`attribution`), so the page ships no key and an operator can repoint
  the tiles without a rebuild. It sits in `public/`, so the build copies it verbatim to
  `dist/`, the `seoAssets` plugin lists it in `sitemap.xml` automatically, and its head
  (single title, unique description, canonical `…/map.html`, OG + twitter tags, an honest
  250-word static body a crawler reads with no JavaScript) passes `seo_audit.py`.
  **Honest in every state:** empty ledger ⇒ "No market has live inventory" and zero markers;
  a market with no curated centre ⇒ listed under "not mapped", never a guessed pin; sample
  inventory ⇒ a "Sample inventory — this is not live data" label; an unreachable feed ⇒
  "the live feed is not reachable", not a fabricated map. Leaflet is pinned with SRI +
  `crossorigin`, and every assertion on the map reads the DOM filled before the map is
  touched, so the page works and its tests pass even if the CDN is blocked.
- This is **distinct from the `#/map` preview in `index.html`**, which stays the clearly
  labelled example world map (its own copy already says the inventory "is not" real). A
  "Live market map" nav link points at the new page. The nav change is one double-quoted
  anchor inside an existing template literal, and `design_audit.py` still runs `node --check`
  over `index.html` and passes.
- 5 Playwright journeys (`frontend/e2e/market-map.spec.ts`) stub the one route and lock those
  four states. Gates green on this tree: `npm run lint` (0 errors), `npm run test` (21
  passed), `npm run build` (map.html in `dist/` and `sitemap.xml`), `npm run e2e` (35 passed,
  3 inventory-dependent skips), `design_audit.py` and `seo_audit.py` both 0 failures.

### Verified (the intake path ran end-to-end on a running server)
- **An owner file went through `POST /imports/` on a live process**, not inside a test
  harness. `backend/scripts/intake_dry_run.py` starts nothing itself: you boot it a
  server (this run `uvicorn app.main:app` on `127.0.0.1:8123`) whose database was created
  by `alembic upgrade head` from empty — which is also how revision `017` got exercised
  on a fresh SQLite file, something `create_all()` never tests — and it registers
  throwaway owner, stranger and reviewer accounts over HTTP. Against
  `tests/data/firecrawl_sample.json`, the import CLI's own `to_foyer()` output so every
  key name is the tool's, the route answered **201** with *4 received → 2 imported, 2
  needs_fields, 0 refused*. Each stored home read back `self_declared` with
  `is_verified: false` and its listing as `draft` with `view_count: 0`, and **both were
  404 to an anonymous caller** while their owner got 200. A second account got 403 on
  `GET /imports/pending-review` and 404 on the batch id. The bootstrapped reviewer got
  the pile with `source_domain=harbourrealty.ae`, `consent_basis=site_owner` and an
  `assertion_note` that names its own missing check, and the body carried no
  `address_line1`, `owner_id` or `report` key — nor any of the four street addresses the
  file states, which is checked by value, not by vocabulary, because a legitimate warning
  sentence there contains the word "address". Re-pushing the same file returned **200
  with `duplicate: true`** and the original batch id; a portal-sourced variant was refused
  **422 `portal_source_blocked`**; a consent-less variant **422 `consent_basis_missing`**;
  the account's list still held 1 batch, so neither refusal wrote anything. Re-running
  `dump_inventory.py` against that same database printed *0 ACTIVE listings, 0 city
  page(s)* — intake published nothing. The run recorded here is the definitive one: a
  database created minutes earlier by `alembic upgrade head`, **59 checks, 0 failures**,
  exit 0, `queue_length=2` on a pile that was not truncated (the script now refuses to
  claim coverage off a truncated page, because on a staging database the pile is
  everybody's drafts). Two things the script found by failing first are now written into
  its own docstring:
  `BOOTSTRAP_ADMIN_EMAILS` is decoded as JSON by pydantic-settings *before*
  `config.py`'s comma-tolerant validator runs, so a bare email aborts the boot; and
  `.test`/`.invalid` addresses are rejected by the register endpoint's own email
  validation, so a dry run cannot invent a reserved domain.
  **What this does not change: no real pilot owner file has been ingested.** The content
  is synthetic — four authored payloads, a domain that is not a business data source, and
  a consent assertion the script announces on its first line. The remaining gap is
  business, not technical: an actual agent site's export pushed by an account that owns it.
  Backend suite unchanged and green on this tree: **284 passed** (no app code moved —
  this is a script plus docs). `openapi.json`, the frontend and the inventory feed are
  untouched by it.

### Added (S12, the reviewer's read of an import)
- **A reviewer can ask where an imported home came from** (S12, the read half of S25):
  S25 stored the assertion and never connected it to the homes it authorised, so the only
  record of "this house arrived in that file" sat inside `listing_imports.report` JSON,
  under `items[].property_id` — not something a queue can query. `properties.listing_import_id`
  (migration `017_import_provenance_link`, nullable, indexed) puts the pointer on the row,
  and intake stamps it in the same transaction that creates the draft pair. NULL is a
  real answer, not a gap to fill: a home somebody typed by hand has no assertion behind
  it, and the pile leaves it out rather than showing a reviewer a blank claim they could
  "confirm". `GET /imports/pending-review` is tier-4 platform-admin only (401 anonymous,
  403 for an ordinary account — a statement about the caller, not about anybody's file)
  and lists the imported homes nobody has published with the provenance a decision cannot
  be made without — source URL, registrable domain, source type, tool, `consent_basis`,
  the asserting account and instant, the file's own `source_agent_ref` kept as reference
  text — plus that home's `fields_not_stated`, `warnings` and the photo URLs intake
  declined to publish, since publishing them is the reviewer's call. It withholds the
  batch's `report` blob (it holds the file's other rows), `address_line1` and `owner_id`,
  each asserted absent on the response body. `assertion_note` ships inside every item,
  because a bare `consent_basis: "site_owner"` on a screen reads like a status and a
  skimming reviewer finishes the sentence as "somebody checked it": no ownership check has
  been run, the domain was never queried, and the word *verified* may not appear in that
  note — by test, as with intake. `queue_length` counts what is on the page and
  `truncated` says whether more exist, because a count that quietly meant "the first 50"
  is the kind of number this project has already had to retract. `GET /verifications/queue`
  carries the same provenance object per row (`null`, never `{}`, for a home that was not
  imported); it is built from `VerificationRecord` rows, so an untouched import is
  invisible there by design — which is exactly why the pile needed its own read rather
  than an edit. Nothing here raises a check or moves a home toward ACTIVE: the badges stay
  where they were filed and `POST /listings/{id}/go-live` stays the only route to a market
  page. Verified on this tree: backend suite 274 → **284** (10 in
  `backend/tests/test_import_review_surface.py`), `alembic upgrade head` applied with a
  single head at `017_import_provenance_link` and no schema drift, `openapi.json`
  regenerated (**143 → 144** paths: one new operation, `GET /imports/pending-review`, plus
  three new schema objects and a typed response model on `GET /verifications/queue`, which
  had been returning an untyped dict), `dump_inventory.py` unchanged at *0 ACTIVE listings,
  0 city page(s)* and the build still prerendering 0 pages (nothing here publishes
  anything), frontend gates unchanged (lint 0 errors / 121 warnings, vitest 21, build,
  e2e 30 passed / 3 skipped, `design_audit.py` 0 findings, `seo_audit.py` 0 failures /
  5 warnings). Not done: the pile is a
  **read, not a workflow** — no assignee, no decision row, no SLA, no `review_tasks`
  two-person rule for title exceptions, and the console still has no reviewer UI, so
  intake and review remain CLI/API surfaces.

### Added
- **A place for the import claim to be recorded** (S25, the intake half): the bundle's
  own CLI (`teyrano_firecrawl_import.py`) has long ended with "They import into Teyrano
  Pro as drafts with 0/7 checks", and there was no endpoint behind the sentence -
  `services/ingestion.py` is *document* ingestion (PDF/DOCX → chunks → embeddings) and
  has never touched a listing. `POST /imports/` now takes the file the **owner pushes**
  - `tests/data/firecrawl_sample.json` is that CLI's own `to_foyer()` output run over
  four raw payloads, not a hand-invented shape, and a test asserts the key names still
  match - and stores who asserted the right to import it, against which domain, when,
  and what the file contained (`listing_imports`, migration `016_listing_import_intake`,
  `UNIQUE (owner_id, payload_sha256)` so an identical re-post returns the original batch
  with `duplicate: true` and 200 instead of duplicating a portfolio). **Push only, on
  purpose**: the server never requests `source_url`, so there is no SSRF surface to
  guard and no Firecrawl key; a fetch mode needs DNS/TXT ownership proof and is a
  separate slice. `services/import_guard.py` is the single authority - a client-side
  blocklist is a courtesy - with a 32-domain portal list (superset of the CLI's 21,
  matched on the registrable domain *and* its subdomains, so `maps.bayut.com` cannot
  pass an equality check) that refuses the **whole batch before any row is written**;
  five accepted consent bases and no default; `MAX_IMPORT_ITEMS = 200` as 413, the rest
  as 422 with `detail` as `{code, reason}` so a policy refusal is distinguishable from
  a malformed request without parsing prose. Consent is an **assertion**:
  `consent_asserted_by` is the bearer token's account, the file's `agent_id` is kept
  verbatim as `source_agent_ref` and can never attribute a row, and the reply states
  "self-attested … No ownership check has been run" - the word *verified* is kept away
  from consent by test. Nothing unstated is invented: the CLI writes `bedrooms or 0`, so
  a 0 is stored as NULL and reported as "not stated rather than as a studio";
  `price_per_sqft` stays NULL because no file says whether an area is carpet or
  built-up; an unmappable `purpose` ("commercial") or `type` ("loft", "house") is a
  named gap, never coerced to `OTHER`; `currency` is required per item and never taken
  from a batch default. Each item's verdict - `draft_created`, `needs_fields`, `refused`
  - and the things that must not be published (source pages, third-party photo URLs)
  go into an owner-only report; no `PropertyMedia` row is created, because the
  gallery is a public surface. Every home lands `DRAFT` + `SELF_DECLARED`
  with zero badges and `listing_health_score = 0`, `checks_done: 7` in a file is refused
  out loud rather than laundered, and `POST /listings/{id}/go-live` stays the only path
  to ACTIVE - `collect_inventory()` after an import still returns 0 city pages (one test
  even promotes an imported home to ACTIVE with a city and re-reads the feed: the home
  may appear, its street address may not), and `dump_inventory.py` on this tree prints
  *0 ACTIVE listings, 0 city page(s)*.
  Verified on this tree: backend suite 240 → **268** (28 in
  `backend/tests/test_imports_consent.py`), `alembic upgrade head` applied and
  `alembic heads` is the single `016_listing_import_intake`, `test_migrations_match_models`
  still sees no schema drift, `openapi.json` regenerated (141 → 143 paths, three new
  operations), frontend gates
  unchanged. Two over-exposures found while writing the tests, both pre-existing and
  on the read path — `GET /properties/{id}` serializing `address_line1` + `owner_id`
  to anonymous callers, and `GET /listings/{id}` not filtering on `status` — were
  pinned there by tests written to fail once fixed, and **are now fixed** in the entry
  "The public read surface was publishing what only owners and reviewers should see". Not done: **no real pilot owner file has been
  ingested** — the route has since been driven end-to-end against a running server with
  the CLI's own sample file (see "An owner file went through `POST /imports/` on a live
  process" above), but that content is synthetic and self-attested; the console has no upload
  view, domain-ownership proof is unbuilt. The reviewer queue (S12) now *does* surface
  `source_url` and the assertion — see "A reviewer can ask where an imported home came
  from" above.
- **Market pages a crawler can actually read** (S23, the prerender half, commit
  `3ddbb2b`): `/#/buy/dubai` was one URL to a bot - the file behind it was the
  homepage, 49 static words, whichever city you asked for. Now
  `backend/dump_inventory.py` reads ACTIVE listings joined to their property plus
  `verification_records` from the same `DATABASE_URL` the API serves, applies the
  public DTO whitelist (no address, geo, postal code, society name, owner or seller
  id) and writes `frontend/prerender/inventory.json` - a gitignored *build input*,
  because a committed snapshot publishes whichever dev database was on the laptop as
  a market report. The `prerenderInventory` Vite plugin writes
  `dist/buy/index.html`, `dist/buy/<slug>/index.html` and `dist/homes/<id>.html` from
  that snapshot and adds only those URLs to the sitemap. A badge has three states,
  not two: `BadgeAuditUpdate` takes `passed` as a required boolean next to a required
  `registry_source`, so a check that was run and came back negative is a filed fact -
  it prints "Recorded - did not pass" with its source, reference and date, never as
  "Not checked yet", and it counts toward coverage while never counting toward
  evidence. Prices stay in the currency the seller set, never converted or averaged;
  the checks are labelled "Registry check N", because nothing in the schema pins a
  meaning to a number. `INVENTORY_IS_DEMO=1` stamps every page `noindex` with a
  visible "Sample inventory" notice and keeps them out of the sitemap. No migration -
  the feed is read-only, `alembic heads` is still the single `015_ai_chat_provenance`.
  Verified on this tree: backend suite 231 → **240** (9 in
  `backend/tests/test_dump_inventory.py`, `test_a_failed_check_keeps_its_source_visible`
  pinning the filed-but-failed case in the snapshot and the vitest file pinning the
  copy that snapshot must produce), vitest 10 → **21** (11 in
  `prerender-pages.test.mjs`), e2e 28 → **33** journeys - 30 passed / 3 skipped,
  because `e2e/prerender.spec.ts` derives every expectation from the snapshot the
  build read, so an empty inventory skips rather than being papered over; a 2-market
  sample snapshot generates 6 pages, every one `noindex`. eslint 0 errors (121
  warnings unchanged), `design_audit.py` 0 findings, `seo_audit.py` 0 failures / 5
  warnings. Not done, and not fixable by writing meta tags: `nexus_dev.db` holds **0**
  ACTIVE listings, so a real build publishes zero market pages (correct output for an
  empty catalogue - filling it is S25 plus the pilot); there is still no `og:image`
  asset; and `index.html` / `labs.html` are still script-rendered at 49 static words.
- **Assistant provenance, stored and shown** (follow-up to S16, branch
  `slice/s22-ai-chat-provenance` - the number is build order, not the `S22` row of
  `docs/BACKLOG.md`): `/ai/chat` answers from a
  keyword-matched template, and until now nothing recorded that. The reply opened with
  *"Maine aapki query '…' ke hisaab se N active listings match ki hain"* while the
  matcher filtered on nothing at all - it takes the healthiest `ACTIVE` rows of the
  catalogue - and the console header sold the surface as an "AI Real Estate Advisor"
  answering "from active listings and your stored preferences" it never reads. Now:
  `ai_conversation_messages.ai_generated` (migration `015_ai_chat_provenance`, nullable
  because a row from before tracking is *unknown*, not false), `AIAgentResponse` reports
  `ai_generated` / `generated_by: "template"` / `model_used` / `listings_filtered_by_query`
  and the `mode` it already passed but silently dropped, and `GET
  /ai/conversations/{id}/messages` returns the caller's own transcript *with* those flags,
  so the label survives a reload instead of living in one POST response. The four canned
  paragraphs say what actually ran ("no language model was called", "not filtered by your
  words"), an empty catalogue is reported as empty rather than as zero matches, and the
  legal paragraph now describes the gate `_require_publishable` really enforces (evidence
  above self-declared, admin override audited) instead of claiming a title-chain/30-year
  EC/RERA/dues pass nobody runs. The view labels every reply, restores its last
  conversation, and is entered as "Agent Console / Ask the assistant"; `design_audit.py`
  fails if the old wording returns or the label disappears.
  `backend/tests/test_ai_chat_provenance.py` (7 tests) and 5 Playwright journeys; backend
  suite 225 → **232**, e2e 16 → **21**. Turn order in a restored transcript is now
  deterministic - two rows flushed in one transaction shared a timestamp, which made the
  answer sort before its question.
- **Privacy self-service** (S21, was *Missing*): `GET/POST /privacy/exports`,
  `GET /privacy/exports/{id}`, `GET …/download`, `DELETE …/{id}`,
  `GET /privacy/deletion`, `POST /privacy/deletion`, `…/cancel`, `…/execute` and the
  operator queue `GET /privacy/deletion-requests`, backed by `ExportJob` +
  `DeletionRequest` (migration `014_privacy_lifecycle`) and `app/services/privacy.py`.
  The snapshot is assembled **server-side** from every table carrying the account's
  rows (chats, audit history and documents included, none of which the old
  in-page stub could reach), written to storage, and returns a receipt — never the
  contents inline. Exports expire (`EXPORT_RETENTION_DAYS`, default 7): a late
  download is a **410** with the file deleted and the removal audited, a missing
  file is a **503**, and there is no empty 200. Erasure re-checks the password, is
  refused with **409** until `ACCOUNT_DELETION_GRACE_DAYS` (default 30) has run,
  can be cancelled, and then tombstones the identity while deleting/transferring
  only what belongs solely to that account — counterparties' deal rooms, the
  payment/escrow ledger and the audit chain survive, and the response says so.
  Public surfaces genuinely go away (listings leave `ACTIVE`, agent profile
  deactivated with its licence flag cleared, contacts anonymised, mandates revoked).
  The console's Privacy tab replaced the client-side stub that used to admit its own
  gaps, and its calls are deliberately **not** mockable — a fixture export would be
  invented rows and a mock erasure would report deleting nothing.
  `backend/tests/test_privacy_export_delete.py` (13 tests), 6 new vitest cases and 8
  new Playwright cases;
  `docs/AUTHZ.md` documents the account-scoped tier and `docs/DECISIONS.md` the
  erase-the-identity-not-the-ledger trade-off. Backend suite 212 → **225**.
- **Crawl surface** (K3 A6, partly): `robots.txt` and `sitemap.xml` are generated
  at build by the `seoAssets` Vite plugin from the pages that actually ship, so a
  deleted page cannot keep its entry and a new one cannot be forgotten. Every public
  page now carries a description, canonical, `og:*`, `twitter:card` and a static
  Organization + WebSite JSON-LD block; the console and the new `404.html` are
  `noindex`. The previous JSON-LD was injected at runtime and claimed a `logo` URL
  that 404s, two unverified social profiles and a `SearchAction` for `/search` — a
  path this site does not serve. New gate: `frontend/scripts/seo_audit.py` (in CI)
  plus 4 Playwright crawl assertions.
- **E2E journeys** (K3 A7, completed; extended for S21 and the assistant console): Playwright runs 21 browser
  tests against the **built bundle** (`npm run e2e`). They prove the sign-in gate
  renders real labelled inputs with no demo banner; that a sign-in whose API call is
  aborted shows the error, stays on the gate and stores no token; that the public page
  renders its promise with no placeholder copy; and the crawl contract above. CI
  installs chromium and runs them. `tsconfig` now typechecks `e2e/` as well.
  8 of those tests drive the Privacy tab end to end (`e2e/privacy.spec.ts`) against a
  stubbed `/api/v1`, and any endpoint the tab calls that is not in the stub table
  returns a 500 naming the path, so a new call cannot pass unnoticed. They cover what
  only a browser can: the receipts on screen are the ones the API listed (row counts
  summed from the response, not from a file), an empty ledger says so, a refused
  export shows the server's `detail` and adds no invented row, a 410 download surfaces
  the retention message and re-reads the list, "Erase my account now" does not exist
  while the grace period is running, erasure posts to `/execute` and ends the session,
  and cancelling re-reads the status instead of assuming it worked. What they
  deliberately do not cover: the browser save dialog behind a *successful* download
  (vitest pins that contract), and the real server behaviour behind the routes
  (`backend/tests/test_privacy_export_delete.py`).
  5 more (`e2e/ai-agent.spec.ts`) drive the assistant console on a stubbed `/api/v1`:
  the header states that no model is called, a reply is labelled with the provenance
  the server sent, suggested listings admit they were not filtered by the question, a
  restored transcript keeps its stored labels (a row written before tracking reads as
  *unknown*, never as an AI answer), and a refused chat shows the API's `detail` with
  no answer attached. Deleting the label from the view fails two of them.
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
- **The scratch artifacts left at the repo root are gone.** 30 screenshots
  (`audit_*.png`, `check_*.png`, 5 MB) and the six throwaway scripts that produced them
  (`build_master_teyrano.py`, `check_page_journey.py`, `check_page_listing.py`,
  `diff_listings.py`, `dump_listings.py`, `save_diff.py`) were tracked and referenced by
  nothing; the audit they fed is now the executable gate `scripts/design_audit.py`, and
  the scripts could not even be re-run - they open `bundle_extracted/`, which no longer
  exists. `backend/test_property_os_endpoints.py` went with them: there is no pytest
  config in `backend/`, so `python -m pytest -q` collected its `test_endpoints` as a suite
  member and every suite count reported so far included a print-and-exit script. Its six
  checks are each covered by a real test - `/` in `tests/test_rate_limiter.py`,
  `/search/trending` and `/ai/market-insights` in `tests/test_market_intel.py`,
  `/ai/all-in-cost` in `tests/test_country_packs.py`, `/ai/generate-listing` in
  `tests/test_listing_copy_honesty.py`, `/agents/subscriptions/plans` in
  `tests/test_agent_economy.py` - so the honest count is 232 -> **231**, and nothing was
  uncovered to get there.
  The imported product bundle (`bundle_extracted_from_html/`, 12 files - the PRD, the
  go-to-market material, the original App/Labs HTML) is untracked and left on disk: it is
  source material, not part of the shipped app. It is therefore still in git history;
  dropping it there would need a rewrite, which has not been done.
- **An erasure confirms itself on the page that caused it.** The Privacy tab used to
  toast the server's message and drop the session in the same tick — and AppShell owns
  the toast, so the confirmation died with the shell and the most irreversible action
  in the product finished with nothing on screen saying it did. The API's own `message`
  now renders inside the deletion card, and the session is dropped four seconds later
  so it can be read first.
- **The public preview stops saying the endpoints do not exist.** Its Privacy screen
  toasted "this preview has no data-export endpoint" and "no self-service deletion"
  — true when written, false now. Both buttons point at the real routes in the
  signed-in console and say the preview itself makes no API calls.
- Docs updated for S21: `docs/ARCHITECTURE.md` (22 routers, migrations `001..014`,
  `privacy` service) and `docs/DEPLOYMENT.md` (single head `014`) no longer describe
  the schema they were written against.
- **A mistyped URL is a 404 again.** `frontend/public/_redirects` answered `/*` with
  `/index.html 200`, and Vite's SPA default did the same in dev and preview, so every
  typo was served a second copy of the homepage and could be indexed as it. The
  rewrite is now a 404 and the app is `appType: 'mpa'`. Nothing path-based depended
  on the fallback: in-page routing is `#/hash`, which never reaches the server.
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
  The same bundle under its later name (`bundle_extracted_from_html/`) stayed tracked
  and is untracked now - see the cleanup entry above; this line was not true until then.

### Fixed (the public read surface)
- **Six read routes were publishing data the product had already decided was private.**
  The hardening sweep wrote the rule down — the public DTO whitelist excludes address,
  geo, postal code, society name and owner/seller id — and no property route enforced it
  on the way out: `GET /properties/` handed `address_line1` + `owner_id` to
  anonymous callers **twenty rows at a time**, `GET /properties/{id}` added the pointer
  to the owner's title deed (`file_url`), the deed's filename, the uploader's and the
  verifier's user ids, the owner's own `notes` and whatever a registry returned in
  `raw_data`, and an `is_anonymous` resident review published the writer's `reviewer_id`
  anyway — on the passport *and* on `GET /properties/{id}/reviews`. That reviews route,
  plus `GET /properties/{id}/media`, served a home nobody had published; `GET
  /properties/{id}/documents` asked only "is this caller signed in", so any
  account could list any property's confidential documents. And `GET /listings/{id}`
  served a DRAFT to the world while incrementing `view_count` for it.
- **Now:** `PropertyPublicItem` is the shape every browse route serves (no
  `owner_id`, `address_line1/2`, `postal_code`, `geo_lat`/`geo_lng`, `society_name`,
  `country_id`/`region_id`; `rera_id` stays, a permit number is public at the regulator),
  `PropertyResponse` adds the private fields back for the owner's own create/update
  responses, and a drift guard asserts the difference between the two is exactly those
  nine fields, so a new column cannot pick a side by accident. The passport composes
  `PropertyDocumentPublicBrief` / `VerificationEventPublicItem` / `ResidentReviewPublicItem`.
  Visibility is one rule everywhere a home can be read — list, passport, gallery, review
  feed, `GET /listings/{id}` — **published (an ACTIVE listing), yours, or you are a
  platform admin**, answered 404 and never 403, because "it exists but is not yours" is
  itself the unpublished fact. `get_optional_user` exists for that decision only: it turns
  a missing, stale or forged token into *anonymous*, never into a 401, and is documented
  as unable to grant access. The document vault is owner/admin-only, and `view_count`
  moves only on an ACTIVE listing, so an owner previewing their own draft or a stranger
  probing ids cannot inflate the number sellers are shown and charged against.
- **No consumer had to change.** Nothing in `frontend/` reads `address_line1`,
  `owner_id`, `file_url` or `reviewer_id` from these routes — the passport modal renders
  document *type*, source and level, which the public brief still carries; it only stops
  showing a society name on a buyer-facing view, which the public catalogue already never
  had. The owner's own write responses still return the address they were given, and
  `/privacy/exports` remains the way to read all of one's own data back.
- Verified on this tree: backend suite **274** (6 new in
  `test_guardrails_public_audit_publish.py`, which is where the public-surface rules
  live; the two pinning tests in `test_imports_consent.py` were flipped to assert the
  fixed behaviour and one more file, `test_property_integrity.py`, now reads the trust
  surface as its owner), `alembic heads` unchanged (no migration — this is a read-path
  change), `openapi.json` regenerated — **143 paths, unchanged count** (nothing added or
  removed), with five schema objects appearing in the contract that were not in it before
  (`PropertyPublicItem`, `PropertyDocumentPublicBrief`, `VerificationEventPublicItem`,
  `ResidentReviewPublicItem`, and `ListingPublicItem`, which existed in code but had never
  been referenced by a response model) and `PropertyResponse` redefined as the public shape
  plus the private fields, `dump_inventory.py`
  still *0 ACTIVE listings, 0 city page(s)*, frontend gates unchanged on this tree
  (lint 0 errors / 121 warnings, vitest 21, build, e2e 30 passed / 3 skipped,
  `design_audit.py` 0 findings, `seo_audit.py` 0 failures / 5 warnings).

### Fixed (mobile navigation & a gate that matched nothing)
- **Seven icon-only buttons had no accessible name, and the audit that is supposed to
  catch them was blind.** The reported defect was "9 of 14 console views unreachable at
  360px" — that is **not reproducible**: `AppShell.tsx` renders all fourteen nav entries
  in the mobile drawer. What was real is one level down. `design_audit.py`'s `ICON_BUTTON`
  pattern scanned a tag with `[^>]`, which halts at the `>` of `=>`, so every button with an
  inline `onClick={() => …}` — the dominant way this codebase writes them — never matched,
  and the section printed *clean*. An independent tolerant scan found exactly seven:
  the hamburger and the drawer's close `X` (the hamburger's only label was a `<Menu/>`
  icon, so a phone user reached the drawer by tapping an unnamed control), the `X` in
  `ChatView` and `KnowledgeLibraryView`, and `MemoryView`'s save/cancel plus `TasksView`'s
  form close. All seven named; the rule rewritten as a brace-depth-aware tag scanner
  (`tag_end` / `icon_only_buttons`) that skips bodies containing `{expr}` because text
  rendered from data cannot be judged from source. The new rule was **proved to bite** — a
  throwaway mutation of `AppShell.tsx` made it exit 1 naming that line — then reverted.
  This also retracts the entry below ("the *pattern's blind spot is recorded in the commit
  message rather than quietly inherited"): recording it was not a fix, and my earlier claim
  that the send button "was the only one in `src/`" was that blind gate's output, not a fact.
- **The mobile drawer was not a dialog.** It had no `role`, no Escape, no backdrop close and
  no focus handling, so a keyboard user could Tab straight out of an open overlay behind
  their back, and — the honesty part — its nav grid dropped `item.tag`, so the `Demo`/`Live`
  provenance chip a desktop user sees next to Property Catalogue never appeared on a phone.
  The hamburger is now `aria-label="Open navigation"` + `aria-haspopup="dialog"` +
  `aria-expanded`; the drawer is `role="dialog" aria-modal="true" aria-label="Console
  navigation"` that takes focus on open, traps Tab, closes on Escape (returning focus to the
  button) or a tap on the backdrop itself, renders the tag with its caution palette, and
  closes on any nav or role switch. `frontend/e2e/mobile-nav.spec.ts` adds **7** journeys at
  360×740 — written first and observed failing 6/7 against the old markup, now 7/7; full
  e2e 21 → **28**. Backend untouched: 232 passed.

### Fixed (copy & guardrails)
- **The public app was completely dead, and every gate said green.** `frontend/index.html`
  carries one inline classic script (~274k characters). A copy edit (`26f1ae2`, *"the
  public preview stops asserting capabilities the code does not have"*) wrote `another's`
  with an unescaped apostrophe inside a single-quoted string, so the script threw
  `SyntaxError: Unexpected identifier 's'` at parse time and every visitor got the
  preview banner over an empty `#root`: no search results, no listing page, no map, no
  assistant. Nothing caught it because nothing parses that file — Vite copies an inline
  `<script>` through untouched, `tsc` only reads `src/`, both audits are textual, and the
  public Playwright test asserted `body` contains "Teyrano", which the banner alone
  satisfies. Two gates now close that hole, each verified to fail on the broken file:
  `design_audit.py` runs `node --check` over every inline script of every shipped page,
  and the browser journey asserts `#root` actually rendered on `/`,
  `#/search?mode=buy`, `#/home/1` and `#/map` with zero `pageerror` (e2e 15 → **16**).
- **Three more public sentences that no code backs**, found by reading the shipped pages
  (all three were duplicated in `public/labs.html`, so the audit's own list was the thing
  that proved it): "market figures computed from the platform's own records" — the page
  reads no records, its catalogue is a hardcoded array; "Similar homes nearby sold for
  … (42 sales in the last 9 months)" — `42` is a literal in that array and no sale is
  stored anywhere; and "the owner, whose identity Teyrano has verified" — identity
  checks are not enabled, the page's own banner says so. Reworded in both files and the
  phrases added to the audit's forbidden list.
- **`#/map` degraded silently and leaked its map.** `initMap()` (search) tore the
  previous Leaflet instance down and was guarded for a missing CDN; `initWorld()` (map
  page) was neither, so a failed unpkg request threw on navigation and the price list
  stayed empty. Now: same teardown, same `typeof L` guard, the instance is dropped when
  the visitor leaves a map page, the price list renders either way, and the container
  says the map did not load instead of showing a blank rectangle.
- The AI console's send button was icon-only with no accessible name. `design_audit.py`'s
  `ICON_BUTTON` pattern matches only a one-line `<button><Icon /></button>`, so it missed
  the multi-line one; `aria-label="Send message"` added, and the pattern's blind spot is
  recorded in the commit message rather than quietly inherited.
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
