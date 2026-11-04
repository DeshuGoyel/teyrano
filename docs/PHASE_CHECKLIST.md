# Teyrano — Phase-wise Delivery Checklist & Milestone Gates

## Legend
- [x] Completed & Verified
- [ ] Staged for Next Phase Sprint

---

## Backend Roadmap & Verification Checklist

### Phase 0: Foundation (Days 1–3) — COMPLETED
- [x] Repository monorepo structure created.
- [x] Docker Compose configured (Postgres 15 with pgvector, Redis 7, MinIO S3, FastAPI service).
- [x] Environment configuration (`.env.example` with zero-cost defaults: local storage, mock providers that refuse to fabricate answers and are rejected in production).
- [x] SQLAlchemy 2.0 async models - 50 mapped entities, 15 of them core:
  - User, Workspace, Membership, Document, Chunk, Transcript, ChatSession, Message, Citation, Task, Report, Memory, Job, AuditLog, Integration.
- [x] Alembic chain `001..012` (single head) plus async `env.py`. `005a_property_os_schema`
      added the Property OS, CRM, deal-room and agent tables that only `create_all()` had
      ever made, so `alembic upgrade head` now builds a complete database on Postgres and
      SQLite; startup and the seed refuse a database that is behind the models.
- [x] Seed data script (`app/seeds/seed_data.py`) with Owner/Editor/Viewer users, sample documents, chunks, and citations.
- [x] OpenAPI 3.1 JSON specification exported for Lovable frontend integration.
- [x] Core test suite with Pytest & AsyncClient passing 100%.
- [x] AI output provenance: every assistant message records `ai_generated` / `model_provider`, and a degraded or fixture answer is labelled instead of dressed up with citations.
- [x] CI workflow (`.github/workflows/ci.yml`): backend pytest + Alembic head/migration check, frontend tsc + build, design audit, placeholder-content scan of `dist`, OpenAPI drift check, brand/placeholder hygiene scan.
- [x] Deployment honesty check (`backend/scripts/honesty_smoke.py`): asserts the running API labels what it cannot know, and exits non-zero otherwise.

### Phase 1: Auth & RBAC (Week 1)
- [x] Register (`/auth/register`), Login (`/auth/login`), Logout (`/auth/logout`), Profile (`/auth/me`).
- [x] Bcrypt password hashing & signed JWT tokens.
- [x] Workspace multi-tenancy & membership management.
- [x] Role-Based Access Control dependency (`RoleChecker` for Owner, Editor, Viewer).
- [x] Security middleware: IP rate limiting (100 req/min) & security headers (`nosniff`, `DENY`, `XSS`).
- [x] Immutable audit trail logging (`log_audit_event`).

### Phase 2: Ingestion Pipeline (Week 2)
- [x] Multi-format upload validation (PDF, DOCX, TXT, MD).
- [x] Cryptographic SHA-256 checksum deduplication & incremental indexing.
- [x] Text extraction: `pypdf` for PDFs, `python-docx` for Word, utf-8 decoding for markdown/text.
- [x] Overlapping sliding window chunking with page number tracking.
- [x] YouTube transcript ingestion with interval timestamps (`timestamp_start`, `timestamp_end`).
- [x] Background job tracking (`Job` model with progress percentage and error triage).
- [x] Document reindex endpoint (`/documents/{id}/reindex`).

### Phase 3: RAG, Memory, Tasks, & Reports (Weeks 3–4)
- [x] Dense vector cosine similarity search with keyword bonus reranking.
- [x] RAG generation with privacy assurance (zero training on user data).
- [x] Verbatim citation generation linked to source document, chunk, page, and video timestamp.
- [x] Chat message feedback tracking (`thumbs_up` / `thumbs_down`).
- [x] Editable fact memory with explicit consent toggle (`/workspaces/{id}/memory`).
- [x] Action item extraction from chat messages to tasks (`/tasks/generate-from-message/{id}`).
- [x] Task management with status progression (`todo`, `in_progress`, `done`).
- [x] Executive summary and analytics report generation with CSV/PDF export.

