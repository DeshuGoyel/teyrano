# TEYRANO — Property verification ledger, workspace console & CRM
*(AI engine: Teyrano RAG)*

> A FastAPI backend plus a React console that hold a home's **verification record**, its
> documents, the milestone checklist of a deal and the CRM around them — with an enforced
> honesty contract: an AI answer that no model produced is labelled, a check nobody ran is
> shown as not run, and an integration with no credentials refuses rather than pretends.
>
> The status table below is the honest inventory. It is deliberately unflattering: several
> claims in the original blueprint are **not built**, and saying so is cheaper than being
> found out by a buyer, a regulator or a paying agent.

---

## 🏛️ System Architecture Overview

```
                        ┌─────────────────────────────────────────────────────────┐
                        │        TEYRANO WORKSPACE CONSOLE (access tiers)          │
                        │  Owner • Editor • Viewer  |  buyer, seller, agent,       │
                        │  lawyer and lender records live in the CRM, not as logins │
                        └───────────────────────────┬─────────────────────────────┘
                                                    │
        ┌───────────────────┬───────────────────────┼───────────────────────┬───────────────────┐
        ▼                   ▼                       ▼                       ▼                   ▼
┌───────────────┐   ┌───────────────┐       ┌───────────────┐       ┌───────────────┐   ┌───────────────┐
│ RAG chat &     │   │ Property      │       │ CRM, agent     │       │ Deal room &   │   │ Unit-economics │
│ assisted search│   │ Passport &    │       │ profiles &     │       │ escrow ledger │   │ simulator      │
│ (text)         │   │ evidence vault│       │ co-broking     │       │ (no funds)    │   │ (arithmetic)   │
└───────┬───────┘   └───────┬───────┘       └───────┬───────┘       └───────┬───────┘   └───────┬───────┘
        │                   │                       │                       │                   │
        └───────────────────┴───────────────────────┼───────────────────────┴───────────────────┘
                                                    │
                                  ┌─────────────────┴─────────────────┐
                                  │      FASTAPI REST/ASYNC BACKEND   │
                                  │ 53 tables • 145 path entries with │
                                  │ 185 handlers. Labs modules ship ON │
                                  │ by default (R1b); an operator can  │
                                  │ opt out to the buyer-only surface  │
                                  └─────────────────┬─────────────────┘
                                                    │
                                  ┌─────────────────┴─────────────────┐
                                  │   POSTGRESQL / SQLITE + JSON EMB  │
                                  │ 14 Canonical Entities • RERA Audit│
                                  └───────────────────────────────────┘
```

---

## 📊 Blueprint modules — shipped, partial, not built

Counted from the code, not from the plan. "Not built" means a grep of `backend/app` for
the capability returns nothing.

| Module | State | What the code actually does |
|---|---|---|
| Property Passport & tiered evidence vault | **Shipped** | `VerificationLevel` = `SELF_DECLARED`, `DOCUMENT_UPLOADED`, `SOURCE_CHECKED`, `PROFESSIONAL_REVIEWED`, `EXCEPTION`; a seven-badge ledger (`verifications.py`) stamps the authenticated auditor and time on every entry; QR verify URL + public read certificate; `overall_score` is `0` when nothing has been checked |
| RAG chat, citations & assisted search | **Shipped** | Provider failures raise instead of returning canned prose; every assistant message stores `ai_generated` and `model_provider`; citations are attached only to text generated from retrieved chunks |
| Valuations & market intelligence | **Shipped, narrow** | `market_intel.py` computes price trend and demand from this platform's own ACTIVE listings and reports `insufficient_history` below 5 comparable samples. It is not an AVM over registry transactions |
| Documents, checksums & incremental indexing | **Shipped** | SHA-256 checksum, duplicate detection, background indexing; a failed embed leaves the document `status=failed` with the reason and stores no chunk |
| CRM pipeline, agent profiles & co-broking | **Shipped as records** | Workspace-scoped leads, contacts, campaigns, co-broke splits and mandates with revocation. Splits are stored, not legally executed |
| Stage-gated deal room & escrow ledger | **Ledger shipped, money not live** | `EscrowHold` refuses release while any release condition is unmet, and `payments.py` runs with `mode: "simulated"` and persists nothing without gateway keys. No payment or escrow partner account is connected |
| Multi-currency & country cost packs | **Shipped as estimates** | Currency conversion plus stamp-duty and legal-fee packs per country, labelled as 2026 estimates in the UI |
| Safety, consent & privacy desk | **Partial** | Memory consent is storable and revocable server-side; sessions rotate and a reused refresh token revokes the lot; the audit log is appended on staff actions. Regulator reporting (CERT-In), DPDP grievance workflow and an immutable/tamper-evident log are not implemented |
| WhatsApp / SMS outreach | **Rails only** | `CommunicationsService` dispatches through Twilio or Gupshup when credentials exist; with none configured it now returns `success: false, provider: "not_configured"` instead of claiming a sandbox delivery |
| Voice search | **Partial** | `/search/voice` parses a **transcript** with a keyword matcher. There is no speech-to-text and no read-aloud output |
| Family Decision Room | **Front-end only** | Weighted criteria and consensus live in one browser's `localStorage` (`teyrano.family-room.notes.v1`); no table, no endpoint |
| Unit-economics / monetisation simulator | **Arithmetic, not a ledger** | Sums a rate card for conversation. No invoices, no settlement, no revenue recorded |
| Progressive assurance: DigiLocker, Aadhaar, PAN, UAE Pass, passport e-KYC | **Not built** | Zero references in `backend/app`. The `users` table holds email, name, phone and a password hash — nothing else. The console's sign-in caption says any credentials pass in demo mode, because they do |
| AI lead qualification score (0-100) | **Not built** | `crm.py` stores `ai_score=0.0` with an explicit comment that a real, explainable score is a later slice |
| Reverse search / buyer-side waitlist matching | **Not built** | `/search/wanted` returns an honest empty list; the underlying lead data is workspace-private and no anonymised board exists |
| Fractional SPV, SEBI SM-REIT, DIFC Cat-3C, NRI capital desk | **Not built** | Zero references. `GlobalInvestmentView` is a rate-card table that states no vehicle is registered for any offering here |
| PWA (installable, offline) | **Not built** | No service worker and no web app manifest — only a `theme-color` |

