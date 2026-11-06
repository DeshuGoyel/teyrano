# P — Production readiness (fail-fast config, honest /health, the launch checklist)

Done 2026-10-29 on branch `feat/production-readiness` (off `master`), ff-merged to
`master` as `e439c7c`. 12 files, +2088/−36 (of which 1572 lines are the two
regenerated `openapi.json` copies). No new features: this slice changes what the
deployment is *allowed to say about itself*, not what it does.

The pilot's remaining blockers are external - keys, accounts, consented data, legal
sign-off. Code cannot conjure them, and the honesty contract forbids pretending they
exist. So the job here was to make a half-configured production boot **fail loudly at
startup** instead of serving wrong data later, to make `/health` report only what the
boot actually established, and to write the one document the operator still needs.

## What changed, by layer

### Fail-fast boot (`app/core/config.py`, +144)
Two helpers and one `model_validator(mode="after")`
(`guard_production_external_config`) so every production refusal lives in a single
readable place. Production now aborts at import on:

- the development default `SECRET_KEY`, anything under 32 chars, and template
  placeholders (`REPLACE*`, `your-*`/`your_*`, `generate-a-strong`, `changeme`,
  `sk-proj-…`, `sk-ant-…`, `whsec_…`, `sk_live_…`, `rzp_live_…`, `AC...`, and **any
  value ending in `...`** - the templates' shape for "fill me in");
- the baked dev Postgres password (in `DATABASE_URL` or `POSTGRES_PASSWORD`) and any
  `sqlite://` URL - SQLite is a dev-only path;
- the baked `N8N_WEBHOOK_SECRET` (and a blank one - webhook auth in name only);
- `STORAGE_BACKEND=s3` with blank or `minioadmin`/template keys - claiming the
  evidence vault with a public credential is never an honest "off" mode;
- a selected AI provider with a missing/placeholder key
  (`_provider_key_missing` - blank fails here, because naming `openai` and leaving
  its key empty is a misconfiguration, not a mode; mirrors `llm_adapter._key_configured`);
- template payment/comms values, Twilio's documented `AC__TEST___…` SID, the
  `+14155238886` sandbox sender paired with a real SID, and the public
  OpenStreetMap raster tile default (OSM's tile usage policy forbids production
  traffic - booting on it would breach it silently);
- the pre-existing mock-provider and retention-window guards are unchanged.

The deliberate asymmetry: **blank is legal where "not configured" is an honest
operating mode** (payments return an explicitly `simulated` order; comms refuse with
a reason) **and illegal where the config promises the thing exists** (s3 backend,
selected provider, webhook auth).

### Sentry (`app/main.py`, +27; `schemas.py`; `api/v1/admin.py`)
New optional `SENTRY_DSN`. `_init_sentry()` returns the state the boot actually
reached - `off` (blank/placeholder DSN), `on`, or `dsn_set_but_sdk_missing` (DSN set,
`sentry-sdk` not installed; logged as an error, never swallowed) - stores it on
`app.state`, and `/health` reports it. `traces_sample_rate=0.0`: this is error
capture, not paid performance tracing nobody asked to fund. `sentry-sdk` is
intentionally absent from `requirements.txt`, which is what makes the third state real.

### Redis: still honestly "not_configured"
No client is wired in this build; the URL is config-only. `/health` keeps reporting
`not_configured`, and LAUNCH_READINESS names wiring the shared rate-limit store as a
**code task**, not an env var - an operator who only sets `REDIS_URL` must not end up
believing rate limits are shared.

### Comms (`services/communications.py`)
`TWILIO_WHATSAPP_NUMBER` loses its baked sandbox default; the sandbox number is now a
runtime local-dev fallback in the dispatcher only, so a production boot that pairs a
real SID with the public test sender refuses at import.

### docker-compose review
`docker-compose.yml` (dev) is annotated as the development stack and moved to
`${VAR:-dev_default}` interpolation; the baked dev credentials it still defaults to
are exactly the values the production guards refuse, which is why pretending
`ENVIRONMENT=production` there could not boot. `docker-compose.prod.yml` (already
env-driven, `POSTGRES_PASSWORD:?` required, runs `alembic upgrade head` before
serving, multi-worker, no `--reload`) is referenced rather than duplicated.

### Contract
`openapi.json` (backend + root) regenerated: 148 paths, now including the Slice 2
`/agents/founding-apply` and `/agents/applications` routes and `/markets/catalogue`
that had not been dumped at the time, plus the new `sentry` field.

## Honesty notes and traps found on the way
- **Two guard bugs the tests caught before commit** (each fixed, and the fix is why
  the guard is trustworthy):
  1. the first placeholder list carried `your-` while the templates ship `your_*`
     with an underscore - `TWILIO_AUTH_TOKEN="your_twilio_auth_token"` passed the
     naive check, so the list now covers both;
  2. an early version refused *blank* payments keys, contradicting the
     "not configured is honest" rule the same file documents.
- **Test isolation trap:** pydantic-settings lets the developer's live `backend/.env`
  leak into every `Settings(**kwargs)` construction, so guard tests were judging
  fields they never set. The suite now builds with `_env_file=None`; a config test
  must see exactly the config it describes.
- Falsify-first is structural here: each refuses-test injects the bad value and
  watches that specific guard fire, and `test_production_accepts_a_fully_configured_stack`
  proves the same guards do not fire on a correct config - a guard matching nothing
  would be caught by that pair (rule 9).

## Docs
- `docs/LAUNCH_READINESS.md` (new): the 8 operator-only inputs, each mapped to the
  exact env var, the connector file where it plugs in, what refuses until then, and
  the copy that flips from "designed to" to live once supplied. It closes with the
  single status sentence this repo supports.

## Gate table (run on this slice, 2026-10-29)

| Gate | Result |
| --- | --- |
| `test_config_guards.py` | 18 passed (12 new; each refusal fires, valid stack boots) |
| Full backend suite | **368 passed** |
| Alembic heads | 1 (`018_agent_applications`) |
| design_audit | 0 findings |
| seo_audit | 0 failures |
| openapi sync | regenerated, 148 paths |
| L3 deep review | 0 findings |

Frontend lint/vitest/build/e2e were not re-run: this slice changed no frontend code
(they passed at `22d9969`, and the two public-copy audits above are the frontend-adjacent gates).

## What this slice did NOT claim
This does **not** make the product market-ready or live. It delivers a
production-*configured* pilot: the boot refuses a half-configured deploy, /health
claims nothing it did not establish, and the eight external inputs are named,
located and left honestly to the operator. Escrow, KYC, registry checks and payments
remain gated until they are connected, and their copy says so.
