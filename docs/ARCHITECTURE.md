# Architecture

Teyrano is a two-app system: a **FastAPI backend** (single API service) and a
**Vite/React frontend** that ships two builds from one repo.

## Stack

| Layer | Choice | Notes |
|---|---|---|
| API | FastAPI (async), Python 3.12 | `backend/app/main.py`, 23 routers under `/api/v1` |
| Validation | Pydantic v2 | `backend/app/schemas/`; every request/response typed |
| ORM / migrations | SQLAlchemy 2 (async) + Alembic | `backend/app/models/`, `backend/alembic/versions/001..017` |
| DB | Postgres + pgvector (prod), SQLite (dev/tests) | `DATABASE_URL`; drift guard at boot |
| Auth | Custom JWT (python-jose) + bcrypt (passlib) | access + refresh tokens, lockout, reset |
| Cache/queue | none wired | `REDIS_URL` is configured but no client connects; `/health` reports `not_configured` — honest signal |
| Rate limiting | in-process sliding window per worker (`core/middleware.py`) | bounded (stale IPs swept) and documented per-process; production logs the limitation once |
| Storage | Explicit `local` or private Supabase REST transport; S3/R2 remains unsupported | `STORAGE_BACKEND`; server-only credential, authenticated API downloads |
| LLM/embeddings | adapter w/ openai·anthropic·ollama·`mock` | `mock` is dev-only; prod refuses to boot on it |
| Frontend | React 18 + Vite 5 + TS + Tailwind 3 + TanStack Query | `frontend/` |
| Public site | Hand-written SPA in `frontend/index.html` | hash-routed; `HOMES`/`LEADS` are labelled fixtures; market pages are prerendered files, not routes |
| CI | GitHub Actions | `.github/workflows/ci.yml` |

## Two frontend entry points

`vite.config.ts` declares exactly two build inputs:
- **`index.html`** — the public marketing + example-app SPA (landing, markets,
  listing examples, Founding 50, Labs). `frontend/public/*.html` are copied
  verbatim to `dist`.
- **`app.html` → `src/`** — the signed-in console (React views in
  `src/components/views/`, `AppContext`, `services/apiClient.ts`).

`src/mocks/mockApi.ts` is an **opt-in fallback** (`VITE_USE_MOCK`); when a real
request fails it can serve fixtures, which is why demo mode is labelled in the UI
and enforced by `scripts/design_audit.py`.

## Build-time inventory feed (market pages)

A crawler is given real files, not the hash route. The path is one-way and has no
service on it:

```
Postgres/SQLite ── backend/dump_inventory.py ──> frontend/prerender/inventory.json
(listings + verification_records)                  (gitignored build INPUT)
                                                        │
                                     vite prerenderInventory plugin
                                                        │
                     dist/buy/index.html · dist/buy/<slug>/index.html
                     dist/homes/<id>.html · sitemap entries for them only
```

`dump_inventory.py` opens the same `DATABASE_URL` the API serves, reads ACTIVE
listings joined to their property plus the property's `verification_records`, and
applies the public DTO whitelist (no address, geo, postal code, society name or
owner/seller id) before it writes a row. So the database is never reached at request
time, and nothing is invented to fill a gap: **no ACTIVE listing means no page**. The
template (`frontend/scripts/prerender-pages.mjs`) has no literal city, price or count
— every number is a field on the snapshot, which is what its unit tests check.
`INVENTORY_IS_DEMO=1` marks the feed as sample data and stamps every page it produces
`noindex` with a visible notice, keeping it out of the sitemap. The build order this
implies (inventory dump *after* the migration) is in `docs/DEPLOYMENT.md`.

## Folder map (backend)

```
backend/app/
  core/      config.py (Settings, boot guards) · database.py (engine, drift guard)
             security.py (JWT) · rbac.py (auth tiers) · middleware.py (rate limit, sec headers)
  models/    SQLAlchemy models — models.py (core), property.py, crm.py, deal.py,
             agent_profile.py, escrow.py, verification.py, wallet.py,
             listing_import.py  (__init__ imports ALL)
  schemas/   Pydantic — schemas.py, property_os.py, imports.py (intake + the reviewer's read)
  api/v1/    one router per domain (auth, workspaces, documents, chat, listings,
             properties, crm, deals, agent_profiles, ai_agent, search_engine,
             payments, verifications, wallet, fx_rates, imports, admin, webhooks, …)
  services/  llm_adapter, rag, ingestion, youtube, inquiry, market_intel, country_packs,
             privacy, import_guard
  seeds/     seed_data.py (labelled samples only)
backend/alembic/versions/   migrations 001→017, single head
backend/tests/              pytest suite (runs on SQLite)
```

## Data flow & protection of the API layer

1. Request → `SecurityAndRateLimitMiddleware` (per-IP sliding window; stricter
   window on credential paths; security headers; HSTS in prod).
2. Route dependency resolves identity: `get_current_user` (bearer → User) then an
   **authorization tier** from `core/rbac.py` (see `docs/AUTHZ.md`). Nothing trusts
   a user id or workspace id from the body. Routes on the public read surface use
   `get_optional_user` instead, which returns `None` for a visitor *and* for any
   credential that fails to resolve; it exists only to relax a visibility rule for
   the row's own owner and can never grant access.
3. Service layer does the work; every state change calls `log_audit_event()`.
4. Response is a typed Pydantic model. Error shape from FastAPI `HTTPException`.
   Where a resource has both a public and an owner-facing view, they are **two
   shapes**, not one model with fields removed at request time: `PropertyPublicItem`
   is the whitelist `dump_inventory.py` applies, and `PropertyResponse` extends it
   with exactly the private fields. A test asserts that difference, so adding a
   column to the model cannot silently widen the public contract.
5. Boot guards (`main.py` lifespan, `config.py` validators): name the DB opened,
   detect schema drift vs models, refuse production on the dev `SECRET_KEY`, a
   short/placeholder key, an un-edited template, or `mock` providers.

## What a public reader is allowed to know

Visibility is decided by the owner's action, not by a flag on the row: **a home is
public when its owner publishes it**. `GET /properties/*` and `GET /listings/{id}`
serve a row only if an ACTIVE listing points at it, or the caller owns it, or the
caller is a platform admin running the review queue. Anyone else gets **404, never
403** — answering "this home exists, but it is not yours" would itself publish the
existence of an unpublished listing. The same rule means a read is not counted as a
view: `view_count` increments only on an ACTIVE listing, so a draft cannot accumulate
attention it was never given.

The whitelist and the routes it applies to are enumerated in `docs/AUTHZ.md` ("The
public read surface").

## RLS / row isolation

Postgres Row-Level Security is the intended defence-in-depth layer, but the
**primary** boundary enforced in code is the API authorization tiers + per-object
membership checks. Do not rely on RLS alone; every tenant/party-scoped route must
pass its membership check before touching rows. (Legacy RLS-only SQL schema was
deprecated — see `docs/DECISIONS.md`.)

## Environments

- **local** — SQLite (`teyrano_dev.db`), `mock` providers, `STORAGE_BACKEND=local`.
  Zero credentials to run. This is the current live state.
- **staging / production** — Neon Postgres+pgvector, Cloudflare R2, Upstash Redis,
  real LLM keys, `ENVIRONMENT=production` (boot guards engage). Secrets from env,
  never committed. See `backend/.env.production.example` and `docs/DEPLOYMENT.md`.
