# Teyrano — Production Prompts for Lovable.dev

Use these prompts directly in Lovable.dev to scaffold each page and component.

---

### Prompt 1: Design System & Mobile-First App Shell
```markdown
Create a mobile-first, high-performance responsive application shell for "Teyrano — Personal AI Brain".

Design System & Palette:
- Theme: Calm dark slate theme (Background: #0B0F17, Card: #1A2234, Elevated: #222C42, Border: rgba(255,255,255,0.08)).
- Accent Color: Electric Indigo (#6366F1, hover: #4F46E5, light glow: rgba(99,102,241,0.2)).
- Typography: Inter, clean, accessible contrast (WCAG 2.2 AA).
- Touch Targets: Strict minimum 44px × 44px for every button, icon, and nav tab.
- Mobile Constraints: Strict overflow-x: hidden. No horizontal scrolling. Safe area insets (env(safe-area-inset-bottom)).

Navigation Layout:
- On desktop (>=768px): Collapsible left sidebar with Workspace Switcher at top, links (Dashboard, Knowledge Library, YouTube Research, AI Chat, Tasks, Reports, Memory, Automations, Settings), and User Profile card at the bottom.
- On mobile (<768px):
  - Sticky top header showing current workspace dropdown and active role badge (Owner: Purple, Editor: Blue, Viewer: Green).
  - Fixed bottom navigation bar with 5 items: "Home" (Dashboard), "Library", "Chat" (highlighted with accent glow), "Tasks", and "More" (opens slide-up sheet with Reports, Memory, Automations, Settings).

Use TanStack Query for data fetching with mockApi.ts as the initial data provider.
```

---

### Prompt 2: Dashboard Overview
```markdown
Build the mobile-first Dashboard page for Teyrano.

Components:
1. Header Stat Cards (2x2 grid on mobile, 4 columns on desktop):
   - Total Indexed Resources (e.g. 5 assets)
   - Verified Knowledge Chunks (e.g. 1,420 chunks)
   - Active Tasks (e.g. 3 tasks)
   - Failed Jobs Banner (Green checkmark if 0 failed, red banner with retry button if > 0).
2. Quick Actions Strip (Horizontal scroll on mobile, flex row on desktop with 44px buttons):
   - "Upload Document" (triggers file picker)
   - "Add YouTube" (opens modal)
   - "Ask Teyrano" (navigates to /chat)
   - "New Task" (opens task dialog)
3. Zero-Training Privacy Guarantee Banner:
   - Subtle reassuring callout: "Privacy Assured: User data is never used to train foundation models."
4. Recent Activity Stream:
   - List of recent indexing operations, chat queries, and completed tasks with timestamp badges.
```

---

### Prompt 3: Knowledge Library & Document Ingestion
```markdown
Build the Knowledge Library page for Teyrano.

Features:
1. File Upload Dropzone:
   - Supports drag & drop and tap to select (.pdf, .docx, .txt, .md).
   - On mobile, supports camera document capture and file picker.
   - Max file size: 25MB. Displays file size validation and progress bar during upload.
2. Filter & Search Bar:
   - Search input for document title.
   - Type filter pills (All, PDF, DOCX, Markdown).
   - Status filter pills (Indexed, Processing, Failed).
3. Document List / Card View:
   - Mobile: Responsive card list.
   - Desktop: Clean data table.
   - Columns/Fields: Title, Type badge, File size, Status badge, Date added, and 3-dots action menu (Inspect Chunks, Reindex, Delete).
   - RBAC check: Delete and Reindex actions are disabled for Viewer role.
4. Chunk Inspector Drawer:
   - Slide-up bottom sheet on mobile, right drawer on desktop.
   - Displays all parsed semantic chunks, page numbers, and chunk index numbers.
```

---

### Prompt 4: YouTube Research & Transcript Viewer
```markdown
Build the YouTube Research page for Teyrano.

Features:
1. Add Video Section:
   - Input field for YouTube video URL.
   - "Fetch & Index Transcript" button.
   - Validates YouTube URL patterns (standard watch, shortened youtu.be, and shorts).
2. Video Transcript Cards:
   - Displays video thumbnail placeholder, video title, and language badge (en).
   - Indexing status badge (Indexed, Processing).
3. Timestamped Transcript Timeline:
   - Chronological segments with timestamp pills (e.g. `[01:15]`).
   - Tapping a timestamp highlights the segment quote and provides a "Copy Citation" button.
   - "Reprocess Video" button to refresh embeddings.
```

