# S06 — Versioned `tax_rules` table + admin editor

Status: **shipped** (commit `1ee697d`).

## Problem

Acquisition-cost rules lived hardcoded in `backend/app/services/country_packs.py`
(`_IN_STATE_RULES`, `VERIFIED_PILOT_PACKS`). A rule update meant a code deploy.
`calculator.py` also carried a stale `VERIFIED_TAX_COUNTRIES` set that contradicted
the pack service (it claimed AE/GB were "verified" while the pack service raises for
them).

## Migration plan (phased, each phase left the app green)

1. **Characterise first.** Read `country_packs.py`, `calculator.py`, existing tests
   (`tests/test_country_packs.py`) and the current alembic heads. Confirmed the
   hardcoded fallback behaviour that had to be preserved exactly: same charge fields,
   same currency, same fail-closed message for countries with no verified rules.
2. **Schema, no data change.** New table `tax_rules`
   (`backend/app/models/tax_rules.py`, revision `20261122_tax_rules`): jurisdiction
   country/state, `charge_fields` JSON, `currency`, required `source_citation`,
   `status` (`draft`/`active`/`retired` — numbers retire, never delete: audit trail),
   reviewer + timestamps. Old migrations untouched; exactly one head.
3. **Resolution precedence, behaviour-preserving.** `resolve_pack()` reads the DB for
   an ACTIVE rule first; on miss it falls back to today's hardcoded pack — no silent
   change. DB-sourced packs expose `rule_version` in provenance.
4. **Admin API + UI.** `app/api/v1/admin_tax_rules.py`: platform-admin only
   (default-deny, `get_current_user` → role check), Pydantic v2 validation, an
   unsourced rule cannot be saved, `log_audit_event()` on every state change. Console
   panel `frontend/src/components/views/TaxRulesPanel.tsx` with loading/empty/error
   states.
5. **Contradiction fix.** `calculator.py` defers to the pack service as the single
   source of truth for which countries have verified rules.
6. **Tests.** `backend/tests/test_tax_rules.py`: admin-only access, reject without
   source, fail-closed on unknown country, DB > fallback precedence.

## What had to be preserved exactly

- Fail-closed wording for unverified jurisdictions ("we don't have verified
  acquisition-cost rules for this country yet").
- Hardcoded pack numbers and currencies as fallback until a DB rule supersedes them.
- No invented figures anywhere: every DB rule carries `source_citation`, and the
  "Estimate — verify before paying" labelling is unchanged.

## Verification (ran this task)

- `python -m pytest -q` → **669 passed, 2 warnings**
- `alembic heads` → single head `20261122_tax_rules`;
  `alembic upgrade head` from scratch on a fresh SQLite DB → clean
- Frontend: `tsc --noEmit` clean, vitest 20/20 files, lint 0 errors, build ✓
- `design_audit.py` 0 findings; `seo_audit.py` 0 warnings/failures;
  `openapi.json` refreshed with the new admin routes

## Rollback (this phase)

Revert commit `1ee697d` (`git revert 1ee697d`) — the table's only consumers ship in
that commit, so reverting both code and schema in one revert returns the system to
the hardcoded-pack behaviour exactly. Because the revision only *adds* a table, a
revert on a deployed DB leaves an unused table behind (harmless); if it must go,
drop it manually — no data loss risk since rows are admin-authored rules only.
Next phase (not started): deprecate the hardcoded fallback once real DB rules exist
per market, then retire `_IN_STATE_RULES`.
