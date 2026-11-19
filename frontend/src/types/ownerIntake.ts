export interface IntakeDetails {
  provider_role: 'owner' | 'agent'; title: string; country: string; city: string;
  property_type: string; asking_price: number; currency: string; description: string;
  availability: 'unknown' | 'available' | 'unavailable';
}
export interface OwnerIntake {
  files: { id: string; purpose: 'photo' | 'permission'; size: number }[];
  id: string; details: IntakeDetails; status: string; version: number;
  rights_asserted_at: string | null; review_note: string | null;
  created_at: string; updated_at: string;
}