The public landing page (`frontend/index.html`) is a **design preview**: its property
catalogue is a hardcoded `HOMES` array and its market figures are generated locally, so
the page carries an on-screen preview notice, an `Example` chip on every card, and
sample-data captions on the market KPIs. `design_audit.py` fails if those labels
disappear while the fixtures stay.

---

## 🧪 Labs modules — shipped in the code, on by default

R1 (docs/slices/R1.md) gated the knowledge-workspace extras behind a flag; R1b
(docs/slices/R1b.md) turned that flag on by default, so the shipped surface is the
buyer/CRM platform *plus* these six modules. They are fully implemented — models,
services, routers and tests — and their routers register by default; an operator can
still opt any of them out:

| Module | What it gates |
|---|---|
| `youtube` | YouTube research: transcript ingestion and video analysis |
| `knowledge` | Verification Vault uploads, RAG chat over your documents, the telemetry dashboard |
| `memory` | Assistant memory with storable, revocable consent |
| `tasks` | Workspace task board |
| `reports` | Valuation & legal report generation |
| `automations` | Inbound n8n webhooks |

- Backend: `LABS_MODULES` defaults to all six. Set it (comma or JSON list) to a
  subset, or to an empty string, to opt out; an unknown name aborts the boot rather
  than silently ignoring a typo. `GET /` answers the enabled set, and a route whose
  module is opted out returns the structured 404, never the module itself
  (`test_labs_gate.py` proves both modes).
- Frontend: `VITE_LABS_MODULES` unset means every view ships. An explicit empty
  string opts out and hides the gated views from the console navigation; a direct
  link to a hidden view then answers "This module is not enabled". The two extra
  frontend-only tokens `invest` and `capital` switch views built on core endpoints
  (fx, wallet) — they are presentation flags and the backend deliberately refuses
  them as module names.
- The committed `openapi.json` is generated with all labs modules on — the production
  surface (145 paths, 185 handlers; the fully opted-out surface is 122 paths). CI runs
  the backend suite twice, default-on and opted-out.

Nothing was deleted: R1's gating mechanism still works — opt a module out and its
routes and views hide exactly as they did before.

---

## 🧭 What is worth believing about scale

There is no city-count or inventory claim here, because inventory is whatever is in the
attached database and the marketing page's 9 markets are fixtures. Run
`backend/scripts/honesty_smoke.py` against a live instance to see real counts per state.

---

## 🚀 Key Architectural Pillars

1. **Strict Privacy Policy**: nothing in this codebase trains a model. There is no
   training pipeline, and user data is never sent as training material.
2. **Precision Citations**: an answer that a model generated carries verifiable
   citations (document name, page number, YouTube video interval timestamp, verbatim
   quote). An answer that no model generated carries none and says so - `citations: []`
   on a degraded answer is the contract working, not a bug.
