/**
 * Teyrano - TypeScript API Types matching Backend OpenAPI Schema
 */

export type Role = 'owner' | 'editor' | 'viewer';
export type DocumentStatus = 'pending' | 'processing' | 'indexed' | 'failed';
export type JobStatus = 'queued' | 'in_progress' | 'completed' | 'failed';
export type TaskStatus = 'todo' | 'in_progress' | 'done';

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  is_admin?: boolean;
  created_at: string;
}

export interface Workspace {
  id: string;
  name: string;
  owner_id: string;
  plan: string;
  role?: Role;
  created_at: string;
}

export interface WorkspaceMember {
  id: string;
  user_id: string;
  workspace_id: string;
  role: Role;
  created_at: string;
  user?: User;
}

export interface Document {
  id: string;
  workspace_id: string;
  title: string;
  type: 'pdf' | 'docx' | 'txt' | 'md' | 'html' | 'htm' | 'csv' | 'py' | 'json' | 'youtube' | (string & {});
  source_url?: string;
  status: DocumentStatus;
  checksum?: string;
  file_size?: number;
  error_message?: string;
  created_at: string;
  updated_at: string;
}

export interface Chunk {
  id: string;
  document_id: string;
  content: string;
  page?: number;
  timestamp_start?: number;
  timestamp_end?: number;
  chunk_index: number;
}

export interface YouTubeTranscript {
  id: string;
  document_id: string;
  video_url: string;
  language: string;
  status: DocumentStatus;
  created_at: string;
  document?: Document;
}

export interface Citation {
  id: string;
  message_id: string;
  document_id?: string;
  chunk_id?: string;
  quote: string;
  page?: number;
  timestamp?: number;
  document_title?: string;
}

export interface Message {
  id: string;
  session_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  feedback?: 'thumbs_up' | 'thumbs_down';
  /**
   * Provenance from the backend. false = no model produced this text (provider was
   * down, or the deployment has no AI configured). null/undefined = stored before
   * provenance was tracked, which must never be presented as a verified answer.
   */
  ai_generated?: boolean | null;
  model_provider?: string | null;
  created_at: string;
  citations?: Citation[];
}

export interface ChatSession {
  id: string;
  workspace_id: string;
  user_id: string;
  title: string;
  created_at: string;
  messages_count?: number;
}

