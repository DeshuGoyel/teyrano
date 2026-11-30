// -----------------------------
// S60: Cross-Border Mortgage Pre-Approval Desk
// -----------------------------

export interface CalculateMortgageEligibilityRequest {
  jurisdiction?: string;
  employment_type?: string;
  annual_income_usd: number;
  existing_emi_usd: number;
  property_value_usd: number;
  requested_loan_amount_usd: number;
  eligible_tenor_months?: number;
}

export interface UpdateMortgageStatusRequest {
  pre_approval_status: string;
  partner_bank_name?: string;
  notes?: string;
}

export interface MortgagePreApprovalResponse {
  id: string;
  deal_room_id: string;
  buyer_id: string;
  jurisdiction: string;
  employment_type: string;
  annual_income_usd: number;
  existing_emi_usd: number;
  property_value_usd: number;
  requested_loan_amount_usd: number;
  max_eligible_loan_amount_usd: number;
  indicative_ltv_pct: number;
  foir_pct: number;
  indicative_interest_rate_pct: number;
  eligible_tenor_months: number;
  pre_approval_status: 'draft' | 'indicative_eligible' | 'submitted_to_bank' | 'in_review' | 'pre_approved' | 'declined' | string;
  partner_bank_name: string;
  dossier_reference: string;
  notes: string;
  disclaimer: string;
  created_at: string;
  updated_at: string;
}

// -----------------------------
// S61: Handover Snagging Desk
// -----------------------------

export interface SnagItem {
  id: string;
  category: 'civil' | 'electrical' | 'plumbing' | 'finishing' | 'mep' | 'hvac' | string;
  title: string;
  description?: string;
  location: string;
  severity: 'critical' | 'major' | 'minor' | string;
  status: 'open' | 'contractor_fixing' | 'verified_resolved' | string;
  photo_evidence_url?: string;
  contractor_response?: string;
}

export interface LogSnagsRequest {
  inspector_role?: string;
  inspection_date?: string;
  rectification_deadline?: string;
  snags: SnagItem[];
}

export interface UpdateSnaggingStatusRequest {
  status: string;
  contractor_signoff?: boolean;
  buyer_signoff?: boolean;
}

export interface HandoverSnaggingResponse {
  id: string;
  deal_room_id: string;
  property_id: string;
  inspector_role: string;
  snags_total_count: number;
  snags_resolved_count: number;
  critical_snags_count: number;
  major_snags_count: number;
  minor_snags_count: number;
  snags_data: SnagItem[];
  inspection_date?: string | null;
  rectification_deadline?: string | null;
  rera_defect_liability_active: boolean;
  status: 'pending_inspection' | 'snags_logged' | 'developer_notified' | 'rectification_in_progress' | 're_inspected_passed' | 'signoff_completed' | string;
  contractor_signoff: boolean;
  buyer_signoff: boolean;
  disclaimer: string;
  created_at: string;
  updated_at: string;
}

// -----------------------------
// S62: Municipal Property Tax & Form 15CA/CB Filing Desk
// -----------------------------

export interface CreateOrUpdateMunicipalTaxRequest {
  tax_authority?: string;
  assessment_year?: string;
  annual_tax_due: number;
  currency?: string;
  challan_reference_no?: string;
  ca_form_15cb_required?: boolean;
}

export interface UpdateMunicipalTaxStatusRequest {
  payment_status?: string;
  challan_reference_no?: string;
  ca_form_15cb_status?: string;
  ca_membership_no?: string;
  dossier_url?: string;
}

export interface MunicipalTaxResponse {
  id: string;
  deal_room_id: string;
  property_id: string;
  tax_authority: string;
  assessment_year: string;
  annual_tax_due: number;
  currency: string;
  challan_reference_no: string;
  payment_status: 'pending' | 'assessed' | 'challan_generated' | 'paid_verified' | 'exempted' | string;
  ca_form_15cb_required: boolean;
  ca_form_15cb_status: 'not_started' | 'documents_uploaded' | 'ca_drafted' | 'ca_certified' | 'not_applicable' | string;
  ca_membership_no: string;
  dossier_url: string;
  disclaimer: string;
  created_at: string;
  updated_at: string;
}

// -----------------------------
// S63: Property & Title Insurance Protection Desk
// -----------------------------

export interface CalculateInsurancePremiumRequest {
  policy_type?: string;
  coverage_amount_usd: number;
  deductible_amount_usd?: number;
  title_defect_indemnity_active?: boolean;
  natural_hazard_coverage?: boolean;
  landlord_liability_active?: boolean;
}

export interface UpdateInsurancePolicyRequest {
  status: string;
  underwriter_name?: string;
  policy_number?: string;
  binder_document_url?: string;
  effective_date?: string;
  expiry_date?: string;
  notes?: string;
}

export interface PropertyInsurancePolicyResponse {
  id: string;
  deal_room_id: string;
  property_id: string;
  policy_type: 'title_indemnity' | 'fire_hazard' | 'landlord_liability' | 'comprehensive_package' | string;
  underwriter_name: string;
  policy_number: string;
  coverage_amount_usd: number;
  deductible_amount_usd: number;
  annual_premium_usd: number;
  title_defect_indemnity_active: boolean;
  natural_hazard_coverage: boolean;
  landlord_liability_active: boolean;
  status: 'quote_requested' | 'underwriter_review' | 'binder_issued' | 'policy_active' | 'lapsed' | string;
  binder_document_url: string;
  effective_date?: string | null;
  expiry_date?: string | null;
  notes: string;
  disclaimer: string;
  created_at: string;
  updated_at: string;
}