3. **Incremental Indexing**: Uses SHA-256 cryptographic checksums and sliding-window chunking. Add, update, delete, and reindex without full system rebuilds.
4. **Role-Based Access Control (RBAC)**: Owner, Editor, and Viewer permission tiers enforced via FastAPI dependencies.
5. **Cost-First Modular AI**: Switch between local zero-cost providers (`ollama`) and
   cloud providers (`openai`, `anthropic`). `mock` is the offline development provider:
   it answers nothing, every message it stores is labelled
   `[no AI provider configured]` with `ai_generated: false`, and production refuses to
   boot on it.
6. **Mobile-first UX**: responsive layout with 44px touch targets and sticky keyboard
   safe-area padding. Installability and offline (a manifest and a service worker) are not
   implemented.
7. **Production automation**: inbound authenticated webhooks for n8n pipelines
   (`X-Teyrano-Secret` verification; the deprecated `X-Nexus-Secret` alias is accepted
   until 2027-02-01 and logged per request) and an audit trail appended on staff and admin actions.
   The trail is append-only by convention, not tamper-evident: hashing or an external
   append-only store would be needed to claim it cannot be edited. The webhook router
   itself is a labs module (`automations`), registered by default since R1b; an
   operator can still opt it out with an empty `LABS_MODULES`.

---

## 📁 Repository Structure

```
teyrano/
├── backend/
│   ├── alembic/                 # Migrations 001-012 plus 005a (PostgreSQL and SQLite)
│   ├── app/
│   │   ├── api/                 # API routers
│   │   │   └── v1/              # Endpoints: auth, workspaces, documents, youtube, chat, memory, tasks, reports, webhooks, admin
│   │   ├── core/                # Config, Database, Security, RBAC, Middleware
│   │   ├── models/              # SQLAlchemy 2.0 async models (53 tables)
│   │   ├── schemas/             # Pydantic v2 validation contracts
│   │   ├── seeds/               # Seed data generator script
│   │   └── services/            # Ingestion, RAG retrieval, YouTube transcripts, LLM adapters,
│   │                            #   consent-guarded listing intake (import_guard)
│   ├── tests/                   # Pytest async test suite (Auth, RBAC, Ingestion, Chat, Webhooks)
│   ├── .env.example             # Environment configuration template
│   ├── Dockerfile               # Backend container image
│   ├── requirements.txt         # Python dependencies
│   └── openapi.json             # Introspected OpenAPI 3.1 specification
├── frontend/
│   └── src/
│       ├── mocks/               # Realistic mock data and mock API client for Lovable
│       ├── components/          # Layout + view components (mobile-first; a11y enforced by design_audit.py)
│       └── types/               # TypeScript interfaces matching backend schemas
├── docs/
│   ├── API_CONTRACT_LOVABLE.md  # Detailed API contract summary for frontend integration
│   ├── FRONTEND_SPEC.md         # Component tree, page specs, and mobile navigation
│   ├── LOVABLE_PROMPTS.md       # Production prompts for Lovable.dev page scaffolding
│   └── PHASE_CHECKLIST.md       # Milestone gates and verification checklists
├── docker-compose.yml           # Multi-container orchestration (Postgres, Redis, MinIO, API)
└── openapi.json                 # Root OpenAPI 3.1 schema
```

---

## 🛠️ Quickstart Guide

### 1. Run with Docker Compose (Recommended)

To launch the full backend stack (PostgreSQL, Redis, MinIO S3, and FastAPI):

```bash
docker compose up -d --build
```

- API Docs (Swagger): `http://localhost:8000/docs`
- Redoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`
- MinIO Console: `http://localhost:9001` (User: `minioadmin`, Pass: `minioadmin`)

---

### 2. Run Locally with Virtualenv

```bash
# Navigate to backend directory
cd backend

# Create and activate virtual environment
python -m venv venv
.\venv\Scripts\activate      # Windows
# source venv/bin/activate   # Linux/macOS

# Install dependencies
pip install -r requirements.txt

# Copy environment variables
cp .env.example .env

# Run database migrations (builds the full schema, PostgreSQL or SQLite)
alembic upgrade head

# Seed initial test data (Alex Mercer Owner, Documents, Citations, Tasks)
python app/seeds/seed_data.py

# Launch FastAPI development server
uvicorn app.main:app --reload --port 8000
```

### Schema is migrations-only

`alembic upgrade head` creates every one of the 53 tables. The server also calls
`create_all()` at startup for convenience, but that only adds *missing tables* - it
never ALTERs an existing one. So if the app reports schema drift at boot it prints the
missing columns and, in production, refuses to start: run `alembic upgrade head`.
Rebuilding a throwaway development database:

