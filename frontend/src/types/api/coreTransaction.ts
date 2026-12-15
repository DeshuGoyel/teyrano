export interface EscrowMilestoneItem {
  id: string;
  milestone_key: string;
  title: string;
  description?: string | null;
  status: 'pending' | 'in_progress' | 'completed' | 'blocked';
  partner_name?: string | null;
  partner_license?: string | null;
  partner_reference?: string | null;
  attested_by_role?: string | null;
  completed_at?: string | null;
  completed_by_user_id?: string | null;
  order_index: number;
}

export interface EscrowTrackerResponse {
  deal_room_id: string;
  listing_id: string;
  agreed_price: number;
  currency: string;
  earnest_money_amount?: number | null;
  earnest_money_status?: string | null;
  escrow_partner?: string | null;
  escrow_license?: string | null;
  escrow_reference?: string | null;
  custody_disclaimer: string;
  current_milestone_key?: string | null;
  completed_count: number;
  total_count: number;
  milestones: EscrowMilestoneItem[];
}

export interface EscrowAttestRequest {
  milestone_key: string;
  status?: string;
  partner_reference?: string | null;
  notes?: string | null;
}

export interface ListingPromotionStatus {
  listing_id: string;
  bid: number;
  currency: string;
  expires_at?: string | null;
  is_promoted: boolean;
  is_outbid: boolean;
  market_rank?: number | null;
  total_promoted_in_market: number;
  leading_bid_in_market?: number | null;
  leading_bid_currency?: string | null;
  minimum_bid_to_lead?: number | null;
}

export interface PromotionBenchmark {
  city: string;
  total_active_promotions: number;
  top_bid_amount?: number | null;
  top_bid_currency?: string | null;
  top_bid_usd_approx?: number | null;
  minimum_bid_to_rank_first: number;
}

// Slice A: Buyer Tools Pack
export interface BuyerCollection {
  id: string;
  user_id: string;
  name: string;
  description?: string | null;
  color?: string | null;
  item_count: number;
  created_at: string;
  updated_at: string;
}

export interface BuyerCollectionCreate {
  name: string;
  description?: string | null;
  color?: string | null;
}

export interface RentVsBuyParams {
  property_price: number;
  monthly_rent: number;
  down_payment_pct?: number;
  loan_interest_rate_pct?: number;
  loan_tenure_years?: number;
  annual_property_appreciation_pct?: number;
  annual_rent_inflation_pct?: number;
  monthly_maintenance_cost?: number;
  opportunity_cost_rate_pct?: number;
  country?: string;
  city?: string;
}

export interface YearlyCashflow {
  year: number;
  cumulative_rent_paid: number;
  cumulative_buy_paid: number;
  property_estimated_value: number;
  remaining_loan_balance: number;
  buyer_home_equity: number;
  net_wealth_buying: number;
  net_wealth_renting: number;
}

export interface RentVsBuyResponse {
  property_price: number;
  loan_amount: number;
  down_payment: number;
  monthly_emi: number;
  monthly_maintenance: number;
  total_monthly_buy_cost: number;
  monthly_rent_starting: number;
  horizon_years: number;
  breakeven_year?: number | null;
  recommendation: string;
  caveat: string;
  statutory_tax_estimate?: Record<string, unknown> | null;
  yearly_projection: YearlyCashflow[];
}

