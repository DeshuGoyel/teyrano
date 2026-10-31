# Decisions log

Newest first. Each entry: date · decision · reason · rejected alternative.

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
