// -----------------------------
// Digital Closing Signatures, e-Stamp & Remote Notary (S45)
// -----------------------------

export interface ClosingSigner {
  id: string;
  execution_id: string;
  role: string;
  user_id?: string | null;
  signer_name: string;
  signer_email: string;
  status: string;
  signing_method?: string | null;
  signature_ref?: string | null;
  signed_at?: string | null;
}

export interface ClosingDeedExecutionResponse {
  id: string;
  deal_room_id: string;
  deed_title: string;
  status: string;
  envelope_id?: string | null;
  e_stamp_certificate_no?: string | null;
  stamp_duty_amount?: number | null;
  currency: string;
  e_stamp_verified_at?: string | null;
  e_stamp_challan_ref?: string | null;
  notary_session_id?: string | null;
  notary_name?: string | null;
  notary_license_no?: string | null;
  notary_status: string;
  notary_attested_at?: string | null;
  execution_notes?: string | null;
  created_at: string;
  updated_at: string;
  signers: ClosingSigner[];
  disclaimer: string;
}

export interface SignDeedRequest {
  signing_method: string;
  signature_ref?: string;
}

export interface VerifyEStampRequest {
  e_stamp_certificate_no: string;
  stamp_duty_amount: number;
  currency?: string;
  e_stamp_challan_ref?: string;
}

export interface NotaryAttestRequest {
  notary_session_id: string;
  notary_name: string;
  notary_license_no: string;
  notary_status?: string;
}

// -----------------------------
// Post-Closing Possession Handover & Utility Transition Desk (S46)
// -----------------------------

export interface PossessionSnagItem {
  id: string;
  handover_id: string;
  title: string;
  area_name: string;
  severity: 'minor' | 'major' | 'cosmetic' | string;
  status: 'open' | 'rectified' | 'accepted_as_is' | string;
  photo_url?: string | null;
  resolution_note?: string | null;
  reported_by: string;
  created_at: string;
  updated_at: string;
}

export interface PossessionHandoverResponse {
  id: string;
  deal_room_id: string;
  status: 'scheduled' | 'inspected' | 'snags_resolved' | 'completed' | string;
  scheduled_date?: string | null;
  possession_type: string;
  electricity_meter_reading?: string | null;
  water_meter_reading?: string | null;
  gas_meter_reading?: string | null;
  utility_noc_status: 'pending' | 'cleared' | 'exempt' | string;
  utility_noc_ref?: string | null;
  utility_cleared_at?: string | null;
  keys_released_by_seller: boolean;
  keys_released_at?: string | null;
  keys_acknowledged_by_buyer: boolean;
  keys_acknowledged_at?: string | null;
  handover_token?: string | null;
  snag_count: number;
  snags_resolved_count: number;
  inspection_notes?: string | null;
  created_at: string;
  updated_at: string;
  snags: PossessionSnagItem[];
  disclaimer: string;
}

export interface CreateSnagItemRequest {
  title: string;
  area_name?: string;
  severity?: string;
  photo_url?: string;
}

export interface UpdateSnagStatusRequest {
  status: string;
  resolution_note?: string;
}

export interface RecordMeterReadingRequest {
  electricity_meter_reading?: string;
  water_meter_reading?: string;
  gas_meter_reading?: string;
  utility_noc_status?: string;
  utility_noc_ref?: string;
}

export interface AcknowledgeKeyHandoverRequest {
  action: 'seller_release' | 'buyer_acknowledge';
  handover_token?: string;
  inspection_notes?: string;
}

// -----------------------------
// Post-Closing Rental Yield & NRI Asset Management Desk (S47)
// -----------------------------

export interface RentalAssetRecord {
  id: string;
  deal_room_id: string;
  property_id: string;
  owner_id: string;
  lease_status: 'vacant' | 'active_lease' | 'renewal_pending' | 'expired' | string;
  tenant_name?: string | null;
  tenant_email?: string | null;
  lease_start_date?: string | null;
  lease_end_date?: string | null;
  annual_rent: number;
  currency: string;
  security_deposit_amount: number;
  security_deposit_status: 'held_in_escrow' | 'direct_deposit' | 'refunded' | string;
  registration_authority_ref?: string | null;
  annual_hoa_maintenance: number;
  annual_property_insurance: number;
  property_management_fee: number;
  withholding_tax_pct: number;
  gross_yield_pct: number;
  net_yield_pct: number;
  net_annual_income: number;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  disclaimer: string;
}

