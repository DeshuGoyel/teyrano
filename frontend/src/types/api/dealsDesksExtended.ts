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



