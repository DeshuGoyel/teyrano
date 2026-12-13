import { PropertiesAndAiApiClient } from './propertiesAndAi';
import { BASE_URL } from './base';
import type {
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
  PaymentScheduleRequest,
  PaymentScheduleResponse,
  PriceBenchmarkRequest,
  PriceBenchmarkResponse,
  FxRemittanceRequest,
  FxRemittanceResponse,
} from '../../types/api';

export class DiscoveryAndPrivacyApiClient extends PropertiesAndAiApiClient {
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
