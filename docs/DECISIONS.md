# Decisions log

Newest first. Each entry: date · decision · reason · rejected alternative.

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
