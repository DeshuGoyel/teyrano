# Decisions log

Newest first. Each entry: date · decision · reason · rejected alternative.

## 2026-11-19 · Confirm business design; gate revenue behind pilot evidence

- **Decision:** adopt the six founder-supplied choices in the [current business brief](BUSINESS_MODEL.md): agent/team tooling subscription, conditional future successful-deal fee, partner legal/document coordination, first five pilot listing slots free, free core buyer features with global product vision, and Sponsored placements separated from organic discovery. Later prices, fee percentages, the proposed 60-day duration and automatic billing are not approved here.
- **Sequence:** prepare and verify the real hosted workflow; obtain five real consented listings; run ten labeled end-to-end test inquiries; measure substantive responses against a 30-minute staffed-hours target; then review actual demand, tool value, willingness to pay and market/partner eligibility before separately activating an eligible revenue stream. A test is not demand evidence and the target is not an SLA.
- **Limits:** no funds custody or assumption of lawful brokerage/fee-sharing. Global scope does not establish worldwide live coverage. Current legacy catalogue promotion sorting prevents an across-product independent-organic-ranking claim; this is an activation blocker. Optional qualified lead fees are an experiment candidate after the pilot, not an active charge. Referrals/concierge remain later-review backlog.
- **Reason:** prove supply, workflow and value before monetization, while preserving honest capability and commercial claims. CRM tool value can be tested independently of marketplace traffic.
- **Rejected:** treating a business-model document, competitor analogy, automated test, healthy server or completed pilot as automatic authorization to charge or proof of revenue.

## 2026-11-14 · Global-first product scope; market and service coverage are readiness-gated
- **Decision:** Teyrano’s product positioning and coverage planning are global-first, not limited to India ↔ UAE or any single corridor. A pilot may begin with one or more selected market cohorts, but that operational sequence does not narrow the product scope. Maintain explicit market- and service-level readiness states.
- **Reason:** the product owner explicitly rejected an India ↔ UAE-only direction and chose global scope. Global-first describes whom the product is designed to serve and how coverage is planned; it does not claim a global live marketplace.
- **Guardrails:** show actual listings, legal/financial/verification services, partners and integrations only for the specific market/capability where permission, data, local review, contracts, operational ownership and end-to-end behavior are genuinely ready. Preserve the repository’s factual implementation status; code, examples, or a country pack do not prove deployed or live coverage.
- **Rejected:** (a) treating India ↔ UAE as the defining or only launch corridor; (b) treating global product scope as proof of worldwide availability; (c) implying a service is ready in a market merely because a related code path or partner candidate exists.

## 2026-11-04 · R1b: labs modules ship ON by default (supersedes R1's empty default)
- **Decision:** the `LABS_MODULES` flag R1 introduced stays, but its default flips
  from empty to the full set (`youtube, knowledge, memory, tasks, reports,
  automations`), and `VITE_LABS_MODULES` unset now means "every view ships". The
  buyer/CRM core *plus* the six extras is the shipped surface; an operator opts out
  by setting the flag to a subset or an empty string. `docs/slices/R1b.md` is the
  record; the R1 entry below is kept as the dated history of why the flag exists.
- **Reason:** the product owner asked for the full old feature set back as the
  default, not only in a dev environment. R1's mechanism (gate, never delete) was
  built precisely so this is a one-value change with nothing rewritten: routers,
  views, tests and the structured-404 / "This module is not enabled" states all
  remain, so the opt-out is still proven (`test_labs_gate.py` and the
  `resolveEnabledLabs('')` unit test).
- **Consequences that are structural, not stylistic:** the committed `openapi.json`
  is regenerated labs-on (145 paths / 185 handlers), so the Lovable contract now
  advertises the webhook and labs routes the default deployment actually serves; CI's
  primary run is the default (labs-on, 341 passed) and the `LABS_MODULES=""` run is
  the opt-out surface (280 passed + 61 skipped); the e2e build ships labs-on, so
  `labs-off.spec.ts` became `labs-on.spec.ts` and the mobile-nav expectation moved
  from "absent" to "present" - the refusal path is no longer a default-build e2e
  journey and is covered at the unit level instead.
