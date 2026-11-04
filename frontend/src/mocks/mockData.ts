import {
  User,
  Workspace,
  WorkspaceMember,
  Document,
  Message,
  ChatSession,
  MemoryItem,
  TaskItem,
  ReportItem,
  AutomationItem,
  AutomationRun,
  UsageStats,
} from '../types/api';

export const mockCurrentUser: User = {
  id: 'usr_owner_001',
  email: 'alex.mercer@teyrano.example',
  name: 'Alex Mercer',
  created_at: '2026-10-01T08:00:00Z',
};

export const mockWorkspaces: Workspace[] = [
  {
    id: 'ws_core_001',
    name: 'Teyrano Demo Brain',
    owner_id: 'usr_owner_001',
    plan: 'enterprise',
    role: 'owner',
    created_at: '2026-10-01T08:30:00Z',
  },
  {
    id: 'ws_sandbox_002',
    name: 'Market Intelligence Sandbox',
    owner_id: 'usr_owner_001',
    plan: 'pro',
    role: 'editor',
    created_at: '2026-10-04T12:00:00Z',
  },
];

export const mockMembers: WorkspaceMember[] = [
  {
    id: 'mem_001',
    user_id: 'usr_owner_001',
    workspace_id: 'ws_core_001',
    role: 'owner',
    created_at: '2026-10-01T08:30:00Z',
    user: mockCurrentUser,
  },
  {
    id: 'mem_002',
    user_id: 'usr_editor_002',
    workspace_id: 'ws_core_001',
    role: 'editor',
    created_at: '2026-10-02T09:15:00Z',
    user: {
      id: 'usr_editor_002',
      email: 'samantha.reed@teyrano.example',
      name: 'Samantha Reed',
      created_at: '2026-10-02T09:00:00Z',
    },
  },
  {
    id: 'mem_003',
    user_id: 'usr_viewer_003',
    workspace_id: 'ws_core_001',
    role: 'viewer',
    created_at: '2026-10-03T14:20:00Z',
    user: {
      id: 'usr_viewer_003',
      email: 'david.chen@teyrano.example',
      name: 'David Chen',
      created_at: '2026-10-03T14:00:00Z',
    },
  },
];

export const mockDocuments: Document[] = [
  {
    id: 'doc_001',
    workspace_id: 'ws_core_001',
    title: 'Teyrano System Architecture Whitepaper.pdf',
    type: 'pdf',
    status: 'indexed',
    file_size: 2450000,
    created_at: '2026-10-05T10:00:00Z',
    updated_at: '2026-10-05T10:02:15Z',
  },
  {
    id: 'doc_002',
    workspace_id: 'ws_core_001',
    title: 'Enterprise Security & Zero-Training Guarantee.docx',
    type: 'docx',
    status: 'indexed',
    file_size: 1120000,
    created_at: '2026-10-06T11:20:00Z',
    updated_at: '2026-10-06T11:21:40Z',
  },
  {
    id: 'doc_003',
    workspace_id: 'ws_core_001',
    title: 'Vector Search Benchmark & HNSW Tuning.md',
    type: 'md',
    status: 'indexed',
    file_size: 45000,
    created_at: '2026-10-07T09:10:00Z',
    updated_at: '2026-10-07T09:10:35Z',
  },
  {
    id: 'doc_004',
    workspace_id: 'ws_core_001',
    title: 'RAG Chunking Strategies and Overlap Patterns.pdf',
    type: 'pdf',
    status: 'indexed',
    file_size: 890000,
    created_at: '2026-10-08T15:40:00Z',
    updated_at: '2026-10-08T15:42:10Z',
  },
  {
    id: 'doc_yt_005',
    workspace_id: 'ws_core_001',
    title: 'Building Production AI Memory Architectures',
    type: 'youtube',
    source_url: 'https://youtube.com/watch?v=mock_video_001',
    status: 'indexed',
    created_at: '2026-10-09T14:00:00Z',
    updated_at: '2026-10-09T14:01:20Z',
  },
];

export const mockChatSessions: ChatSession[] = [
  {
    id: 'sess_001',
    workspace_id: 'ws_core_001',
    user_id: 'usr_owner_001',
    title: 'Incremental Indexing & Privacy Guarantees',
    created_at: '2026-10-09T16:00:00Z',
    messages_count: 2,
  },
  {
    id: 'sess_002',
    workspace_id: 'ws_core_001',
    user_id: 'usr_owner_001',
    title: 'YouTube Transcript Citation Timestamps',
    created_at: '2026-10-08T18:30:00Z',
    messages_count: 4,
  },
];

