import { DealDesksApiClient } from './dealDesks';
import { BASE_URL } from './base';
import {
  ListingSearchResults,
  AllInCostResponse,
  AIAgentResponse,
  ValuationResponse,
  AgentActionResponse,
} from '../../types/apiResponses';
import type { ListingPhotoTarget, UploadedPropertyPhoto } from '../../types/propertyPhotos';
import type {
  AuditLogResponse,
  FxRates,
  ExportJob,
  DeletionRequest,
  DeletionStatus,
  ErasureResult,
  SavedListingStatus,
  SavedListingItem,
  SavedHomesComparisonResponse,
  ListingPromotionStatus,
  PromotionBenchmark,
  BuyerCollection,
  BuyerCollectionCreate,
  RentVsBuyParams,
  RentVsBuyResponse,
  PropertyBrief,
  PropertyBriefCreate,
  ViewingRequest,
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
  FxRemittanceRequest,
  FxRemittanceResponse,
} from '../../types/api';

export class DiscoveryAndPrivacyApiClient extends DealDesksApiClient {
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

}
