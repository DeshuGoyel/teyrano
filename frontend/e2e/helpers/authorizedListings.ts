import type { Page } from '@playwright/test';
import type { PublicCatalogueCard } from '../../src/browse/publicCatalogue';
import type { AuthorizedListing, AuthorizedListingsResponse } from '../../src/browse/authorizedListings';

// Test data adapter only: existing detail/shortlist journeys retain their own
// legacy API fixtures while their browse entry uses the new public contract.
export function consentedFixture(item: PublicCatalogueCard): AuthorizedListing {
  return {
    id: item.id, title: item.title, price: { amount: item.price, currency: item.currency },
    location: { city: item.city, country: item.country_code ?? 'IN', approx_lat: 19, approx_lng: 72.8 },
    source: 'owner-provided', last_updated: '2026-11-17T00:00:00Z', checks_done: [], status: 'unknown',
  };
}

export async function stubAuthorizedListings(page: Page, items: PublicCatalogueCard[]) {
  const body: AuthorizedListingsResponse = { items: items.map(consentedFixture), page: 1, total: items.length,
    empty_reason: items.length ? null : 'no_authorized_listings' };
  await page.route('**/api/listings?**', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) }));
}
