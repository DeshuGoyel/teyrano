/**
 * Response contracts for the Property OS endpoints, transcribed from the backend
 * Pydantic models in `app/schemas/property_os.py` (and the two literal dict
 * responses in `api/v1/verifications.py` / `schemas.py`). These are the shapes the
 * API actually returns — a DTO here is a claim about a running endpoint, so it
 * mirrors the server field-for-field (snake_case, `| null` for every `Optional`).
 *
 * Only responses the console reads by field name get a full interface. Where a
 * caller casts to its own view-local type or ignores the body, `apiClient` returns
 * `unknown` instead of inventing a schema nothing here would keep honest.
 */

/** `POST /documents/{id}/reindex` -> `ReindexResponse` (schemas.py). */
export interface ReindexResult {
  document_id: string;
  job_id: string;
  status: string;
}

/** One audited badge on the certificate's `checks` map. */
export interface CertificateCheck {
  source?: string | null;
  ref?: string | null;
  auditor?: string | null;
  passed?: boolean;
}

/** `GET /verifications/{propertyId}/certificate` — the buyer-facing artifact. */
export interface VerificationCertificate {
  property_id: string;
  property_title: string;
  city: string;
  overall_score: number;
  is_fully_verified: boolean;
  checks: Record<string, CertificateCheck | undefined>;
  cryptographic_seal: string;
  qr_verify_url: string;
  issued_at: string;
}

/** `GET /listings/` -> `ListingSearchResults`. Search, city, bedroom, and price
 *  filters are applied before pagination on the server. `results` is left opaque:
 *  each consumer narrows it to its own card type, avoiding duplicate view contracts. */
export interface ListingSearchResults {
  results: unknown[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

/** `POST /ai/all-in-cost` -> `AllInCostResponse`. */
export interface AllInCostResponse {
  property_price: number;
  stamp_duty: number;
  registration_fee: number;
  legal_fees: number;
  agent_commission: number;
  other_charges: number;
  total_cost: number;
  currency: string;
  breakdown_notes: string[];
  gst?: number | null;
  tds?: number | null;
  state_code?: string | null;
  construction_stage?: string | null;
}

/** `POST /ai/valuation` -> `ValuationResponse`. `market_trend` and `confidence`
 *  are widened exactly as the server does, so an honest "insufficient_history" or
 *  an unset provenance never reads as a fabricated rising/stable claim. */
export interface ValuationResponse {
  estimated_value: number;
  currency: string;
  confidence: string;
  confidence_basis?: string | null;
  price_range_low: number;
  price_range_high: number;
  price_per_sqft: number;
  comparables_count: number;
  methodology: string;
  market_trend: string;
  price_trend_change_pct?: number | null;
  data_source?: string | null;
  all_in_cost?: AllInCostResponse | null;
}

/** `POST /ai/chat` -> `AIAgentResponse`. The provenance fields are the point:
 *  the console reads `ai_generated`/`model_used` from here rather than inferring
 *  a provider from how fluent the reply sounds. Suggested listings stay opaque —
 *  the view narrows them to the cards it renders. */
export interface AIAgentResponse {
  response: string;
  conversation_id: string;
  mode?: string | null;
  properties_suggested?: unknown[] | null;
  listings_suggested?: unknown[] | null;
  intent_detected?: string | null;
  actions_taken?: unknown[] | null;
  follow_up_questions?: string[] | null;
  ai_generated: boolean;
  generated_by: string;
  model_used?: string | null;
  listings_filtered_by_query: boolean;
}

/** `POST /ai/actions`, `/ai/actions`, `/{id}/approve`, `/{id}/reject` ->
 *  `AgentActionResponse`. `result` is whatever the executed action returned (a
 *  lead id, etc.), so it stays an opaque record rather than a guessed shape. */
export interface AgentActionResponse {
  id: string;
  conversation_id?: string | null;
  user_id: string;
  workspace_id?: string | null;
  action_type: string;
  payload: Record<string, unknown>;
  status: string;
  result?: Record<string, unknown> | null;
  error?: string | null;
  created_at: string;
  decided_at?: string | null;
}