export const mockMessages: Record<string, Message[]> = {
  sess_001: [
    {
      id: 'msg_001',
      session_id: 'sess_001',
      role: 'user',
      content: 'How does Teyrano enforce incremental indexing and guarantee privacy?',
      created_at: '2026-10-09T16:00:10Z',
    },
    {
      id: 'msg_002',
      session_id: 'sess_001',
      role: 'assistant',
      content:
        'Teyrano uses incremental indexing via cryptographic checksums and sliding semantic windows. Updates modify only target chunks without full database rebuilds [Source 1]. Additionally, customer data is never used to train foundation models, with multi-tenant data isolation strictly enforced by workspace UUIDs [Source 2].',
      feedback: 'thumbs_up',
      created_at: '2026-10-09T16:00:14Z',
      citations: [
        {
          id: 'cit_001',
          message_id: 'msg_002',
          document_id: 'doc_001',
          chunk_id: 'chk_101',
          quote: 'Incremental indexing prevents full re-builds by checking document checksums and updating only modified or newly added chunks.',
          page: 4,
          document_title: 'Teyrano System Architecture Whitepaper.pdf',
        },
        {
          id: 'cit_002',
          message_id: 'msg_002',
          document_id: 'doc_002',
          chunk_id: 'chk_204',
          quote: 'Customer enterprise data is never used for training or fine-tuning foundation models.',
          page: 2,
          document_title: 'Enterprise Security & Zero-Training Guarantee.docx',
        },
      ],
    },
  ],
};

export const mockMemoryItems: MemoryItem[] = [
  {
    id: 'mem_item_001',
    workspace_id: 'ws_core_001',
    user_id: 'usr_owner_001',
    key: 'preferred_response_style',
    value: 'Concise executive summaries with explicit citations and actionable next steps.',
    editable: true,
    consent: true,
    created_at: '2026-10-02T10:00:00Z',
    updated_at: '2026-10-02T10:00:00Z',
  },
  {
    id: 'mem_item_002',
    workspace_id: 'ws_core_001',
    user_id: 'usr_owner_001',
    key: 'target_platform',
    value: 'FastAPI + pgvector backend with mobile-first React frontend.',
    editable: true,
    consent: true,
    created_at: '2026-10-03T11:00:00Z',
    updated_at: '2026-10-03T11:00:00Z',
  },
];

export const mockTasks: TaskItem[] = [
  {
    id: 'task_001',
    workspace_id: 'ws_core_001',
    title: 'Audit pgvector HNSW indexing parameters in staging',
    description: 'Tune m and ef_construction parameters for sub-50ms retrieval latency.',
    assignee: 'Alex Mercer',
    due_date: '2026-10-15T18:00:00Z',
    status: 'in_progress',
    created_at: '2026-10-08T09:00:00Z',
  },
  {
    id: 'task_002',
    workspace_id: 'ws_core_001',
    title: 'Validate n8n webhook authorization signature',
    description: 'Ensure X-Teyrano-Secret header verification is active across all endpoints.',
    assignee: 'Samantha Reed',
    due_date: '2026-10-18T18:00:00Z',
    status: 'todo',
    created_at: '2026-10-09T10:00:00Z',
  },
  {
    id: 'task_003',
    workspace_id: 'ws_core_001',
    title: 'Finalize mobile PWA offline shell layout',
    description: 'Test bottom navigation touch targets on iOS Safari and Android Chrome.',
    assignee: 'Alex Mercer',
    due_date: '2026-10-12T18:00:00Z',
    status: 'done',
    created_at: '2026-10-07T12:00:00Z',
  },
];

export const mockReports: ReportItem[] = [
  {
    id: 'rep_001',
    workspace_id: 'ws_core_001',
    type: 'executive',
    content:
      '# Teyrano Demo Executive Summary\n\n- **Indexed resources in this workspace:** 5 (demo fixtures, not customer data)\n- **Automations:** n8n pipeline configured\n- **Privacy:** this application never trains on your content; prompts and documents are still transmitted to whichever AI provider you configure, so that provider\'s retention terms apply.',
    format: 'markdown',
    created_at: '2026-10-09T18:00:00Z',
  },
];

export const mockAutomations: AutomationItem[] = [
  {
    id: 'auto_001',
    workspace_id: 'ws_core_001',
    provider: 'n8n',
    status: 'active',
    created_at: '2026-10-05T14:00:00Z',
  },
];

export const mockAutomationRuns: AutomationRun[] = [
  {
    run_id: 'run_n8n_8812',
    status: 'success',
    event: 'document.indexed',
    triggered_at: '2026-10-09T14:01:25Z',
    duration_ms: 124,
  },
  {
    run_id: 'run_n8n_8813',
    status: 'success',
    event: 'task.create',
    triggered_at: '2026-10-09T14:15:40Z',
    duration_ms: 95,
  },
];

export const mockUsageStats: UsageStats = {
  workspace_count: 2,
  user_count: 3,
  document_count: 5,
  indexed_chunk_count: 1420,
  chat_session_count: 12,
  failed_job_count: 0,
};
