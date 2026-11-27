import type { IntakeDetails, OwnerIntake } from '../types/ownerIntake';
import type { ViewingRequestItem, ListingIssueItem, AdminIssueItem, RequestPage, ViewingAction, IssueCategory } from '../types/listingRequests';
import type { PublicationDecision, PublicationReviewItem, PublicationReviewQueue } from '../types/publicationReview';
import type { TaxRuleRecord } from '../types/api';
import {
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
  AuditLogResponse,
  AgentLicenseReviewQueueItem,
  AgentLicenseReviewRequest,
  AgentLicenseReviewResponse,
  WalletInfo,
  VerificationQueue,
  FxRates,
  ExportJob,
  DeletionRequest,
  DeletionStatus,
  ErasureResult,
  SavedListingStatus,
  SavedListingItem,
  SavedHomesComparisonResponse,
  EscrowTrackerResponse,
  EscrowAttestRequest,
  ListingPromotionStatus,
  PromotionBenchmark,
  BuyerCollection,
  BuyerCollectionCreate,
  RentVsBuyParams,
  RentVsBuyResponse,
  PropertyBrief,
  PropertyBriefCreate,
  ViewingRequest,
  ViewingRequestCreate,
  ViewingStatusUpdate,
  ListingReport,
  ListingReportCreate,
  ListingReportReview,
  PaymentPlanRecord,
  RegistryObservationRecord,
  PaymentScheduleRequest,
  PaymentScheduleResponse,
  PriceBenchmarkRequest,
  PriceBenchmarkResponse,
  TitleChainResponse,
  FxRemittanceRequest,
  FxRemittanceResponse,
  PoADraftRequest,
  PoADraftResponse,
  PoAWorkflow,
  PoAWorkflowCreate,
  UpdateMilestoneRequest,
  JurisdictionRuleInfo,
  ClosingDeedExecutionResponse,
  SignDeedRequest,
  VerifyEStampRequest,
  NotaryAttestRequest,
  PossessionHandoverResponse,
  CreateSnagItemRequest,
  UpdateSnagStatusRequest,
  RecordMeterReadingRequest,
  AcknowledgeKeyHandoverRequest,
  RentalAssetRecord,
  RentalAssetUpdateRequest,
  RentalYieldComputeRequest,
  RentalYieldComputeResponse,
  RepatriationDeskRecord,
  RepatriationDeskUpdateRequest,
  CapitalGainsComputeRequest,
  CapitalGainsComputeResponse,
  EstateSuccessionRecord,
  EstateSuccessionUpdateRequest,
  PropertyPassportRecord,
  PropertyPassportGenerateRequest,
  PropertyPassportVerificationResponse,
  TourismPermitResponse,
  UpdateTourismPermitRequest,
  MortgageRefinancingResponse,
  UpdateMortgageRefinancingRequest,
  DTAAReliefRecord,
  DTAAReliefUpdateRequest,
  StatutoryChallanPackResponse,
  EscrowMilestoneSplitResponse,
  EscrowMilestoneUpdateRequest,
  PoAVideoKYCResponse,
  PoAVideoKYCSubmitRequest,
  PoANotaryTimestampRequest,
  PropertyUtilityDeskResponse,
  CreateUtilityAccountRequest,
  RecordBillPaymentRequest,
  TitleEncumbranceReportResponse,
  TriggerTitleAnomalyScanRequest,
  CurrencyForwardRateLockResponse,
  CreateForwardRateLockRequest,
  UpdateForwardRateLockRequest,
  DigitalTenancyResponse,
  CreateTenancyRegistrationRequest,
  UpdateTenancyStatusRequest,
  MortgagePreApprovalResponse,
  CalculateMortgageEligibilityRequest,
  UpdateMortgageStatusRequest,
  HandoverSnaggingResponse,
  LogSnagsRequest,
  UpdateSnaggingStatusRequest,
  MunicipalTaxResponse,
  CreateOrUpdateMunicipalTaxRequest,
  UpdateMunicipalTaxStatusRequest,
  PropertyInsurancePolicyResponse,
  CalculateInsurancePremiumRequest,
  UpdateInsurancePolicyRequest,
  GoldenVisaQualificationResponse,
  CalculateGoldenVisaEligibilityRequest,
  UpdateGoldenVisaStatusRequest,
  CommunityHOAMaintenanceResponse,
  RecalculateHOAChargesRequest,
  UpdateHOAClearanceStatusRequest,
  CrossBorderPoAResponse,
  CrossBorderPoAUpdate,
  OffPlanConstructionMilestoneResponse,
  OffPlanConstructionMilestoneUpdate,
  SellerRepatriationClearanceResponse,
  SellerRepatriationCalculationRequest,
  SellerRepatriationClearanceUpdate,
  AVMValuationRequest,
  AVMValuationResponse,
  AVMAnomalyDetectionRequest,
  AVMAnomalyDetectionResponse,
  SuccessionWillResponse,
  SuccessionWillUpdate,
  TenancyLeaseResponse,
  TenancyLeaseUpdate,
  TaxResidencyResponse,
  TaxResidencyUpdate,
  ResaleNocResponse,
  ResaleNocUpdate,
  PoaRevocationResponse,
  PoaRevocationUpdate,
  OwnershipPartitionResponse,
  OwnershipPartitionUpdate,
  RefinanceRepatriationResponse,
  RefinanceRepatriationUpdate,
  ProjectLiquidationResponse,
  ProjectLiquidationUpdate,
  CommercialVatResponse,
  CommercialVatUpdate,
  LeaseholdConversionResponse,
  LeaseholdConversionUpdate,
  GoldenVisaClearanceResponse,
  GoldenVisaClearanceUpdate,
  RemotePoAResponse,
  RemotePoAUpdate,
  YieldPredictionRequest,
  YieldPredictionResponse,
  FractionalTrustRecord,
  FractionalTrustUpdate,
  DefectWarrantyRecord,
  DefectWarrantyUpdate,
  RentalTaxRemittanceRecord,
  RentalTaxRemittanceUpdate,
  DualCitizenProbateRecord,
  DualCitizenProbateUpdate,
  DelayedHandoverCompensationRecord,
  DelayedHandoverCompensationUpdate,
  FamilyOfficeGovernanceRecord,
  FamilyOfficeGovernanceUpdate,
  TitleInsuranceIndemnityRecord,
  TitleInsuranceIndemnityUpdate,
  DistressedLiquidationAuctionRecord,
  DistressedLiquidationAuctionUpdate,
  EscrowFxSpotFixingRecord,
  EscrowFxSpotFixingUpdate,
  GentrificationForecastRequest,
  GentrificationForecastResponse,
} from '../types/api';
import {
  ReindexResult,
  VerificationCertificate,
  ListingSearchResults,
  AllInCostResponse,
  AIAgentResponse,
  ValuationResponse,
  AgentActionResponse,
} from '../types/apiResponses';
import { mockApi } from '../mocks/mockApi';
import type { ListingPhotoTarget, UploadedPropertyPhoto } from '../types/propertyPhotos';

// Relative by default so a built bundle works wherever it is served: the Vite dev
// server proxies /api to :8000 and the production host rewrites /api to the API, so
// nobody has to remember a build-time variable. Set VITE_API_URL to point the console
// at an API on another origin.
const BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

// Integrations need a URL they can paste into n8n or a checkout link, so what gets
// *displayed* is resolved against the page it was displayed from - never a guess at
// the deployment host baked into source.
export const API_BASE_URL = /^https?:\/\//i.test(BASE_URL)
  ? BASE_URL
  : `${window.location.origin}${BASE_URL}`;

// Mock data is OPT-IN only. Anywhere else, a failed live call must surface its
// real error instead of being masked by fake data (see "No Silent Mock Fallback").
// Exported because fixtures on screen are only honest when the viewer is told: the
// shell reads this to show the demo-data banner (see design_audit's label check).
export const IS_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

function apiErrorMessage(payload: unknown, status: number): string {
  const fallback = `Request failed with status ${status}`;
  if (!payload || typeof payload !== 'object') return fallback;
  const body = payload as Record<string, unknown>;
  const detail = body.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail)) {
    const messages = detail.flatMap((item) => {
      if (!item || typeof item !== 'object') return [];
      const issue = item as Record<string, unknown>;
      return typeof issue.msg === 'string' && issue.msg.trim() ? [issue.msg] : [];
    });
    if (messages.length) return [...new Set(messages)].join(' ');
  }
  const nestedError = body.error;
  if (nestedError && typeof nestedError === 'object') {
    const message = (nestedError as Record<string, unknown>).message;
    if (typeof message === 'string' && message.trim()) return message;
  }
  return typeof body.message === 'string' && body.message.trim() ? body.message : fallback;
}

class ApiClient {
  private token: string | null = null;
  // Refresh credentials are deliberately memory-only. They never enter either
  // localStorage key; a full reload may require sign-in once the access token expires.
  private refreshToken: string | null = null;
  private refreshPromise: Promise<boolean> | null = null;
  private workspaceId: string | null = null;

  // R1 rename nexus_token -> teyrano_token, migrate-on-read: an existing session
  // stored under the old key is adopted once and the old key deleted, so nobody is
  // silently signed out and the retired name does not linger in localStorage.
  // (The literal old key below is the migration shim itself - it is the ONLY place
  // the retired name may still ship.)
  private static readonly TOKEN_KEY = 'teyrano_token';
  private static readonly LEGACY_TOKEN_KEY = 'nexus_token'; // migrate-on-read only

