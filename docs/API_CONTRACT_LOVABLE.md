# Teyrano — API Contract Summary for Lovable

## Base URL
- **Local Dev:** `http://localhost:8000/api/v1`
- **Header for Auth:** `Authorization: Bearer <access_token>`
- **Header for n8n Webhook:** `X-Teyrano-Secret: <shared_webhook_key>` (the legacy
  `X-Nexus-Secret` alias is accepted until 2027-02-01 and rejected after; the check is
  enforced in `backend/app/api/v1/webhooks.py`)

---

## 1. Authentication
| Method | Endpoint | Description | Request Body | Response |
|---|---|---|---|---|
| `POST` | `/auth/register` | Register new user + default workspace | `{ email, name, password }` | `{ access_token, token_type, expires_in }` |
| `POST` | `/auth/login` | Authenticate with credentials | `{ email, password }` | `{ access_token, token_type, expires_in }` |
| `POST` | `/auth/logout` | Invalidate current session | none | `{ message }` |
| `GET` | `/auth/me` | Fetch active user profile | none | `{ id, email, name, created_at }` |

---

## 2. Workspaces & RBAC
| Method | Endpoint | Description | Request Body | Role Required |
|---|---|---|---|---|
| `GET` | `/workspaces` | List all user workspaces | none | Authenticated |
| `POST` | `/workspaces` | Create new workspace | `{ name }` | Authenticated |
| `GET` | `/workspaces/{id}` | Workspace details | none | Viewer |
| `PATCH` | `/workspaces/{id}` | Update name or plan | `{ name?, plan? }` | Owner |
| `GET` | `/workspaces/{id}/members` | List members & roles | none | Viewer |
| `POST` | `/workspaces/{id}/members` | Add member | `{ email, role }` | Owner |
| `PATCH` | `/workspaces/{id}/members/{user_id}` | Change member role | `{ role }` | Owner |
| `DELETE` | `/workspaces/{id}/members/{user_id}` | Remove member | none | Owner |

---

## 3. Documents & Knowledge Ingestion
| Method | Endpoint | Description | Request / Form | Role Required |
|---|---|---|---|---|
| `POST` | `/workspaces/{id}/documents/upload` | Upload PDF, DOCX, TXT, MD | Multipart `file` | Editor |
| `GET` | `/workspaces/{id}/documents` | List documents (filterable) | `?status_filter=&type_filter=` | Viewer |
| `GET` | `/documents/{id}` | Get document metadata | none | Authenticated |
| `DELETE` | `/documents/{id}` | Delete doc + chunks | none | Editor |
| `POST` | `/documents/{id}/reindex` | Trigger incremental reindex | none | Editor |
| `GET` | `/documents/{id}/chunks` | Inspect indexed chunks | none | Authenticated |
| `GET` | `/documents/{id}/status` | Check indexing progress | none | Authenticated |

---

## 4. YouTube Research & Transcripts
| Method | Endpoint | Description | Request Body | Role Required |
|---|---|---|---|---|
| `POST` | `/workspaces/{id}/youtube` | Ingest YouTube video | `{ video_url, title? }` | Editor |
| `GET` | `/workspaces/{id}/youtube` | List YouTube transcripts | none | Viewer |
| `GET` | `/youtube/{id}` | Transcript details | none | Authenticated |
| `POST` | `/youtube/{id}/reprocess` | Refresh video transcript | none | Editor |

---

## 5. AI Chat & RAG Citations
| Method | Endpoint | Description | Request Body | Response Highlight |
|---|---|---|---|---|
| `POST` | `/workspaces/{id}/chat/sessions` | Create chat session | `{ title? }` | `{ id, workspace_id, title }` |
| `GET` | `/workspaces/{id}/chat/sessions` | List sessions | none | List of sessions |
| `POST` | `/chat/sessions/{id}/messages` | Send message (executes RAG) | `{ content }` | `{ id, role, content, citations: [...], ai_generated, model_provider }` |
| `GET` | `/chat/sessions/{id}/messages` | Session history | none | Chronological message array |
| `POST` | `/chat/messages/{id}/feedback` | Rate response | `{ feedback: "thumbs_up" \| "thumbs_down" }` | `{ feedback }` |

### Citation Schema
```json
{
  "id": "cit_uuid",
  "document_id": "doc_uuid",
  "chunk_id": "chk_uuid",
  "quote": "Verbatim quote snippet from chunk",
  "page": 4,
  "timestamp": 45.2,
  "document_title": "System Architecture.pdf"
}
```


### Message provenance (read this before rendering an answer)

Every assistant message carries where its text came from, so the UI can never present
invented output as an AI answer:

| Field | Meaning | Rendering rule |
|---|---|---|
| `ai_generated: true` | a configured model produced `content` | show normally, render `citations` |
| `ai_generated: false` | no answer was generated (provider unavailable, or `mock` dev config) | show a "Not AI-generated" badge, state the reason, and expect `citations: []` |
| `ai_generated: null` | row predates provenance tracking (seed data, legacy rows) | show "Provenance not recorded" |

`model_provider` names the provider that was configured (`openai`, `anthropic`,
`ollama`, ...). The invariant is **no answer generated => no citations**: the backend
never attaches retrieved sources to text it did not generate. Report generation and
task extraction answer **HTTP 503** rather than storing fabricated rows, and a document
whose embeddings failed comes back as `status: "failed"` with `error_message` set.

---