export interface RentalAssetUpdateRequest {
  lease_status?: string;
  tenant_name?: string;
  tenant_email?: string;
  lease_start_date?: string;
  lease_end_date?: string;
  annual_rent?: number;
  currency?: string;
  security_deposit_amount?: number;
  security_deposit_status?: string;
  registration_authority_ref?: string;
  annual_hoa_maintenance?: number;
  annual_property_insurance?: number;
  property_management_fee?: number;
  withholding_tax_pct?: number;
  notes?: string;
}

export interface RentalYieldComputeRequest {
  annual_rent: number;
  acquisition_price: number;
  annual_hoa_maintenance?: number;
  annual_property_insurance?: number;
  property_management_fee?: number;
  withholding_tax_pct?: number;
  currency?: string;
}

export interface RentalYieldComputeResponse {
  annual_rent: number;
  acquisition_price: number;
  total_operating_expenses: number;
  withholding_tax_amount: number;
  net_annual_income: number;
  gross_yield_pct: number;
  net_yield_pct: number;
  currency: string;
  tax_rule_notice: string;
  disclaimer: string;
}

// -----------------------------
// Capital Gains Tax & Repatriation Desk (S48)
// -----------------------------

export interface RepatriationDeskRecord {
  id: string;
  deal_room_id: string;
  property_id: string;
  owner_id: string;
  status: 'draft' | 'ca_certification_pending' | 'form_15ca_filed' | 'bank_cleared' | 'remitted' | string;
  currency: string;
  acquisition_date?: string | null;
  acquisition_cost: number;
  sale_date?: string | null;
  projected_sale_price: number;
  holding_period_months: number;
  is_long_term: boolean;
  estimated_capital_gain: number;
  applicable_tax_rate_pct: number;
  estimated_cgt_amount: number;
  section_195_tds_pct: number;
  form_15cb_ca_name?: string | null;
  form_15cb_udin?: string | null;
  form_15cb_cert_date?: string | null;
  form_15ca_ack_number?: string | null;
  form_15ca_filing_date?: string | null;
  ad_bank_name?: string | null;
  ad_bank_branch?: string | null;
  remittance_currency: string;
  remittance_amount_fc: number;
  remittance_fx_rate: number;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  disclaimer: string;
}

export interface RepatriationDeskUpdateRequest {
  status?: string;
  currency?: string;
  acquisition_date?: string;
  acquisition_cost?: number;
  sale_date?: string;
  projected_sale_price?: number;
  applicable_tax_rate_pct?: number;
  section_195_tds_pct?: number;
  form_15cb_ca_name?: string;
  form_15cb_udin?: string;
  form_15cb_cert_date?: string;
  form_15ca_ack_number?: string;
  form_15ca_filing_date?: string;
  ad_bank_name?: string;
  ad_bank_branch?: string;
  remittance_currency?: string;
  remittance_amount_fc?: number;
  remittance_fx_rate?: number;
  notes?: string;
}

export interface CapitalGainsComputeRequest {
  acquisition_date: string;
  sale_date: string;
  acquisition_cost: number;
  projected_sale_price: number;
  currency?: string;
  applicable_tax_rate_pct?: number;
  improvement_costs?: number;
  transfer_expenses?: number;
}

export interface CapitalGainsComputeResponse {
  holding_period_months: number;
  is_long_term: boolean;
  net_sale_consideration: number;
  total_cost_of_acquisition: number;
  estimated_capital_gain: number;
  applicable_tax_rate_pct: number;
  estimated_cgt_amount: number;
  section_195_tds_pct: number;
  estimated_section_195_tds_amount: number;
  currency: string;
  fema_repatriation_eligible: boolean;
  tax_rule_notice: string;
  disclaimer: string;
}