  constructor() {
    this.token = localStorage.getItem(ApiClient.TOKEN_KEY);
    if (!this.token) {
      const legacy = localStorage.getItem(ApiClient.LEGACY_TOKEN_KEY);
      if (legacy) {
        localStorage.setItem(ApiClient.TOKEN_KEY, legacy);
        localStorage.removeItem(ApiClient.LEGACY_TOKEN_KEY);
        this.token = legacy;
      }
    }
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem(ApiClient.TOKEN_KEY, token);
    } else {
      this.refreshToken = null;
      this.clearStoredAccessToken();
    }
  }

  private clearStoredAccessToken() {
    this.token = null;
    localStorage.removeItem(ApiClient.TOKEN_KEY);
    // A sign-out clears both names: a stale legacy token must not resurrect a
    // session on the next load through the migration path.
    localStorage.removeItem(ApiClient.LEGACY_TOKEN_KEY);
  }

  getToken(): string | null {
    return this.token || localStorage.getItem(ApiClient.TOKEN_KEY);
  }

  private setSessionTokens(accessToken: string, refreshToken: string | null) {
    this.refreshToken = refreshToken || null;
    this.setToken(accessToken);
  }

  private async refreshSession(): Promise<boolean> {
    if (!this.refreshPromise) {
    this.refreshPromise = (async () => {
      try {
        // The HttpOnly cookie carries the refresh credential; the browser
        // attaches it automatically, and no token value reaches this script.
        const response = await fetch(`${BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        });
        if (!response.ok) {
          this.setToken(null);
          return false;
        }
        const pair = await response.json() as { access_token?: string; refresh_token?: string };
        if (!pair.access_token || !pair.refresh_token) {
          this.setToken(null);
          return false;
        }
        this.setSessionTokens(pair.access_token, pair.refresh_token ?? null);
        return true;
      } catch {
        this.setToken(null);
        return false;
      } finally {
        this.refreshPromise = null;
      }
    })();
    }
    return this.refreshPromise;
  }

  /**
   * The tenant every tenant-scoped call should operate in. Routers such as
   * /wallet and /verifications resolve the workspace from X-Workspace-Id and
   * otherwise fall back to the user's *earliest* membership — the wrong tenant
   * for anyone in more than one workspace.
   */
  setActiveWorkspace(workspaceId: string | null) {
    this.workspaceId = workspaceId;
  }

  private buildHeaders(options: RequestInit = {}): Record<string, string> {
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

    if (this.workspaceId) {
      headers['X-Workspace-Id'] = this.workspaceId;
    }
    return headers;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}, allowRefreshRetry = true): Promise<T> {
    const tokenUsed = this.getToken();
    const headers = this.buildHeaders(options);

    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        credentials: 'include',
        headers,
      });

      const isCredentialExchange = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/google/exchange'].includes(endpoint);
      if (response.status === 401 && allowRefreshRetry && !isCredentialExchange) {
        const currentToken = this.getToken();
        const refreshed = currentToken !== tokenUsed && currentToken
          ? true
          : await this.refreshSession();
        if (refreshed) {
          return await this.request<T>(endpoint, options, false);
        }
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(apiErrorMessage(errorData, response.status));
      }

      if (response.status === 204) {
        return undefined as unknown as T;
      }

      return (await response.json()) as T;
    } catch (err) {
      const reason = err instanceof Error ? err.message : err;
      console.error(`API request to ${endpoint} failed:`, reason);
      throw err;
    }
  }

  /**
   * Mock data is opt-in only (VITE_USE_MOCK=true for explicit demos). In every
   * other mode a failed live call propagates its real error — masking it behind
   * fake data would hide outages and fake working features.
   */
  private async mockOnly<T>(cause: unknown, mockCall: () => Promise<T>): Promise<T> {
    if (IS_MOCK) {
      console.warn('[api] live request failed; serving mock because VITE_USE_MOCK=true:', cause);
      return mockCall();
    }
    throw cause;
  }

  async getNotifications(page = 1): Promise<{ items: { id: string; title: string; target_tab: string; created_at: string; read_at: string | null }[]; page: number; total: number; unread_count: number; email_enabled: boolean }> {
    const data = await this.request<{ items: { id: string; title: string; target_tab: string; created_at: string; read_at: string | null }[]; page: number; total: number; unread_count: number; email_enabled: boolean }>(`/notifications?page=${page}`);
    if (!data || !Array.isArray(data.items) || !Number.isSafeInteger(data.unread_count) || data.unread_count < 0) throw new Error('Notifications response is invalid. Retry.');
    return data;
  }
  markNotificationRead(id: string): Promise<unknown> {
    return this.request(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
  }
  async getOwnerIntakes(page = 1, admin = false): Promise<OwnerIntake[]> {
    const items = await this.request<OwnerIntake[]>(`${admin ? '/admin' : ''}/owner-intakes?page=${page}`);
    if (!Array.isArray(items)) throw new Error('Onboarding response is invalid. Retry.');
    return items;
  }
  saveOwnerIntake(details: IntakeDetails, item?: OwnerIntake): Promise<OwnerIntake> {
    return this.request(`/owner-intakes${item ? '/' + encodeURIComponent(item.id) : ''}`, {
      method: item ? 'PATCH' : 'POST', body: JSON.stringify(item ? { ...details, version: item.version } : details),
    });
  }
  uploadOwnerIntakeFile(item: OwnerIntake, file: File, purpose: 'photo' | 'permission'): Promise<OwnerIntake> {
    const body = new FormData(); body.append('file', file); body.append('purpose', purpose);
    body.append('version', String(item.version)); body.append('rights_confirmed', 'true');
    return this.request(`/owner-intakes/${encodeURIComponent(item.id)}/files`, { method: 'POST', body });
  }
  async downloadOwnerIntakeFile(item: OwnerIntake, id: string): Promise<Blob> {
    const endpoint = `/owner-intakes/${encodeURIComponent(item.id)}/files/${encodeURIComponent(id)}`;
    const response = await fetch(`${BASE_URL}${endpoint}`, { headers: this.buildHeaders() });
    if (!response.ok) throw new Error('Private file could not be downloaded. Sign in again and retry.');
    return response.blob();
  }
  submitOwnerIntake(item: OwnerIntake): Promise<OwnerIntake> {
    return this.request(`/owner-intakes/${encodeURIComponent(item.id)}/submit`, {
      method: 'POST', body: JSON.stringify({ version: item.version, rights_confirmed: true }),
    });
  }
  reviewOwnerIntake(item: OwnerIntake, decision: string, note: string): Promise<OwnerIntake> {
    return this.request(`/admin/owner-intakes/${encodeURIComponent(item.id)}`, {
      method: 'PATCH', body: JSON.stringify({ version: item.version, decision, note }),
    });
  }

  private async listingRequestPage<T>(endpoint: string): Promise<RequestPage<T>> {
    const data = await this.request<RequestPage<T>>(endpoint);
    if (!data || !Array.isArray(data.items) || !Number.isSafeInteger(data.page) || data.page < 1
      || !Number.isSafeInteger(data.total) || data.total < 0) {
      throw new Error('Request queue response is invalid. Refresh and retry.');
    }
    return data;
  }
  getViewingRequests(scope: 'mine' | 'incoming', page = 1): Promise<RequestPage<ViewingRequestItem>> {
    return this.listingRequestPage(`/viewing-requests?scope=${scope}&page=${page}`);
  }
  createViewingRequest(listingId: string, proposedAt: string): Promise<ViewingRequestItem>;
  createViewingRequest(payload: ViewingRequestCreate): Promise<ViewingRequest>;
  createViewingRequest(arg1: string | ViewingRequestCreate, arg2?: string): Promise<ViewingRequestItem | ViewingRequest> {
    if (typeof arg1 === 'string') {
      return this.request<ViewingRequestItem>(`/listings/${encodeURIComponent(arg1)}/viewing-requests`, {
        method: 'POST', body: JSON.stringify({ proposed_at: arg2 }),
      });
    }
    return this.request<ViewingRequest>('/viewings', {
      method: 'POST',
      body: JSON.stringify(arg1),
    });
  }
  respondViewing(id: string, action: ViewingAction): Promise<ViewingRequestItem> {
    return this.request(`/viewing-requests/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(action) });
  }
  createListingIssue(listingId: string, category: IssueCategory, description: string): Promise<ListingIssueItem> {
    return this.request(`/listings/${encodeURIComponent(listingId)}/issue-reports`, {
      method: 'POST', body: JSON.stringify({ category, description }),
    });
  }
  getMyListingIssues(page = 1): Promise<RequestPage<ListingIssueItem>> {
    return this.listingRequestPage(`/listing-issue-reports?page=${page}`);
  }
  getAdminListingIssues(status = 'open', page = 1): Promise<RequestPage<AdminIssueItem>> {
    return this.listingRequestPage(`/admin/listing-issue-reports?status=${encodeURIComponent(status)}&page=${page}`);
  }
  reviewListingIssue(id: string, status: 'reviewing' | 'resolved' | 'dismissed', reason: string, version: number): Promise<AdminIssueItem> {
    return this.request(`/admin/listing-issue-reports/${encodeURIComponent(id)}`, {
      method: 'PATCH', body: JSON.stringify({ status, reason, version }),
    });
  }

  // Auth
  async getGoogleProviderStatus(): Promise<{ google_enabled: boolean }> {
    return this.request<{ google_enabled: boolean }>('/auth/providers');
  }

  async completeGoogleLogin(code: string): Promise<void> {
    const pair = await this.request<{ access_token: string; refresh_token: string; token_type: string }>(
      '/auth/google/exchange',
      { method: 'POST', body: JSON.stringify({ code }) },
    );
    this.setSessionTokens(pair.access_token, pair.refresh_token);
  }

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

  // CRM (Property OS) — real workspace-scoped endpoints
  async getCrmDashboard(): Promise<unknown> {
    return await this.request<unknown>('/crm/dashboard');
  }

  async getCrmContacts(): Promise<unknown[]> {
    return await this.request<unknown[]>('/crm/contacts');
  }

  async getCrmLeads(): Promise<unknown[]> {
    return await this.request<unknown[]>('/crm/leads');
  }

  async getCrmSiteVisits(): Promise<unknown[]> {
    return await this.request<unknown[]>('/crm/site-visits');
  }

  async getCrmPipelines(): Promise<unknown[]> {
    return await this.request<unknown[]>('/crm/pipelines');
  }

  async createCrmPipeline(): Promise<{ id: string }> {
    return this.request('/crm/pipelines', {
      method: 'POST', body: JSON.stringify({ name: 'Sales pipeline', pipeline_type: 'selling', is_default: true,
        stages: [{ name: 'New inquiries', sort_order: 0 }] }),
    });
  }

  async createCrmContact(payload: Record<string, unknown>): Promise<{ id: string }> {
    return await this.request<{ id: string }>('/crm/contacts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async createCrmLead(payload: Record<string, unknown>): Promise<{ id: string }> {
    return await this.request<{ id: string }>('/crm/leads', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Book a site visit against an existing lead (POST /crm/site-visits). The
   * server scopes it through the lead's workspace, so a lead from another
   * workspace cannot receive a visit. No mock fallback: a visit that was not
   * stored is not scheduled, and the caller must say so.
   */
  async createCrmSiteVisit(payload: { lead_id: string; scheduled_at: string; agent_notes?: string }): Promise<unknown> {
    return await this.request<unknown>('/crm/site-visits', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Deal rooms — party-scoped (buyer / seller / active participant)
  async getDealRooms(): Promise<unknown[]> {
    return await this.request<unknown[]>('/deals/rooms');
  }

  async createDealRoom(payload: { listing_id: string; offer_id: string }): Promise<unknown> {
    return await this.request<unknown>('/deals/rooms', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getDealRoomDetail(id: string): Promise<unknown> {
    return await this.request<unknown>(`/deals/rooms/${id}`);
  }

  // Digital Offers & LOI Negotiation (Option 1)
  async createOffer(payload: {
    listing_id: string;
    offer_amount: number;
    currency?: string;
    conditions?: string[];
    financing_type?: string;
    mortgage_pre_approval?: boolean;
    earnest_money_amount?: number;
    validity_hours?: number;
  }): Promise<unknown> {
    return await this.request<unknown>('/deals/offers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getMyOffers(): Promise<unknown[]> {
    return await this.request<unknown[]>('/deals/offers/my');
  }

  async respondToOffer(id: string, accept: boolean, note?: string): Promise<unknown> {
    const params = new URLSearchParams({ accept: String(accept) });
    if (note) params.set('note', note);
    return await this.request<unknown>(`/deals/offers/${id}/respond?${params.toString()}`, {
      method: 'PUT',
    });
  }

  async counterOffer(
    id: string,
    payload: {
      offer_amount: number;
      conditions?: string[];
      response_note?: string;
      validity_hours?: number;
    },
  ): Promise<unknown> {
    return await this.request<unknown>(`/deals/offers/${id}/counter`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Conveyancing & Title Search Coordination Desk (Option 2)
  async createConveyanceRequest(payload: {
    property_id: string;
    deal_room_id?: string;
    service_type: string;
    urgency?: string;
    notes?: string;
  }): Promise<unknown> {
    return await this.request<unknown>('/verifications/conveyance-requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getConveyanceRequests(params?: {
    deal_room_id?: string;
    property_id?: string;
  }): Promise<unknown[]> {
    const q = new URLSearchParams();
    if (params?.deal_room_id) q.set('deal_room_id', params.deal_room_id);
    if (params?.property_id) q.set('property_id', params.property_id);
    const qs = q.toString() ? `?${q.toString()}` : '';
    return await this.request<unknown[]>(`/verifications/conveyance-requests${qs}`);
  }

  /**
   * Post a text message into a deal room. Hits the real party-scoped
   * POST /deals/rooms/{id}/messages (the server rejects anyone who is not a
   * buyer, seller or active participant). No mock fallback: a message that did
   * not reach the ledger must fail loudly, never appear sent.
   */
  async sendDealRoomMessage(id: string, content: string): Promise<unknown> {
    return await this.request<unknown>(`/deals/rooms/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, message_type: 'text' }),
    });
  }

  /**
   * Attach a document to a deal room (POST /deals/rooms/{id}/documents). The
   * ledger stores the link the party supplies - file hosting is not wired, so
   * this links an already-hosted document rather than uploading bytes.
   */
  async addDealRoomDocument(
    id: string,
    payload: { document_type: string; file_url: string; file_name: string; requires_signature?: boolean },
  ): Promise<unknown> {
    return await this.request<unknown>(`/deals/rooms/${id}/documents`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Workspace-scoped milestone log. It is not connected to a payment or escrow provider.
   * Partner names/references, when present, are user-entered and not independently verified.
   */
  async getEscrowTracker(dealRoomId: string): Promise<EscrowTrackerResponse> {
    return await this.request<EscrowTrackerResponse>(`/deals/rooms/${dealRoomId}/escrow-tracker`);
  }

  /**
   * Records a milestone statement. This does not initiate, move, or verify funds.
   */
  async attestEscrowMilestone(dealRoomId: string, payload: EscrowAttestRequest): Promise<EscrowTrackerResponse> {
    return await this.request<EscrowTrackerResponse>(`/deals/rooms/${dealRoomId}/escrow-tracker/attest`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S45: Retrieve digital closing deed execution envelope, signers, e-stamp duty, and notary session.
   */
  async getClosingExecution(dealRoomId: string): Promise<ClosingDeedExecutionResponse> {
    return await this.request<ClosingDeedExecutionResponse>(`/deals/rooms/${dealRoomId}/closing-execution`);
  }

  /**
   * Slice S45: Record digital closing deed signature using verified identity reference.
   */
  async signClosingDeed(dealRoomId: string, payload: SignDeedRequest): Promise<ClosingDeedExecutionResponse> {
    return await this.request<ClosingDeedExecutionResponse>(`/deals/rooms/${dealRoomId}/closing-execution/sign`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S45: Verify statutory e-stamp duty certificate and challan reference.
   */
  async verifyClosingEStamp(dealRoomId: string, payload: VerifyEStampRequest): Promise<ClosingDeedExecutionResponse> {
    return await this.request<ClosingDeedExecutionResponse>(`/deals/rooms/${dealRoomId}/closing-execution/verify-estamp`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S45: Record licensed Remote Online Notary (RON) attestation session.
   */
  async attestClosingNotary(dealRoomId: string, payload: NotaryAttestRequest): Promise<ClosingDeedExecutionResponse> {
    return await this.request<ClosingDeedExecutionResponse>(`/deals/rooms/${dealRoomId}/closing-execution/attest-notary`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S46: Retrieve possession handover desk status, snags, and utility readings.
   */
  async getPossessionHandover(dealRoomId: string): Promise<PossessionHandoverResponse> {
    return await this.request<PossessionHandoverResponse>(`/deals/rooms/${dealRoomId}/possession-handover`);
  }

  /**
   * Slice S46: Log a new snag item discovered during physical walkthrough.
   */
  async createPossessionSnag(dealRoomId: string, payload: CreateSnagItemRequest): Promise<PossessionHandoverResponse> {
    return await this.request<PossessionHandoverResponse>(`/deals/rooms/${dealRoomId}/possession-handover/snags`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S46: Update snag item status (rectified, accepted as is).
   */
  async updatePossessionSnag(dealRoomId: string, snagId: string, payload: UpdateSnagStatusRequest): Promise<PossessionHandoverResponse> {
    return await this.request<PossessionHandoverResponse>(`/deals/rooms/${dealRoomId}/possession-handover/snags/${encodeURIComponent(snagId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S46: Record utility meter readings and clearance NOC reference.
   */
  async recordPossessionMeterReadings(dealRoomId: string, payload: RecordMeterReadingRequest): Promise<PossessionHandoverResponse> {
    return await this.request<PossessionHandoverResponse>(`/deals/rooms/${dealRoomId}/possession-handover/meter-readings`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S46: Execute dual key release (seller) and receipt acknowledgment (buyer).
   */
  async acknowledgePossessionKeys(dealRoomId: string, payload: AcknowledgeKeyHandoverRequest): Promise<PossessionHandoverResponse> {
    return await this.request<PossessionHandoverResponse>(`/deals/rooms/${dealRoomId}/possession-handover/acknowledge-keys`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S47: Retrieve post-closing rental asset management record & yield stats.
   */
  async getRentalAsset(dealRoomId: string): Promise<RentalAssetRecord> {
    return await this.request<RentalAssetRecord>(`/deals/rooms/${dealRoomId}/asset-management`);
  }

  /**
   * Slice S47: Update lease terms, tenant information, or operating costs.
   */
  async updateRentalAsset(dealRoomId: string, payload: RentalAssetUpdateRequest): Promise<RentalAssetRecord> {
    return await this.request<RentalAssetRecord>(`/deals/rooms/${dealRoomId}/asset-management`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S47: Compute non-resident rental yield projection and statutory withholding tax.
   */
  async computeRentalYield(payload: RentalYieldComputeRequest): Promise<RentalYieldComputeResponse> {
    return await this.request<RentalYieldComputeResponse>('/deals/rooms/asset-management/compute-yield', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S48: Retrieve capital gains tax calculation and Form 15CA/CB repatriation status.
   */
  async getRepatriationDesk(dealRoomId: string): Promise<RepatriationDeskRecord> {
    return await this.request<RepatriationDeskRecord>(`/deals/rooms/${dealRoomId}/repatriation`);
  }

  /**
   * Slice S48: Update capital gains terms, CA UDIN certificate, or AD bank filing status.
   */
  async updateRepatriationDesk(dealRoomId: string, payload: RepatriationDeskUpdateRequest): Promise<RepatriationDeskRecord> {
    return await this.request<RepatriationDeskRecord>(`/deals/rooms/${dealRoomId}/repatriation`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S48: Compute capital gains tax and statutory Section 195 withholding TDS.
   */
  async calculateCapitalGains(payload: CapitalGainsComputeRequest): Promise<CapitalGainsComputeResponse> {
    return await this.request<CapitalGainsComputeResponse>('/deals/rooms/repatriation/calculate-cgt', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S49: Retrieve cross-border will registration and estate succession status.
   */
  async getEstateSuccession(dealRoomId: string): Promise<EstateSuccessionRecord> {
    return await this.request<EstateSuccessionRecord>(`/deals/rooms/${dealRoomId}/succession`);
  }

  /**
   * Slice S49: Update cross-border will registration, beneficiary allocation, and executor vault.
   */
  async updateEstateSuccession(dealRoomId: string, payload: EstateSuccessionUpdateRequest): Promise<EstateSuccessionRecord> {
    return await this.request<EstateSuccessionRecord>(`/deals/rooms/${dealRoomId}/succession`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S50: Retrieve cross-border digital property passport and master dossier.
   */
  async getPropertyPassport(dealRoomId: string): Promise<PropertyPassportRecord> {
    return await this.request<PropertyPassportRecord>(`/deals/rooms/${dealRoomId}/passport`);
  }

  /**
   * Slice S69: Holiday-home / short-term tourism permit desk.
   */
  async getTourismPermit(dealRoomId: string): Promise<TourismPermitResponse> {
    return await this.request<TourismPermitResponse>(`/deals/rooms/${dealRoomId}/tourism-permit`);
  }

  async updateTourismPermit(
    dealRoomId: string,
    payload: UpdateTourismPermitRequest,
  ): Promise<TourismPermitResponse> {
    return await this.request<TourismPermitResponse>(`/deals/rooms/${dealRoomId}/tourism-permit`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S70: Cross-border mortgage refinancing / equity-release desk.
   */
  async getMortgageRefinancing(dealRoomId: string): Promise<MortgageRefinancingResponse> {
    return await this.request<MortgageRefinancingResponse>(
      `/deals/rooms/${dealRoomId}/mortgage-refinancing`,
    );
  }

  async updateMortgageRefinancing(
    dealRoomId: string,
    payload: UpdateMortgageRefinancingRequest,
  ): Promise<MortgageRefinancingResponse> {
    return await this.request<MortgageRefinancingResponse>(
      `/deals/rooms/${dealRoomId}/mortgage-refinancing`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
  }

  /**
   * Slice S50: Seal or re-seal the tamper-evident digital property passport.
   */
  async generatePropertyPassport(dealRoomId: string, payload: PropertyPassportGenerateRequest): Promise<PropertyPassportRecord> {
    return await this.request<PropertyPassportRecord>(`/deals/rooms/${dealRoomId}/passport/generate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S50: Public verification lookup of a property passport by number or SHA-256 seal.
   */
  async verifyPropertyPassport(passportNumber: string): Promise<PropertyPassportVerificationResponse> {
    return await this.request<PropertyPassportVerificationResponse>(`/passport/verify/${encodeURIComponent(passportNumber)}`);
  }

  /**
   * Slice S51: Retrieve double tax treaty (DTAA) relief configuration.
   */
  async getDTAARelief(dealRoomId: string): Promise<DTAAReliefRecord> {
    return await this.request<DTAAReliefRecord>(`/deals/rooms/${dealRoomId}/dtaa`);
  }

  /**
   * Slice S51: Update tax residency certificate (TRC) and Form 10F details.
   */
  async updateDTAARelief(dealRoomId: string, payload: DTAAReliefUpdateRequest): Promise<DTAAReliefRecord> {
    return await this.request<DTAAReliefRecord>(`/deals/rooms/${dealRoomId}/dtaa`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S53: Generate structured statutory Form 15CA/CB and Section 195 TDS Challan Pack.
   */
  async getStatutoryChallanPack(dealRoomId: string): Promise<StatutoryChallanPackResponse> {
    return await this.request<StatutoryChallanPackResponse>(`/deals/rooms/${dealRoomId}/dtaa/challan-pack`);
  }

  /**
   * Slice S54: Retrieve multi-currency escrow milestone split and partner release status.
   */
  async getEscrowSplit(dealRoomId: string): Promise<EscrowMilestoneSplitResponse> {
    return await this.request<EscrowMilestoneSplitResponse>(`/deals/rooms/${dealRoomId}/escrow-split`);
  }

  /**
   * Slice S54: Update milestone release condition with licensed escrow partner.
   */
  async updateEscrowMilestone(dealRoomId: string, milestoneId: string, payload: EscrowMilestoneUpdateRequest): Promise<EscrowMilestoneSplitResponse> {
    return await this.request<EscrowMilestoneSplitResponse>(`/deals/rooms/${dealRoomId}/escrow-split/milestones/${milestoneId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S55: Get PoA Video KYC verification and notary timestamp.
   */
  async getPoAVideoKYC(workflowId: string): Promise<PoAVideoKYCResponse> {
    return await this.request<PoAVideoKYCResponse>(`/attestations/workflows/${workflowId}/video-kyc`);
  }

  /**
   * Slice S55: Complete video liveliness session and facial match.
   */
  async submitPoAVideoKYC(workflowId: string, payload: PoAVideoKYCSubmitRequest): Promise<PoAVideoKYCResponse> {
    return await this.request<PoAVideoKYCResponse>(`/attestations/workflows/${workflowId}/video-kyc/submit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S55: Record accredited remote notary public timestamp and seal.
   */
  async notarizePoAVideoKYC(workflowId: string, payload: PoANotaryTimestampRequest): Promise<PoAVideoKYCResponse> {
    return await this.request<PoAVideoKYCResponse>(`/attestations/workflows/${workflowId}/video-kyc/notarize`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S56: Retrieve utility accounts and recurring civic assessments.
   */
  async getUtilityDesk(dealRoomId: string): Promise<PropertyUtilityDeskResponse> {
    return await this.request<PropertyUtilityDeskResponse>(`/deals/rooms/${dealRoomId}/utility-manager`);
  }

  /**
   * Slice S56: Add utility or municipality tax account.
   */
  async addUtilityAccount(dealRoomId: string, payload: CreateUtilityAccountRequest): Promise<PropertyUtilityDeskResponse> {
    return await this.request<PropertyUtilityDeskResponse>(`/deals/rooms/${dealRoomId}/utility-manager/accounts`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  /**
   * Slice S56: Record payment clearance reference for utility bill.
   */
  async recordUtilityBillPayment(dealRoomId: string, billId: string, payload: RecordBillPaymentRequest): Promise<PropertyUtilityDeskResponse> {
    return await this.request<PropertyUtilityDeskResponse>(`/deals/rooms/${dealRoomId}/utility-manager/bills/${billId}/record-payment`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Public catalogue — each search result embeds a property brief
  async getListings(params?: {
    search?: string;
    city?: string;
    country_code?: string;
    listing_type?: string;
    bedrooms?: number;
    min_price?: number;
    max_price?: number;
    sort_by?: string;
    page?: number;
    page_size?: number;
  }): Promise<ListingSearchResults> {
    const q = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') q.set(key, String(value));
      });
    }
    const qs = q.toString();
    return await this.request<ListingSearchResults>(`/listings/${qs ? `?${qs}` : ''}`);
  }

  async getMyListings(): Promise<ListingPhotoTarget[]> {
    return await this.request<ListingPhotoTarget[]>('/listings/my');
  }
  async uploadPropertyPhoto(propertyId: string, file: File): Promise<UploadedPropertyPhoto> {
    const body = new FormData();
    body.append('file', file, file.name);
    return await this.request<UploadedPropertyPhoto>(`/properties/${encodeURIComponent(propertyId)}/photos`, {
      method: 'POST',
      body,
    });
  }
  async downloadPropertyPhotoOriginal(propertyId: string, mediaId: string): Promise<{ blob: Blob; filename: string }> {
    const endpoint = `/properties/${encodeURIComponent(propertyId)}/photos/${encodeURIComponent(mediaId)}/original`;
    const fetchBlob = async (allowRefresh: boolean): Promise<{ blob: Blob; filename: string }> => {
      const tokenUsed = this.getToken();
      const response = await fetch(`${BASE_URL}${endpoint}`, {
        credentials: 'include',
        headers: this.buildHeaders({ headers: { Accept: 'image/*' } }),
      });
      if (response.status === 401 && allowRefresh) {
        const currentToken = this.getToken();
        const refreshed = currentToken !== tokenUsed && currentToken
          ? true
          : await this.refreshSession();
        if (refreshed) return fetchBlob(false);
      }
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Request failed with status ${response.status}`);
      }
      const blob = await response.blob();
      const contentType = response.headers.get('Content-Type')?.split(';', 1)[0]?.trim().toLowerCase();
      const extension = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
      const filename = /filename="([A-Za-z0-9._-]+)"/.exec(response.headers.get('Content-Disposition') || '')?.[1]
        ?? `property-photo-original.${extension}`;
      return { blob, filename };
    };
    return fetchBlob(true);
  }
  async getPropertyDetail(propertyId: string): Promise<unknown> {
    return await this.request<unknown>(`/properties/${propertyId}`);
  }

  async createProperty(data: Record<string, unknown>): Promise<Record<string, unknown>> {
    return await this.request<Record<string, unknown>>('/properties/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateProperty(propertyId: string, data: Record<string, unknown>): Promise<Record<string, unknown>> {
    return await this.request<Record<string, unknown>>(`/properties/${propertyId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteProperty(propertyId: string): Promise<void> {
    await this.request<void>(`/properties/${propertyId}`, {
      method: 'DELETE',
    });
  }

  async addPropertyMedia(propertyId: string, data: Record<string, unknown>): Promise<Record<string, unknown>> {
    return await this.request<Record<string, unknown>>(`/properties/${propertyId}/media`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async createListing(data: Record<string, unknown>): Promise<Record<string, unknown>> {
    return await this.request<Record<string, unknown>>('/listings/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateListing(listingId: string, data: Record<string, unknown>): Promise<Record<string, unknown>> {
    return await this.request<Record<string, unknown>>(`/listings/${listingId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteListing(listingId: string): Promise<void> {
    await this.request<void>(`/listings/${listingId}`, {
      method: 'DELETE',
    });
  }

  async goLiveListing(listingId: string): Promise<Record<string, unknown>> {
    return await this.request<Record<string, unknown>>(`/listings/${encodeURIComponent(listingId)}/go-live`, {
      method: 'POST',
    });
  }

  // Jurisdiction-accurate all-in acquisition cost (server-side country pack)
  async getAllInCost(price: number, countryCode = 'IN', city?: string, stateCode?: string, construction?: 'ready' | 'under_construction'): Promise<AllInCostResponse> {
    const q = new URLSearchParams({ price: String(price), country_code: countryCode });
    if (city) q.set('city', city);
    if (stateCode) q.set('state_code', stateCode);
    if (construction) q.set('construction', construction);
    return await this.request<AllInCostResponse>(`/ai/all-in-cost?${q.toString()}`, { method: 'POST' });
  }

  // Buyer's own construction-linked payment plans (workspace-scoped, server-side)
  async listPaymentPlans(listingId?: string): Promise<PaymentPlanRecord[]> {
    const qs = listingId ? `?listing_id=${encodeURIComponent(listingId)}` : '';
    return await this.request<PaymentPlanRecord[]>(`/payment-plans${qs}`);
  }

  async markPlanMilestonePaid(planId: string, milestoneId: string, paid: boolean, versionGuard: number): Promise<PaymentPlanRecord> {
    return await this.request<PaymentPlanRecord>(`/payment-plans/${planId}/milestones/${milestoneId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paid, version_guard: versionGuard }),
    });
  }

  // Registry price observations: prices a workspace actually saw at a registry,
  // with the source named. Empty list means no verified data - never an estimate.
  async listRegistryObservations(listingId?: string): Promise<RegistryObservationRecord[]> {
    const qs = listingId ? `?listing_id=${encodeURIComponent(listingId)}` : '';
    return await this.request<RegistryObservationRecord[]>(`/registry-observations${qs}`);
  }

  async recordRegistryObservation(payload: { listing_id: string; observed_price: number; currency: string; observed_on: string; source: string }): Promise<RegistryObservationRecord> {
    return await this.request<RegistryObservationRecord>('/registry-observations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  // Public FX reference feed. The response carries its own `source` flag so a
  // surface can say whether the numbers are live, cached, or the fallback table.
  async getFxRates(): Promise<FxRates> {
    return await this.request<FxRates>('/fx/latest');
  }

  // Buyer inquiry — creates a real lead in the listing owner's CRM workspace.
  async inquireListing(listingId: string, notes?: string): Promise<unknown> {
    const q = new URLSearchParams();
    if (notes) q.set('notes', notes);
    const qs = q.toString();
    return await this.request<unknown>(`/listings/${listingId}/inquire${qs ? `?${qs}` : ''}`, {
      method: 'POST',
    });
  }

  async getAuditLogs(): Promise<AuditLogResponse[]> {
    return await this.request<AuditLogResponse[]>('/admin/audit');
  }

  // Property OS AI agent — conversation, valuation, and approval-gated actions
  async aiChat(content: string, conversationId?: string): Promise<AIAgentResponse> {
    return await this.request<AIAgentResponse>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ content, conversation_id: conversationId }),
    });
  }

  async getAiConversations(): Promise<unknown[]> {
    return await this.request<unknown[]>('/ai/conversations');
  }

  // One conversation's stored transcript, provenance included. The label on an
  // assistant reply has to come from here, not from a POST response that is gone
  // after a reload.
  async getAiConversationMessages(conversationId: string): Promise<unknown[]> {
    return await this.request<unknown[]>(`/ai/conversations/${conversationId}/messages`);
  }

  async getValuation(payload: {
    city?: string;
    country_code?: string;
    state_code?: string;
    property_type?: string;
    area_sqft?: number;
    floor?: number;
    building_age?: number;
    construction_stage?: string;
  }): Promise<ValuationResponse> {
    return await this.request<ValuationResponse>('/ai/valuation', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async proposeAgentAction(
    actionType: string,
    payload: Record<string, unknown>,
    conversationId?: string,
  ): Promise<AgentActionResponse> {
    return await this.request<AgentActionResponse>('/ai/actions', {
      method: 'POST',
      body: JSON.stringify({
        action_type: actionType,
        payload,
        conversation_id: conversationId,
      }),
    });
  }

  async getAgentActions(status?: string): Promise<AgentActionResponse[]> {
    return await this.request<AgentActionResponse[]>(`/ai/actions${status ? `?status=${status}` : ''}`);
  }

  async approveAgentAction(actionId: string): Promise<AgentActionResponse> {
    return await this.request<AgentActionResponse>(`/ai/actions/${actionId}/approve`, { method: 'POST' });
  }

  async rejectAgentAction(actionId: string): Promise<AgentActionResponse> {
    return await this.request<AgentActionResponse>(`/ai/actions/${actionId}/reject`, { method: 'POST' });
  }

  // ---------------------------------------------------------------------------
  // Privacy self-service (S21): `/privacy/*`
  //
  // Deliberately not wrapped in mockOnly. A fixture export would be a file of
  // invented rows, and a mock "delete my account" would report an erasure that
  // erased nothing - both are the silent-mock-fallback failure this repo forbids.
  // So in demo mode these calls show the API's real error, and that is what the
  // Privacy tab displays.
  // ---------------------------------------------------------------------------

  /** Builds the snapshot server-side and stores it as a downloadable file. */
  async createExport(): Promise<ExportJob> {
    return await this.request<ExportJob>('/privacy/exports', { method: 'POST' });
  }

  async getExports(): Promise<ExportJob[]> {
    return await this.request<ExportJob[]>('/privacy/exports');
  }

  /**
   * Fetches the export file and hands it to the browser as a download. Past the
   * retention window the API answers 410 and deletes the file, so an old link
   * fails with the server's own message instead of downloading an empty object.
   */
  async downloadExport(jobId: string, filename: string): Promise<void> {
    const response = await fetch(`${BASE_URL}/privacy/exports/${jobId}/download`, {
      headers: this.buildHeaders(),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.detail || `Export download failed with status ${response.status}`);
    }
    const url = URL.createObjectURL(await response.blob());
    try {
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async deleteExport(jobId: string): Promise<{ message: string; file_removed: boolean }> {
    return await this.request<{ message: string; file_removed: boolean }>(
      `/privacy/exports/${jobId}`,
      { method: 'DELETE' },
    );
  }

  async getDeletionStatus(): Promise<DeletionStatus> {
    return await this.request<DeletionStatus>('/privacy/deletion');
  }

  /**
   * Schedules erasure for the end of the grace period. `password` is re-checked
   * server-side, and `acknowledge` must be true - the checkbox in the UI is the
   * member's own confirmation, not a field the client can quietly fill in.
   */
  async requestDeletion(password: string, acknowledge: boolean, reason?: string): Promise<DeletionRequest> {
    return await this.request<DeletionRequest>('/privacy/deletion', {
      method: 'POST',
      body: JSON.stringify({ password, acknowledge, reason: reason || undefined }),
    });
  }

  async cancelDeletion(requestId: string): Promise<DeletionRequest> {
    return await this.request<DeletionRequest>(`/privacy/deletion/${requestId}/cancel`, {
      method: 'POST',
    });
  }

  /** Refused with 409 until the grace period has run out. */
  async executeDeletion(requestId: string): Promise<ErasureResult> {
    return await this.request<ErasureResult>(`/privacy/deletion/${requestId}/execute`, {
      method: 'POST',
    });
  }

  // ---------------------------------------------------------------------------
  // Saved Homes / Wishlist (S07): `/saved-homes/*`
  // ---------------------------------------------------------------------------

  async getSavedHomes(): Promise<SavedListingItem[]> {
    return await this.request<SavedListingItem[]>('/saved-homes');
  }

  async getSavedStatus(listingId: string): Promise<SavedListingStatus> {
    return await this.request<SavedListingStatus>(`/saved-homes/${listingId}/status`);
  }

  async saveListing(listingId: string, notes?: string): Promise<SavedListingItem> {
    return await this.request<SavedListingItem>(`/saved-homes/${listingId}`, {
      method: 'POST',
      body: JSON.stringify({ notes: notes || undefined }),
    });
  }

  async unsaveListing(listingId: string): Promise<void> {
    await this.request<void>(`/saved-homes/${listingId}`, {
      method: 'DELETE',
    });
  }

  async updateSavedNotes(listingId: string, notes: string): Promise<SavedListingItem> {
    return await this.request<SavedListingItem>(`/saved-homes/${listingId}/notes`, {
      method: 'PATCH',
      body: JSON.stringify({ notes }),
    });
  }

  async compareSavedHomes(listingIds: string[], buyerNationality?: string): Promise<SavedHomesComparisonResponse> {
    return await this.request<SavedHomesComparisonResponse>('/saved-homes/compare', {
      method: 'POST',
      body: JSON.stringify({ listing_ids: listingIds, buyer_nationality: buyerNationality || undefined }),
    });
  }

  // ---------------------------------------------------------------------------
  // Sponsored Ranking & Outbid Auction: `/listings/*`
  // ---------------------------------------------------------------------------

  async getListingPromotion(listingId: string): Promise<ListingPromotionStatus> {
    return await this.request<ListingPromotionStatus>(`/listings/${listingId}/promote`);
  }

  async promoteListing(listingId: string, payload: { bid_amount: number; days: number }): Promise<unknown> {
    return await this.request<unknown>(`/listings/${listingId}/promote`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async cancelListingPromotion(listingId: string): Promise<unknown> {
    return await this.request<unknown>(`/listings/${listingId}/promote`, {
      method: 'DELETE',
    });
  }

  async getPromotionBenchmark(city: string): Promise<PromotionBenchmark> {
    return await this.request<PromotionBenchmark>(`/listings/promotion-benchmark?city=${encodeURIComponent(city)}`);
  }

  // --- Slice A: Buyer Collections & Folders ---
  async getCollections(): Promise<BuyerCollection[]> {
    return await this.request<BuyerCollection[]>('/saved-homes/collections');
  }

  async createCollection(payload: BuyerCollectionCreate): Promise<BuyerCollection> {
    return await this.request<BuyerCollection>('/saved-homes/collections', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateCollection(collectionId: string, payload: BuyerCollectionCreate): Promise<BuyerCollection> {
    return await this.request<BuyerCollection>(`/saved-homes/collections/${collectionId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  async deleteCollection(collectionId: string): Promise<void> {
    await this.request<void>(`/saved-homes/collections/${collectionId}`, {
      method: 'DELETE',
    });
  }

  async assignListingCollection(listingId: string, collectionId: string | null): Promise<void> {
    await this.request<void>(`/saved-homes/${listingId}/collection`, {
      method: 'PATCH',
      body: JSON.stringify({ collection_id: collectionId }),
    });
  }

  // --- Slice A: Rent-vs-Buy Calculator ---
  async calculateRentVsBuy(payload: RentVsBuyParams): Promise<RentVsBuyResponse> {
    return await this.request<RentVsBuyResponse>('/calculator/rent-vs-buy', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice S39: Financial Schedules & Price Benchmarks ---
  async getPaymentSchedule(payload: PaymentScheduleRequest): Promise<PaymentScheduleResponse> {
    return await this.request<PaymentScheduleResponse>('/calculator/payment-schedule', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getPriceBenchmark(payload: PriceBenchmarkRequest): Promise<PriceBenchmarkResponse> {
    return await this.request<PriceBenchmarkResponse>('/calculator/price-benchmark', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice S41: Cross-Border FX Remittance & Escrow Margin Planner ---
  async getFxRemittancePlan(payload: FxRemittanceRequest): Promise<FxRemittanceResponse> {
    return await this.request<FxRemittanceResponse>('/calculator/fx-remittance-plan', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice A: Property Brief & Shared Assumptions ---
  async getPropertyBriefs(listingId?: string): Promise<PropertyBrief[]> {
    const q = listingId ? `?listing_id=${encodeURIComponent(listingId)}` : '';
    return await this.request<PropertyBrief[]>(`/property-briefs${q}`);
  }

  async createPropertyBrief(payload: PropertyBriefCreate): Promise<PropertyBrief> {
    return await this.request<PropertyBrief>('/property-briefs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updatePropertyBrief(id: string, payload: Partial<PropertyBriefCreate> & { status?: string }): Promise<PropertyBrief> {
    return await this.request<PropertyBrief>(`/property-briefs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice B: Human-Gated Viewing Workflow ---
  async getViewings(roleView?: 'buyer' | 'host' | 'all'): Promise<ViewingRequest[]> {
    const q = roleView ? `?role_view=${encodeURIComponent(roleView)}` : '';
    return await this.request<ViewingRequest[]>(`/viewings${q}`);
  }


  async updateViewingStatus(id: string, payload: ViewingStatusUpdate): Promise<ViewingRequest> {
    return await this.request<ViewingRequest>(`/viewings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice C: Moderation Queue ---
  async createListingReport(payload: ListingReportCreate): Promise<ListingReport> {
    return await this.request<ListingReport>('/moderation/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async getModerationReports(status?: string): Promise<ListingReport[]> {
    const q = status ? `?status=${encodeURIComponent(status)}` : '';
    return await this.request<ListingReport[]>(`/moderation/reports${q}`);
  }

  async reviewModerationReport(id: string, payload: ListingReportReview): Promise<ListingReport> {
    return await this.request<ListingReport>(`/moderation/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice S43: Remote Special PoA & Embassy Attestation Tracker ---
  async getJurisdictionRule(countryCode: string): Promise<JurisdictionRuleInfo> {
    return await this.request<JurisdictionRuleInfo>(`/attestation/rules/${encodeURIComponent(countryCode)}`);
  }

  async generatePoADraft(payload: PoADraftRequest): Promise<PoADraftResponse> {
    return await this.request<PoADraftResponse>('/attestation/poa-draft', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async listPoAWorkflows(): Promise<PoAWorkflow[]> {
    return await this.request<PoAWorkflow[]>('/attestation/workflows');
  }

  async getPoAWorkflow(id: string): Promise<PoAWorkflow> {
    return await this.request<PoAWorkflow>(`/attestation/workflows/${encodeURIComponent(id)}`);
  }

  async createPoAWorkflow(payload: PoAWorkflowCreate): Promise<PoAWorkflow> {
    return await this.request<PoAWorkflow>('/attestation/workflows', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updatePoAMilestone(workflowId: string, payload: UpdateMilestoneRequest): Promise<PoAWorkflow> {
    return await this.request<PoAWorkflow>(`/attestation/workflows/${encodeURIComponent(workflowId)}/milestones`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice S57: AI-Assisted Sourced Title Encumbrance Anomaly Detector ---
  async getTitleAnomalyReport(dealRoomId: string): Promise<TitleEncumbranceReportResponse> {
    return await this.request<TitleEncumbranceReportResponse>(`/deals/rooms/${dealRoomId}/title-anomaly-report`);
  }

  async triggerTitleAnomalyScan(dealRoomId: string, payload: TriggerTitleAnomalyScanRequest): Promise<TitleEncumbranceReportResponse> {
    return await this.request<TitleEncumbranceReportResponse>(`/deals/rooms/${dealRoomId}/title-anomaly-report/scan`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice S58: Cross-Border Currency Hedging & Forward Rate Lock Advisory Desk ---
  async getCurrencyHedging(dealRoomId: string): Promise<CurrencyForwardRateLockResponse> {
    return await this.request<CurrencyForwardRateLockResponse>(`/deals/rooms/${dealRoomId}/currency-hedging`);
  }

  async createOrRecalculateForwardRateLock(dealRoomId: string, payload: CreateForwardRateLockRequest): Promise<CurrencyForwardRateLockResponse> {
    return await this.request<CurrencyForwardRateLockResponse>(`/deals/rooms/${dealRoomId}/currency-hedging/quote`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateForwardRateLockStatus(dealRoomId: string, payload: UpdateForwardRateLockRequest): Promise<CurrencyForwardRateLockResponse> {
    return await this.request<CurrencyForwardRateLockResponse>(`/deals/rooms/${dealRoomId}/currency-hedging/lock`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice S59: Digital Tenant Onboarding & Municipal Tenancy Registration Desk ---
  async getTenancyRegistration(dealRoomId: string): Promise<DigitalTenancyResponse> {
    return await this.request<DigitalTenancyResponse>(`/deals/rooms/${dealRoomId}/tenancy-registration`);
  }

  async createOrUpdateTenancyRegistration(dealRoomId: string, payload: CreateTenancyRegistrationRequest): Promise<DigitalTenancyResponse> {
    return await this.request<DigitalTenancyResponse>(`/deals/rooms/${dealRoomId}/tenancy-registration/create`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateTenancyRegistrationStatus(dealRoomId: string, payload: UpdateTenancyStatusRequest): Promise<DigitalTenancyResponse> {
    return await this.request<DigitalTenancyResponse>(`/deals/rooms/${dealRoomId}/tenancy-registration/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice S60: Cross-Border Mortgage Eligibility Desk ---
  async getMortgagePreApproval(dealRoomId: string): Promise<MortgagePreApprovalResponse> {
    return await this.request<MortgagePreApprovalResponse>(`/deals/rooms/${dealRoomId}/mortgage-preapproval`);
  }

  async calculateMortgageEligibility(dealRoomId: string, payload: CalculateMortgageEligibilityRequest): Promise<MortgagePreApprovalResponse> {
    return await this.request<MortgagePreApprovalResponse>(`/deals/rooms/${dealRoomId}/mortgage-preapproval/calculate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateMortgageStatus(dealRoomId: string, payload: UpdateMortgageStatusRequest): Promise<MortgagePreApprovalResponse> {
    return await this.request<MortgagePreApprovalResponse>(`/deals/rooms/${dealRoomId}/mortgage-preapproval/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice S61: Handover Snagging Desk ---
  async getHandoverSnagging(dealRoomId: string): Promise<HandoverSnaggingResponse> {
    return await this.request<HandoverSnaggingResponse>(`/deals/rooms/${dealRoomId}/handover-snagging`);
  }

  async logHandoverSnags(dealRoomId: string, payload: LogSnagsRequest): Promise<HandoverSnaggingResponse> {
    return await this.request<HandoverSnaggingResponse>(`/deals/rooms/${dealRoomId}/handover-snagging/log-snags`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateHandoverSnaggingStatus(dealRoomId: string, payload: UpdateSnaggingStatusRequest): Promise<HandoverSnaggingResponse> {
    return await this.request<HandoverSnaggingResponse>(`/deals/rooms/${dealRoomId}/handover-snagging/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice S62: Municipal Property Tax & Form 15CA/CB Desk ---
  async getMunicipalTax(dealRoomId: string): Promise<MunicipalTaxResponse> {
    return await this.request<MunicipalTaxResponse>(`/deals/rooms/${dealRoomId}/municipal-tax`);
  }

  async createOrUpdateMunicipalTax(dealRoomId: string, payload: CreateOrUpdateMunicipalTaxRequest): Promise<MunicipalTaxResponse> {
    return await this.request<MunicipalTaxResponse>(`/deals/rooms/${dealRoomId}/municipal-tax`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateMunicipalTaxStatus(dealRoomId: string, payload: UpdateMunicipalTaxStatusRequest): Promise<MunicipalTaxResponse> {
    return await this.request<MunicipalTaxResponse>(`/deals/rooms/${dealRoomId}/municipal-tax/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice S63: Property & Title Insurance Protection Desk ---
  async getPropertyInsurance(dealRoomId: string): Promise<PropertyInsurancePolicyResponse> {
    return await this.request<PropertyInsurancePolicyResponse>(`/deals/rooms/${dealRoomId}/property-insurance`);
  }

  async calculatePropertyInsurance(dealRoomId: string, payload: CalculateInsurancePremiumRequest): Promise<PropertyInsurancePolicyResponse> {
    return await this.request<PropertyInsurancePolicyResponse>(`/deals/rooms/${dealRoomId}/property-insurance/calculate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updatePropertyInsuranceStatus(dealRoomId: string, payload: UpdateInsurancePolicyRequest): Promise<PropertyInsurancePolicyResponse> {
    return await this.request<PropertyInsurancePolicyResponse>(`/deals/rooms/${dealRoomId}/property-insurance/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice S64: Golden Visa & Real Estate Residency Qualification Desk ---
  async getGoldenVisaQualification(dealRoomId: string): Promise<GoldenVisaQualificationResponse> {
    return await this.request<GoldenVisaQualificationResponse>(`/deals/rooms/${dealRoomId}/golden-visa`);
  }

  async calculateGoldenVisaEligibility(dealRoomId: string, payload: CalculateGoldenVisaEligibilityRequest): Promise<GoldenVisaQualificationResponse> {
    return await this.request<GoldenVisaQualificationResponse>(`/deals/rooms/${dealRoomId}/golden-visa/calculate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateGoldenVisaStatus(dealRoomId: string, payload: UpdateGoldenVisaStatusRequest): Promise<GoldenVisaQualificationResponse> {
    return await this.request<GoldenVisaQualificationResponse>(`/deals/rooms/${dealRoomId}/golden-visa/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice S65: Multi-Currency HOA Maintenance Desk ---
  async getHOAMaintenance(dealRoomId: string): Promise<CommunityHOAMaintenanceResponse> {
    return await this.request<CommunityHOAMaintenanceResponse>(`/deals/rooms/${dealRoomId}/hoa-maintenance`);
  }

  async recalculateHOACharges(dealRoomId: string, payload: RecalculateHOAChargesRequest): Promise<CommunityHOAMaintenanceResponse> {
    return await this.request<CommunityHOAMaintenanceResponse>(`/deals/rooms/${dealRoomId}/hoa-maintenance/recalculate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateHOAClearanceStatus(dealRoomId: string, payload: UpdateHOAClearanceStatusRequest): Promise<CommunityHOAMaintenanceResponse> {
    return await this.request<CommunityHOAMaintenanceResponse>(`/deals/rooms/${dealRoomId}/hoa-maintenance/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice S66: Cross-Border Power of Attorney (PoA) Desk ---
  async getCrossBorderPoA(dealRoomId: string): Promise<CrossBorderPoAResponse> {
    return await this.request<CrossBorderPoAResponse>(`/deals/rooms/${dealRoomId}/cross-border-poa`);
  }

  async updateCrossBorderPoAStatus(dealRoomId: string, payload: CrossBorderPoAUpdate): Promise<CrossBorderPoAResponse> {
    return await this.request<CrossBorderPoAResponse>(`/deals/rooms/${dealRoomId}/cross-border-poa/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice S67: Expat Off-Plan Milestone Construction Tracker & Oqood Desk ---
  async getOffPlanConstruction(dealRoomId: string): Promise<OffPlanConstructionMilestoneResponse> {
    return await this.request<OffPlanConstructionMilestoneResponse>(`/deals/rooms/${dealRoomId}/offplan-construction`);
  }

  async updateOffPlanConstructionStatus(dealRoomId: string, payload: OffPlanConstructionMilestoneUpdate): Promise<OffPlanConstructionMilestoneResponse> {
    return await this.request<OffPlanConstructionMilestoneResponse>(`/deals/rooms/${dealRoomId}/offplan-construction/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Slice S68: Cross-Border Seller Capital Gains & Repatriation Clearance Desk ---
  async getSellerRepatriation(dealRoomId: string): Promise<SellerRepatriationClearanceResponse> {
    return await this.request<SellerRepatriationClearanceResponse>(`/deals/rooms/${dealRoomId}/seller-repatriation`);
  }

  async calculateSellerRepatriation(dealRoomId: string, payload: SellerRepatriationCalculationRequest): Promise<SellerRepatriationClearanceResponse> {
    return await this.request<SellerRepatriationClearanceResponse>(`/deals/rooms/${dealRoomId}/seller-repatriation/calculate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async updateSellerRepatriationClearance(dealRoomId: string, payload: SellerRepatriationClearanceUpdate): Promise<SellerRepatriationClearanceResponse> {
    return await this.request<SellerRepatriationClearanceResponse>(`/deals/rooms/${dealRoomId}/seller-repatriation/clearance`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Real-Time Machine Learning AVM & Registry Anomaly Engine ---
  async predictAVMValuation(payload: AVMValuationRequest): Promise<AVMValuationResponse> {
    return await this.request<AVMValuationResponse>('/ml/avm/predict', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async detectAVMAnomaly(payload: AVMAnomalyDetectionRequest): Promise<AVMAnomalyDetectionResponse> {
    return await this.request<AVMAnomalyDetectionResponse>('/ml/avm/detect-anomaly', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // --- Cross-Border Inheritance & Succession Will Desk (S72) ---
  async getSuccessionWill(dealRoomId: string): Promise<SuccessionWillResponse> {
    return await this.request<SuccessionWillResponse>(`/deals/rooms/${dealRoomId}/succession-will`);
  }

  async updateSuccessionWillStatus(
    dealRoomId: string,
    payload: SuccessionWillUpdate
  ): Promise<SuccessionWillResponse> {
    return await this.request<SuccessionWillResponse>(`/deals/rooms/${dealRoomId}/succession-will/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Tenant Management & Smart Rent Ledger Desk (S73) ---
  async getTenancyLease(dealRoomId: string): Promise<TenancyLeaseResponse> {
    return await this.request<TenancyLeaseResponse>(`/deals/rooms/${dealRoomId}/tenancy-lease`);
  }

  async updateTenancyLeaseStatus(
    dealRoomId: string,
    payload: TenancyLeaseUpdate
  ): Promise<TenancyLeaseResponse> {
    return await this.request<TenancyLeaseResponse>(`/deals/rooms/${dealRoomId}/tenancy-lease/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Cross-Border Dual Tax Residency Certificate (TRC) & DTAA Relief Desk (S74) ---
  async getTaxResidency(dealRoomId: string): Promise<TaxResidencyResponse> {
    return await this.request<TaxResidencyResponse>(`/deals/rooms/${dealRoomId}/tax-residency`);
  }

  async updateTaxResidencyStatus(
    dealRoomId: string,
    payload: TaxResidencyUpdate
  ): Promise<TaxResidencyResponse> {
    return await this.request<TaxResidencyResponse>(`/deals/rooms/${dealRoomId}/tax-residency/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Secondary Market Developer Resale NOC & Clearance Desk (S71) ---
  async getResaleNoc(dealRoomId: string): Promise<ResaleNocResponse> {
    return await this.request<ResaleNocResponse>(`/deals/rooms/${dealRoomId}/resale-noc`);
  }

  async updateResaleNocStatus(
    dealRoomId: string,
    payload: ResaleNocUpdate
  ): Promise<ResaleNocResponse> {
    return await this.request<ResaleNocResponse>(`/deals/rooms/${dealRoomId}/resale-noc/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Overseas Power of Attorney Revocation & Registry Cancellation Desk (S75) ---
  async getPoaRevocation(dealRoomId: string): Promise<PoaRevocationResponse> {
    return await this.request<PoaRevocationResponse>(`/deals/rooms/${dealRoomId}/poa-revocation`);
  }

  async updatePoaRevocationStatus(
    dealRoomId: string,
    payload: PoaRevocationUpdate
  ): Promise<PoaRevocationResponse> {
    return await this.request<PoaRevocationResponse>(`/deals/rooms/${dealRoomId}/poa-revocation/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Cross-Border Joint Ownership Partition & Separation Desk (S76) ---
  async getOwnershipPartition(dealRoomId: string): Promise<OwnershipPartitionResponse> {
    return await this.request<OwnershipPartitionResponse>(`/deals/rooms/${dealRoomId}/ownership-partition`);
  }

  async updateOwnershipPartitionStatus(
    dealRoomId: string,
    payload: OwnershipPartitionUpdate
  ): Promise<OwnershipPartitionResponse> {
    return await this.request<OwnershipPartitionResponse>(`/deals/rooms/${dealRoomId}/ownership-partition/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- NRI Refinance Repatriation Clearance Desk (S77) ---
  async getRefinanceRepatriation(dealRoomId: string): Promise<RefinanceRepatriationResponse> {
    return await this.request<RefinanceRepatriationResponse>(`/deals/rooms/${dealRoomId}/refinance-repatriation`);
  }

  async updateRefinanceRepatriationStatus(
    dealRoomId: string,
    payload: RefinanceRepatriationUpdate
  ): Promise<RefinanceRepatriationResponse> {
    return await this.request<RefinanceRepatriationResponse>(`/deals/rooms/${dealRoomId}/refinance-repatriation/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Developer Delay & Off-Plan Project Cancellation Liquidation Desk (S78) ---
  async getProjectLiquidation(dealRoomId: string): Promise<ProjectLiquidationResponse> {
    return await this.request<ProjectLiquidationResponse>(`/deals/rooms/${dealRoomId}/project-liquidation`);
  }

  async updateProjectLiquidationStatus(
    dealRoomId: string,
    payload: ProjectLiquidationUpdate
  ): Promise<ProjectLiquidationResponse> {
    return await this.request<ProjectLiquidationResponse>(`/deals/rooms/${dealRoomId}/project-liquidation/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Commercial Property VAT Apportionment & Reverse Charge Desk (S79) ---
  async getCommercialVat(dealRoomId: string): Promise<CommercialVatResponse> {
    return await this.request<CommercialVatResponse>(`/deals/rooms/${dealRoomId}/commercial-vat`);
  }

  async updateCommercialVatStatus(
    dealRoomId: string,
    payload: CommercialVatUpdate
  ): Promise<CommercialVatResponse> {
    return await this.request<CommercialVatResponse>(`/deals/rooms/${dealRoomId}/commercial-vat/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Leasehold-to-Freehold Enfranchisement Desk (S80) ---
  async getLeaseholdConversion(dealRoomId: string): Promise<LeaseholdConversionResponse> {
    return await this.request<LeaseholdConversionResponse>(`/deals/rooms/${dealRoomId}/leasehold-conversion`);
  }

  async updateLeaseholdConversionStatus(
    dealRoomId: string,
    payload: LeaseholdConversionUpdate
  ): Promise<LeaseholdConversionResponse> {
    return await this.request<LeaseholdConversionResponse>(`/deals/rooms/${dealRoomId}/leasehold-conversion/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Golden Visa Real Estate Investment Desk (S81) ---
  async getGoldenVisaClearance(dealRoomId: string): Promise<GoldenVisaClearanceResponse> {
    return await this.request<GoldenVisaClearanceResponse>(`/deals/rooms/${dealRoomId}/golden-visa-clearance`);
  }

  async updateGoldenVisaClearanceStatus(
    dealRoomId: string,
    payload: GoldenVisaClearanceUpdate
  ): Promise<GoldenVisaClearanceResponse> {
    return await this.request<GoldenVisaClearanceResponse>(`/deals/rooms/${dealRoomId}/golden-visa-clearance/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Cross-Border Remote PoA & Apostille Desk (S82) ---
  async getRemotePoA(dealRoomId: string): Promise<RemotePoAResponse> {
    return await this.request<RemotePoAResponse>(`/deals/rooms/${dealRoomId}/remote-poa`);
  }

  async updateRemotePoAStatus(
    dealRoomId: string,
    payload: RemotePoAUpdate
  ): Promise<RemotePoAResponse> {
    return await this.request<RemotePoAResponse>(`/deals/rooms/${dealRoomId}/remote-poa/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Cross-Border Rental Yield & Appreciation ML Engine ---
  async predictYield(payload: YieldPredictionRequest): Promise<YieldPredictionResponse> {
    return await this.request<YieldPredictionResponse>('/ml/yield/predict', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // --- Cross-Border Fractional Ownership & Co-Investment Trust Desk (S83) ---
  async getFractionalTrust(dealRoomId: string): Promise<FractionalTrustRecord> {
    return await this.request<FractionalTrustRecord>(`/deals/rooms/${dealRoomId}/fractional-trust`);
  }

  async updateFractionalTrustStatus(
    dealRoomId: string,
    payload: FractionalTrustUpdate
  ): Promise<FractionalTrustRecord> {
    return await this.request<FractionalTrustRecord>(`/deals/rooms/${dealRoomId}/fractional-trust/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Construction Defect Latent Warranty & Contractor Retention Escrow Desk (S84) ---
  async getDefectWarranty(dealRoomId: string): Promise<DefectWarrantyRecord> {
    return await this.request<DefectWarrantyRecord>(`/deals/rooms/${dealRoomId}/defect-warranty`);
  }

  async updateDefectWarrantyStatus(
    dealRoomId: string,
    payload: DefectWarrantyUpdate
  ): Promise<DefectWarrantyRecord> {
    return await this.request<DefectWarrantyRecord>(`/deals/rooms/${dealRoomId}/defect-warranty/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Non-Resident Direct Rental Income Remittance & Withholding Tax Clearance Desk (S85) ---
  async getRentalTaxRemittance(dealRoomId: string): Promise<RentalTaxRemittanceRecord> {
    return await this.request<RentalTaxRemittanceRecord>(`/deals/rooms/${dealRoomId}/rental-tax-remittance`);
  }

  async updateRentalTaxRemittanceStatus(
    dealRoomId: string,
    payload: RentalTaxRemittanceUpdate
  ): Promise<RentalTaxRemittanceRecord> {
    return await this.request<RentalTaxRemittanceRecord>(`/deals/rooms/${dealRoomId}/rental-tax-remittance/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Dual-Citizen Estate Stamp Duty & Cross-Border Succession Probate Desk (S86) ---
  async getDualCitizenProbate(dealRoomId: string): Promise<DualCitizenProbateRecord> {
    return await this.request<DualCitizenProbateRecord>(`/deals/rooms/${dealRoomId}/dual-citizen-probate`);
  }

  async updateDualCitizenProbateStatus(
    dealRoomId: string,
    payload: DualCitizenProbateUpdate
  ): Promise<DualCitizenProbateRecord> {
    return await this.request<DualCitizenProbateRecord>(`/deals/rooms/${dealRoomId}/dual-citizen-probate/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Off-Plan Developer Delayed Handover Statutory Compensation Desk (S87) ---
  async getDelayedHandoverCompensation(dealRoomId: string): Promise<DelayedHandoverCompensationRecord> {
    return await this.request<DelayedHandoverCompensationRecord>(`/deals/rooms/${dealRoomId}/delayed-handover-compensation`);
  }

  async updateDelayedHandoverCompensationStatus(
    dealRoomId: string,
    payload: DelayedHandoverCompensationUpdate
  ): Promise<DelayedHandoverCompensationRecord> {
    return await this.request<DelayedHandoverCompensationRecord>(`/deals/rooms/${dealRoomId}/delayed-handover-compensation/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- High-Net-Worth Cross-Border Family Office Governance Desk (S88) ---
  async getFamilyOfficeGovernance(dealRoomId: string): Promise<FamilyOfficeGovernanceRecord> {
    return await this.request<FamilyOfficeGovernanceRecord>(`/deals/rooms/${dealRoomId}/family-office-governance`);
  }

  async updateFamilyOfficeGovernanceStatus(
    dealRoomId: string,
    payload: FamilyOfficeGovernanceUpdate
  ): Promise<FamilyOfficeGovernanceRecord> {
    return await this.request<FamilyOfficeGovernanceRecord>(`/deals/rooms/${dealRoomId}/family-office-governance/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Cross-Border Real Estate Title Insurance Defect Indemnity & Underwriting Desk (S89) ---
  async getTitleInsuranceIndemnity(dealRoomId: string): Promise<TitleInsuranceIndemnityRecord> {
    return await this.request<TitleInsuranceIndemnityRecord>(`/deals/rooms/${dealRoomId}/title-insurance-indemnity`);
  }

  async updateTitleInsuranceIndemnityStatus(
    dealRoomId: string,
    payload: TitleInsuranceIndemnityUpdate
  ): Promise<TitleInsuranceIndemnityRecord> {
    return await this.request<TitleInsuranceIndemnityRecord>(`/deals/rooms/${dealRoomId}/title-insurance-indemnity/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Expat Distressed Property Fire-Sale Auction & Sub-Registrar NOC Expedited Liquidation Desk (S90) ---
  async getDistressedLiquidationAuction(dealRoomId: string): Promise<DistressedLiquidationAuctionRecord> {
    return await this.request<DistressedLiquidationAuctionRecord>(`/deals/rooms/${dealRoomId}/distressed-liquidation-auction`);
  }

  async updateDistressedLiquidationAuctionStatus(
    dealRoomId: string,
    payload: DistressedLiquidationAuctionUpdate
  ): Promise<DistressedLiquidationAuctionRecord> {
    return await this.request<DistressedLiquidationAuctionRecord>(`/deals/rooms/${dealRoomId}/distressed-liquidation-auction/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- High-Value International Escrow FX Multi-Currency Spot Fixing & Hedging Desk (S91) ---
  async getEscrowFxSpotFixing(dealRoomId: string): Promise<EscrowFxSpotFixingRecord> {
    return await this.request<EscrowFxSpotFixingRecord>(`/deals/rooms/${dealRoomId}/escrow-fx-spot-fixing`);
  }

  async updateEscrowFxSpotFixingStatus(
    dealRoomId: string,
    payload: EscrowFxSpotFixingUpdate
  ): Promise<EscrowFxSpotFixingRecord> {
    return await this.request<EscrowFxSpotFixingRecord>(`/deals/rooms/${dealRoomId}/escrow-fx-spot-fixing/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  // --- Cross-Border Neighborhood Gentrification & Rental Growth Forecasting ML Engine (S92) ---
  async forecastGentrification(payload: GentrificationForecastRequest): Promise<GentrificationForecastResponse> {
    return await this.request<GentrificationForecastResponse>('/ml/gentrification/forecast', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
}

export const api = new ApiClient();

export const getSavedHomes = () => api.getSavedHomes();
export const getSavedStatus = (listingId: string) => api.getSavedStatus(listingId);
export const saveListing = (listingId: string, notes?: string) => api.saveListing(listingId, notes);
export const unsaveListing = (listingId: string) => api.unsaveListing(listingId);
export const updateSavedNotes = (listingId: string, notes: string) => api.updateSavedNotes(listingId, notes);
export const compareSavedHomes = (listingIds: string[], buyerNationality?: string) =>
  api.compareSavedHomes(listingIds, buyerNationality);
