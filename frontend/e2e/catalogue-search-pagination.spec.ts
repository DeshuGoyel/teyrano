import { expect, test } from '@playwright/test';

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const LISTINGS = Array.from({ length: 21 }, (_, index) => {
  const isLast = index === 20;
  return {
    id: `list-${String(index + 1).padStart(4, '0')}`,
    property_id: `prop-${String(index + 1).padStart(4, '0')}`,
    asking_price: 2_400_000 + index * 10_000,
    currency: 'AED',
    price_per_sqft: 2_526,
    listing_health_score: 85,
    featured: false,
    is_promoted: false,
    view_count: 0,
    inquiry_count: 0,
    status: 'active',
    property: {
      id: `prop-${String(index + 1).padStart(4, '0')}`,
      title: isLast ? 'Canal View Home 21' : `Example Home ${index + 1}`,
      city: isLast ? 'Mumbai' : 'Dubai',
      country_code: isLast ? 'IN' : 'AE',
      property_type: 'apartment',
      bedrooms: (index % 5) + 1,
      bathrooms: 2,
      carpet_area_sqft: 950,
      society_name: isLast ? 'Canal Heights' : `Dubai Society ${index + 1}`,
      is_verified: false,
      verification_level: 'self_declared',
      trust_score: 0,
    },
  };
});

test('catalogue searches across all server results and paginates beyond page one', async ({ page }) => {
  const listingRequests: URL[] = [];

  await page.route('**/api/v1/auth/login', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'catalogue-test-token', token_type: 'bearer' }) }));
  await page.route('**/api/v1/auth/me', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USER) }));
  await page.route('**/api/v1/workspaces', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([WS]) }));
  await page.route('**/api/v1/saved-homes', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }));
  await page.route('**/api/v1/listings/**', async (route) => {
    const url = new URL(route.request().url());
    listingRequests.push(url);
    const search = (url.searchParams.get('search') ?? '').toLocaleLowerCase();
    const city = (url.searchParams.get('city') ?? '').toLocaleLowerCase();
    const bedrooms = Number(url.searchParams.get('bedrooms') ?? 0);
    const matched = LISTINGS.filter((listing) => {
      const property = listing.property;
      const text = `${property.title} ${property.city} ${property.society_name}`.toLocaleLowerCase();
      return (!search || text.includes(search))
        && (!city || property.city.toLocaleLowerCase().includes(city))
        && (!bedrooms || property.bedrooms >= bedrooms);
    });
    const pageNumber = Number(url.searchParams.get('page') ?? 1);
    const pageSize = Number(url.searchParams.get('page_size') ?? 20);
    const start = (pageNumber - 1) * pageSize;
    const results = matched.slice(start, start + pageSize);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results,
        total: matched.length,
        page: pageNumber,
        page_size: pageSize,
        has_more: start + pageSize < matched.length,
      }),
    });
  });

  await page.goto('/app.html');
  await page.getByLabel('Email').fill(USER.email);
  await page.getByLabel('Password').fill('Password123!');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByRole('heading', { name: 'Property Catalogue & Passport' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Example Home 1', exact: true })).toBeVisible();
  await expect(page.getByText('Showing 1–20 of 21 active database listings')).toBeVisible();

  await page.getByRole('button', { name: 'Next listings page' }).click();
  await expect(page.getByText('Canal View Home 21')).toBeVisible();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await expect.poll(() => listingRequests.at(-1)?.searchParams.get('page')).toBe('2');

  await page.getByRole('textbox', { name: 'Search listings by title, city, or society' }).fill('Canal');
  await expect(page.getByText('Showing 1–1 of 1 active database listings')).toBeVisible();
  await expect(page.getByText('Page 1 of 1')).toBeVisible();
  await expect.poll(() => listingRequests.at(-1)?.searchParams.get('search')).toBe('Canal');
  await expect(page.getByText('Canal View Home 21')).toBeVisible();
});