- **Rejected:** (a) leaving the default off and enabling per-deploy - the request was
  for the shipped product, not a local override; (b) deleting the flag entirely -
  that would remove the opt-out and re-couple the marketing surface to the code the
  way R1 was created to avoid.

## 2026-11-04 · R1: labs modules hidden behind a flag, not deleted; committed openapi.json is the labs-off surface
- **Decision:** the six knowledge-workspace extras (`youtube`, `knowledge`, `memory`,
  `tasks`, `reports`, `automations`) stay fully implemented — models, services,
  routers, tests — but their routers register only when `LABS_MODULES` names them,
  and the console renders their views only when the build mirrors that with
  `VITE_LABS_MODULES`. Both default to empty, so the shipped product surface is the
  buyer/CRM platform. `docs/slices/R1.md` is the slice record.
- **Reason:** the honesty contract made the extras a liability in marketing — every
  labs route that answered in prod let a demo claim the product "does AI workflows"
  at launch, while the launch corridor (India ↔ UAE) needs the passport, deal room
  and CRM. Deleting code would have destroyed working, tested capability for a
  configuration question; a flag is the reversible answer, and the double CI run
  (all-on 341 passed / labs-off 280 passed + 61 skipped, arithmetic matching)
  proves the hidden set cannot rot silently.
- **Consequences that are structural, not stylistic:** the committed `openapi.json`
  is regenerated with labs off (122 paths / 152 handlers), because a doc that ships
  `/webhooks/n8n/{id}` while the default deployment 404s it is a broken promise a
  partner would integrate against; the backend and frontend flags are **not**
  handshaked — an operator enabling one half shows the other half's refusal state
  (structured 404 / "This module is not enabled"), which is by design and documented
  in `docs/DEPLOYMENT.md` step 5; `test_labs_gate.py` runs in *both* modes with no
  skip, so a gate that stopped gating fails either way.
- **Rejected:** (a) deleting the labs code — AC6 of the refocus explicitly forbids
  it, and rewrites of S16/S21 would have failed the honest-label tests; (b) one
  combined flag read by both halves at runtime — the frontend is a static build, it
  cannot ask safely at navigation time without leaking which modules exist;
  (c) defaulting the flag on — "off by default" is what makes the launch surface
  provable.
- **Related decisions in the same slice:** `GlobalInvestmentView`/`MonetizationView`
  bind to frontend-only tokens `invest`/`capital` (they are built on core endpoints
  fx/wallet, so there is no backend router to gate — the backend deliberately
  refuses those names); the telemetry `dashboard` view binds to `knowledge`; seed
  accounts move to `@teyrano.example` because RFC-2606 domains can never route to a
  real mailbox and the email validator rejects `.test`/`.local`; the session token
  key becomes `teyrano_token` with migrate-on-read adoption of the legacy
  `nexus_token` (logout clears both); the deprecated `X-Nexus-Secret` alias is
  sunset by code (`DEPRECATED_HEADER_SUNSET = date(2027, 2, 1)`), not by a docstring
  claim, and the comparison is now constant-time (`hmac.compare_digest`) where the
  old handler compared the secret with plain `!=`.

## 2026-10-31 · Privacy erasure deletes the identity, not the ledger (S21)
- **Reason:** `DELETE FROM users WHERE id=:uid` would destroy the *counterparty's*
  half of every deal room, listing and verification record, breach financial
  retention on payment/escrow rows, and cut holes in the append-only hash chain
  that references the account. So erasure tombstones `User` (email →
  `erased-<sha256 digest>@erased.invalid`, name → "Deleted user", phone cleared,
  password hash replaced with entropy nobody is given, `is_admin` dropped,
  `erased_at` set), deletes what belonged
  *only* to that account (sessions incl. refresh tokens, memberships, owned
  workspaces with no other member, documents + their stored files, integrations,
  export files, reviews it wrote, its own deal participations), and
  withdraws/anonymises public surfaces (listings leave `ACTIVE`, agent profile
  deactivated with `license_verified` cleared, mandates revoked, its own open
  offers withdrawn, contact rows anonymised). `get_current_user` refuses an erased
  account, so a stolen access token dies at its next call.
