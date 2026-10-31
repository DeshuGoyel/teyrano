# TEYRANO — Autonomous AI Real Estate OS & Global CRM
*(AI engine: Teyrano RAG)*

> **World's First Autonomous AI Real Estate Agent, Evidence-First Operating System & Global CRM**  
> Borderless multi-asset operating system uniting all 15 Master Blueprint Modules, 11 Deep Research Architecture & Safety Frameworks across 60+ Indian & International Cities (India, UAE, UK, USA, Singapore), backed by a multi-stream monetization engine.

---

## 🏛️ System Architecture Overview

```
                        ┌─────────────────────────────────────────────────────────┐
                        │        TEYRANO GLOBAL COMMAND CENTER (7 ROLES)          │
                        │  Buyer • Seller • Agent CRM • Builder • Lawyer • Banker │
                        │            Global Hubs: 🇮🇳 IN | 🇦🇪 AE | 🇬🇧 UK | 🇺🇸 US | 🇸🇬 SG            │
                        └───────────────────────────┬─────────────────────────────┘
                                                    │
        ┌───────────────────┬───────────────────────┼───────────────────────┬───────────────────┐
        ▼                   ▼                       ▼                       ▼                   ▼
┌───────────────┐   ┌───────────────┐       ┌───────────────┐       ┌───────────────┐   ┌───────────────┐
│ Autonomous AI │   │ Property      │       │ Broker OS &   │       │ Deal Room &   │   │ Monetization  │
│ Real Estate   │   │ Passport &    │       │ Co-Broking    │       │ Smart Escrow  │   │ Engine & P&L  │
│ Agent (Voice) │   │ 5-Tier Vault  │       │ Global CRM    │       │ 6 Milestones  │   │ Simulator     │
└───────┬───────┘   └───────┬───────┘       └───────┬───────┘       └───────┬───────┘   └───────┬───────┘
        │                   │                       │                       │                   │
        └───────────────────┴───────────────────────┼───────────────────────┴───────────────────┘
                                                    │
                                  ┌─────────────────┴─────────────────┐
                                  │      FASTAPI REST/ASYNC BACKEND   │
                                  │ 50 Models • 136 Schemas • 131 API │
                                  └─────────────────┬─────────────────┘
                                                    │
                                  ┌─────────────────┴─────────────────┐
                                  │   POSTGRESQL / SQLITE + JSON EMB  │
                                  │ 14 Canonical Entities • RERA Audit│
                                  └───────────────────────────────────┘
```

---

## 💎 Complete 15 Blueprint & Deep-Research Modules

1. **Multi-Role Identity & Progressive Assurance**: 7 unified role profiles (Buyer, Seller, Agent CRM, Builder, Lawyer, Lender, NRI Investor) with DigiLocker Aadhaar/PAN, UAE Pass, Passport e-KYC.
2. **Autonomous AI Real Estate Agent**: Hinglish voice & text chat, dynamic AVM valuations, reverse search, and listing generation.
3. **Property Passport & 5-Tier Evidence Vault**: Level 1 (Self-declared) to Level 4 (Source-checked / Professional-reviewed) evidence audit ledger with QR share links.
4. **Broker OS & Global CRM**: 5-stage Kanban pipeline, AI lead qualification score (0-100), hot flames, one-tap WhatsApp integration, co-broking commission splits.
5. **Stage-Gated Deal Room & Escrow**: 6 transparent milestone gates (Token Advance, Title Search, Agreement to Sale, Bank Sanction, Sale Deed Registration, Possession Handover).
6. **Monetization Engine & Real-Time Unit Economics Simulator**: 6 revenue streams (SaaS Subscriptions, Transaction Take-Rate, Bank DSA Commission @ 0.65%, Legal Audit Bundles, NRI Concierge Retainers, Developer Launch Fees).
7. **Sharma Family Decision Room**: Weighted multi-stakeholder criteria (Budget, Vaastu, Commute, Schools), AI Family Fit % score, consensus voting locks.
8. **Trust, Safety & DPDP 2025 Compliance Desk**: Automated duplicate listing detection, fraud queue, digital consent revokability, CERT-In audit trails.
9. **Institutional Fractional SPV & NRI Capital Desk**: SEBI SM-REIT & DIFC Cat-3C commercial grade fractional investments, pre-leased Grade-A assets, projected net yields.
10. **Global Multi-Currency Telemetry**: Instant conversion across INR (₹), AED (د.إ), GBP (£), USD ($), and SGD (S$) with localized stamp duty and legal cost calculators.

