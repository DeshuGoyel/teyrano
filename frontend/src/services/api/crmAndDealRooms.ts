import { DiscoveryAndPrivacyApiClient } from './discoveryAndPrivacy';
import type {
  EscrowTrackerResponse,
  EscrowAttestRequest,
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
} from '../../types/api';

export class CrmAndDealRoomsApiClient extends DiscoveryAndPrivacyApiClient {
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

}
