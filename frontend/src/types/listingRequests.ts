export interface ViewingRequestItem {
  id: string; listing_id: string; listing_title: string; role: 'buyer' | 'manager';
  status: 'requested' | 'proposed' | 'confirmed' | 'declined' | 'cancelled';
  proposed_at: string; proposed_by_me: boolean; can_accept: boolean; listing_actionable: boolean;
  version: number; confirmed_at: string | null; created_at: string; updated_at: string;
}
export interface ListingIssueItem {
  id: string; listing_id: string; category: string; description: string; status: string;
  version: number; created_at: string; updated_at: string;
}
export interface AdminIssueItem extends ListingIssueItem {
  reporter_id: string; reviewed_by: string | null; review_note: string | null; reviewed_at: string | null;
}
export interface RequestPage<T> { items: T[]; page: number; total: number }
export type ViewingAction = { action: 'accept' | 'propose' | 'decline' | 'cancel'; version: number; proposed_at?: string };
export type IssueCategory = 'price' | 'photos' | 'availability' | 'misleading_details' | 'other';