export interface PropertyBrief {
  id: string;
  listing_id: string;
  buyer_id: string;
  target_consideration?: number | null;
  currency: string;
  deposit_agreed_pct?: number | null;
  proposed_handover_date?: string | null;
  included_inventory?: string[] | null;
  maintenance_dues_cleared_by?: string | null;
  status: 'draft' | 'shared' | 'accepted' | 'superseded';
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PropertyBriefCreate {
  listing_id: string;
  target_consideration?: number | null;
  currency?: string;
  deposit_agreed_pct?: number | null;
  proposed_handover_date?: string | null;
  included_inventory?: string[] | null;
  maintenance_dues_cleared_by?: string | null;
  notes?: string | null;
}

// Slice B: Viewing Workflow
export interface ViewingRequest {
  id: string;
  listing_id: string;
  buyer_id: string;
  host_id: string;
  preferred_slot_1: string;
  preferred_slot_2?: string | null;
  confirmed_slot?: string | null;
  viewing_type: 'in_person' | 'virtual_video';
  buyer_notes?: string | null;
  host_notes?: string | null;
  status: 'pending' | 'accepted' | 'rescheduled' | 'declined';
  created_at: string;
  updated_at: string;
}

export interface ViewingRequestCreate {
  listing_id: string;
  preferred_slot_1: string;
  preferred_slot_2?: string | null;
  viewing_type?: 'in_person' | 'virtual_video';
  buyer_notes?: string | null;
}

export interface ViewingStatusUpdate {
  status: 'accepted' | 'rescheduled' | 'declined';
  confirmed_slot?: string | null;
  host_notes?: string | null;
}

// Slice C: Moderation
export interface ListingReport {
  id: string;
  listing_id: string;
  reporter_id: string;
  reason_category: 'misleading_pricing' | 'fake_photos' | 'wrong_status' | 'unauthorized_broker' | 'title_dispute' | 'other';
  details: string;
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
  admin_notes?: string | null;
  action_taken?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ListingReportCreate {
  listing_id: string;
  reason_category: 'misleading_pricing' | 'fake_photos' | 'wrong_status' | 'unauthorized_broker' | 'title_dispute' | 'other';
  details: string;
}

export interface ListingReportReview {
  status: 'reviewed' | 'resolved' | 'dismissed';
  admin_notes?: string | null;
  action_taken?: string | null;
}


export interface PaymentPlanMilestone {
  id: string;
  sequence: number;
  label: string;
  percentage: number;
  due_date?: string | null;
  paid: boolean;
  paid_at?: string | null;
}

export interface PaymentPlanRecord {
  id: string;
  listing_id: string;
  created_by_user_id: string;
  workspace_id: string;
  total_price: number;
  currency: string;
  status: string;
  created_at: string;
  updated_at: string;
  milestones: PaymentPlanMilestone[];
}

export interface RegistryObservationRecord {
  id: string;
  property_id: string;
  observed_price: number;
  currency: string;
  observed_on: string;
  source: string;
  created_at?: string | null;
}

export interface PaymentMilestone {
  milestone_index: number;
  title: string;
  description: string;
  percentage: number;
  base_amount: number;
  estimated_gst: number;
  total_due: number;
  cumulative_percentage: number;
  cumulative_total: number;
  estimated_timeline_month: number;
}

export interface PaymentScheduleRequest {
  total_price: number;
  currency?: string;
  plan_type?: string;
  country_code?: string;
  state_code?: string | null;
  construction_stage?: string;
  possession_months?: number;
}

export interface PaymentScheduleResponse {
  plan_type: string;
  plan_name: string;
  total_base_price: number;
  total_statutory_gst: number;
  total_milestone_payable: number;
  currency: string;
  milestones: PaymentMilestone[];
  statutory_disclaimer: string;
  provenance: string[];
}

export interface YearlyPriceTrend {
  year: number;
  registry_rate_sqft: number;
  appreciation_yoy_pct?: number | null;
}

export interface PriceBenchmarkRequest {
  asking_price: number;
  built_up_sqft: number;
  city: string;
  submarket?: string | null;
  currency?: string;
}

export interface PriceBenchmarkResponse {
  city: string;
  submarket: string;
  currency: string;
  asking_price_total: number;
  built_up_sqft: number;
  asking_price_per_sqft: number;
  submarket_registry_median_sqft: number;
  premium_vs_registry_pct: number;
  valuation_status: 'at_market' | 'below_market' | 'premium';
  valuation_summary: string;
  historical_trend_3yr: YearlyPriceTrend[];
  provenance_note: string;
}

export interface TitleChainNode {
  node_id: string;
  sequence_order: number;
  year: number;
  registration_date: string;
  deed_type: string;
  grantor_anonymized: string;
  grantee_anonymized: string;
  document_reference: string;
  sub_registrar_office: string;
  is_encumbered: boolean;
  verification_status: 'verified' | 'discrepancy' | 'unverified';
  notes?: string | null;
}

export interface EncumbranceRecord {
  record_id: string;
  financial_institution: string;
  charge_nature: string;
  registered_year: number;
  amount?: number | null;
  currency: string;
  satisfaction_status: 'discharged_noc' | 'active_charge' | 'nil_encumbrance';
  satisfaction_date?: string | null;
  noc_document_ref?: string | null;
}

export interface StatutoryClearance {
  property_tax_status: string;
  tax_receipt_ref?: string | null;
  society_noc_status: string;
  utility_dues_status: string;
  last_verified_date: string;
}

export interface TitleChainResponse {
  property_id: string;
  property_title?: string | null;
  city: string;
  search_period_years: number;
  chain_continuity_verified: boolean;
  verdict: 'clear_and_marketable' | 'conditional_pending_noc' | 'defect_detected';
  verdict_headline: string;
  nodes: TitleChainNode[];
  encumbrances: EncumbranceRecord[];
  statutory_clearance: StatutoryClearance;
  provenance_note: string;
  is_sample: boolean;
}

export interface FxRemittanceRequest {
  source_currency: string;
  target_currency: string;
  target_amount: number;
  buyer_residency_country?: string;
  property_country?: string;
}

export interface ComplianceItem {
  title: string;
  category: 'fema_rbi' | 'tax_tds' | 'repatriation' | 'escrow_aml';
  requirement: string;
  action_required: string;
  statutory_reference: string;
}

export interface RemittanceScenario {
  channel_name: string;
  exchange_rate_applied: number;
  estimated_fx_margin_pct: number;
  estimated_wire_fee_source_curr: number;
  total_source_currency_required: number;
  effective_rate: number;
  estimated_hidden_markup_amount: number;
}

export interface FxRemittanceResponse {
  source_currency: string;
  target_currency: string;
  target_amount: number;
  mid_market_rate: number;
  rate_direction_summary: string;
  traditional_bank_scenario: RemittanceScenario;
  institutional_desk_scenario: RemittanceScenario;
  estimated_savings_source_curr: number;
  estimated_savings_target_curr: number;
  savings_percentage: number;
  compliance_checklist: ComplianceItem[];
  statutory_disclaimer: string;
  non_custodial_escrow_notice: string;
}

// Slice S43: Remote Special Power of Attorney (PoA) & Embassy Attestation Tracker
export type PoAWorkflowStage =
  | 'drafting'
  | 'notarization'
  | 'consulate_attestation'
  | 'courier_dispatch'
  | 'adjudication_stamping'
  | 'completed';

export type PoAMilestoneStatus =
  | 'pending'
  | 'in_progress'
  | 'submitted'
  | 'verified'
  | 'rejected';

export interface PoAPartyInfo {
  full_name: string;
  passport_or_id_number: string;
  nationality: string;
  residence_address: string;
  email: string;
  phone_masked: string;
}

export interface PoADraftRequest {
  grantor: PoAPartyInfo;
  attorney: PoAPartyInfo;
  property_title: string;
  property_city: string;
  property_country?: string;
  property_legal_description: string;
  overseas_jurisdiction: string;
  overseas_city: string;
  target_registry_office: string;
  powers_granted?: string[];
}

export interface PoADraftResponse {
  draft_id: string;
  title: string;
  deed_text: string;
  negative_covenants: string[];
  statutory_compliance_checklist: string[];
  provenance_note: string;
}

export interface AttestationMilestone {
  stage: PoAWorkflowStage;
  step_number: number;
  title: string;
  description: string;
  status: PoAMilestoneStatus;
  statutory_office: string;
  statutory_fee_estimate?: string | null;
  estimated_days: number;
  reference_number?: string | null;
  completed_at?: string | null;
  requirements: string[];
}

export interface PoAWorkflowCreate {
  property_title: string;
  property_city: string;
  property_country?: string;
  grantor_name: string;
  grantor_country: string;
  attorney_name: string;
  target_registry_office: string;
}

export interface PoAWorkflow {
  id: string;
  reference_code: string;
  property_title: string;
  property_city: string;
  property_country: string;
  grantor_name: string;
  grantor_country: string;
  attorney_name: string;
  target_registry_office: string;
  current_stage: PoAWorkflowStage;
  created_at: string;
  updated_at: string;
  milestones: AttestationMilestone[];
  provenance_label: string;
}

export interface UpdateMilestoneRequest {
  stage: PoAWorkflowStage;
  status: PoAMilestoneStatus;
  reference_number?: string | null;
  notes?: string | null;
}

export interface JurisdictionRuleInfo {
  country_code: string;
  country_name: string;
  consulate_name: string;
  notary_requirement: string;
  apostille_or_embassy: string;
  hague_apostille_eligible: boolean;
  adjudication_rule: string;
  estimated_timeline_weeks: string;
  statutory_authority_link_label: string;
}

