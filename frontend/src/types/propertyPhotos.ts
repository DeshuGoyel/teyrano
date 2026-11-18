export interface ListingPhotoTarget {
  id: string;
  property_id: string;
  seller_id: string;
  agent_id: string | null;
  status: string;
  is_promoted: boolean;
  asking_price: number;
  currency: string;
  property?: {
    id: string;
    title: string;
    city: string | null;
    country_code: string | null;
  } | null;
}

export interface UploadedPropertyPhoto {
  id: string;
  property_id: string;
  media_type: 'photo';
  url: string;
  thumbnail_url: string | null;
  caption: string | null;
  sort_order: number;
  is_primary: boolean;
  original_url: string;
}