```powershell
cd backend
Remove-Item teyrano_dev.db -ErrorAction SilentlyContinue
alembic upgrade head
python -m app.seeds.seed_data
```

Embeddings are stored as JSON float arrays and cosine similarity is computed in the
application, so search works on SQLite too. The Postgres image ships pgvector and
revision `001` enables the extension, but no query uses it yet: index-based vector
search is a scaling step, not a current capability.

---

### 3. Run Automated Tests

The test suite runs against an isolated async in-memory SQLite database:

```bash
cd backend
.\venv\Scripts\python.exe -m pytest -q
```

The suite (61 test modules under `backend/tests/`, plus `conftest.py` and the
`labs_marks.py` skip helper) covers:
- Registration, login, profile, and invalid credential handling.
- Owner vs Editor vs Viewer RBAC permission barriers, and cross-workspace isolation.
- File upload format validation (PDF/DOCX/MD vs disallowed types).
- RAG question-answering with citation link generation.
- Thumbs up/down feedback logging.
- n8n webhook authentication and automated task trigger.
- **AI honesty:** a provider failure yields a labelled "no answer generated" message
  with zero citations, reports/tasks answer 503, and a document whose embeddings failed
  is marked `failed` - no layer ever substitutes invented text or a fake vector.
- **Message provenance:** `ai_generated` / `model_provider` persist and survive a reload.
- **Boot guards:** production refuses a template `SECRET_KEY` and the `mock` providers,
  and refuses to serve when it cannot create its schema. Startup logs the database it
  actually opened (password masked), because a mis-set `DATABASE_URL` otherwise reads as
  "invalid email or password" for every user.
- **Schema currency:** startup and the seed detect a database that is behind the models;
  `alembic upgrade head` is verified to build a schema with no drift against them.
- **Route auth policy:** every endpoint must either require a principal or be on an
  explicit public allowlist, so a new anonymous data route fails CI.
