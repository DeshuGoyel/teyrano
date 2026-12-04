import { WorkspaceAndAiApiClient } from './api/workspaceAndAi';
export { API_BASE_URL, IS_MOCK, BASE_URL } from './api/base';
import type { PublicationDecision, PublicationReviewItem, PublicationReviewQueue } from '../types/publicationReview';
import type { TaxRuleRecord } from '../types/api';
import { VerificationCertificate } from '../types/apiResponses';
import { mockApi } from '../mocks/mockApi';
import type {
  User,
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

class ApiClient extends WorkspaceAndAiApiClient {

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

