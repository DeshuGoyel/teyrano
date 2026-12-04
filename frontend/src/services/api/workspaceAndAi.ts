import { CrmAndDealRoomsApiClient } from './crmAndDealRooms';
import { ReindexResult } from '../../types/apiResponses';
import { mockApi } from '../../mocks/mockApi';
import type {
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
} from '../../types/api';

export class WorkspaceAndAiApiClient extends CrmAndDealRoomsApiClient {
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

}
