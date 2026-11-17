export interface AuthorizedListing {
  id: string;
  title: string;
  price: { amount: number; currency: string };
  location: { city: string; country: string; approx_lat: number; approx_lng: number };
  source: 'agent-provided' | 'owner-provided';
  last_updated: string;
  checks_done: string[];
  status: 'available' | 'unknown';
}

export interface AuthorizedListingsResponse {
  items: AuthorizedListing[];
  page: number;
  total: number;
  empty_reason: 'no_authorized_listings' | 'filters_no_match' | null;
}

export const LISTINGS_PAGE_SIZE = 20;
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const text = (value: unknown): value is string => typeof value === 'string';
const number = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

function isListing(value: unknown): value is AuthorizedListing {
  if (!record(value) || !record(value.price) || !record(value.location)) return false;
  return text(value.id) && text(value.title) && number(value.price.amount) && text(value.price.currency)
    && text(value.location.city) && text(value.location.country)
    && number(value.location.approx_lat) && number(value.location.approx_lng)
    && (value.source === 'agent-provided' || value.source === 'owner-provided')
    && text(value.last_updated) && Number.isFinite(Date.parse(value.last_updated))
    && Array.isArray(value.checks_done) && value.checks_done.every(text)
    && (value.status === 'available' || value.status === 'unknown');
}

export async function fetchAuthorizedListings(
  params: { country: string; city: string; page: number }, signal: AbortSignal,
): Promise<AuthorizedListingsResponse> {
  const query = new URLSearchParams({ page: String(params.page), limit: String(LISTINGS_PAGE_SIZE) });
  if (params.country.trim()) query.set('country', params.country.trim().toUpperCase());
  if (params.city.trim()) query.set('city', params.city.trim());
  // VITE_API_URL may point at a separate API host; this contract is unversioned.
  const base = new URL(import.meta.env.VITE_API_URL || '/api/v1', window.location.origin);
  const url = new URL('/api/listings', base);
  url.search = query.toString();
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Listings request failed (${response.status})`);
  const body: unknown = await response.json();
  if (!record(body) || !Array.isArray(body.items) || !body.items.every(isListing)
    || !Number.isInteger(body.page) || (body.page as number) < 1
    || !Number.isInteger(body.total) || (body.total as number) < 0
    || !['no_authorized_listings', 'filters_no_match', null].includes(body.empty_reason as string | null)) {
    throw new Error('Invalid listings response');
  }
  return body as unknown as AuthorizedListingsResponse;
}