// -----------------------------
// S64: Golden Visa & Real Estate Residency Qualification Desk
// -----------------------------

export interface CalculateGoldenVisaEligibilityRequest {
  jurisdiction?: string;
  property_equity_value_usd: number;
  mortgage_encumbrance_usd?: number;
  family_dependents_included?: number;
  fema_compliance_status?: string;
}

export interface UpdateGoldenVisaStatusRequest {
  qualification_status: string;
  authority_reference_number?: string;
  fema_compliance_status?: string;
  notes?: string;
}

export interface GoldenVisaQualificationResponse {
  id: string;
  deal_room_id: string;
  property_id: string;
  buyer_id: string;
  jurisdiction: string;
  qualifying_threshold_usd: number;
  property_equity_value_usd: number;
  mortgage_encumbrance_usd: number;
  unencumbered_equity_ratio: number;
  fema_compliance_status: 'compliant' | 'non_applicable' | 'review_needed' | string;
  qualification_status: 'eligible' | 'documentation_pending' | 'submitted_to_authority' | 'visa_granted' | 'ineligible' | string;
  family_dependents_included: number;
  authority_reference_number: string;
  notes: string;
  disclaimer: string;
  created_at: string;
  updated_at: string;
}

// -----------------------------
// S65: Multi-Currency HOA Maintenance Desk
// -----------------------------

export interface RecalculateHOAChargesRequest {
  community_name?: string;
  management_company?: string;
  regulatory_authority?: string;
  annual_service_charge_sqft: number;
  total_area_sqft: number;
  currency?: string;
  payment_frequency?: string;
  escrow_autopay_authorized?: boolean;
}

export interface UpdateHOAClearanceStatusRequest {
  clearance_status: string;
  last_cleared_invoice_date?: string;
  next_due_date?: string;
  escrow_autopay_authorized?: boolean;
  notes?: string;
}

export interface CommunityHOAMaintenanceResponse {
  id: string;
  deal_room_id: string;
  property_id: string;
  community_name: string;
  management_company: string;
  regulatory_authority: string;
  annual_service_charge_sqft: number;
  total_area_sqft: number;
  currency: string;
  general_fund_amount: number;
  sinking_reserve_fund_amount: number;
  total_annual_charge: number;
  payment_frequency: 'quarterly' | 'semi_annual' | 'annual' | string;
  last_cleared_invoice_date?: string | null;
  next_due_date?: string | null;
  clearance_status: 'no_dues_cleared' | 'payment_pending' | 'overdue' | 'disputed' | string;
  escrow_autopay_authorized: boolean;
  notes: string;
  disclaimer: string;
  created_at: string;
  updated_at: string;
}

// -----------------------------
// Cross-Border Power of Attorney (PoA) Desk (S66)
// -----------------------------
export interface CrossBorderPoAUpdate {
  attorney_name?: string;
  attorney_id_ref?: string;
  poa_scope?: string;
  draft_document_url?: string;
  notary_status?: string;
  apostille_ref?: string;
  mofa_attestation_status?: string;
  mofa_attestation_number?: string;
  consular_stamp_verified?: boolean;
  status?: string;
  expiry_date?: string;
  notes?: string;
}