- **Consent-guarded intake and the reviewer's read of it:** a portal source is refused as
  a whole batch before any row is written, consent is attributed to the token and never to
  the `agent_id` in the file, an unstated field stays empty instead of being defaulted,
  and every stored home carries a pointer back to the assertion so an admin reviewer can
  ask where it came from - a read that says in its own payload that no ownership check ran.
  Both halves have also been driven end-to-end against a running server by
  `backend/scripts/intake_dry_run.py`, with a synthetic file (see "Verify a running
  deployment tells the truth").
- **The public market map reads the ledger, not a fixture:** `GET /markets/map` places one
  marker per market from the *same* `collect_inventory()` that feeds the prerendered city
  pages, at a curated approximate city center - never a home's coordinates, and an
  uncurated market is named as unplaced rather than given a guessed pin. An empty database
  therefore draws an empty map, and the basemap is a config (`MAP_TILES_URL`), not a
  key-bearing secret in the build. `frontend/public/map.html` renders that feed as a
  real-time page (polls every 45s, stamped "data as of", honest empty/error states).
- Listing copy must not assert legal title, OC/CC, ROI or dues status it cannot verify.
- **Unbacked gates** (`test_unbacked_gates.py`): messaging with no provider configured
  returns `success: false` rather than a sandbox delivery, and voice search reports the
  filters it actually read (`filters_applied` / `not_understood`) instead of inventing a
  budget from the word "crore" or echoing the caller's language parameter back as a
  detection.

`.github/workflows/ci.yml` runs the backend suite, an Alembic single-head check, a
from-scratch `alembic upgrade head`, the frontend `tsc && vite build`, the design audit
(`frontend/scripts/design_audit.py`), an OpenAPI drift check on the committed
`openapi.json`, a placeholder-content scan of `dist`, and a retired-product-name scan on
every push to `master`.

---

### 4. Verify a running deployment tells the truth

Unit tests prove the code; `backend/scripts/honesty_smoke.py` proves the deployment you
just shipped - against a staging workspace, since it writes a chat session and a report:

```bash
cd backend
python scripts/honesty_smoke.py --base-url https://api.your-domain.com \
    --email you@your-domain.com --password '...'
```

It checks that an answer carries `ai_generated` provenance, that a degraded answer says
so in its own text and cites nothing, that a report is either real AI or visibly
labelled, that every `failed` document explains itself, and that a public listing draft
asserts no legal-title, OC/CC, ROI or dues claim. Non-zero exit means the deployment is
claiming something it cannot know.

`backend/scripts/intake_dry_run.py` is the same class of proof for the consent-only intake
path (S25) and the reviewer's read of it (S12). Point it at a server you are willing to
fill with throwaway rows - it registers its own owner, stranger and reviewer accounts and
pushes a file over HTTP, it does not boot anything itself:

```powershell
cd backend
$env:DATABASE_URL = "sqlite+aiosqlite:///./dry_run.db"                 # a database you will delete
$env:BOOTSTRAP_ADMIN_EMAILS = '["intake-dryrun-admin@teyrano.example"]'   # JSON form: a bare email aborts the boot
python -m alembic upgrade head
python -m uvicorn app.main:app --port 8123                            # in a second terminal
python scripts/intake_dry_run.py --base-url http://127.0.0.1:8123
```

It asserts an owner file lands as `draft` homes that read 404 to an anonymous caller and
200 to their owner with zero badges, that a stranger gets 403 on the reviewer pile and 404
on somebody else's batch, that the pile's `assertion_note` states that no ownership check
ran, that none of the file's street addresses travel into it, and that a portal-sourced or
consent-less file is refused before any row exists. **The file it pushes is
`tests/data/firecrawl_sample.json`: synthetic, authored payloads with self-attested
consent.** A pass means the route works on a live process - not that a real owner's
listings have been imported.

---

## 🔐 Default Seed Credentials

After running the seed script, you can test endpoints with these pre-configured accounts:

| Role | Email | Password | Access Capabilities |
|---|---|---|---|
| **Owner** | `owner@teyrano.example` | `Password123!` | Full control, invite/manage members, workspace billing, all edits |
| **Editor** | `editor@teyrano.example` | `Password123!` | Upload documents, add YouTube videos, chat, create tasks & reports (labs modules, on by default) |
| **Viewer** | `viewer@teyrano.example` | `Password123!` | Search, query chat, view citations & documents (read-only) |

The `.example` domain is RFC-2606 reserved, so these addresses can never route to a
real mailbox; the backend email validator accepts it (`.test`/`.local` were rejected
in practice).

---

## 🤖 LLM & Embedding Configuration (Cost-First)

In `backend/.env`, set `LLM_PROVIDER` and `EMBEDDING_PROVIDER`:

```env
# 1. Zero-Cost Development Mode (default - runs offline without API keys)
#    "mock" never produces an answer: chat returns a labelled
#    "[no AI provider configured]" notice with no citations, and production refuses to
#    boot on it (a pseudo-random embedding is not a semantic index).
LLM_PROVIDER="mock"
EMBEDDING_PROVIDER="mock"

# 2. Local Ollama (Zero cost, fully private)
LLM_PROVIDER="ollama"
EMBEDDING_PROVIDER="ollama"
OLLAMA_BASE_URL="http://localhost:11434"

# 3. Production Cloud (OpenAI / Anthropic)
LLM_PROVIDER="openai"
EMBEDDING_PROVIDER="openai"
OPENAI_API_KEY="sk-..."
```

If a configured provider fails, times out or returns an empty completion, the request
fails honestly instead of falling back: chat answers with an explicit "no answer was
generated" message (and no citations), `POST /reports` and task extraction return
**503**, and indexing marks the document `failed` with the provider's error. An API key
left at the template `REPLACE` value counts as unconfigured, so no request is sent.

---

## ⚡ Secure n8n Webhook Integration

Inbound automations authenticate using the shared secret header (the endpoint is the
`automations` labs module, which ships enabled by default — opt it out with an empty
`LABS_MODULES`):

```bash
curl -X POST "http://localhost:8000/api/v1/webhooks/n8n/<workspace_id>" \
  -H "Content-Type: application/json" \
  -H "X-Teyrano-Secret: teyrano_n8n_secure_webhook_shared_key" \
  -d '{
    "event": "task.create",
    "data": {
      "title": "Review automated quarterly digest",
      "description": "Triggered via n8n cron workflow"
    }
  }'
```

---

## 💻 Native Frontend Dashboard Quickstart

The dashboard is built natively inside this repository (React 18 + TypeScript + Vite + Tailwind CSS):

```bash
cd frontend
npm install
npm run dev
```

- **Live URL**: `http://localhost:3000`
- **Features Included**:
  - Unified Dashboard (storage metrics, active tasks, quick-action cards)
  - Knowledge Base Manager with chunk inspector and file uploader
  - YouTube transcript processor with timestamped chunk playback links
  - RAG Chat with interactive citation drawers and message feedback
  - Tasks Manager with status toggles and filter tabs
  - Executive Reports generator and export
  - Long-term memory store with consent flags and edit/delete controls
  - Webhook integration console with payload tester
  - Admin & Observability monitor with health checks and audit logs
  - Mobile bottom navigation dock and touch-friendly interface (44px min targets)

