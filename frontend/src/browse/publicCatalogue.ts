export interface PublicCatalogueCheck {
  key: string;
  label: string;
  filed: boolean;
  passed: boolean;
  source: string | null;
  reference: string | null;
  verified_on: string | null;
}

export interface PublicCatalogueCostLine {
  key: string;
  label: string;
  amount: number;
}

export interface PublicCatalogueAllIn {
  list_price: number;
  total: number | null;
  currency: string;
  listing_currency: string | null;
  currency_mismatch: boolean;
  tds_withheld: number | null;
  state_code: string | null;
  construction_stage: string | null;
  lines: PublicCatalogueCostLine[];
  provenance: string[];
}

export interface PublicCatalogueCard {
  id: string;
  path: string;
  title: string;
  city: string;
  photo_url?: string | null;
  country_code: string | null;
  price: number;
  currency: string;
  listing_type?: string | null;
  rent_frequency?: string | null;
  price_per_sqft: number | null;
  is_negotiable: boolean;
  property_type: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  carpet_area_sqft: number | null;
  rera_id: string | null;
  oc_cc_status: string | null;
  listed_on: string | null;
  checks: PublicCatalogueCheck[];
  checks_filed: number;
  checks_passed: number;
  checks_total: number;
  all_in: PublicCatalogueAllIn;
}

export interface PublicCatalogueSearchResponse {
  snapshot_at: string;
  demo: boolean;
  note: string;
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
  results: PublicCatalogueCard[];
}

export interface PublicCatalogueSearchParams {
  search?: string;
  city?: string;
  country_code?: string;
  bedrooms?: number;
  listing_id?: string;
  sort_by?: 'newest' | 'checks';
  page?: number;
  page_size?: number;
}

export class PublicCatalogueRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly retryAfterMs: number | null,
    message: string,
  ) {
    super(message);
    this.name = 'PublicCatalogueRequestError';
  }
}

export function parseRetryAfter(value: string | null, now = Date.now()): number | null {
  if (value === null || value.trim() === '') return null;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) {
    const delay = Number(trimmed) * 1000;
    return Number.isFinite(delay) ? delay : null;
  }
  const isHttpDate = /^(?:[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT|[A-Z][a-z]+, \d{2}-[A-Z][a-z]{2}-\d{2} \d{2}:\d{2}:\d{2} GMT|[A-Z][a-z]{2} [A-Z][a-z]{2} {1,2}\d{1,2} \d{2}:\d{2}:\d{2} \d{4})$/.test(trimmed);
  if (!isHttpDate) return null;
  const retryAt = Date.parse(trimmed);
  return Number.isNaN(retryAt) ? null : Math.max(0, retryAt - now);
}

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

export function resolveCatalogueAssetUrl(path: string): string {
  const apiOrigin = new URL(API_BASE_URL, window.location.origin);
  return new URL(path, apiOrigin).toString();
}

export async function searchPublicCatalogue(
  params: PublicCatalogueSearchParams = {},
  signal?: AbortSignal,
): Promise<PublicCatalogueSearchResponse> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  }
  const suffix = query.size ? `?${query.toString()}` : '';
  const response = await fetch(`${API_BASE_URL}/markets/catalogue/search${suffix}`, {
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!response.ok) {
    const retryAfterMs = parseRetryAfter(response.headers.get('Retry-After'));
    const body = await response.json().catch(() => ({})) as { detail?: string };
    throw new PublicCatalogueRequestError(
      response.status,
      retryAfterMs,
      body.detail || `Catalogue request failed (${response.status})`,
    );
  }
  return await response.json() as PublicCatalogueSearchResponse;
}

export function formatCatalogueAmount(amount: number | null, currency: string): string {
  if (amount === null) return 'Estimate unavailable';
  const locale = currency.toUpperCase() === 'INR' ? 'en-IN' : 'en';
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(amount);
  return `${currency.toUpperCase()} ${number}`;
}

export function formatCatalogueDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}
