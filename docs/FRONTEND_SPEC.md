# Teyrano — Frontend Specification & Architecture

## 1. Component Tree Architecture

```
App
├── QueryClientProvider (TanStack Query)
├── AuthProvider (JWT, Current User, Roles)
├── WorkspaceProvider (Active Workspace, Switcher)
├── ToastProvider (Sonner / Toast notifications)
└── Router / AppShell
    ├── DesktopSidebar (Collapsible, Hidden on <768px)
    │   ├── WorkspaceSwitcher
    │   ├── NavigationLinks
    │   │   ├── Dashboard (Overview, Stats, Quick Actions)
    │   │   ├── Knowledge Library (Docs, PDFs, Chunks)
    │   │   ├── YouTube Research (Transcripts, Video Citations)
    │   │   ├── AI Chat (Sessions, Messages, Citations Drawer)
    │   │   ├── Tasks (Kanban / List, Chat Action Items)
    │   │   ├── Reports (Synthesizer, Export PDF/CSV)
    │   │   ├── Memory (Facts, Consent Toggles)
    │   │   ├── Automations (n8n Webhook Manager, Run Logs)
    │   │   └── Settings & Admin (Members, Audit Logs, Usage)
    │   └── UserProfileFooter
    ├── MobileHeader (Sticky top on <768px)
    │   ├── WorkspaceDropdown
    │   └── ActiveRoleBadge (Owner / Editor / Viewer)
    ├── MainContentArea (Scrollable container, safe area padding)
    │   └── [Active Page View]
    │       ├── DashboardView
    │       ├── KnowledgeLibraryView
    │       │   ├── FileUploadDropzone (Camera/File picker, 44px min target)
    │       │   ├── DocumentTable / MobileCards
    │       │   └── ChunkInspectorModal
    │       ├── YouTubeResearchView
    │       │   ├── AddVideoInput
    │       │   └── TimestampedTranscriptTimeline
    │       ├── ChatView
    │       │   ├── MessageList
    │       │   │   ├── UserBubble
    │       │   │   └── AssistantBubble
    │       │   │       ├── FormattedMarkdown
    │       │   │       ├── CitationPills (Click to inspect source)
    │       │   │       ├── ThumbsFeedback
    │       │   │       └── CreateTaskButton
    │       │   ├── CitationDrawer (Slide-up sheet on mobile, right panel on desktop)
    │       │   └── StickyChatComposer (Safe-area inset, 44px touch targets)
    │       ├── TaskBoardView (Kanban Columns / Mobile Tabbed View)
    │       ├── ReportsView (Markdown preview, CSV/PDF download buttons)
    │       ├── MemoryView (Editable Fact Cards, Consent Toggles)
    │       ├── AutomationsView (n8n Status, Webhook URL with Copy button, Run Table)
    │       └── AdminSettingsView (Role management, Audit table, Usage metrics)
    └── MobileBottomNav (Fixed bottom on <768px, 44px touch targets)
        ├── Home (Dashboard)
        ├── Library (Knowledge & YouTube)
        ├── Chat (AI Brain)
        ├── Tasks
        └── More (Slide-up menu for Reports, Memory, Automations, Settings)
```

---

## 2. Page-by-Page Specifications

### 2.1 Auth & Onboarding
- **Route:** `/login`, `/register`
- **Elements:** Email input, Password input, Name (registration), Submit button, Switch mode link.
- **Role Info Card:** Explains Owner (full control & billing), Editor (ingest, edit, tasks), Viewer (read-only queries).
- **Validation:** Zod client validation (email format, 8+ character password).
- **States:** Idle, Submitting (spinner), Error banner (e.g. 401 Invalid Credentials).

### 2.2 Dashboard
- **Route:** `/` or `/dashboard`
- **Key Metrics Row:** Total Indexed Resources, Verified Chunks (e.g. 1,420), Active Tasks, Failed Jobs (0 banner).
- **Quick Actions:** Single tap buttons:
  - "Upload Document" (opens file sheet)
  - "Add YouTube Video" (opens URL modal)
  - "Ask Teyrano" (jumps to chat)
  - "New Task" (opens task dialog)
- **Recent Activity Feed:** Real-time stream of indexed documents, chat queries, and completed tasks.

### 2.3 Knowledge Library
- **Route:** `/library`
- **Upload Dropzone:** Drag-and-drop or tap to select PDF, DOCX, TXT, MD. Supports mobile native file picker and camera document scan.
- **List/Card View:** Displays title, file type badge (`PDF`, `DOCX`, `MD`), size, indexing status badge (`Indexed`, `Processing`, `Failed`).
- **Actions:** Inspect Chunks, Reindex, Delete (disabled for Viewers).
- **Chunk Inspector Drawer:** Slide-up sheet showing chunk text, page numbers, and embedding dimensions.

