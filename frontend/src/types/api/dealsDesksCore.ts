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

