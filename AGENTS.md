# AGENTS.md — Teyrano build rules

You are the implementation owner for Teyrano. This file is the contract for every
task in this repo. Read it, then `docs/ARCHITECTURE.md`, `docs/DESIGN.md`,
`docs/AUTHZ.md` and the relevant `docs/slices/*.md` before touching code.

## Product (one paragraph)

Teyrano is a global-first, buyer-first cross-border home-buying platform. Product
positioning and coverage planning are for buyers comparing property across markets;
no single corridor (including India ↔ UAE) defines the product or launch scope. The
trust promise is: "See what is known, what is estimated, and what still needs
checking before your next step." The intended buyer journey should bring together seven sourced checks (title, owner
identity, no dues/encumbrance, approvals/permit, agent licence, price-vs-registry,
photos-on-site), an all-in cost estimate for the buyer's nationality, and transaction
coordination. In any market where a deposit flow is lawfully offered, funds must go
only to a licensed escrow partner after the required checks pass; Teyrano never holds
customer funds. These are product requirements—not proof that any check, calculator,
service, partner, or integration is live. Show actual listings and legal, financial,
verification, partner, and integration services only for the specific market and
capability where they are genuinely ready. Never describe the product as having
global live coverage unless that coverage is independently evidenced.

## Hard rules (never break)

1. **Teyrano is a technology platform, NOT a broker. It NEVER holds customer
   funds.** Escrow is a licensed partner; the app only displays its status.
2. **No scraping of portals** (Bayut, Property Finder, 99acres, MagicBricks,
   Zillow, …). Imports are consent-only, from the owner's own site.
3. **No invented tax/legal numbers.** Every figure traces to a versioned rule and
   is labelled "Estimate — verify before paying". If no rule exists, say "we
   don't have verified rules yet" — never guess.
4. **Exact addresses, phone numbers and documents are never public.**
5. **Honesty doctrine (see `.qoder` rule `ai-honesty.md`):** if no model produced
   it, nothing may present it as if one did. No silent mock fallback. An unbuilt
   capability is written as *"designed to …"* with the missing piece named —
   never in present tense. Public copy is a claim about the code: every sentence
   must trace to an endpoint, a column or a persisted record.
   `frontend/scripts/design_audit.py` enforces this and fails the build.

## How to work a task

- **One vertical slice per task.** Build the whole thin path (UI → API → DB →
  test → copy) for one slice; nothing outside it.
- **Plan before code.** For a slice, first list the files/tables/routes/tests it
  touches, the risks, and a numbered plan; get an explicit "go" before writing.
- **Branch `slice/sNN`**, Conventional Commits (`feat(s05): …`, `fix(copy): …`,
  `chore(repo): …`). Keep the tree clean; commit each green step.
- **Never edit old Alembic migrations.** Add a new timestamped revision.
  `alembic upgrade head` is the ONLY schema source of truth — `create_all()`
  never ALTERs an existing table, so a new column with no migration is a silent
  runtime 500. There must be exactly one Alembic head.
- **Never disable RLS, tests or the audit guard** to get green. If a guard fails,
  the change is wrong or the guard's coverage claim is wrong — fix the right one.
- **Validate every input** (Pydantic v2 schemas). Identity comes ONLY from the
  server session (bearer token → `get_current_user`), never from the request body.
- **Authorization is default-deny in the API layer** (see `docs/AUTHZ.md`), and
  re-checked per object (tenant/party membership), never trusted from a client id.
- **Audit every state change** via `log_audit_event()`. Never log secrets, full ID
  numbers, document contents or OTPs.
- **Every UI has loading / empty / error / signed-out states**, mobile-first at
  360px, keyboard accessible with a visible focus ring, labels on all inputs, and
  sample data labelled "Example/Sample".

## Verification before "done"

Run all of these and paste the summary; never claim a test passed without running it:

```
# backend (from backend/, uses venv)
python -m pytest -q                 # full suite (pytest.ini: testpaths = tests)
python -m alembic heads             # exactly one head
python -m alembic upgrade head      # applies from scratch (SQLite dev)
python dump_openapi.py              # refresh openapi.json if routes changed
python dump_inventory.py            # market pages feed (must run before the build)
# frontend (PowerShell: use & npm.cmd, not npm)
& npm.cmd run lint                  # eslint src + e2e (errors fail; warnings printed)
& npm.cmd run test                  # vitest unit tests
& npm.cmd run build                 # tsc + vite build
& npm.cmd run e2e                   # playwright against the built bundle
python scripts/design_audit.py      # contrast, focus, provenance, public+assistant claims, inline JS parses
python scripts/seo_audit.py         # title, description, canonical, share card, soft 404, dist vs sitemap
```

`npm run e2e` builds and previews the bundle itself; it intercepts `/api` per test,
so no backend is needed. The browser is installed once with
`npx playwright install chromium` (CI does this). Frontend unit tests cover
decision logic (API base URL, mock flag, the privacy client contract); the browser
journeys cover the sign-in gate, the console Privacy tab (S21), the console assistant
labelling a rule-based reply as what it is (the S16 follow-up), the console drawer
navigation at 360px (every view reachable by name, the provenance tag surviving, Escape
and the backdrop closing it, Tab trapped inside), the public app actually
booting (its inline script parses and each main route renders, with no `pageerror`), the
crawl contract (robots, sitemap, canonical, no soft 404) and the prerendered market pages
(a page is served for exactly the markets the build's inventory snapshot holds). Neither
covers the other console views — adding a journey for one is welcome; assuming the rest
are tested is not.

`robots.txt` and `sitemap.xml` are **generated at build** by the `seoAssets` plugin
in `frontend/vite.config.ts` from the pages that actually ship, so do not add them
by hand. The site is `appType: 'mpa'`: pages are real files, in-page routing is
`#/hash`, and no catch-all rewrite may be added to `public/_redirects` - a `200`
catch-all makes every typo a second homepage and `seo_audit.py` fails on it.

The market pages (`/buy/`, `/buy/<city>/`, `/homes/<id>.html`) are **prerendered from
the ledger**, not written by hand: `backend/dump_inventory.py` reads ACTIVE listings
plus `verification_records` into `frontend/prerender/inventory.json` (a gitignored
*build input* - never commit it, or a build publishes somebody's dev database as a
market report), and the `prerenderInventory` plugin emits one file per market and home
and adds those URLs to the sitemap. Consequences that are structural, not stylistic:
no ACTIVE listing means no page (an empty market page is a fabrication a crawler would
index); a badge that was run and failed shows as "Recorded - did not pass" with its
source, never as "not checked yet"; prices stay in the currency the seller set and are
never converted or averaged; and the columns the public DTO whitelist excludes
(address, geo, society name, owner/seller id) are absent from the snapshot by test, not
by intention. `INVENTORY_IS_DEMO=1` labels the feed as sample data, which stamps every
page `noindex` and keeps it out of the sitemap. `e2e/prerender.spec.ts` derives its
expectation from the snapshot the build read, so a market can disappear from the
database without lying to the test suite.

CI (`.github/workflows/ci.yml`) runs these same commands; a stale `openapi.json`,
a retired product name in shipped files, or a tracked binary outside `frontend/`
fails the build. `backend/pytest.ini` pins collection to `tests/` on purpose - a
one-off script left at `backend/` used to be collected as a test and every reported
suite count included it, so "N passed" stopped meaning N tests of the product.

## Stack (do not switch stacks casually)

Backend FastAPI + SQLAlchemy 2 (async) + Alembic + Pydantic v2; custom JWT auth
(python-jose + bcrypt); Postgres+pgvector in prod, SQLite in dev/tests; S3/R2 or
local storage. Frontend React 18 + Vite 5 + TypeScript + Tailwind 3 + TanStack
Query, plus a hand-written public SPA in `frontend/index.html`. See
`docs/ARCHITECTURE.md`. `docs/DECISIONS.md` records why this stack was kept over
the Next.js/Supabase template many prompt packs assume.