---

### Prompt 5: AI Chat & Precision Citations Drawer
```markdown
Build the AI Chat interface with precision RAG citations for Teyrano.

Features:
1. Session Management:
   - Mobile: Horizontal scrollable session chips.
   - Desktop: Chat sessions panel with "New Chat" button.
2. Message Stream:
   - User Bubble: Right-aligned, dark elevated background.
   - Assistant Bubble: Left-aligned, markdown formatting, syntax highlighted code blocks.
   - Citation Pills: Displayed below or inline with claims (e.g. `[Source 1: Architecture Whitepaper, p. 4]`).
   - Action toolbar on each assistant message:
     - Thumbs up / Thumbs down feedback buttons.
     - "Convert to Task" button (calls task generator).
     - Copy message button.
3. Interactive Citation Drawer / Sheet:
   - Clicking any Citation Pill slides open a drawer showing:
     - Document Title & Type icon.
     - Page number (for PDF/DOCX) or Video Timestamp (for YouTube).
     - Exact verbatim quote snippet highlighted in context.
4. Sticky Chat Composer:
   - Fixed to bottom with safe-area padding.
   - Input auto-resizes. Send button (minimum 44px touch target).
```

---

### Prompt 6: Tasks Board (Kanban & Mobile Tabs)
```markdown
Build the Tasks Management page for Teyrano.

Features:
1. View Modes:
   - Desktop / Tablet: 3-column Kanban Board (To Do, In Progress, Done) with drag-and-drop.
   - Mobile: Segmented Tab bar switching between "To Do", "In Progress", and "Done" with clean vertical cards.
2. Task Card:
   - Title, Description, Assignee avatar/badge, Due Date badge.
   - Status toggle dropdown.
   - If created from an AI chat message, shows a "Generated from Chat" link badge.
3. Add Task Modal:
   - Title, Description, Assignee, Due Date picker, Status.
   - Zod validation.
```

---

### Prompt 7: Memory & User Privacy Controls
```markdown
Build the Memory Management page for Teyrano.

Features:
1. Privacy Banner:
   - Callout explaining: "Teyrano retains user facts solely for your personalized assistant experience. Memory is never used to train foundation models and can be edited or revoked at any time."
2. Memory Fact Cards:
   - Key title (e.g., "preferred_tone", "target_platform").
   - Value description text.
   - In-line Edit button.
   - Consent Toggle Switch (turns fact active or inactive).
   - Delete button with confirmation dialog.
3. Add Memory Fact Dialog:
   - Key input, Value textarea, Consent checkbox.
```

---

### Prompt 8: Automations (n8n Webhook Center)
```markdown
Build the Automations & Integrations page for Teyrano.

Features:
1. n8n Connection Card:
   - Status indicator (Active / Operational).
   - Webhook URL input with 1-click "Copy Webhook URL" button.
   - Webhook Secret Header instruction: `X-Nexus-Secret: <your-key>`.
     *(Historical prompt-pack text; the live header since R1 is `X-Teyrano-Secret` —
     this file is a record of what was sent to Lovable, not the current contract.)*
2. Supported Triggers & Actions:
   - Event list: `document.indexed`, `task.create`, `chat.query`.
3. Execution Run History Table:
   - Columns: Run ID, Event Name, Triggered At, Duration (ms), Status Badge (Success / Failed).
```

---

### Prompt 9: Settings, Members & Audit Trail
```markdown
Build the Settings and Administration page for Teyrano.

Features:
1. Workspace Members & Roles (Owner only):
   - Member list with email, name, role badge (Owner / Editor / Viewer).
   - Role change dropdown (Owner / Editor / Viewer).
   - "Invite Member" dialog with email input and role select.
   - Viewer and Editor users see read-only view.
2. Immutable Audit Trail:
   - Table showing recent security and administrative actions: User, Action (`auth.login`, `document.upload`, `workspace.update`), Entity, IP, and Timestamp.
3. Platform Usage:
   - Metrics showing document counts, indexed chunk volume, and zero data leakage verification.
```
