# Launch Readiness — the eight inputs only the operator can supply

This repository delivers a **fully working, production-configured pilot**. It does
not, and may not be described as, "market-ready" or "live": the line items below are
external to the code — accounts, keys, consented data and counsel sign-off — and the
honesty contract (the `ai-honesty` rules the agent follows: 6, 8, 12) forbids faking any of them.
Every feature that depends on a missing input is shipped **gated with honest copy**,
and this document is the checklist that flips each gate.

Production boot is fail-fast: `app/core/config.py` refuses, at boot, the
development default `SECRET_KEY`, template placeholders (`REPLACE`, `your-…`,
`sk-proj-…`, `whsec_…`, `…_live_...`, `AC...`, any value ending in `...`), the baked
dev DB password, the baked webhook key, `minioadmin` S3 credentials when
`STORAGE_BACKEND=s3`, a `sqlite://` `DATABASE_URL`, mock providers, debug/demo mode,
registration-based admin bootstrap, wildcard/local CORS origins, incomplete gateway
credential pairs, the Twilio documented test SID / sandbox sender pair, and the public
OpenStreetMap raster tile default (OSM's usage policy prohibits production traffic).
Blanks remain legal where "not configured" is honest: production checkout returns 503,
not a simulated order. Simulated checkout and wallet credits require explicit `DEMO_MODE`.
These are asserted by `backend/tests/test_config_guards.py`.

S3-compatible storage is not implemented in this code yet. `STORAGE_BACKEND=s3` now
fails closed when a storage operation is attempted; it never falls back to local disk.
Do not promise evidence-vault uploads until an S3 client is wired and tested.

`GET /api/v1/health` performs a real DB ping and returns 503 if it fails or if S3
is selected but unsupported, so a load balancer pulls the instance. It reports
`redis: "not_configured"` until a client is genuinely wired, `storage: "local"` or
`"unsupported:s3"` (S3 operations fail closed until a client is implemented), and
`sentry` as the boot computed
(`on` / `off` / `dsn_set_but_sdk_missing`) — never an assumption.

---

## The checklist

Each row: the input, where it plugs in, what refuses until then, and the exact copy
that changes from designed-state to live-state once supplied.

### 1. Live payment keys (Stripe / Razorpay)
- **Env:** `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET`, `RAZORPAY_KEY_ID`,
  `RAZORPAY_KEY_SECRET` (+ optional `RAZORPAY_WEBHOOK_SECRET`) — `app/core/config.py`.
- **Connector file:** `backend/app/api/v1/payments.py` (checkout creation and the
  public `/webhooks/{gateway}` signature verification).
- **Until then:** production checkout returns HTTP 503; explicitly simulated orders are
  available only with `DEMO_MODE=True`. Stripe API and webhook keys must be configured
  together, and Razorpay API credentials must be configured as a pair. Template values
  copied from `.env.production.example` abort the boot.
- **Flips:** keys set + webhook endpoints registered at the provider → orders become
  real; the simulated label disappears from responses on its own (it is derived from
  key presence, not hardcoded prose).

### 2. AI provider key (OpenAI / Anthropic / Novita / Ollama)
- **Env:** `LLM_PROVIDER`, `EMBEDDING_PROVIDER`, `OPENAI_API_KEY`,
  `ANTHROPIC_API_KEY`, `NOVITA_API_KEY`, `OLLAMA_BASE_URL` (+ model overrides) —
  `app/core/config.py`.
- **Connector file:** `backend/app/services/llm_adapter.py` (single choke point for
  chat + embeddings; `_key_configured` already treats placeholders as unconfigured).
- **Until then:** production refuses `mock` at boot; a mock dev boot labels every
  string with `[no AI provider configured]`, stores `ai_generated=false`, and attaches
  no citations. A provider failure raises — it never returns canned prose.
- **Flips:** real key → answers carry `ai_generated=true` and the actual
  `model_provider` badge (provenance rule 3). Retrieval only becomes meaningful once
  `EMBEDDING_PROVIDER` is real; documents re-index to gain semantic vectors.

### 3. Real consented inventory feed
- **Env:** none — data is owner-pushed through authenticated endpoints.
- **Connector file:** `backend/app/api/v1/imports.py` (CSV/API import batches; every
  batch records `source_url`, `source_domain`, `consent_basis`,
  `consent_asserted_by/at`).
- **Until then:** the catalogue is the seed/demo market (announced by the `demo`
  flag and the `Demo data` banner while fixtures are on screen). Import payloads carry
  an `assertion_note` stating the consent basis is self-attested and unchecked.
- **Flips:** owner-pushed consented feed → listings render with their real
  provenance; the demo labels come off only when no fixture remains in view
  (design_audit enforces the labels while fixtures exist).

### 4. Registry / KYC source connector (DLD, Maharashtra IGR, sub-registrar)
- **Env:** connector credentials are per-source and not yet defined by the code —
  agree them with the chosen data vendor first.
- **Connector file:** `backend/app/api/v1/verifications.py` — today checks are
  recorded as **audited assertions** (`registry_source`, `reference_number`, the
  authenticated auditor's name); there is no machine-verified fetch.
- **Until then:** badges display "asserted by <auditor>" provenance, never
  "verified against DLD/IGR automatically".
- **Flips:** a real connector (or vendor API) + credentials → an automated check
  path can replace the manual audit row; only then may copy say machine-checked.

### 5. Managed infra (Postgres / Redis / Sentry)
- **Env:** `DATABASE_URL` (managed Postgres+pgvector; `sslmode=require`),
  `REDIS_URL`, `SENTRY_DSN` — `app/core/config.py`.
- **Connector files:** `backend/app/core/database.py` (engine + drift guard),
  `docker-compose.prod.yml` (self-host) or managed Neon/RDS + Upstash per
  `.env.production.example`; Sentry init in `backend/app/main.py::_init_sentry`.
- **Until then:** SQLite is a dev-only path (production boot refuses it);
  rate limiting is per-process and says so in the production log line and
  `docs/DEPLOYMENT.md`; `/health` reports Redis `not_configured` and Sentry by its
  real state. **Redis has no client wired in this build at all** — the URL is
  config-only; wiring a shared rate-limit store is a code task, not just an env var.
- **Flips:** Postgres → `alembic upgrade head` is the only schema source (drift guard
  rule 9 refuses a stale DB at boot). Sentry DSN + `sentry-sdk` in the image → 500s
  report upstream; a DSN without the package is logged as misconfigured, and `/health`
  answers `dsn_set_but_sdk_missing`.

### 6. WhatsApp / comms dispatcher creds
- **Env:** `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_NUMBER`,
  `GUPSHUP_API_KEY`, `GUPSHUP_APP_NAME` — `app/core/config.py`.
- **Connector files:** `backend/app/services/communications.py` (WhatsApp/SMS
  dispatch), `backend/app/services/email.py` (password-reset delivery — **no SMTP
  transport is implemented**; `SMTP_HOST` is not even a declared setting yet, only
  an env-read check — so a deploy that sets it and expects mail fails visibly with a
  loud "NOT sent" warning instead of pretending).
- **Until then:** absent creds are a refusal with a reason — `success: false`,
  `delivered: false` — never a "simulation mode" pass (honesty pitfall on record).
  The CRM shows the dispatch as not attempted. Production refuses Twilio's test SID
  and the `+14155238886` sandbox sender at boot, so a "works in debugger" config
  cannot ship.
- **Flips:** live creds + a provisioned sender → agent-notification and reset-mail
  paths deliver for real; email needs a transport implemented (SES/SMTP), which is
  named as missing in `services/email.py` rather than hidden.

### 7. Legal counsel review (nationality + cost rules)
- **Env:** none. This is a human sign-off, not a key.
- **Files it touches:** the illustrative eligibility heuristic in
  `frontend/index.html` (+ `frontend/src/components/ui/primitives.tsx`, version tag
  `eligibility-preview-v1`), the all-in cost estimate copy ("Estimate — verify before
  paying"), and the escrow sentences in `frontend/public/labs.html` /
  `founding50.html` ("designed to sit with a licensed escrow partner… not live in
  this preview").
- **Until then:** every one of those sentences is labelled *illustrative / designed
  to*, and `design_audit.py` keeps the required phrases in place.
- **Flips:** counsel-reviewed rules → the heuristics may be replaced by a reviewed
  backend rules table, and only then may the copy drop "(illustrative)". Until the
  escrow partner account exists, the escrow sentences must keep saying so.

### 8. Domain, hosting, TLS
- **Env (frontend build):** `VITE_API_URL` — the console defaults to the relative
  `/api/v1` so a built bundle works wherever served; set it only when the API lives
  on another origin. `CORS_ORIGINS` must name the real front-end origins (no
  wildcards, no localhost).
- **Files:** `docker-compose.prod.yml` (backend), the host's reverse proxy for TLS,
  and the rewrite `/api → backend` if same-origin serving is used.
- **Until then:** the app runs locally / on preview origins; `META`-level SEO and
  the public pages assume the eventual `teyrano.com` origins noted in the templates.
- **Flips:** domain + TLS → `CORS_ORIGINS`, `N8N_WEBHOOK_SECRET` (shared with the
  real n8n), and webhook callback URLs at each provider get set to production values;
  the boot guards above are what make a half-configured deploy fail loudly instead of
  serving wrong data.

---

## Honest status sentence (the only one this repo supports)

> Teyrano is a fully working, production-configured pilot: every journey in the
> console and the public funnel runs against real endpoints, and production refuses
> to boot on any placeholder credential. Launch flips on the eight external inputs
> above — payments, AI, consented inventory, registry/KYC, managed infra, comms,
> legal review, and domain/hosting — none of which the code can conjure and none of
> which this build pretends exist.
