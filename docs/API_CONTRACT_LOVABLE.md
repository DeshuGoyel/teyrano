# Teyrano — API Contract Summary for Lovable

## Base URL
- **Local Dev:** `http://localhost:8000/api/v1`
- **Header for Auth:** `Authorization: Bearer <access_token>`
- **Header for n8n Webhook:** `X-Nexus-Secret: <shared_webhook_key>`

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
| `POST` | `/webhooks/n8n/{workspace_id}` | Inbound workflow trigger | `X-Nexus-Secret: <secret>`<br>`{ "event": "task.create"\|"chat.query", "data": {...} }` |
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
