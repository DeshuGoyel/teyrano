import {
  mockCurrentUser,
  mockWorkspaces,
  mockMembers,
  mockDocuments,
  mockChatSessions,
  mockMessages,
  mockMemoryItems,
  mockTasks,
  mockReports,
  mockAutomations,
  mockAutomationRuns,
  mockUsageStats,
} from './mockData';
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

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));

export const mockApi = {
  // Auth
  async login(email: string, _password: string): Promise<{ access_token: string; user: User }> {
    await delay();
    if (email.includes('error')) {
      throw new Error('Invalid credentials');
    }
    return {
      access_token: 'mock_jwt_token_teyrano_001',
      user: mockCurrentUser,
    };
  },

  async getMe(): Promise<User> {
    await delay();
    return mockCurrentUser;
  },

  async updateMe(payload: { name?: string; phone?: string }): Promise<User> {
    await delay();
    // Demo fixture only (VITE_USE_MOCK=true); the on-screen demo banner labels it.
    return { ...mockCurrentUser, ...payload };
  },

  // Workspaces
  async getWorkspaces(): Promise<Workspace[]> {
    await delay();
    return [...mockWorkspaces];
  },

  async getMembers(workspaceId: string): Promise<WorkspaceMember[]> {
    await delay();
    return mockMembers.filter((m) => m.workspace_id === workspaceId);
  },

  // Documents
  async getDocuments(workspaceId: string): Promise<Document[]> {
    await delay();
    return mockDocuments.filter((d) => d.workspace_id === workspaceId);
  },

  async uploadDocument(workspaceId: string, file: File): Promise<Document> {
    await delay(350);
    const newDoc: Document = {
      id: `doc_${Date.now()}`,
      workspace_id: workspaceId,
      title: file.name,
      type: (file.name.split('.').pop() || 'md').toLowerCase(),
      status: 'indexed',
      file_size: file.size,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockDocuments.unshift(newDoc);
    return newDoc;
  },

  async deleteDocument(documentId: string): Promise<void> {
    await delay();
    const idx = mockDocuments.findIndex((d) => d.id === documentId);
    if (idx !== -1) mockDocuments.splice(idx, 1);
  },

  // Chat & Citations
  async getChatSessions(workspaceId: string): Promise<ChatSession[]> {
    await delay();
    return mockChatSessions.filter((s) => s.workspace_id === workspaceId);
  },

  async getMessages(sessionId: string): Promise<Message[]> {
    await delay();
    return mockMessages[sessionId] || [];
  },

  async sendMessage(sessionId: string, content: string): Promise<Message> {
    await delay(400);
    const userMsg: Message = {
      id: `msg_u_${Date.now()}`,
      session_id: sessionId,
      role: 'user',
      content,
      created_at: new Date().toISOString(),
    };

    const asstMsg: Message = {
      id: `msg_a_${Date.now() + 1}`,
      session_id: sessionId,
      role: 'assistant',
      content: `Based on your indexed documents, here is the verified insight regarding "${content.slice(0, 35)}...". All claims are cited directly from source material.`,
      feedback: undefined,
      created_at: new Date().toISOString(),
      citations: [
        {
          id: `cit_${Date.now()}`,
          message_id: `msg_a_${Date.now() + 1}`,
          document_id: 'doc_001',
          chunk_id: 'chk_101',
          quote: 'Incremental indexing prevents full re-builds by checking document checksums and updating only modified or newly added chunks.',
          page: 4,
          document_title: 'Teyrano System Architecture Whitepaper.pdf',
        },
      ],
    };

    if (!mockMessages[sessionId]) {
      mockMessages[sessionId] = [];
    }
    mockMessages[sessionId].push(userMsg, asstMsg);
    return asstMsg;
  },

  // Memory
  async getMemory(workspaceId: string): Promise<MemoryItem[]> {
    await delay();
    return mockMemoryItems.filter((m) => m.workspace_id === workspaceId);
  },

  async updateMemory(id: string, updates: Partial<MemoryItem>): Promise<MemoryItem> {
    await delay();
    const item = mockMemoryItems.find((m) => m.id === id);
    if (!item) throw new Error('Memory item not found');
    Object.assign(item, updates, { updated_at: new Date().toISOString() });
    return item;
  },

  // Tasks
  async getTasks(workspaceId: string): Promise<TaskItem[]> {
    await delay();
    return mockTasks.filter((t) => t.workspace_id === workspaceId);
  },

  async updateTaskStatus(taskId: string, status: TaskItem['status']): Promise<TaskItem> {
    await delay();
    const task = mockTasks.find((t) => t.id === taskId);
    if (!task) throw new Error('Task not found');
    task.status = status;
    return task;
  },

  // Reports
  async getReports(workspaceId: string): Promise<ReportItem[]> {
    await delay();
    return mockReports.filter((r) => r.workspace_id === workspaceId);
  },

  // Automations & Admin
  async getAutomations(workspaceId: string): Promise<AutomationItem[]> {
    await delay();
    return mockAutomations.filter((a) => a.workspace_id === workspaceId);
  },

  async getAutomationRuns(_id: string): Promise<AutomationRun[]> {
    await delay();
    return [...mockAutomationRuns];
  },

  async getUsageStats(): Promise<UsageStats> {
    await delay();
    return { ...mockUsageStats };
  },
};