export interface CrossBorderPoAResponse {
  id: string;
  deal_room_id: string;
  principal_user_id?: string | null;
  attorney_name: string;
  attorney_id_ref: string;
  poa_scope: string;
  origin_country: string;
  target_jurisdiction: string;
  draft_document_url?: string | null;
  notary_status: string;
  apostille_ref?: string | null;
  mofa_attestation_status: string;
  mofa_attestation_number?: string | null;
  consular_stamp_verified: boolean;
  status: string;
  expiry_date?: string | null;
  notes?: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

// -----------------------------
// Expat Off-Plan Milestone Construction Tracker & Oqood Desk (S67)
// -----------------------------
export interface OffPlanConstructionMilestoneUpdate {
  construction_stage?: string;
  completion_percentage?: number;
  inspection_authority?: string;
  last_inspection_date?: string;
  developer_disbursement_authorized?: boolean;
  disbursement_amount_usd?: number;
  liquidated_damages_risk_flag?: boolean;
  status?: string;
  notes?: string;
}

export interface OffPlanConstructionMilestoneResponse {
  id: string;
  deal_room_id: string;
  project_name: string;
  developer_name: string;
  rera_project_number: string;
  escrow_account_number: string;
  escrow_bank_name: string;
  oqood_registration_number: string;
  construction_stage: string;
  completion_percentage: number;
  inspection_authority: string;
  last_inspection_date?: string | null;
  developer_disbursement_authorized: boolean;
  disbursement_amount_usd: number;
  liquidated_damages_risk_flag: boolean;
  status: string;
  notes?: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

// -----------------------------
// Cross-Border Seller Capital Gains & Repatriation Clearance Desk (S68)
// -----------------------------
export interface SellerRepatriationCalculationRequest {
  gross_sale_proceeds_usd: number;
  original_purchase_cost_usd: number;
  holding_period_months?: number;
  cost_inflation_index_ratio?: number;
  dtaa_treaty_applicable?: boolean;
}

export interface SellerRepatriationClearanceUpdate {
  form_15ca_acknowledgment_number?: string;
  form_15cb_udin_number?: string;
  chartered_accountant_name?: string;
  destination_bank_country?: string;
  clearance_status?: string;
  notes?: string;
}

export interface SellerRepatriationClearanceResponse {
  id: string;
  deal_room_id: string;
  seller_user_id?: string | null;
  gross_sale_proceeds_usd: number;
  original_purchase_cost_usd: number;
  indexed_cost_of_acquisition_usd: number;
  capital_gains_usd: number;
  withholding_tax_tds_usd: number;
  dtaa_tax_rate_percent: number;
  form_15ca_acknowledgment_number?: string | null;
  form_15cb_udin_number?: string | null;
  chartered_accountant_name?: string | null;
  net_repatriable_amount_usd: number;
  destination_bank_country: string;
  clearance_status: string;
  notes?: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

// -----------------------------
// Real-Time Machine Learning AVM & Isolation Forest Anomaly Detection
// -----------------------------

export interface AVMValuationRequest {
  area_sqft: number;
  bedrooms?: number;
  bathrooms?: number;
  property_age?: number;
  dist_to_metro_km?: number;
  floor_level?: number;
  corridor: 'dubai_downtown' | 'dubai_marina' | 'mumbai_bkc' | 'bengaluru_whitefield';
  asking_price_usd?: number | null;
}

export interface AVMValuationResponse {
  median_valuation_usd: number;
  lower_bound_usd: number;
  upper_bound_usd: number;
  confidence_interval_pct: number;
  price_per_sqft_usd: number;
  is_anomaly: boolean;
  anomaly_score: number;
  registry_price_deviation_pct?: number | null;
  anomaly_status: 'normal' | 'under_invoiced_risk' | 'over_priced_risk';
  model_version: string;
  statutory_disclaimer: string;
}

export interface AVMAnomalyDetectionRequest {
  area_sqft: number;
  bedrooms?: number;
  bathrooms?: number;
  property_age?: number;
  dist_to_metro_km?: number;
  floor_level?: number;
  corridor: 'dubai_downtown' | 'dubai_marina' | 'mumbai_bkc' | 'bengaluru_whitefield';
  asking_price_usd: number;
}

export interface AVMAnomalyDetectionResponse {
  is_anomaly: boolean;
  anomaly_score: number;
  registry_price_deviation_pct: number;
  anomaly_status: 'normal' | 'under_invoiced_risk' | 'over_priced_risk';
  median_benchmark_usd: number;
  statutory_disclaimer: string;
}

// S72: Cross-Border Inheritance & Succession Will Desk
export interface SuccessionWillResponse {
  id: string;
  deal_room_id: string;
  testator_user_id: string | null;
  jurisdiction: string;
  will_type: string;
  will_registration_number: string | null;
  testator_full_name: string;
  executor_name: string;
  executor_contact: string | null;
  beneficiaries_summary: string | null;
  probate_registry: string;
  witness_count: number;
  notarized: boolean;
  status: 'drafting' | 'registered' | 'probate_filed' | 'executed';
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface SuccessionWillUpdate {
  will_registration_number?: string | null;
  executor_name?: string;
  executor_contact?: string | null;
  beneficiaries_summary?: string | null;
  witness_count?: number;
  notarized?: boolean;
  status?: 'drafting' | 'registered' | 'probate_filed' | 'executed';
  notes?: string | null;
}

// S73: Tenant Management & Smart Rent Ledger Desk
export interface TenancyLeaseResponse {
  id: string;
  deal_room_id: string;
  landlord_user_id: string | null;
  tenant_name: string;
  tenant_email: string | null;
  tenant_phone: string | null;
  lease_start_date: string;
  lease_end_date: string;
  annual_rent_usd: number;
  security_deposit_usd: number;
  payment_frequency: 'monthly' | 'quarterly' | 'bi_annual' | 'annual';
  ejari_certificate_number: string | null;
  rent_collection_status: 'active' | 'pending_payment' | 'overdue' | 'terminated' | 'dispute';
  smart_cheques_count: number;
  maintenance_deduction_usd: number;
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface TenancyLeaseUpdate {
  tenant_name?: string;
  tenant_email?: string | null;
  tenant_phone?: string | null;
  annual_rent_usd?: number;
  security_deposit_usd?: number;
  ejari_certificate_number?: string | null;
  rent_collection_status?: 'active' | 'pending_payment' | 'overdue' | 'terminated' | 'dispute';
  maintenance_deduction_usd?: number;
  notes?: string | null;
}

// S74: Cross-Border Dual Tax Residency Certificate (TRC) & DTAA Relief Desk
export interface TaxResidencyResponse {
  id: string;
  deal_room_id: string;
  applicant_user_id: string | null;
  fiscal_year: string;
  origin_country: string;
  target_tax_country: string;
  trc_certificate_number: string | null;
  form_10f_filing_number: string | null;
  form_10f_status: 'pending' | 'filed' | 'verified';
  uae_fta_approval_number: string | null;
  dtaa_treaty_article: string;
  statutory_withholding_rate_pct: number;
  dtaa_relief_rate_pct: number;
  net_tax_saved_usd: number;
  status: 'drafting' | 'submitted' | 'approved' | 'expired';
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface TaxResidencyUpdate {
  trc_certificate_number?: string | null;
  form_10f_filing_number?: string | null;
  form_10f_status?: 'pending' | 'filed' | 'verified';
  uae_fta_approval_number?: string | null;
  dtaa_treaty_article?: string;
  statutory_withholding_rate_pct?: number;
  dtaa_relief_rate_pct?: number;
  net_tax_saved_usd?: number;
  status?: 'drafting' | 'submitted' | 'approved' | 'expired';
  notes?: string | null;
}














export interface TourismPermitResponse {
  id: string;
  deal_room_id: string;
  permit_number?: string | null;
  operator_name?: string | null;
  qr_code_url?: string | null;
  expiry_date?: string | null;
  compliance_status: string;
  tourism_fee_amount?: string | number | null;
  tourism_fee_currency?: string | null;
  fee_source_citation?: string | null;
  notes?: string | null;
  disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface UpdateTourismPermitRequest {
  permit_number?: string;
  operator_name?: string;
  qr_code_url?: string;
  expiry_date?: string;
  compliance_status?: string;
  tourism_fee_amount?: string;
  tourism_fee_currency?: string;
  fee_source_citation?: string;
  notes?: string;
}

export interface MortgageRefinancingResponse {
  id: string;
  deal_room_id: string;
  currency: string;
  existing_loan_balance?: string | number | null;
  current_property_valuation?: string | number | null;
  maximum_ltv_pct?: string | number | null;
  ltv_source_citation?: string | null;
  refinance_offer_bank?: string | null;
  tenor_years?: string | null;
  interest_rate_pct?: string | number | null;
  rate_source_citation?: string | null;
  refinance_status: string;
  notes?: string | null;
  eligible_equity_release?: string | number | null;
  disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface UpdateMortgageRefinancingRequest {
  currency?: string;
  existing_loan_balance?: string;
  current_property_valuation?: string;
  maximum_ltv_pct?: string;
  ltv_source_citation?: string;
  refinance_offer_bank?: string;
  tenor_years?: string;
  interest_rate_pct?: string;
  rate_source_citation?: string;
  refinance_status?: string;
  notes?: string;
}

// S71: Secondary Market Property Resale NOC & Clearance Desk
export interface ResaleNocResponse {
  id: string;
  deal_room_id: string;
  seller_user_id: string | null;
  developer_name: string;
  developer_project_name: string;
  title_deed_number: string;
  noc_application_number: string | null;
  outstanding_service_charges_usd: number;
  service_charge_cleared: boolean;
  noc_fee_usd: number;
  noc_issue_date: string | null;
  noc_expiry_date: string | null;
  transfer_trustee_office: string | null;
  transfer_appointment_date: string | null;
  status: 'application_submitted' | 'charges_pending' | 'noc_issued' | 'expired' | 'transferred';
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface ResaleNocUpdate {
  noc_application_number?: string | null;
  outstanding_service_charges_usd?: number;
  service_charge_cleared?: boolean;
  noc_fee_usd?: number;
  noc_issue_date?: string | null;
  noc_expiry_date?: string | null;
  transfer_trustee_office?: string | null;
  transfer_appointment_date?: string | null;
  status?: 'application_submitted' | 'charges_pending' | 'noc_issued' | 'expired' | 'transferred';
  notes?: string | null;
}

// S75: Overseas Power of Attorney Revocation & Registry Cancellation Desk
export interface PoaRevocationResponse {
  id: string;
  deal_room_id: string;
  principal_user_id: string | null;
  attorney_name: string;
  original_poa_registration_number: string;
  revocation_reason: string;
  jurisdiction: string;
  notary_revocation_ref: string | null;
  embassy_attestation_ref: string | null;
  mofa_cancellation_number: string | null;
  registry_notice_served: boolean;
  status: 'drafting' | 'notarized' | 'registry_notified' | 'fully_cancelled';
  effective_date: string | null;
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface PoaRevocationUpdate {
  notary_revocation_ref?: string | null;
  embassy_attestation_ref?: string | null;
  mofa_cancellation_number?: string | null;
  registry_notice_served?: boolean;
  status?: 'drafting' | 'notarized' | 'registry_notified' | 'fully_cancelled';
  effective_date?: string | null;
  notes?: string | null;
}

// S76: Cross-Border Joint Ownership Partition & Separation Desk
export interface OwnershipPartitionResponse {
  id: string;
  deal_room_id: string;
  initiator_user_id: string | null;
  property_title_ref: string;
  ownership_structure: string;
  co_owners_count: number;
  share_distribution_json: string;
  partition_type: string;
  agreed_buyout_valuation_usd: number;
  buyout_escrow_deposit_usd: number;
  exit_party_name: string;
  settlement_agreement_ref: string | null;
  status: 'deliberation' | 'settlement_drafted' | 'buyout_funded' | 'partition_registered';
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface OwnershipPartitionUpdate {
  ownership_structure?: string;
  co_owners_count?: number;
  share_distribution_json?: string;
  partition_type?: string;
  agreed_buyout_valuation_usd?: number;
  buyout_escrow_deposit_usd?: number;
  exit_party_name?: string;
  settlement_agreement_ref?: string | null;
  status?: 'deliberation' | 'settlement_drafted' | 'buyout_funded' | 'partition_registered';
  notes?: string | null;
}

// S77: NRI Refinance Repatriation Clearance Desk
export interface RefinanceRepatriationResponse {
  id: string;
  deal_room_id: string;
  applicant_user_id: string | null;
  remittance_type: 'outward_repatriation' | 'refinance_equity_release' | 'nre_deposit_transfer';
  source_country: string;
  destination_country: string;
  repatriation_amount_usd: number;
  authorized_dealer_bank: string;
  rbi_lrs_clearance_ref: string | null;
  fema_15cb_cert_number: string | null;
  central_bank_approval_number: string | null;
  tax_withholding_usd: number;
  funds_credited: boolean;
  status: 'application_draft' | 'ca_certified' | 'central_bank_cleared' | 'funds_transferred';
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface RefinanceRepatriationUpdate {
  remittance_type?: 'outward_repatriation' | 'refinance_equity_release' | 'nre_deposit_transfer';
  repatriation_amount_usd?: number;
  authorized_dealer_bank?: string;
  rbi_lrs_clearance_ref?: string | null;
  fema_15cb_cert_number?: string | null;
  central_bank_approval_number?: string | null;
  tax_withholding_usd?: number;
  funds_credited?: boolean;
  status?: 'application_draft' | 'ca_certified' | 'central_bank_cleared' | 'funds_transferred';
  notes?: string | null;
}

// S78: Developer Delay & Off-Plan Project Cancellation Liquidation Desk
export interface ProjectLiquidationResponse {
  id: string;
  deal_room_id: string;
  investor_user_id: string | null;
  project_name: string;
  developer_name: string;
  rera_project_number: string;
  cancellation_order_ref: string | null;
  liquidation_committee: string;
  court_appointed_liquidator: string | null;
  total_invested_amount_usd: number;
  approved_claim_amount_usd: number;
  liquidation_dividend_pct: number;
  claim_registration_number: string | null;
  payout_status: 'claim_lodged' | 'tribunal_verified' | 'dividend_approved' | 'dividend_paid';
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectLiquidationUpdate {
  cancellation_order_ref?: string | null;
  court_appointed_liquidator?: string | null;
  total_invested_amount_usd?: number;
  approved_claim_amount_usd?: number;
  liquidation_dividend_pct?: number;
  claim_registration_number?: string | null;
  payout_status?: 'claim_lodged' | 'tribunal_verified' | 'dividend_approved' | 'dividend_paid';
  notes?: string | null;
}

// S79: Commercial Property VAT Apportionment & Reverse Charge Desk
export interface CommercialVatResponse {
  id: string;
  deal_room_id: string;
  property_classification: 'commercial_office' | 'retail_shop' | 'mixed_use_building' | 'warehouse';
  seller_fta_trn: string;
  buyer_fta_trn: string | null;
  taxable_consideration_usd: number;
  vat_rate_pct: number;
  statutory_vat_amount_usd: number;
  input_tax_recoverable: boolean;
  reverse_charge_applicable: boolean;
  fta_tax_invoice_number: string | null;
  status: 'assessment_pending' | 'tax_invoice_issued' | 'rcm_declared' | 'settled';
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface CommercialVatUpdate {
  property_classification?: 'commercial_office' | 'retail_shop' | 'mixed_use_building' | 'warehouse';
  seller_fta_trn?: string;
  buyer_fta_trn?: string | null;
  taxable_consideration_usd?: number;
  vat_rate_pct?: number;
  statutory_vat_amount_usd?: number;
  input_tax_recoverable?: boolean;
  reverse_charge_applicable?: boolean;
  fta_tax_invoice_number?: string | null;
  status?: 'assessment_pending' | 'tax_invoice_issued' | 'rcm_declared' | 'settled';
  notes?: string | null;
}

// S80: Leasehold-to-Freehold Enfranchisement Desk
export interface LeaseholdConversionResponse {
  id: string;
  deal_room_id: string;
  applicant_user_id: string | null;
  jurisdiction: string;
  current_tenure: string;
  target_tenure: string;
  conversion_authority: string;
  application_reference: string | null;
  land_premium_fee_usd: number;
  statutory_surcharge_pct: number;
  title_deed_number: string | null;
  freehold_deed_issued: boolean;
  status: 'draft' | 'authority_submitted' | 'premium_calculated' | 'surcharge_paid' | 'freehold_issued' | 'rejected' | string;
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface LeaseholdConversionUpdate {
  jurisdiction?: string;
  current_tenure?: string;
  target_tenure?: string;
  conversion_authority?: string;
  application_reference?: string | null;
  land_premium_fee_usd?: number;
  statutory_surcharge_pct?: number;
  title_deed_number?: string | null;
  freehold_deed_issued?: boolean;
  status?: 'draft' | 'authority_submitted' | 'premium_calculated' | 'surcharge_paid' | 'freehold_issued' | 'rejected' | string;
  notes?: string | null;
}

// S81: Golden Visa Real Estate Investment Desk
export interface GoldenVisaClearanceResponse {
  id: string;
  deal_room_id: string;
  applicant_user_id: string | null;
  jurisdiction: string;
  qualifying_property_value_aed: number;
  mortgage_equity_paid_aed: number;
  investment_threshold_aed: number;
  is_eligible: boolean;
  dld_certificate_reference: string | null;
  gdrfa_application_number: string | null;
  medical_insurance_cleared: boolean;
  dependent_quota_count: number;
  status: 'pre_screening' | 'dld_attested' | 'gdrfa_submitted' | 'approved_in_principle' | 'visa_stamped' | 'rejected' | string;
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface GoldenVisaClearanceUpdate {
  jurisdiction?: string;
  qualifying_property_value_aed?: number;
  mortgage_equity_paid_aed?: number;
  investment_threshold_aed?: number;
  is_eligible?: boolean;
  dld_certificate_reference?: string | null;
  gdrfa_application_number?: string | null;
  medical_insurance_cleared?: boolean;
  dependent_quota_count?: number;
  status?: 'pre_screening' | 'dld_attested' | 'gdrfa_submitted' | 'approved_in_principle' | 'visa_stamped' | 'rejected' | string;
  notes?: string | null;
}

// S82: Cross-Border Remote PoA & Apostille Desk
export interface RemotePoAResponse {
  id: string;
  deal_room_id: string;
  applicant_user_id: string | null;
  principal_name: string;
  attorney_name: string;
  poa_scope: string;
  notarization_jurisdiction: string;
  notary_public_reference: string | null;
  apostille_sticker_number: string | null;
  mofa_digital_stamp_id: string | null;
  video_session_scheduled: boolean;
  notarization_completed: boolean;
  status: 'draft' | 'video_notarization_pending' | 'notarized' | 'apostilled_mea' | 'mofa_attested' | 'revoked' | string;
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface RemotePoAUpdate {
  principal_name?: string;
  attorney_name?: string;
  poa_scope?: string;
  notarization_jurisdiction?: string;
  notary_public_reference?: string | null;
  apostille_sticker_number?: string | null;
  mofa_digital_stamp_id?: string | null;
  video_session_scheduled?: boolean;
  notarization_completed?: boolean;
  status?: 'draft' | 'video_notarization_pending' | 'notarized' | 'apostilled_mea' | 'mofa_attested' | 'revoked' | string;
  notes?: string | null;
}

// Machine Learning: Cross-Border Yield & Appreciation Predictor
export interface YieldPredictionRequest {
  corridor: 'dubai_downtown' | 'dubai_marina' | 'mumbai_bkc' | 'bengaluru_whitefield';
  area_sqft: number;
  bedrooms?: number;
  bathrooms?: number;
  property_age?: number;
  dist_to_metro_km?: number;
  floor_level?: number;
  annual_service_charge_usd_per_sqft?: number;
}

export interface YieldPredictionResponse {
  corridor: string;
  area_sqft: number;
  gross_yield_mid_pct: number;
  gross_yield_low_pct: number;
  gross_yield_high_pct: number;
  projected_3yr_cagr_pct: number;
  estimated_service_charge_usd_sqft: number;
  net_yield_cap_rate_pct: number;
  confidence_interval: string;
  model_version: string;
  statutory_disclaimer: string;
}

// S83: Cross-Border Fractional Ownership & Co-Investment Trust Desk
export interface FractionalTrustRecord {
  id: string;
  deal_room_id: string;
  applicant_user_id: string | null;
  spv_name: string;
  jurisdiction: string;
  trustee_name: string;
  total_fractions: number;
  fraction_price_usd: number;
  investor_fraction_count: number;
  investor_equity_share_pct: number;
  trust_deed_reference: string | null;
  spv_registration_number: string | null;
  trust_deed_sealed: boolean;
  status: 'structuring' | 'trustee_appointed' | 'deed_executed' | 'shares_issued' | string;
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface FractionalTrustUpdate {
  spv_name?: string;
  jurisdiction?: string;
  trustee_name?: string;
  total_fractions?: number;
  fraction_price_usd?: number;
  investor_fraction_count?: number;
  investor_equity_share_pct?: number;
  trust_deed_reference?: string | null;
  spv_registration_number?: string | null;
  trust_deed_sealed?: boolean;
  status?: string;
  notes?: string | null;
}

// S84: Construction Defect Latent Warranty & Contractor Retention Escrow Desk
export interface DefectWarrantyRecord {
  id: string;
  deal_room_id: string;
  applicant_user_id: string | null;
  contractor_name: string;
  decennial_liability_years: number;
  statutory_regime: string;
  retention_escrow_amount_usd: number;
  retention_pct: number;
  defects_liability_end_date: string;
  snagging_audit_cleared: boolean;
  retention_released: boolean;
  warranty_certificate_number: string | null;
  escrow_retention_release_ref: string | null;
  status: 'active_liability' | 'inspection_pending' | 'defects_rectified' | 'retention_released' | string;
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface DefectWarrantyUpdate {
  contractor_name?: string;
  decennial_liability_years?: number;
  statutory_regime?: string;
  retention_escrow_amount_usd?: number;
  retention_pct?: number;
  defects_liability_end_date?: string;
  snagging_audit_cleared?: boolean;
  retention_released?: boolean;
  warranty_certificate_number?: string | null;
  escrow_retention_release_ref?: string | null;
  status?: string;
  notes?: string | null;
}

// S85: Non-Resident Direct Rental Income Remittance & Withholding Tax Clearance Desk
export interface RentalTaxRemittanceRecord {
  id: string;
  deal_room_id: string;
  applicant_user_id: string | null;
  landlord_residency: string;
  tax_jurisdiction: string;
  gross_annual_rent_usd: number;
  withholding_tax_rate_pct: number;
  statutory_tds_deducted_usd: number;
  net_remittable_rent_usd: number;
  tan_deductor_number: string;
  form_15cb_cert_number: string | null;
  form_15ca_ack_number: string | null;
  lower_deduction_cert_197: string | null;
  remittance_cleared: boolean;
  status: 'assessment_pending' | 'tds_withheld' | 'ca_15cb_certified' | 'remittance_dispatched' | string;
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface RentalTaxRemittanceUpdate {
  landlord_residency?: string;
  tax_jurisdiction?: string;
  gross_annual_rent_usd?: number;
  withholding_tax_rate_pct?: number;
  statutory_tds_deducted_usd?: number;
  net_remittable_rent_usd?: number;
  tan_deductor_number?: string;
  form_15cb_cert_number?: string | null;
  form_15ca_ack_number?: string | null;
  lower_deduction_cert_197?: string | null;
  remittance_cleared?: boolean;
  status?: string;
  notes?: string | null;
}

// S86: Dual-Citizen Estate Stamp Duty & Cross-Border Succession Probate Desk
export interface DualCitizenProbateRecord {
  id: string;
  deal_room_id: string;
  applicant_user_id: string | null;
  primary_citizenship: string;
  secondary_citizenship: string;
  probate_jurisdiction: string;
  estate_gross_value_usd: number;
  estimated_stamp_duty_usd: number;
  applicable_treaty: string;
  probate_grant_reference: string | null;
  testamentary_executor_name: string;
  apostilled_death_cert_ref: string | null;
  letters_of_administration_issued: boolean;
  statutory_stamp_duty_cleared: boolean;
  status: 'dossier_compilation' | 'judicial_filing' | 'hearing_scheduled' | 'probate_granted' | string;
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface DualCitizenProbateUpdate {
  primary_citizenship?: string;
  secondary_citizenship?: string;
  probate_jurisdiction?: string;
  estate_gross_value_usd?: number;
  estimated_stamp_duty_usd?: number;
  applicable_treaty?: string;
  probate_grant_reference?: string | null;
  testamentary_executor_name?: string;
  apostilled_death_cert_ref?: string | null;
  letters_of_administration_issued?: boolean;
  statutory_stamp_duty_cleared?: boolean;
  status?: string;
  notes?: string | null;
}

// S87: Off-Plan Developer Delayed Handover Statutory Compensation Desk
export interface DelayedHandoverCompensationRecord {
  id: string;
  deal_room_id: string;
  applicant_user_id: string | null;
  contractual_completion_date: string;
  projected_actual_handover_date: string;
  delay_months: number;
  statutory_penal_rate_annual_pct: number;
  purchase_price_base_usd: number;
  accumulated_compensation_usd: number;
  rera_notice_reference: string;
  escrow_retention_depository_bank: string;
  developer_settlement_acknowledged: boolean;
  compensation_disbursed_to_buyer: boolean;
  status: 'claim_lodged' | 'conciliation_pending' | 'statutory_award_issued' | 'settlement_credited' | string;
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface DelayedHandoverCompensationUpdate {
  contractual_completion_date?: string;
  projected_actual_handover_date?: string;
  delay_months?: number;
  statutory_penal_rate_annual_pct?: number;
  purchase_price_base_usd?: number;
  accumulated_compensation_usd?: number;
  rera_notice_reference?: string;
  escrow_retention_depository_bank?: string;
  developer_settlement_acknowledged?: boolean;
  compensation_disbursed_to_buyer?: boolean;
  status?: string;
  notes?: string | null;
}

// S88: High-Net-Worth Cross-Border Family Office Governance Desk
export interface FamilyOfficeGovernanceRecord {
  id: string;
  deal_room_id: string;
  applicant_user_id: string | null;
  family_office_name: string;
  holding_jurisdiction: string;
  statutory_license_number: string;
  portfolio_properties_count: number;
  aggregate_holding_equity_usd: number;
  cross_border_beneficiaries_count: number;
  charter_document_ref: string | null;
  supervisory_council_chair: string;
  statutory_audit_firm: string;
  governance_charter_ratified: boolean;
  kyc_fatca_crs_cleared: boolean;
  status: 'charter_drafting' | 'council_review' | 'charter_ratified' | 'regulatory_stamped' | string;
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface FamilyOfficeGovernanceUpdate {
  family_office_name?: string;
  holding_jurisdiction?: string;
  statutory_license_number?: string;
  portfolio_properties_count?: number;
  aggregate_holding_equity_usd?: number;
  cross_border_beneficiaries_count?: number;
  charter_document_ref?: string | null;
  supervisory_council_chair?: string;
  statutory_audit_firm?: string;
  governance_charter_ratified?: boolean;
  kyc_fatca_crs_cleared?: boolean;
  status?: string;
  notes?: string | null;
}

// S89: Cross-Border Real Estate Title Insurance Defect Indemnity & Underwriting Desk
export interface TitleInsuranceIndemnityRecord {
  id: string;
  deal_room_id: string;
  applicant_user_id: string | null;
  underwriter_name: string;
  policy_jurisdiction: string;
  insured_property_value_usd: number;
  one_time_premium_usd: number;
  survey_defect_rider_included: boolean;
  unknown_heir_claim_covered: boolean;
  policy_binder_reference: string | null;
  commitment_schedule_b_cleared: boolean;
  indemnity_policy_issued: boolean;
  status: 'underwriting_review' | 'commitment_issued' | 'schedule_b_cleared' | 'policy_bound' | string;
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface TitleInsuranceIndemnityUpdate {
  underwriter_name?: string;
  policy_jurisdiction?: string;
  insured_property_value_usd?: number;
  one_time_premium_usd?: number;
  survey_defect_rider_included?: boolean;
  unknown_heir_claim_covered?: boolean;
  policy_binder_reference?: string | null;
  commitment_schedule_b_cleared?: boolean;
  indemnity_policy_issued?: boolean;
  status?: string;
  notes?: string | null;
}

// S90: Expat Distressed Property Fire-Sale Auction & Sub-Registrar NOC Expedited Liquidation Desk
export interface DistressedLiquidationAuctionRecord {
  id: string;
  deal_room_id: string;
  applicant_user_id: string | null;
  liquidation_reason: string;
  auction_platform_partner: string;
  market_valuation_usd: number;
  distressed_reserve_price_usd: number;
  auction_window_days: number;
  outstanding_mortgage_payoff_usd: number;
  bank_liability_noc_reference: string | null;
  sub_registrar_expedite_slot: string | null;
  bank_debt_noc_cleared: boolean;
  auction_reserve_met: boolean;
  status: 'reserve_appraisal' | 'auction_live' | 'reserve_met' | 'noc_cleared_settled' | string;
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface DistressedLiquidationAuctionUpdate {
  liquidation_reason?: string;
  auction_platform_partner?: string;
  market_valuation_usd?: number;
  distressed_reserve_price_usd?: number;
  auction_window_days?: number;
  outstanding_mortgage_payoff_usd?: number;
  bank_liability_noc_reference?: string | null;
  sub_registrar_expedite_slot?: string | null;
  bank_debt_noc_cleared?: boolean;
  auction_reserve_met?: boolean;
  status?: string;
  notes?: string | null;
}

// S91: High-Value International Escrow FX Multi-Currency Spot Fixing & Hedging Desk
export interface EscrowFxSpotFixingRecord {
  id: string;
  deal_room_id: string;
  applicant_user_id: string | null;
  source_currency: string;
  settlement_currency: string;
  fx_counterparty_bank: string;
  escrow_notional_source_amount: number;
  spot_fixing_rate: number;
  locked_settlement_amount: number;
  variance_reserve_buffer_pct: number;
  fx_deal_ticket_reference: string | null;
  lrs_swift_mt103_ref: string | null;
  spot_rate_locked: boolean;
  swift_settlement_dispatched: boolean;
  status: 'quote_requested' | 'spot_locked' | 'lrs_remittance_initiated' | 'settlement_confirmed' | string;
  notes: string | null;
  statutory_disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface EscrowFxSpotFixingUpdate {
  source_currency?: string;
  settlement_currency?: string;
  fx_counterparty_bank?: string;
  escrow_notional_source_amount?: number;
  spot_fixing_rate?: number;
  locked_settlement_amount?: number;
  variance_reserve_buffer_pct?: number;
  fx_deal_ticket_reference?: string | null;
  lrs_swift_mt103_ref?: string | null;
  spot_rate_locked?: boolean;
  swift_settlement_dispatched?: boolean;
  status?: string;
  notes?: string | null;
}

// S92: Cross-Border Neighborhood Gentrification & Rental Growth Forecasting ML Engine
export interface GentrificationForecastRequest {
  corridor: 'dubai_downtown' | 'dubai_marina' | 'mumbai_bkc' | 'bengaluru_whitefield';
  dist_to_metro_km?: number;
  upcoming_infra_score?: number;
  commercial_absorption_pct?: number;
  supply_pipeline_units?: number;
  horizon_years?: number;
}

export interface GentrificationForecastResponse {
  corridor: string;
  horizon_years: number;
  gentrification_momentum_score: number;
  gentrification_phase:
    | 'early_accumulation'
    | 'infrastructure_inflection'
    | 'rapid_appreciation'
    | 'mature_core';
  projected_annual_rent_growth_pct: number;
  projected_cumulative_rent_growth_pct: number;
  oversupply_risk_flag: boolean;
  key_catalysts: string[];
  model_version: string;
  statutory_disclaimer: string;
}