export interface MemoryItem {
  id: string;
  workspace_id: string;
  user_id: string;
  key: string;
  value: string;
  editable: boolean;
  consent: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaskItem {
  id: string;
  workspace_id: string;
  title: string;
  description?: string;
  assignee?: string;
  due_date?: string;
  status: TaskStatus;
  source_message_id?: string;
  created_at: string;
}

export interface ReportItem {
  id: string;
  workspace_id: string;
  type: 'summary' | 'analytics' | 'executive';
  content: string;
  format: 'markdown' | 'pdf' | 'csv';
  created_at: string;
}

export interface AutomationItem {
  id: string;
  workspace_id: string;
  provider: string;
  status: string;
  created_at: string;
}

export interface AutomationRun {
  // The backend has no persisted run ledger yet (it returns an empty list), so
  // every field is optional and the view renders defensively when data appears.
  id?: string;
  run_id?: string;
  status?: string;
  event?: string;
  started_at?: string;
  triggered_at?: string;
  duration_ms?: number;
  error?: string;
}

export interface HealthStatus {
  status: string;
  environment: string;
  database: string;
  redis: string;
  storage: string;
  timestamp: string;
}

export interface UsageStats {
  workspace_count: number;
  user_count: number;
  document_count: number;
  indexed_chunk_count: number;
  chat_session_count: number;
  failed_job_count: number;
}

/**
 * One row from the public founding-seat funnel (GET /agents/applications, platform
 * admin only). Anonymous by construction: there is no user id, because an applicant
 * has not registered. `status` is the admin's own disposition, never the applicant's.
 */
export interface FoundingApplication {
  id: string;
  full_name: string;
  agency: string | null;
  email: string;
  phone: string;
  city: string;
  country_code: string;
  plan: string;
  rera_id: string | null;
  notes: string | null;
  status: string;
  created_at: string;
}

/** Private platform-admin queue item; contains only submitted license review fields. */
export interface AgentLicenseReviewQueueItem {
  agent_id: string;
  display_name: string;
  license_number: string;
  license_country: string;
  license_state: string | null;
}

export type AgentLicenseReviewDecision = 'approve' | 'revoke';

export interface AgentLicenseReviewRequest {
  decision: AgentLicenseReviewDecision;
  evidence_reference: string;
  reason: string;
}

export interface AgentLicenseReviewResponse {
  agent_id: string;
  decision: AgentLicenseReviewDecision;
  license_verified: boolean;
  verified_at: string | null;
  actor_user_id: string;
  evidence_reference: string;
  reason: string;
  audit_event_id: string;
  recorded_at: string;
  evidence_note: string;
}

/**
 * Tenant-scoped counters from GET /workspaces/{id}/stats. These are this
 * workspace's own rows — unlike UsageStats, which spans every tenant and is
 * restricted to platform administrators.
 */
export interface WorkspaceStats {
  workspace_id: string;
  plan: string;
  member_count: number;
  document_count: number;
  indexed_document_count: number;
  chunk_count: number;
  transcript_count: number;
  chat_session_count: number;
  message_count: number;
  task_count: number;
  open_task_count: number;
  report_count: number;
  memory_count: number;
  consented_memory_count: number;
  integration_count: number;
}

export interface AuditLogResponse {
  id: string;
  user_id?: string;
  action: string;
  entity: string;
  metadata_info?: Record<string, unknown>;
  ip?: string;
  created_at: string;
}

export interface TaxRuleRecord {
  id: string;
  country_code: string;
  state_code?: string | null;
  charge_fields: Record<string, unknown>;
  source_citation: string;
  source_url?: string | null;
  effective_from: string;
  status: 'draft' | 'active' | 'retired';
  created_by_user_id: string;
  reviewed_by_user_id?: string | null;
  last_reviewed_on?: string | null;
  local_counsel_reviewed: boolean;
}

export interface WalletTransaction {
  id: string;
  kind: 'credit' | 'debit';
  amount: number;
  balance_after: number;
  reason: string;
  reference_type?: string;
  reference_id?: string;
  created_at?: string;
}

export interface WalletInfo {
  workspace_id: string;
  balance: number;
  credits_unit: string;
  transactions: WalletTransaction[];
}

export interface VerificationQueueItem {
  property_id: string;
  property_title: string;
  city: string;
  passed_checks: number;
  total_checks: number;
  status: string;
  document_count: number;
}

export interface VerificationQueue {
  queue_length: number;
  items: VerificationQueueItem[];
}

// Public FX reference feed (`GET /fx/latest`). `source` says whether the numbers
// came from the live provider, a stale cache, or the static fallback table.
export interface FxRates {
  base: string;
  usd_per_unit: Record<string, number>;
  source: 'live' | 'live_stale' | 'static';
  as_of?: string | null;
  note?: string;
}

// -----------------------------
// Privacy self-service (S21): GET /privacy/*
// -----------------------------

// Receipt for a served export. The contents are not in the row - they are the
// file downloadExport fetches, and it exists only until expires_at.
export interface ExportJob {
  id: string;
  status: 'completed' | 'failed';
  filename: string;
  size_bytes?: number | null;
  // Section -> row count, so the member can see what was collected without
  // re-downloading the file.
  sections?: Record<string, number> | null;
  error?: string | null;
  created_at: string;
  expires_at: string;
}

export interface DeletionRequest {
  id: string;
  status: 'pending' | 'completed' | 'cancelled';
  requested_at: string;
  // When erasure becomes allowed. Before this instant the execute route answers
  // 409, which is the point of the grace period.
  eligible_at: string;
  cancelled_at?: string | null;
  completed_at?: string | null;
  scope?: Record<string, unknown> | null;
}

// What the member is entitled to know before asking: the window, whether a
// request is already running, and what deletion will NOT remove.
export interface DeletionStatus {
  grace_days: number;
  export_retention_days: number;
  erased: boolean;
  pending?: DeletionRequest | null;
  retained_after_deletion: string[];
}

export interface ErasureResult {
  request_id: string;
  status: DeletionRequest['status'];
  erased_at: string;
  scope: Record<string, unknown>;
  message: string;
}

// -----------------------------
// Saved Homes / Wishlist (S07): GET /saved-homes
// -----------------------------

export interface SavedListingStatus {
  is_saved: boolean;
  saved_at?: string | null;
  notes?: string | null;
}

export interface SavedListingItem {
  id: string;
  listing_id: string;
  property_id: string;
  title: string;
  city: string;
  country_code: string;
  asking_price: number;
  currency: string;
  property_type?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  carpet_area_sqft?: number | null;
  status: string;
  notes?: string | null;
  collection_id?: string | null;
  checks_passed: number;
  checks_filed: number;
  checks_total: number;
  listed_on?: string | null;
  saved_at: string;
}

// -----------------------------
// Shortlist Comparison Matrix (S08): POST /saved-homes/compare
// -----------------------------

export interface ComparisonPropertyItem {
  listing_id: string;
  property_id: string;
  title: string;
  city: string;
  country_code: string;
  state_province?: string | null;
  asking_price: number;
  currency: string;
  price_per_sqft?: number | null;
  property_type?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  carpet_area_sqft?: number | null;
  status: string;
  notes?: string | null;
  is_saved: boolean;
  checks_passed: number;
  checks_filed: number;
  checks_total: number;
  submarket_registry_median_sqft?: number | null;
  premium_vs_registry_pct?: number | null;
  valuation_status?: 'at_market' | 'below_market' | 'premium' | null;
  payment_scheme_type?: string | null;
  estimated_down_payment?: number | null;
  estimated_handover_payment?: number | null;
  title_chain_verdict?: 'clear_and_marketable' | 'conditional_pending_noc' | 'defect_detected' | null;
  title_chain_headline?: string | null;
}

export interface ComparisonCheckDetail {
  passed: boolean | null;
  filed: boolean;
  source?: string | null;
  verified_at?: string | null;
}

export interface ComparisonCheckRow {
  key: string;
  label: string;
  checks_by_listing: Record<string, ComparisonCheckDetail>;
}

export interface ComparisonAllInCostRow {
  listing_id: string;
  currency: string;
  property_price: number;
  stamp_duty: number;
  registration_fee: number;
  gst: number;
  tds_withheld: number;
  total_cost: number;
  provenance: string[];
}

export interface ComparisonMetricsDelta {
  lowest_price_listing_id?: string | null;
  lowest_price_per_sqft_listing_id?: string | null;
  largest_area_listing_id?: string | null;
  highest_checks_passed_listing_id?: string | null;
  best_value_benchmark_listing_id?: string | null;
}

export interface SavedHomesComparisonResponse {
  properties: ComparisonPropertyItem[];
  verification_matrix: ComparisonCheckRow[];
  all_in_costs: ComparisonAllInCostRow[];
  deltas: ComparisonMetricsDelta;
}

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



