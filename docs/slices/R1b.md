# Slice R1b — Labs modules ship ON by default

Done 2026-11-04 on branch `feat/r1b-labs-on` (off `chore/r1-refocus`). Not merged.
This slice **supersedes the default value** chosen in R1 (`docs/slices/R1.md`) — it
does not remove R1's mechanism. R1 gated the six knowledge-workspace extras behind a
flag whose default was empty; R1b turns that default on so the shipped product is the
buyer/CRM platform **plus** the labs modules. Nothing was deleted, and the opt-out
still works exactly as R1 built it.

The request was a product decision from the owner ("I need all the old features", as
the shipped default, not a local override), so this is a one-value change to a
mechanism that was designed to make exactly that change safe.

## What changed, by layer

### Backend — the default, not the gate
- `app/core/config.py`: `LABS_MODULES: Annotated[List[str], NoDecode]` default
  changed from `[]` to `list(LABS_MODULE_VALUES)` (the six). The comma-or-JSON
  validator `assemble_labs_modules`, the `NoDecode` annotation, and the fail-fast on
  an unknown name are **unchanged** — an operator can still set a subset, or an empty
  string, to opt out, and a typo still aborts the boot.
- The router-gating code in `app/api/router.py` and the `GET /` `labs_modules` key
  were not touched; they already read `settings.LABS_MODULES`, which is now non-empty
  by default.

### Contract
- `backend/openapi.json` and root `openapi.json` regenerated **labs-on** via
  `dump_openapi.py`: **145 paths / 185 handlers** (was 122 / 152 labs-off). Title
  remains "Teyrano".

### Frontend — the default, made testable
- `src/lib/labs.ts`: new pure `resolveEnabledLabs(raw: string | undefined)` returns
  the full set when `raw` is `undefined` (the R1b default) and delegates to
  `parseLabsModules` otherwise, so an explicit `''` is still the opt-out and an
  unknown token still throws. `ENABLED_LABS` now calls it. The `VIEW_LABS_MODULE`
  map, `isViewEnabled` and `parseLabsModules` are unchanged.
- `.env.example`: documents unset = every view ships; an explicit empty value opts out.

### Tests
- Backend: the full suite runs in **both** surfaces. Default (labs-on) = **341
  passed, 0 skipped**; opt-out (`LABS_MODULES=""`) = **280 passed + 61 skipped**
  (280 + 61 = 341, arithmetic exact). `test_labs_gate.py` is mode-agnostic and needs
  no change; `test_privacy_export_delete.py` already branches on the memory flag.
- Frontend unit: `src/lib/labs.test.ts` gained a `resolveEnabledLabs` block (unset →
  all on; `''` → opt out; partial list; unknown → throws). 14 tests.
- Frontend e2e: `e2e/labs-off.spec.ts` was replaced by `e2e/labs-on.spec.ts` — the
  single e2e build now ships labs-on, so the journeys assert that a formerly-gated
  hash renders its module (never "This module is not enabled"), that the Reports view
  shows its real heading, that the gated views appear in the drawer, and that the
  bottom bar and header quick action now carry Wallet. `e2e/mobile-nav.spec.ts`
  expectations moved from "labs entries absent" to "labs entries present".

### CI (`.github/workflows/ci.yml`)
- The two backend runs swapped meaning: the **default** run (no `LABS_MODULES` set) is
  now the primary production surface (labs-on); the explicit `LABS_MODULES=""` run is
  the opt-out surface. The OpenAPI-drift step dropped its `LABS_MODULES: ""` pin so it
  regenerates labs-on and matches the committed file.

## Decisions this slice rests on
- **D-a: change the default, keep the flag.** Deleting the gate would remove the
  opt-out and re-couple the marketing surface to the code the way R1 was created to
  avoid. A default value is the honest, reversible knob.
- **D-b: `openapi.json` follows the default.** The committed contract must describe
  what the default deployment actually serves; a doc advertising routes the server
  404s is a broken promise, and so is a doc hiding routes it does serve.
- **D-c: the refusal path moves from e2e to unit.** A single Playwright build can only
  ship one surface; the opt-out refusal is still proven by `resolveEnabledLabs('')`
  and the mode-agnostic gate test, not silently dropped.

## Honesty notes
- R1's `docs/DECISIONS.md` entry is **kept** as dated history; R1b adds a new entry
  above it that names the supersession rather than rewriting the old record.
- README, BACKLOG and CHANGELOG were swept of every "off by default" / "not
  registered by default" claim that this slice makes false, as were the operator
  templates `backend/.env.example` and `backend/.env.production.example` (which had
  set `LABS_MODULES=""` as a real assignment - left alone, copying the template would
  ship the labs-off surface) and `docs/DEPLOYMENT.md` step 5.
- The two flags (backend `LABS_MODULES`, frontend `VITE_LABS_MODULES`) are still
  **not handshaked**: an operator who enables one half without the other sees the
  structured 404 / "This module is not enabled" refusal. R1b makes both default to on,
  so the common case is coherent, but the deployment caveat in `docs/DEPLOYMENT.md`
  step 5 still stands for anyone opting out one side only.

## Verification (see the gate table in the task handoff)
pytest default 341 / opt-out 280+61; alembic single head + upgrade; openapi 145;
lint 0 errors; vitest green incl. `labs.test.ts`; build; e2e labs-on + mobile-nav;
design_audit; seo_audit.
