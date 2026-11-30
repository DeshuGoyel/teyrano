import { BaseApiClient } from './base';
import type {
  PoADraftRequest,
  PoADraftResponse,
  PoAWorkflow,
  PoAWorkflowCreate,
  UpdateMilestoneRequest,
  JurisdictionRuleInfo,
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
} from '../../types/api';

export class DealDesksApiClient extends BaseApiClient {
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
