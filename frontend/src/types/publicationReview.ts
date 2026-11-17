export interface PublicationReviewItem {
  listing_id: string; title: string; city: string | null; country: string | null;
  listing_status: string; consent_verified: boolean; source: string | null;
  is_available: boolean | null; is_demo: boolean; location_supported: boolean;
  reviewed_at: string | null; evidence_reference: string | null; review_reason: string | null;
}
export interface PublicationReviewQueue { items: PublicationReviewItem[]; page: number; total: number; limit: number }
export interface PublicationDecision {
  decision: 'approve' | 'revoke'; source: 'owner-provided' | 'agent-provided' | null;
  evidence_reference: string; reason: string; acknowledge_consent_review: boolean; is_available: boolean | null;
}