### 2.4 YouTube Research
- **Route:** `/youtube`
- **Add Video:** Paste YouTube URL. Automatically validates URL format.
- **Transcript Timeline:** Displays timestamped intervals (e.g. `[01:14]`). Clicking any interval highlights the citation chunk and provides copyable quote.
- **Reprocess Button:** Refreshes transcript and embeddings.

### 2.5 AI Chat & Precision Citations
- **Route:** `/chat` or `/chat/:id`
- **Session Selector:** Horizontal scroll chip selector on mobile, sidebar list on desktop.
- **Chat Feed:** Clean bubble layout. Assistant messages render markdown, code blocks, and **Citation Pills**.
- **Citation Click Interaction:**
  - Clicking `[Source 1: Architecture Whitepaper, Page 4]` opens the **Citation Drawer**.
  - Highlights exact verbatim quote, document source, and timestamp.
- **Interactive Actions:**
  - "Convert to Task" button on assistant responses.
  - Thumbs up / down feedback buttons.
- **Sticky Composer:** Attached above mobile keyboard with safe area padding.

### 2.6 Tasks & Action Items
- **Route:** `/tasks`
- **View Toggle:** Kanban board on desktop / Tablet; Segmented Tab control (`To Do`, `In Progress`, `Done`) on mobile.
- **Task Card:** Title, assignee badge, due date, status dropdown.
- **Source Link:** Indicates if task was auto-generated from chat message with direct link.

### 2.7 Reports & Knowledge Synthesis
- **Route:** `/reports`
- **Synthesizer:** Select report type (`Executive Summary`, `Analytics`, `Operational`).
- **Export Toolbar:** Single-click export as PDF (`.pdf`) or CSV (`.csv`).

### 2.8 Memory Management & Privacy Consent
- **Route:** `/memory`
- **Privacy Notice:** "Zero user data is used for model training. All stored memory is editable or revocable at any time."
- **Fact Cards:** Key, Value, Editable badge, and **Consent Toggle Switch**.
- **Actions:** In-line edit, toggle consent off, or permanently delete.

### 2.9 Automations (n8n Integration)
- **Route:** `/automations`
- **n8n Status Widget:** Active connection status, Webhook endpoint URL with 1-click Copy, Secret header info (`X-Teyrano-Secret`).
- **Execution Run History:** Table showing triggered events (`document.indexed`, `task.create`), timestamp, duration, status.

### 2.10 Admin & Workspace Settings
- **Route:** `/settings`
- **Member Management:** Invite email, Role selector (`Owner`, `Editor`, `Viewer`), Member table.
- **Audit Logs:** Immutable stream of platform events with user ID and timestamp.
- **Platform Usage:** Multi-tenant resource counts.

---

## 3. Mobile Navigation & Touch Behavior
- **Bottom Navigation Bar:** 5 icon/label items (`Home`, `Library`, `Chat`, `Tasks`, `More`).
- **Touch Target Size:** Strict minimum 44px × 44px for every button, icon, and input element.
- **No Horizontal Scroll:** `overflow-x: hidden` enforced on viewport; responsive wrapping everywhere.
- **Safe Area Insets:** `env(safe-area-inset-bottom)` used on bottom nav and chat composer for notched phones.
- **Pull to Refresh:** Supported on dashboard and document lists via touch gesture.

---

## 4. Role-Based UI Permission Matrix

| Feature / UI Element | Owner | Editor | Viewer |
|---|:---:|:---:|:---:|
| View Dashboard & Metrics | Yes | Yes | Yes |
| Query Chat & View Citations | Yes | Yes | Yes |
| View Knowledge & Transcripts | Yes | Yes | Yes |
| View Memory & Tasks | Yes | Yes | Yes |
| Upload Documents & YouTube | Yes | Yes | Disabled / Hidden |
| Edit / Delete Documents | Yes | Yes | Disabled / Hidden |
| Create / Update Tasks | Yes | Yes | Read-Only |
| Edit / Add Memory Facts | Yes | Yes | Read-Only |
| Configure n8n Automations | Yes | Yes | Hidden |
| Workspace Settings & Members | Full Control | Hidden | Hidden |
| Billing & Delete Workspace | Full Control | Hidden | Hidden |

---

## 5. Real API Integration Plan

1. **Environment Configuration:**
   - Base URL configured via `VITE_API_URL` (defaulting to `http://localhost:8000/api/v1`).
2. **Central HTTP Client:**
   - Centralized `fetch` / `axios` client with automatic Bearer token injection from `localStorage` / Secure Cookie.
3. **HTTP Status Handling:**
   - `401 Unauthorized`: Clears auth token, redirects to `/login` with return URL.
   - `403 Forbidden`: Displays toast notification: "Action restricted by your workspace role."
   - `404 Not Found`: Shows contextual empty state with back button.
   - `429 Rate Limit`: Displays toast: "Request limit reached. Backing off for 60 seconds."
   - `500 Server Error`: Shows friendly error state with retry button.
4. **Optimistic Updates:**
   - Tasks status toggle and memory updates update local UI immediately and rollback on network failure.
