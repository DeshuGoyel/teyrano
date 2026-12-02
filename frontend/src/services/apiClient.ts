import { CrmAndDealRoomsApiClient } from './api/crmAndDealRooms';
export { API_BASE_URL, IS_MOCK, BASE_URL } from './api/base';
import type { PublicationDecision, PublicationReviewItem, PublicationReviewQueue } from '../types/publicationReview';
import type { TaxRuleRecord } from '../types/api';
import { ReindexResult, VerificationCertificate } from '../types/apiResponses';
import { mockApi } from '../mocks/mockApi';
import type {
  User,
  Role,
  Workspace,
  WorkspaceMember,
  WorkspaceStats,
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
  FoundingApplication,
  HealthStatus,
  AgentLicenseReviewQueueItem,
  AgentLicenseReviewRequest,
  AgentLicenseReviewResponse,
  WalletInfo,
  VerificationQueue,
  TitleChainResponse,
} from '../types/api';

class ApiClient extends CrmAndDealRoomsApiClient {

  async login(email: string, password: string): Promise<{ access_token: string; token_type: string }> {

    try {

      const res = await this.request<{ access_token: string; refresh_token: string; token_type: string }>('/auth/login', {

        method: 'POST',

        body: JSON.stringify({ email, password }),

      });

      this.setSessionTokens(res.access_token, res.refresh_token);

      return { access_token: res.access_token, token_type: res.token_type };

    } catch (err) {

      return this.mockOnly(err, async () => {

        const mock = await mockApi.login(email, password);

        this.setSessionTokens(mock.access_token, null);

        return { access_token: mock.access_token, token_type: 'bearer' };

      });

    }

  }



  async register(

    email: string,

    name: string,

    password: string,

    consent?: {

      accepted_terms?: boolean;

      accepted_privacy_notice?: boolean;

      optional_ai_memory_opt_in?: boolean;

      optional_marketing_opt_in?: boolean;

    }

  ): Promise<{ access_token: string; token_type: string }> {

    const payload = {

      email,

      name,

      password,

      accepted_terms: consent?.accepted_terms ?? false,

      accepted_privacy_notice: consent?.accepted_privacy_notice ?? false,

      optional_ai_memory_opt_in: consent?.optional_ai_memory_opt_in ?? false,

      optional_marketing_opt_in: consent?.optional_marketing_opt_in ?? false,

    };

    const res = await this.request<{ access_token: string; refresh_token: string; token_type: string }>('/auth/register', {

      method: 'POST',

      body: JSON.stringify(payload),

    });

    this.setSessionTokens(res.access_token, res.refresh_token);

    return { access_token: res.access_token, token_type: res.token_type };

  }



  async logout(): Promise<boolean> {

    if (!this.getToken()) {

      this.setToken(null);

      return false;

    }

    const serverLogout = this.request<void>('/auth/logout', {

        method: 'POST',

        credentials: 'include',

      });

    // The request has already captured its bearer header and refresh body; clear

    // the persistent credential immediately while the server confirms revocation.

    this.clearStoredAccessToken();

    try {

      await serverLogout;

      return true;

    } catch {

      return false;

    } finally {

      this.setToken(null);

    }

  }



  async getMe(): Promise<User> {

    try {

      return await this.request<User>('/auth/me');

    } catch (err) {

      return this.mockOnly(err, () => mockApi.getMe());

    }

  }



  /**

   * Update the signed-in account's own name and/or phone. Hits the real

   * PATCH /auth/me; in explicit demo mode it falls back to the local fixture

   * (still labelled as demo by the banner). Email is identity and is not

   * editable here, matching the backend schema.

   */

