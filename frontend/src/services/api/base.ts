import type { ViewingRequest, ViewingRequestCreate } from '../../types/api';
import type { IntakeDetails, OwnerIntake } from '../../types/ownerIntake';
import type { ViewingRequestItem, ListingIssueItem, AdminIssueItem, RequestPage, ViewingAction, IssueCategory } from '../../types/listingRequests';

// Relative by default so a built bundle works wherever it is served: the Vite dev
// server proxies /api to :8000 and the production host rewrites /api to the API, so
// nobody has to remember a build-time variable. Set VITE_API_URL to point the console
// at an API on another origin.
export const BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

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

export class BaseApiClient {
  protected token: string | null = null;
  // Refresh credentials are deliberately memory-only. They never enter either
  // localStorage key; a full reload may require sign-in once the access token expires.
  protected refreshToken: string | null = null;
  protected refreshPromise: Promise<boolean> | null = null;
  protected workspaceId: string | null = null;

  // R1 rename nexus_token -> teyrano_token, migrate-on-read: an existing session
  // stored under the old key is adopted once and the old key deleted, so nobody is
  // silently signed out and the retired name does not linger in localStorage.
  // (The literal old key below is the migration shim itself - it is the ONLY place
  // the retired name may still ship.)
  private static readonly TOKEN_KEY = 'teyrano_token';
  private static readonly LEGACY_TOKEN_KEY = 'nexus_token'; // migrate-on-read only

  constructor() {
    this.token = localStorage.getItem(BaseApiClient.TOKEN_KEY);
    if (!this.token) {
      const legacy = localStorage.getItem(BaseApiClient.LEGACY_TOKEN_KEY);
      if (legacy) {
        localStorage.setItem(BaseApiClient.TOKEN_KEY, legacy);
        localStorage.removeItem(BaseApiClient.LEGACY_TOKEN_KEY);
        this.token = legacy;
      }
    }
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem(BaseApiClient.TOKEN_KEY, token);
    } else {
      this.refreshToken = null;
      this.clearStoredAccessToken();
    }
  }

  protected clearStoredAccessToken() {
    this.token = null;
    localStorage.removeItem(BaseApiClient.TOKEN_KEY);
    // A sign-out clears both names: a stale legacy token must not resurrect a
    // session on the next load through the migration path.
    localStorage.removeItem(BaseApiClient.LEGACY_TOKEN_KEY);
  }

  getToken(): string | null {
    return this.token || localStorage.getItem(BaseApiClient.TOKEN_KEY);
  }

  protected setSessionTokens(accessToken: string, refreshToken: string | null) {
    this.refreshToken = refreshToken || null;
    this.setToken(accessToken);
  }

  protected async refreshSession(): Promise<boolean> {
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

  protected buildHeaders(options: RequestInit = {}): Record<string, string> {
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

  protected async request<T>(endpoint: string, options: RequestInit = {}, allowRefreshRetry = true): Promise<T> {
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
  protected async mockOnly<T>(cause: unknown, mockCall: () => Promise<T>): Promise<T> {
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
}
