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
  PaymentPlanRecord,
  RegistryObservationRecord,
} from '../../types/api';

export class PropertiesAndAiApiClient extends DealDesksApiClient {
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


}
