import {
  User,
  Workspace,
  WorkspaceMember,
  Document,
  Chunk,
  YouTubeTranscript,
  ChatSession,
  Message,
  TaskItem,
  ReportItem,
  MemoryItem,
  AutomationItem,
  AutomationRun,
  UsageStats,
} from '../types/api';
import { mockApi } from '../mocks/mockApi';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

// Mock data is OPT-IN only. Anywhere else, a failed live call must surface its
// real error instead of being masked by fake data (see "No Silent Mock Fallback").
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

class ApiClient {
  private token: string | null = null;

  constructor() {
    this.token = localStorage.getItem('nexus_token');
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('nexus_token', token);
    } else {
      localStorage.removeItem('nexus_token');
    }
  }

  getToken(): string | null {
    return this.token || localStorage.getItem('nexus_token');
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string>),
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (!headers['Content-Type'] && !(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        headers,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Request failed with status ${response.status}`);
      }

      return (await response.json()) as T;
    } catch (err: any) {
      console.error(`API request to ${endpoint} failed:`, err?.message ?? err);
      throw err;
    }
  }

  /**
   * Mock data is opt-in only (VITE_USE_MOCK=true for explicit demos). In every
   * other mode a failed live call propagates its real error — masking it behind
   * fake data would hide outages and fake working features.
   */
  private async mockOnly<T>(cause: unknown, mockCall: () => Promise<T>): Promise<T> {
    if (USE_MOCK) {
      console.warn('[api] live request failed; serving mock because VITE_USE_MOCK=true:', cause);
      return mockCall();
    }
    throw cause;
  }

  // Auth
  async login(email: string, password: string): Promise<{ access_token: string; token_type: string }> {
    try {
      const res = await this.request<{ access_token: string; token_type: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      this.setToken(res.access_token);
      return res;
    } catch (err) {
      return this.mockOnly(err, async () => {
        const mock = await mockApi.login(email, password);
        this.setToken(mock.access_token);
        return { access_token: mock.access_token, token_type: 'bearer' };
      });
    }
  }

  async register(email: string, name: string, password: string): Promise<{ access_token: string; token_type: string }> {
    const res = await this.request<{ access_token: string; token_type: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, name, password }),
    });
    this.setToken(res.access_token);
    return res;
  }

  async getMe(): Promise<User> {
    try {
      return await this.request<User>('/auth/me');
    } catch (err) {
      return this.mockOnly(err, () => mockApi.getMe());
    }
  }

  // Workspaces
  async getWorkspaces(): Promise<Workspace[]> {
    try {
      return await this.request<Workspace[]>('/workspaces');
    } catch (err) {
      return this.mockOnly(err, () => mockApi.getWorkspaces());
    }
  }

  async createWorkspace(name: string): Promise<Workspace> {
    return await this.request<Workspace>('/workspaces', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  }

  async getMembers(workspaceId: string): Promise<WorkspaceMember[]> {
    try {
      return await this.request<WorkspaceMember[]>(`/workspaces/${workspaceId}/members`);
    } catch (err) {
      return this.mockOnly(err, () => mockApi.getMembers(workspaceId));
    }
  }

  async addMember(workspaceId: string, email: string, role: string): Promise<WorkspaceMember> {
    return await this.request<WorkspaceMember>(`/workspaces/${workspaceId}/members`, {
      method: 'POST',
      body: JSON.stringify({ email, role }),
    });
  }

  // Documents
  async getDocuments(workspaceId: string): Promise<Document[]> {
    try {
      return await this.request<Document[]>(`/workspaces/${workspaceId}/documents`);
    } catch (err) {
      return this.mockOnly(err, () => mockApi.getDocuments(workspaceId));
    }
  }

  async uploadDocument(workspaceId: string, file: File): Promise<Document> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      return await this.request<Document>(`/workspaces/${workspaceId}/documents/upload`, {
        method: 'POST',
        body: formData,
      });
    } catch (err) {
      return this.mockOnly(err, () => mockApi.uploadDocument(workspaceId, file));
    }
  }

  async getChunks(documentId: string): Promise<Chunk[]> {
    return await this.request<Chunk[]>(`/documents/${documentId}/chunks`);
  }

  async deleteDocument(documentId: string): Promise<void> {
    try {
      await this.request<void>(`/documents/${documentId}`, { method: 'DELETE' });
    } catch (err) {
      return this.mockOnly(err, async () => {
        await mockApi.deleteDocument(documentId);
      });
    }
  }

  async reindexDocument(documentId: string): Promise<any> {
    return await this.request(`/documents/${documentId}/reindex`, { method: 'POST' });
  }

  // YouTube
  async getYouTubeVideos(workspaceId: string): Promise<YouTubeTranscript[]> {
    return await this.request<YouTubeTranscript[]>(`/workspaces/${workspaceId}/youtube`);
  }

  async addYouTubeVideo(workspaceId: string, videoUrl: string, title?: string): Promise<YouTubeTranscript> {
    return await this.request<YouTubeTranscript>(`/workspaces/${workspaceId}/youtube`, {
      method: 'POST',
      body: JSON.stringify({ video_url: videoUrl, title }),
    });
  }

  // Chat
  async getChatSessions(workspaceId: string): Promise<ChatSession[]> {
    try {
      return await this.request<ChatSession[]>(`/workspaces/${workspaceId}/chat/sessions`);
    } catch (err) {
      return this.mockOnly(err, () => mockApi.getChatSessions(workspaceId));
    }
  }

  async createChatSession(workspaceId: string, title: string): Promise<ChatSession> {
    return await this.request<ChatSession>(`/workspaces/${workspaceId}/chat/sessions`, {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
  }

  async getMessages(sessionId: string): Promise<Message[]> {
    try {
      return await this.request<Message[]>(`/chat/sessions/${sessionId}/messages`);
    } catch (err) {
      return this.mockOnly(err, () => mockApi.getMessages(sessionId));
    }
  }

  async sendMessage(sessionId: string, content: string): Promise<Message> {
    try {
      return await this.request<Message>(`/chat/sessions/${sessionId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
    } catch (err) {
      return this.mockOnly(err, () => mockApi.sendMessage(sessionId, content));
    }
  }

  async sendFeedback(messageId: string, feedback: 'thumbs_up' | 'thumbs_down'): Promise<any> {
    return await this.request(`/chat/messages/${messageId}/feedback`, {
      method: 'POST',
      body: JSON.stringify({ feedback }),
    });
  }

  // Tasks
  async getTasks(workspaceId: string): Promise<TaskItem[]> {
    try {
      return await this.request<TaskItem[]>(`/workspaces/${workspaceId}/tasks`);
    } catch (err) {
      return this.mockOnly(err, () => mockApi.getTasks(workspaceId));
    }
  }

  async createTask(workspaceId: string, title: string, description?: string, assignee?: string): Promise<TaskItem> {
    return await this.request<TaskItem>(`/workspaces/${workspaceId}/tasks`, {
      method: 'POST',
      body: JSON.stringify({ title, description, assignee, status: 'todo' }),
    });
  }

  async updateTask(taskId: string, updates: Partial<TaskItem>): Promise<TaskItem> {
    try {
      return await this.request<TaskItem>(`/tasks/${taskId}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
    } catch (err) {
      return this.mockOnly(err, () => mockApi.updateTaskStatus(taskId, updates.status || 'todo'));
    }
  }

  async generateTaskFromMessage(messageId: string): Promise<TaskItem> {
    return await this.request<TaskItem>(`/tasks/generate-from-message/${messageId}`, {
      method: 'POST',
    });
  }

  // Reports
  async getReports(workspaceId: string): Promise<ReportItem[]> {
    try {
      return await this.request<ReportItem[]>(`/workspaces/${workspaceId}/reports`);
    } catch (err) {
      return this.mockOnly(err, () => mockApi.getReports(workspaceId));
    }
  }

  async generateReport(workspaceId: string, type: 'summary' | 'analytics' | 'executive', focus?: string): Promise<ReportItem> {
    return await this.request<ReportItem>(`/workspaces/${workspaceId}/reports`, {
      method: 'POST',
      body: JSON.stringify({ type, format: 'markdown', prompt_focus: focus }),
    });
  }

  // Memory
  async getMemory(workspaceId: string): Promise<MemoryItem[]> {
    try {
      return await this.request<MemoryItem[]>(`/workspaces/${workspaceId}/memory`);
    } catch (err) {
      return this.mockOnly(err, () => mockApi.getMemory(workspaceId));
    }
  }

  async createMemory(workspaceId: string, key: string, value: string): Promise<MemoryItem> {
    return await this.request<MemoryItem>(`/workspaces/${workspaceId}/memory`, {
      method: 'POST',
      body: JSON.stringify({ key, value, editable: true, consent: true }),
    });
  }

  async updateMemory(memoryId: string, updates: Partial<MemoryItem>): Promise<MemoryItem> {
    try {
      return await this.request<MemoryItem>(`/memory/${memoryId}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
    } catch (err) {
      return this.mockOnly(err, () => mockApi.updateMemory(memoryId, updates));
    }
  }

  async deleteMemory(memoryId: string): Promise<void> {
    return await this.request<void>(`/memory/${memoryId}`, { method: 'DELETE' });
  }

  // Automations & Admin
  async getAutomations(workspaceId: string): Promise<AutomationItem[]> {
    try {
      return await this.request<AutomationItem[]>(`/workspaces/${workspaceId}/automations`);
    } catch (err) {
      return this.mockOnly(err, () => mockApi.getAutomations(workspaceId));
    }
  }

  async getAutomationRuns(id: string): Promise<AutomationRun[]> {
    try {
      return await this.request<AutomationRun[]>(`/automations/${id}/runs`);
    } catch (err) {
      return this.mockOnly(err, () => mockApi.getAutomationRuns(id));
    }
  }

  async getUsageStats(): Promise<UsageStats> {
    try {
      return await this.request<UsageStats>('/admin/usage');
    } catch (err) {
      return this.mockOnly(err, () => mockApi.getUsageStats());
    }
  }

  // CRM (Property OS) — real workspace-scoped endpoints
  async getCrmDashboard(): Promise<any> {
    return await this.request<any>('/crm/dashboard');
  }

  async getCrmContacts(): Promise<any[]> {
    return await this.request<any[]>('/crm/contacts');
  }

  async getCrmLeads(): Promise<any[]> {
    return await this.request<any[]>('/crm/leads');
  }

  async getCrmSiteVisits(): Promise<any[]> {
    return await this.request<any[]>('/crm/site-visits');
  }

  // Deal rooms — party-scoped (buyer / seller / active participant)
  async getDealRooms(): Promise<any[]> {
    return await this.request<any[]>('/deals/rooms');
  }

  async getDealRoomDetail(id: string): Promise<any> {
    return await this.request<any>(`/deals/rooms/${id}`);
  }

  // Public catalogue — each search result embeds a property brief
  async getListings(params?: {
    city?: string;
    bedrooms?: number;
    min_price?: number;
    max_price?: number;
    sort_by?: string;
    page?: number;
    page_size?: number;
  }): Promise<any> {
    const q = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') q.set(key, String(value));
      });
    }
    const qs = q.toString();
    return await this.request<any>(`/listings/${qs ? `?${qs}` : ''}`);
  }

  async getPropertyDetail(propertyId: string): Promise<any> {
    return await this.request<any>(`/properties/${propertyId}`);
  }

  // Jurisdiction-accurate all-in acquisition cost (server-side country pack)
  async getAllInCost(price: number, countryCode = 'IN', city?: string, stateCode?: string): Promise<any> {
    const q = new URLSearchParams({ price: String(price), country_code: countryCode });
    if (city) q.set('city', city);
    if (stateCode) q.set('state_code', stateCode);
    return await this.request<any>(`/ai/all-in-cost?${q.toString()}`, { method: 'POST' });
  }

  async getAuditLogs(): Promise<any[]> {
    return await this.request<any[]>('/admin/audit');
  }
}

export const api = new ApiClient();