### Phase 4: Automations & Admin (Week 5)
- [x] Inbound n8n authenticated webhook (`/webhooks/n8n/{workspace_id}`) with `X-Teyrano-Secret` verification (the legacy `X-Nexus-Secret` alias is accepted until 2027-02-01, then refused).
- [x] Automated workflow event handlers (`task.create`, `chat.query`).
- [x] Integration listing and run history monitoring (`/automations/{id}/runs`).
- [x] Health check endpoint (`/health`).
- [x] Admin triage endpoints: `/admin/jobs`, `/admin/failed-jobs`, `/admin/audit`, `/admin/usage`.

### Phase 5: Production Hardening (Weeks 6–8)
- [ ] Load testing with k6 (Target: 250 concurrent chat queries, <150ms p95 latency).
- [ ] Automated RAG evaluation with RAGAS (Ground truth citation recall >95%).
- [ ] Sentry error monitoring and OpenTelemetry trace exporter.
- [ ] S3 object storage production bucket lifecycle rules.

---

## Frontend Roadmap & Verification Checklist

### Phase 0: Design System & Mock API (Days 1–2) — COMPLETED
- [x] Design tokens configured (`designTokens.ts`: dark slate neutral, electric indigo accent, 44px min touch targets).
- [x] Full TypeScript API contracts matching backend OpenAPI schema (`types/api.ts`).
- [x] Realistic mock dataset (`mockData.ts`: Owner/Editor/Viewer users, documents, citations, tasks, memory, runs).
- [x] Mock API client with network delay emulation and error handling (`mockApi.ts`).
- [x] Mobile navigation behavior specification (Fixed 5-item bottom nav + desktop collapsible sidebar).

### Phase 1: Auth & Dashboard Shell (Week 1)
- [x] Login and registration flow spec with role explanation.
- [x] Top sticky mobile header with workspace dropdown and colored role badges.
- [x] Dashboard metric cards: Total indexed resources, chunks, tasks, and failed jobs status.
- [x] 44px touch-friendly quick action buttons.
- [x] Reassuring privacy guarantee callout.

### Phase 2: Knowledge Library & YouTube Research (Week 2)
- [x] Drag & drop file upload zone with mobile camera scan support.
- [x] Document listing with filter pills (Type, Status) and 3-dots action menu.
- [x] Chunk inspector bottom sheet for mobile.
- [x] YouTube video ingest modal and URL validator.
- [x] Timestamped transcript timeline with one-tap quote copy.

### Phase 3: AI Chat, Precision Citations & Memory (Weeks 3–4)
- [x] Chat session switcher chips.
- [x] Assistant response bubble rendering markdown and citation pills.
- [x] Interactive citation drawer showing exact quote snippet, document title, and page/timestamp.
- [x] One-tap "Convert to Task" button on assistant messages.
- [x] Memory management UI with fact editing and consent toggle switches.

### Phase 4: Tasks & Reports (Week 5)
- [x] Dual-mode task interface: 3-column Kanban for desktop, segmented tabs for mobile.
- [x] Link badge showing tasks originated from chat citations.
- [x] Report synthesizer with Markdown preview and CSV/PDF export buttons.

### Phase 5: Automations, Settings & Admin (Week 6)
- [x] n8n automation dashboard with webhook URL copy button and secret instructions.
- [x] Run history execution log table.
- [x] Member management with role assignment (Owner only).
- [x] Immutable audit log inspection table.

### Phase 6: PWA, Accessibility & Final QA (Weeks 7–8)
- [ ] PWA service worker with offline shell caching.
- [ ] Accessibility audit: axe-core passing WCAG 2.2 AA standards.
- [ ] Lighthouse Mobile performance score >90.
- [ ] Cross-browser verification on iOS Safari, Android Chrome, desktop Firefox/Chrome.