## 6. Long-Term Memory (Editable & Consensual)
| Method | Endpoint | Description | Request Body |
|---|---|---|---|
| `GET` | `/workspaces/{id}/memory` | List memory facts | none |
| `POST` | `/workspaces/{id}/memory` | Store new fact | `{ key, value, editable, consent }` |
| `PATCH` | `/memory/{id}` | Update fact or consent | `{ key?, value?, consent? }` |
| `DELETE` | `/memory/{id}` | Permanently purge fact | none |

---

## 7. Tasks & AI Action Items
| Method | Endpoint | Description | Request Body |
|---|---|---|---|
| `GET` | `/workspaces/{id}/tasks` | List tasks | `?status_filter=todo\|in_progress\|done` |
| `POST` | `/workspaces/{id}/tasks` | Create task manually | `{ title, description?, assignee?, due_date? }` |
| `PATCH` | `/tasks/{id}` | Update status / info | `{ status?, title?, description? }` |
| `DELETE` | `/tasks/{id}` | Remove task | none |
| `POST` | `/tasks/generate-from-message/{message_id}` | Extract task from chat message | none |

---

## 8. Reports & Knowledge Synthesis
| Method | Endpoint | Description | Request Body |
|---|---|---|---|
| `GET` | `/workspaces/{id}/reports` | List reports | none |
| `POST` | `/workspaces/{id}/reports` | Generate report | `{ type: "executive"\|"analytics", format: "markdown" }` |
| `GET` | `/reports/{id}` | View report | none |
| `GET` | `/reports/{id}/export?format=csv\|pdf` | Download export file | none (returns file attachment) |

---

## 9. Automations & n8n Inbound Webhook
| Method | Endpoint | Description | Headers & Payload |
|---|---|---|---|
| `POST` | `/webhooks/n8n/{workspace_id}` | Inbound workflow trigger | `X-Teyrano-Secret: <secret>`<br>`{ "event": "task.create"\|"chat.query", "data": {...} }` |
| `GET` | `/workspaces/{id}/automations` | List integrations | none |
| `POST` | `/workspaces/{id}/automations` | Add integration | `{ provider: "n8n", config: {...} }` |
| `GET` | `/automations/{id}/runs` | Execution history | none |

---

## 10. Admin & Observability
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | System health check (DB, Redis, Storage) |
| `GET` | `/admin/jobs` | Monitor background indexing jobs |
| `GET` | `/admin/failed-jobs` | Triage failed extraction/indexing jobs |
| `GET` | `/admin/audit` | View immutable audit logs |
| `GET` | `/admin/usage` | High-level workspace, document & chunk usage stats |

---

## 11. Consent-Only Listing Intake (S25)

**Push only.** The owner supplies a file; the platform never fetches a URL, so there is
no server-side scraping and no request for anybody to abuse. The accepted file is the
shape `teyrano_firecrawl_import.py` already writes — `{ site, generated_at, count,
listings: [ { source: { url, type, tool, consent: { basis, confirmed_by } }, title,
purpose, type, price, currency, beds, baths, sqft, address, permit, tags, photos,
checks_done, status, ... } ] }`.

| Method | Endpoint | Description | Result |
|---|---|---|---|
| `POST` | `/imports/` | Take one owner-supplied listing file | `201` with the batch report; `200` + `duplicate: true` if this account already pushed it |
| `GET` | `/imports/` | This account's batches, newest first | `200` `[]` for an account that has never imported |
| `GET` | `/imports/{batch_id}` | One batch with its per-item report | `200` own batch; `404` for anybody else's (never `403`, which would confirm the file exists) |

Refusals, all decided **before anything is written** — `detail` is an object
`{ code, reason }`, so a policy refusal is distinguishable from a malformed request
(FastAPI's own validation errors are a list under the same status):

| Status | `code` | When |
|---|---|---|
| `422` | `portal_source_blocked` | The declared site, or any item's page, is a listing portal (32-domain server-side blocklist, matched on the registrable domain *and* its subdomains) |
| `422` | `consent_basis_missing` | No item and no batch states a basis. There is no default basis |
| `422` | `consent_basis_unknown` | A basis outside `site_owner`, `written_permission`, `public_record`, `licensed`, `owner_consent` |
| `422` | `consent_basis_conflict` | One file asserts two different rights |
| `422` | `source_url_invalid` | Not an http(s) public domain (`file:`, an IP literal, `localhost`) |
| `413` | `batch_too_large` | More than 200 listings in one file |

Per item, `report.items[]` says which of three things happened, and never guesses:
`draft_created` (with `property_id` / `listing_id`), `needs_fields` (with the exact
field names — an unstated price is not zero, an unmappable `purpose` or `type` is not
`other`), or `refused`. `warnings[]` names what the file left unknown: a `beds: 0` read
back as *not stated* rather than a studio, an area whose basis (carpet or built-up) was
never given, a `checks_done: 7` this endpoint has no authority to file, photo URLs held
in the report instead of published, and a city nobody set — which is why the home gets no
market page.

What an accepted item becomes: `Property` (`owner_id` = the caller, `SELF_DECLARED`,
`is_verified = false`, `trust_score = 0`) + `Listing` (`status = DRAFT`, `seller_id` =
the caller, `listing_health_score = 0`). No `VerificationRecord`, no `VerificationEvent`,
no `PropertyMedia`. `POST /listings/{id}/go-live` remains the only route to `ACTIVE`, and
it still refuses a home with no evidence.