---

## 🚀 Key Architectural Pillars

1. **Strict Privacy Non-Negotiable**: User data is private and **never used to train foundation models**.
2. **Precision Citations**: Every AI response includes verifiable citations (document name, page number, YouTube video interval timestamp, verbatim quote).
3. **Incremental Indexing**: Uses SHA-256 cryptographic checksums and sliding-window chunking. Add, update, delete, and reindex without full system rebuilds.
4. **Role-Based Access Control (RBAC)**: Owner, Editor, and Viewer permission tiers enforced via FastAPI dependencies.
5. **Cost-First Modular AI**: Switch between local zero-cost providers (`ollama`) and
   cloud providers (`openai`, `anthropic`). `mock` is the offline development provider:
   it answers nothing, every message it stores is labelled
   `[no AI provider configured]` with `ai_generated: false`, and production refuses to
   boot on it.
6. **Mobile-First UX**: Responsive touch-friendly layout with 44px touch targets, sticky keyboard safe-area padding, and PWA readiness.
7. **Production Automation**: Inbound authenticated webhooks for n8n pipelines (`X-Nexus-Secret` verification) and immutable audit trails.

---

## 📁 Repository Structure

```
teyrano/
├── backend/
│   ├── alembic/                 # Migrations 001-012 (PostgreSQL and SQLite)
│   ├── app/
│   │   ├── api/                 # API routers
│   │   │   └── v1/              # Endpoints: auth, workspaces, documents, youtube, chat, memory, tasks, reports, webhooks, admin
│   │   ├── core/                # Config, Database, Security, RBAC, Middleware
│   │   ├── models/              # SQLAlchemy 2.0 async models (50 entities)
│   │   ├── schemas/             # Pydantic v2 validation contracts
│   │   ├── seeds/               # Seed data generator script
│   │   └── services/            # Ingestion, RAG retrieval, YouTube transcripts, LLM adapters
│   ├── tests/                   # Pytest async test suite (Auth, RBAC, Ingestion, Chat, Webhooks)
│   ├── .env.example             # Environment configuration template
│   ├── Dockerfile               # Backend container image
│   ├── requirements.txt         # Python dependencies
│   └── openapi.json             # Introspected OpenAPI 3.1 specification
├── frontend/
│   └── src/
│       ├── mocks/               # Realistic mock data and mock API client for Lovable
│       ├── components/          # Layout + view components (mobile-first, WCAG 2.2 AA)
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

`alembic upgrade head` creates every one of the 50 tables. The server also calls
`create_all()` at startup for convenience, but that only adds *missing tables* - it
never ALTERs an existing one. So if the app reports schema drift at boot it prints the
missing columns and, in production, refuses to start: run `alembic upgrade head`.
Rebuilding a throwaway development database:

```powershell
cd backend
Remove-Item nexus_dev.db -ErrorAction SilentlyContinue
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

The suite (41 files under `backend/tests/`) covers:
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
- Listing copy must not assert legal title, OC/CC, ROI or dues status it cannot verify.

`.github/workflows/ci.yml` runs the backend suite, `alembic upgrade head`, the frontend
`tsc && vite build`, the design audit (`frontend/scripts/design_audit.py`), an OpenAPI
drift check on the committed `openapi.json`, and a placeholder-content scan of `dist`
on every push to `master`.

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

---

## 🔐 Default Seed Credentials

After running the seed script, you can test endpoints with these pre-configured accounts:

| Role | Email | Password | Access Capabilities |
|---|---|---|---|
| **Owner** | `owner@nexus.ai` | `Password123!` | Full control, invite/manage members, workspace billing, all edits |
| **Editor** | `editor@nexus.ai` | `Password123!` | Upload documents, add YouTube videos, chat, create tasks & reports |
| **Viewer** | `viewer@nexus.ai` | `Password123!` | Search, query chat, view citations & documents (read-only) |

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

Inbound automations authenticate using the shared secret header:

```bash
curl -X POST "http://localhost:8000/api/v1/webhooks/n8n/<workspace_id>" \
  -H "Content-Type: application/json" \
  -H "X-Nexus-Secret: nexus_n8n_secure_webhook_shared_key" \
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