export interface EstateSuccessionRecord {
  id: string;
  deal_room_id: string;
  property_id: string;
  owner_id: string;
  status: 'draft' | 'will_drafted' | 'registered_with_authority' | 'probate_ready';
  jurisdiction: 'AE_DIFC' | 'IN_SUB_REGISTRAR' | 'GB_PROBATE' | 'US_ESTATE' | string;
  registry_authority: string;
  will_registration_ref?: string | null;
  registration_date?: string | null;
  primary_beneficiary_name?: string | null;
  primary_beneficiary_relationship?: string | null;
  primary_beneficiary_allocation_pct: number;
  contingent_beneficiary_name?: string | null;
  contingent_beneficiary_allocation_pct: number;
  executor_name?: string | null;
  executor_contact?: string | null;
  custody_location?: string | null;
  witness_count: number;
  is_notarized: boolean;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  statutory_disclaimer: string;
}

export interface EstateSuccessionUpdateRequest {
  status?: string;
  jurisdiction?: string;
  registry_authority?: string;
  will_registration_ref?: string;
  registration_date?: string;
  primary_beneficiary_name?: string;
  primary_beneficiary_relationship?: string;
  primary_beneficiary_allocation_pct?: number;
  contingent_beneficiary_name?: string;
  contingent_beneficiary_allocation_pct?: number;
  executor_name?: string;
  executor_contact?: string;
  custody_location?: string;
  witness_count?: number;
  is_notarized?: boolean;
  notes?: string;
}

// -----------------------------
// Cross-Border Digital Property Passport & Master Transaction Dossier (S50)
// -----------------------------

export interface PassportDossierItem {
  category: string;
  item_title: string;
  reference_id: string;
  status: string;
  verification_source: string;
  timestamp: string;
}

export interface PropertyPassportRecord {
  id: string;
  deal_room_id: string;
  property_id: string;
  passport_number: string;
  status: 'draft' | 'sealed' | 'archived' | string;
  jurisdiction: string;
  sha256_checksum: string;
  generated_at: string;
  issued_to_name: string;
  issued_to_id: string;

  title_deed_ref?: string | null;
  verification_score: number;
  closing_deed_ref?: string | null;
  estamp_certificate_no?: string | null;
  possession_certificate_no?: string | null;
  rental_lease_ref?: string | null;
  tax_repatriation_ref?: string | null;
  will_registration_ref?: string | null;
  audit_events_count: number;
  custody_hash?: string | null;

  statutory_seal: string;
  notes?: string | null;
  created_at: string;
  updated_at: string;

  dossier_items: PassportDossierItem[];
  statutory_disclaimer: string;
}

export interface PropertyPassportGenerateRequest {
  jurisdiction?: string;
  notes?: string;
}

export interface PropertyPassportVerificationResponse {
  is_valid: boolean;
  passport_number: string;
  sha256_checksum: string;
  issued_to_name: string;
  property_id: string;
  property_title?: string | null;
  city?: string | null;
  country_code?: string | null;
  jurisdiction: string;
  status: string;
  sealed_at?: string | null;
  dossier_items: PassportDossierItem[];
  verified_at: string;
  statutory_disclaimer: string;
}

// -----------------------------
// Tax Treaty (DTAA) & Foreign Tax Credit Optimizer (S51) & Challan Pack (S53)
// -----------------------------

export interface DTAAReliefRecord {
  id: string;
  deal_room_id: string;
  property_id: string;
  buyer_country: string;
  property_country: string;
  treaty_name: string;
  applicable_article: string;
  status: 'draft' | 'trc_verified' | 'form_10f_filed' | 'relief_claimed' | string;
  domestic_tax_rate_pct: number;
  treaty_tax_rate_pct: number;
  effective_withholding_rate_pct: number;
  foreign_tax_credit_eligible: boolean;
  ftc_reporting_form: string;
  trc_reference_no?: string | null;
  trc_valid_until?: string | null;
  form_10f_acknowledged: boolean;
  tax_sparing_clause_active: boolean;
  challan_reference_no?: string | null;
  challan_amount?: number | null;
  challan_date?: string | null;
  statutory_notes?: string | null;
  created_at: string;
  updated_at: string;
  statutory_disclaimer: string;
}

