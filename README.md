# AURELIA — Autonomous AI Real Estate OS & Global CRM
*(Powered by NEXUS Engine)*

> **World's First Autonomous AI Real Estate Agent, Evidence-First Operating System & Global CRM**  
> Borderless multi-asset operating system uniting all 15 Master Blueprint Modules, 11 Deep Research Architecture & Safety Frameworks across 60+ Indian & International Cities (India, UAE, UK, USA, Singapore), backed by a multi-stream monetization engine.

---

## 🏛️ System Architecture Overview

```
                        ┌─────────────────────────────────────────────────────────┐
                        │        AURELIA GLOBAL COMMAND CENTER (7 ROLES)          │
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
                                  │   44 Models • 119 Schemas • 94 API │
                                  └─────────────────┬─────────────────┘
                                                    │
                                  ┌─────────────────┴─────────────────┐
                                  │   POSTGRESQL + PGVECTOR / SQLITE  │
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
5. **Cost-First Modular AI**: Seamlessly switches between local zero-cost models (`mock`, `ollama`) and cloud providers (`openai`, `anthropic`).
6. **Mobile-First UX**: Responsive touch-friendly layout with 44px touch targets, sticky keyboard safe-area padding, and PWA readiness.
7. **Production Automation**: Inbound authenticated webhooks for n8n pipelines (`X-Nexus-Secret` verification) and immutable audit trails.

---

## 📁 Repository Structure

```
nexus/
├── backend/
│   ├── alembic/                 # Database migrations (PostgreSQL + pgvector)
│   ├── app/
│   │   ├── api/                 # API routers
│   │   │   └── v1/              # Endpoints: auth, workspaces, documents, youtube, chat, memory, tasks, reports, webhooks, admin
│   │   ├── core/                # Config, Database, Security, RBAC, Middleware
│   │   ├── models/              # SQLAlchemy 2.0 async models (15 core entities)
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
│       ├── tokens/              # Mobile-first design tokens (WCAG 2.2 AA)
│       └── types/               # TypeScript interfaces matching backend schemas
├── docs/
│   ├── API_CONTRACT_LOVABLE.md  # Detailed API contract summary for frontend integration
│   ├── FRONTEND_SPEC.md         # Component tree, page specs, and mobile navigation
│   ├── LOVABLE_PROMPTS.md       # Production prompts for Lovable.dev page scaffolding
│   └── PHASE_CHECKLIST.md       # Milestone gates and verification checklists
├── docker-compose.yml           # Multi-container orchestration (Postgres pgvector, Redis, MinIO, API)
└── openapi.json                 # Root OpenAPI 3.1 schema
```

---

## 🛠️ Quickstart Guide

### 1. Run with Docker Compose (Recommended)

To launch the full backend stack (PostgreSQL with pgvector, Redis, MinIO S3, and FastAPI):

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

# Run database migrations
alembic upgrade head

# Seed initial test data (Alex Mercer Owner, Documents, Citations, Tasks)
python app/seeds/seed_data.py

# Launch FastAPI development server
uvicorn app.main:app --reload --port 8000
```

---

### 3. Run Automated Tests

The test suite runs against an isolated async in-memory SQLite database:

```bash
cd backend
.\venv\Scripts\pytest -v
```

All 8 test suites cover:
- Registration, login, profile, and invalid credential handling.
- Owner vs Editor vs Viewer RBAC permission barriers.
- File upload format validation (PDF/DOCX/MD vs disallowed types).
- RAG question-answering with citation link generation.
- Thumbs up/down feedback logging.
- n8n webhook authentication and automated task trigger.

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
# 1. Zero-Cost Mock Mode (Default - runs offline without API keys)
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