- **Rejected:** soft-delete only — a flag is not an answer to an erasure request;
  and hard-deleting the whole graph, which deletes other people's records.
- **Consequence:** the response says what survives (deal rooms the member was a
  counterparty in, escrow/payment ledger, audit chain, wallet records of others),
  because a privacy notice that claims total deletion would be a lie.
- **Related guardrails:** erasure is *scheduled*, needs the password again, and is
  refused with 409 until the grace window ends — a hijacked session cannot wipe an
  account on the spot. Zero grace is allowed in development (so the path is
  testable) and rejected in production by a `config.py` validator. Export files
  hold raw PII including third parties' contact details, so they expire (default
  7 days) with lazy file removal + audit; a missing file is a 503 storage fault,
  never an empty 200. `ExportJobStatus` has only terminal values because no worker
  exists — a `queued` row would claim a job nobody runs, so the snapshot is built
  synchronously and reports `mode: "synchronous"`.

## 2026-10-31 · Keep FastAPI + SQLAlchemy/Alembic + React/Vite; do NOT migrate to Next.js/Supabase
- **Reason:** the backend is mature and green — 51 tables, 131 endpoints across 21
  routers, a 202-test pytest suite, single Alembic head, working CI. The
  Qoder×Qwen prompt pack assumes a greenfield Next.js + Supabase (RLS/Edge
  Functions/zod/Vitest/Playwright) stack; adopting it would mean rebuilding a
  working system and a schema collision with the existing tables.
- **Consequence:** pack slices S00–S27 are treated as a **feature checklist mapped
  onto this stack**, not a literal schema. Pack's `profiles`/`checks`/`tax_rules`
  etc. map to existing `User`/`verification_records`/`country_packs` where
  equivalent, and are new migrations only where genuinely missing.
- **Rejected:** greenfield on Supabase Auth — would discard custom JWT/RBAC,
  tenancy tiers and the honesty boot-guards already built.

## 2026-10-31 · Alembic chain is the only schema source of truth
- **Reason:** `create_all()` adds missing tables but never ALTERs, so a new column
  without a migration fails at runtime with "no such column". `env.py` imports
  `app.models` (all modules) so `Base.metadata` is complete; drift is detected at
  boot and production refuses to serve on drift.
- **Rejected:** relying on `create_all()` for evolving schemas.

## 2026-10-31 · Deprecate the legacy RLS-only SQL schema
- **Reason:** primary isolation is enforced in the API authorization tiers +
  per-object membership checks; RLS is defence-in-depth, not the sole boundary.
  A parallel RLS-only schema caused drift/confusion.

## 2026-10-31 · Custom FastAPI auth; not Supabase Auth
- **Reason:** control over lockout, single-use hashed reset tokens, refresh
  rotation, `BOOTSTRAP_ADMIN_EMAILS`, and party-scoped deal authorization.

## 2026-10-31 · Honest metrics / no-fabrication doctrine (enforced by guards)
- **Reason:** product trust is the feature. No silent mock fallback; provenance
  columns (`ai_generated`, `model_provider`); production refuses to boot on
  `mock` providers, a dev/placeholder `SECRET_KEY`, or drift. `mock` returns a
  `DEV_MARKER` string, stores `ai_generated=false`, no citations.
- **Rejected:** canned fallback answers that "look worked" — the exact failure the
  product exists to prevent.

## 2026-10-31 · Single-source services for FX, country packs, market intel
- **Reason:** jurisdiction-accurate all-in-cost (India first) and cross-currency
  ranking must come from one place; metrics are DB-derived, never hardcoded.

## 2026-10-31 · Two frontend entry points (index.html public + app.html console)
- **Reason:** the public marketing/example SPA and the signed-in console have
  different needs; `public/*.html` are copied verbatim to `dist`. Dead duplicate
  root HTML twins were removed; only the two Vite inputs are build targets.

## 2026-10-31 · Stop shipping go-to-market founder docs publicly
- **Decision:** removed strategy/playbook/launch-ops/validation-kit from the
  public surface per owner choice; SPA `_redirects` catch-all prevents a leak.