export interface DTAAReliefUpdateRequest {
  status?: string;
  buyer_country?: string;
  property_country?: string;
  trc_reference_no?: string;
  trc_valid_until?: string;
  form_10f_acknowledged?: boolean;
  challan_reference_no?: string;
  challan_amount?: number;
  challan_date?: string;
  statutory_notes?: string;
}

export interface StatutoryChallanItem {
  field_code: string;
  field_name: string;
  field_value: string;
  guidance_note: string;
}

export interface StatutoryChallanPackResponse {
  deal_room_id: string;
  property_id: string;
  challan_type: string;
  statutory_form_number: string;
  applicable_section: string;
  remitter_jurisdiction: string;
  beneficiary_jurisdiction: string;
  schedule_fields: StatutoryChallanItem[];
  ad_bank_remittance_mandate: string;
  udin_validation_checklist: string[];
  generated_at: string;
  statutory_disclaimer: string;
}

// -----------------------------
// Escrow Milestone Split & Partner Disbursals (S54)
// -----------------------------

export interface EscrowDisbursalItemResponse {
  id: string;
  split_record_id: string;
  milestone_code: string;
  milestone_name: string;
  percentage: number;
  amount_fc: number;
  amount_local: number;
  trigger_condition: string;
  status: 'pending' | 'ready_for_release' | 'released' | 'on_hold' | string;
  partner_transaction_ref?: string | null;
  released_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface EscrowMilestoneSplitResponse {
  id: string;
  deal_room_id: string;
  property_id: string;
  licensed_escrow_partner: string;
  escrow_account_reference: string;
  buyer_deposit_currency: string;
  total_deposit_amount: number;
  seller_proceeds_currency: string;
  total_seller_proceeds: number;
  tds_withholding_amount: number;
  status: 'active' | 'disbursing' | 'completed' | 'disputed' | string;
  notes?: string | null;
  disbursal_items: EscrowDisbursalItemResponse[];
  created_at: string;
  updated_at: string;
  statutory_disclaimer: string;
}

export interface EscrowMilestoneUpdateRequest {
  status?: string;
  partner_transaction_ref?: string;
  notes?: string;
}

// -----------------------------
// Automated Digital PoA Video KYC & Notary Timestamping (S55)
// -----------------------------

export interface PoAVideoKYCResponse {
  id: string;
  attestation_workflow_id: string;
  deal_room_id?: string | null;
  user_id: string;
  status: 'pending' | 'session_completed' | 'verified_by_notary' | 'rejected' | string;
  session_reference: string;
  liveliness_score: number;
  id_face_match_confidence: number;
  geo_hash: string;
  video_checksum_sha256: string;
  notary_accreditation_number?: string | null;
  notary_timestamp?: string | null;
  statutory_seal: string;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  statutory_disclaimer: string;
}

export interface PoAVideoKYCSubmitRequest {
  geo_hash?: string;
  video_checksum_sha256?: string;
  notes?: string;
}

export interface PoANotaryTimestampRequest {
  notary_accreditation_number: string;
  notes?: string;
}

// -----------------------------
// Post-Possession NRI Utility & Municipality Tax Desk (S56)
// -----------------------------

export interface UtilityBillItemResponse {
  id: string;
  account_id: string;
  bill_period: string;
  amount_local: number;
  currency_local: string;
  amount_converted?: number | null;
  currency_converted?: string | null;
  due_date: string;
  status: 'unpaid' | 'scheduled' | 'paid' | 'overdue' | string;
  payment_clearance_ref?: string | null;
  paid_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PropertyUtilityAccountResponse {
  id: string;
  deal_room_id: string;
  property_id: string;
  owner_id: string;
  utility_type: string;
  provider_name: string;
  account_consumer_number: string;
  billing_cycle: string;
  mandate_bank?: string | null;
  mandate_status: string;
  bills: UtilityBillItemResponse[];
  created_at: string;
  updated_at: string;
}

export interface PropertyUtilityDeskResponse {
  deal_room_id: string;
  property_id: string;
  accounts: PropertyUtilityAccountResponse[];
  total_unpaid_local: number;
  total_unpaid_converted: number;
  currency_local: string;
  currency_converted: string;
  statutory_disclaimer: string;
}

export interface CreateUtilityAccountRequest {
  utility_type: string;
  provider_name: string;
  account_consumer_number: string;
  billing_cycle?: string;
  mandate_bank?: string;
}

export interface RecordBillPaymentRequest {
  payment_clearance_ref: string;
  amount_paid?: number;
  notes?: string;
}

// -----------------------------
// S57: AI-Assisted Sourced Title Encumbrance Anomaly Detector & OCR Clause Scanner
// -----------------------------

export interface TitleAnomalyFinding {
  entry_number: number;
  entry_date: string;
  document_ref: string;
  nature_of_encumbrance: string;
  claimant_or_lender: string;
  amount_inr?: number | null;
  satisfaction_status: string;
  severity: 'low' | 'medium' | 'high' | 'critical' | string;
  clause_snippet: string;
}

export interface TitleEncumbranceReportResponse {
  id: string;
  deal_room_id: string;
  property_id: string;
  document_reference: string;
  ec_form_type: string;
  search_period_years: number;
  total_entries_scanned: number;
  anomalies_detected_count: number;
  risk_score: number;
  status: string;
  findings: TitleAnomalyFinding[];
  scanned_at?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  statutory_disclaimer: string;
}

export interface TriggerTitleAnomalyScanRequest {
  document_reference?: string;
  ec_form_type?: string;
  search_period_years?: number;
  notes?: string;
}

// -----------------------------
// S58: Cross-Border Currency Hedging & Forward Rate Lock Advisory Desk
// -----------------------------

export interface CurrencyForwardRateLockResponse {
  id: string;
  deal_room_id: string;
  property_id: string;
  user_id: string;
  ad_bank_partner: string;
  base_currency: string;
  target_currency: string;
  spot_fx_rate: number;
  forward_fx_rate: number;
  hedged_amount_base: number;
  target_payout_amount: number;
  tenor_days: number;
  margin_bps: number;
  expiry_date: string;
  lock_status: 'indicative_quote' | 'rate_locked' | 'matured' | 'cancelled' | string;
  mandate_ref: string;
  notes?: string | null;
  locked_at?: string | null;
  created_at: string;
  updated_at: string;
  statutory_disclaimer: string;
}

export interface CreateForwardRateLockRequest {
  base_currency?: string;
  target_currency?: string;
  hedged_amount_base: number;
  tenor_days?: number;
  ad_bank_partner?: string;
  notes?: string;
}

export interface UpdateForwardRateLockRequest {
  lock_status: string;
  mandate_ref?: string;
  notes?: string;
}

// -----------------------------
// S59: Digital Tenant Onboarding & Municipal Tenancy Registration Desk
// -----------------------------

export interface DigitalTenancyResponse {
  id: string;
  deal_room_id: string;
  property_id: string;
  landlord_user_id: string;
  tenant_name: string;
  tenant_national_id_or_passport: string;
  tenant_email: string;
  tenant_phone: string;
  lease_start_date: string;
  lease_end_date: string;
  annual_rent_amount: number;
  security_deposit_amount: number;
  currency: string;
  ejari_or_municipal_system: string;
  municipal_contract_number?: string | null;
  registration_status: 'draft_prepared' | 'signed_by_parties' | 'submitted_to_portal' | 'ejari_certificate_issued' | string;
  deposit_custody_status: 'pending_deposit' | 'held_in_licensed_deposit_scheme' | 'released' | string;
  certificate_ref?: string | null;
  notes?: string | null;
  registered_at?: string | null;
  created_at: string;
  updated_at: string;
  statutory_disclaimer: string;
}

export interface CreateTenancyRegistrationRequest {
  tenant_name: string;
  tenant_national_id_or_passport: string;
  tenant_email: string;
  tenant_phone: string;
  lease_start_date: string;
  lease_end_date: string;
  annual_rent_amount: number;
  security_deposit_amount: number;
  currency?: string;
  ejari_or_municipal_system?: string;
  notes?: string;
}

export interface UpdateTenancyStatusRequest {
  registration_status?: string;
  deposit_custody_status?: string;
  municipal_contract_number?: string;
  certificate_ref?: string;
  notes?: string;
}

