export interface ListingPropertyBrief {
  id: string;
  title: string;
  city?: string | null;
  state_province?: string | null;
  country_code?: string | null;
  property_type: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  carpet_area_sqft?: number | null;
  built_up_area_sqft?: number | null;
  facing?: string | null;
  furnishing?: string | null;
  society_name?: string | null;
  rera_id?: string | null;
  rera_authority?: string | null;
  rera_verified_date?: string | null;
  rera_verification_source?: string | null;
  project_approvals?: string[] | null;
  handover_timeline?: string | null;
  oc_cc_status?: string | null;
  is_verified: boolean;
  verification_level: string;
  trust_score: number;
  description?: string | null;
}
export interface ListingItem {
  id: string;
  property_id: string;
  asking_price: number;
  currency: string;
  price_per_sqft?: number | null;
  listing_health_score: number;
  is_promoted?: boolean;
  featured: boolean;
  view_count: number;
  inquiry_count: number;
  status: string;
  property?: ListingPropertyBrief | null;
}
export interface PropertyDoc {
  id: string;
  document_type: string;
  file_name?: string | null;
  file_url?: string | null;
  verification_level?: string | null;
  source_name?: string | null;
  notes?: string | null;
  is_confidential?: boolean;
}
export interface VerificationEvent {
  id: string;
  field_verified: string;
  evidence_level: string;
  source_name?: string | null;
  verified_at?: string | null;
}
export interface PropertyDetail extends ListingPropertyBrief {
  media?: unknown[];
  documents?: PropertyDoc[];
  verifications?: VerificationEvent[];
}
export interface AllInCost {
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

export const VERIFICATION_LABEL: Record<string, string> = {
  level1_self_declared: 'Self-Declared',
  level2_doc_uploaded: 'Document Uploaded',
  level3_source_checked: 'Source Checked',
  level4_professional_reviewed: 'Professional Reviewed',
  level5_exception: 'Exception',
};

export function verificationLabel(level?: string | null): string {
  if (!level) return 'Unverified';
  return VERIFICATION_LABEL[level] || level.replace(/_/g, ' ');
}

export function humanize(value?: string | null): string {
  if (!value) return '—';
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatMoney(amount?: number | null, currency = 'INR'): string {
  if (amount == null) return '—';
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
}

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString();
}