  async updateMe(payload: { name?: string; phone?: string }): Promise<User> {

    try {

      return await this.request<User>('/auth/me', {

        method: 'PATCH',

        body: JSON.stringify(payload),

      });

    } catch (err) {

      return this.mockOnly(err, () => mockApi.updateMe(payload));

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

    return await this.request<WorkspaceMember[]>(`/workspaces/${workspaceId}/members`);

  }



  async addMember(workspaceId: string, email: string, role: string): Promise<WorkspaceMember> {

    return await this.request<WorkspaceMember>(`/workspaces/${workspaceId}/members`, {

      method: 'POST',

      body: JSON.stringify({ email, role }),

    });

  }



  async updateMemberRole(workspaceId: string, userId: string, role: Role): Promise<WorkspaceMember> {

    return await this.request<WorkspaceMember>(`/workspaces/${workspaceId}/members/${userId}`, {

      method: 'PATCH',

      body: JSON.stringify({ role }),

    });

  }



  async removeMember(workspaceId: string, userId: string): Promise<void> {

    await this.request<void>(`/workspaces/${workspaceId}/members/${userId}`, { method: 'DELETE' });

  }



  async getWorkspaceStats(workspaceId: string): Promise<WorkspaceStats> {

    return await this.request<WorkspaceStats>(`/workspaces/${workspaceId}/stats`);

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



  async reindexDocument(documentId: string): Promise<ReindexResult> {

    return await this.request<ReindexResult>(`/documents/${documentId}/reindex`, { method: 'POST' });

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



  async reprocessYouTube(transcriptId: string): Promise<YouTubeTranscript> {

    return await this.request<YouTubeTranscript>(`/youtube/${transcriptId}/reprocess`, {

      method: 'POST',

    });

  }



  // Chat

  async getChatSessions(workspaceId: string): Promise<ChatSession[]> {

    return await this.request<ChatSession[]>(`/workspaces/${workspaceId}/chat/sessions`);

  }



  async createChatSession(workspaceId: string, title: string): Promise<ChatSession> {

    return await this.request<ChatSession>(`/workspaces/${workspaceId}/chat/sessions`, {

      method: 'POST',

      body: JSON.stringify({ title }),

    });

  }



  async getMessages(sessionId: string): Promise<Message[]> {

    return await this.request<Message[]>(`/chat/sessions/${sessionId}/messages`);

  }



  async sendMessage(sessionId: string, content: string): Promise<Message> {

    return await this.request<Message>(`/chat/sessions/${sessionId}/messages`, {

      method: 'POST',

      body: JSON.stringify({ content }),

    });

  }



  async sendFeedback(messageId: string, feedback: 'thumbs_up' | 'thumbs_down'): Promise<unknown> {

    return await this.request<unknown>(`/chat/messages/${messageId}/feedback`, {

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

    return await this.request<MemoryItem[]>(`/workspaces/${workspaceId}/memory`);

  }



  async createMemory(workspaceId: string, key: string, value: string): Promise<MemoryItem> {

    return await this.request<MemoryItem>(`/workspaces/${workspaceId}/memory`, {

      method: 'POST',

      body: JSON.stringify({ key, value, editable: true, consent: true }),

    });

  }



  async updateMemory(memoryId: string, updates: Partial<MemoryItem>): Promise<MemoryItem> {

    return await this.request<MemoryItem>(`/memory/${memoryId}`, {

      method: 'PATCH',

      body: JSON.stringify(updates),

    });

  }



  async deleteMemory(memoryId: string): Promise<void> {

    return await this.request<void>(`/memory/${memoryId}`, { method: 'DELETE' });

  }



  // Automations & Admin

  async getAutomations(workspaceId: string): Promise<AutomationItem[]> {

    return await this.request<AutomationItem[]>(`/workspaces/${workspaceId}/automations`);

  }



  async createAutomation(workspaceId: string, provider = 'n8n'): Promise<AutomationItem> {

    return await this.request<AutomationItem>(`/workspaces/${workspaceId}/automations`, {

      method: 'POST',

      body: JSON.stringify({ provider, config: {} }),

    });

  }



  async getAutomationRuns(id: string): Promise<AutomationRun[]> {

    return await this.request<AutomationRun[]>(`/automations/${id}/runs`);

  }



  async getUsageStats(): Promise<UsageStats> {

    return await this.request<UsageStats>('/admin/usage');

  }



  // Public founding-seat applications: cross-tenant inbound leads, so the API

  // answers only a platform administrator. No mock fallback - a failed read must

  // surface, not be papered over with invented applicants.

  async getFoundingApplications(): Promise<FoundingApplication[]> {

    return await this.request<FoundingApplication[]>('/agents/applications');

  }



  /** Platform-admin-only queue; deliberately separate from public discovery and Founding applications. */

  async getAgentLicenseReviewQueue(): Promise<AgentLicenseReviewQueueItem[]> {

    return await this.request<AgentLicenseReviewQueueItem[]>('/agents/admin/license-verification-queue');

  }



  /** Human platform-admin decision, with evidence and reason recorded by the server. */

  async reviewAgentLicense(

    agentId: string,

    payload: AgentLicenseReviewRequest,

  ): Promise<AgentLicenseReviewResponse> {

    return await this.request<AgentLicenseReviewResponse>(

      `/agents/admin/profiles/${encodeURIComponent(agentId)}/license-verification`,

      { method: 'POST', body: JSON.stringify(payload) },

    );

  }



  async getHealth(): Promise<HealthStatus> {

    return await this.request<HealthStatus>('/health');

  }



  async forgotPassword(email: string): Promise<{ message: string }> {

    return this.request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });

  }



  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {

    return this.request('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, new_password: newPassword }) });

  }



  async getPublicationReviews(page = 1): Promise<PublicationReviewQueue> {

    return this.request<PublicationReviewQueue>(`/admin/listing-publications?page=${page}&limit=20`);

  }



  async decidePublication(listingId: string, decision: PublicationDecision): Promise<PublicationReviewItem> {

    return this.request<PublicationReviewItem>(`/admin/listing-publications/${encodeURIComponent(listingId)}`,

      { method: 'PUT', body: JSON.stringify(decision) });

  }



  // Versioned jurisdiction tax rules (S06) — platform-admin only

  async listTaxRules(): Promise<TaxRuleRecord[]> {

    return this.request<TaxRuleRecord[]>('/admin/tax-rules');

  }



  async createTaxRule(payload: {

    country_code: string;

    state_code?: string | null;

    charge_fields: Record<string, unknown>;

    source_citation: string;

    source_url?: string | null;

    effective_from: string;

    local_counsel_reviewed: boolean;

  }): Promise<TaxRuleRecord> {

    return this.request<TaxRuleRecord>('/admin/tax-rules', { method: 'POST', body: JSON.stringify(payload) });

  }



  async setTaxRuleStatus(ruleId: string, body: { status: 'active' | 'retired' }): Promise<TaxRuleRecord> {

    return this.request<TaxRuleRecord>(`/admin/tax-rules/${encodeURIComponent(ruleId)}/status`,

      { method: 'POST', body: JSON.stringify(body) });

  }



  // Wallet & credits (resolved server-side from X-Workspace-Id)

  async getWallet(): Promise<WalletInfo> {

    return await this.request<WalletInfo>('/wallet/');

  }



  // Paralegal verification ledger — the real "safety" queue for this tenant

  async getVerificationQueue(): Promise<VerificationQueue> {

    return await this.request<VerificationQueue>('/verifications/queue');

  }



  async getVerificationCertificate(propertyId: string): Promise<VerificationCertificate> {

    return await this.request<VerificationCertificate>(`/verifications/${propertyId}/certificate`);

  }



  async getTitleChain(propertyId: string): Promise<TitleChainResponse> {

    return await this.request<TitleChainResponse>(`/verifications/${propertyId}/title-chain`);

  }



  // Public catalogue — each search result embeds a property brief

}





export const api = new ApiClient();



export const getSavedHomes = () => api.getSavedHomes();

export const getSavedStatus = (listingId: string) => api.getSavedStatus(listingId);

export const saveListing = (listingId: string, notes?: string) => api.saveListing(listingId, notes);

export const unsaveListing = (listingId: string) => api.unsaveListing(listingId);

export const updateSavedNotes = (listingId: string, notes: string) => api.updateSavedNotes(listingId, notes);

export const compareSavedHomes = (listingIds: string[], buyerNationality?: string) =>

  api.compareSavedHomes(listingIds, buyerNationality);

