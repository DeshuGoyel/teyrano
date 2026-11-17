import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { PublicCatalogueCard, PublicCatalogueSearchResponse } from '../src/browse/publicCatalogue';

const listing = (id: string, title = 'Canal View Home', city = 'Dubai'): PublicCatalogueCard => ({
  id,
  path: `/homes/${id}.html`,
  title,
  city,
  country_code: 'AE',
  price: 2_400_000,
  currency: 'AED',
  listing_type: 'sale',
  rent_frequency: null,
  price_per_sqft: 2_500,
  is_negotiable: false,
  property_type: 'apartment',
  bedrooms: 2,
  bathrooms: 2,
  carpet_area_sqft: 960,
  rera_id: null,
  oc_cc_status: null,
  listed_on: '2026-10-10',
  checks: Array.from({ length: 7 }, (_, index) => ({
    key: `check_${index + 1}`,
    label: `Registry check ${index + 1}`,
    filed: index === 0,
    passed: index === 0,
    source: index === 0 ? 'Test source label' : null,
    reference: null,
    verified_on: index === 0 ? '2026-10-09' : null,
  })),
  checks_filed: 1,
  checks_passed: 1,
  checks_total: 7,
  all_in: {
    list_price: 2_400_000,
    total: 2_500_000,
    currency: 'AED',
    listing_currency: 'AED',
    currency_mismatch: false,
    tds_withheld: 0,
    state_code: null,
    construction_stage: 'ready',
    lines: [{ key: 'registration', label: 'Registration', amount: 100_000 }],
    provenance: ['Reference schedule used for the test fixture.'],
  },
});

const response = (
  results: PublicCatalogueCard[],
  overrides: Partial<PublicCatalogueSearchResponse> = {},
): PublicCatalogueSearchResponse => ({
  snapshot_at: '2026-11-14T10:00:00+00:00',
  demo: false,
  note: 'Recorded results and reference-rate cost estimates.',
  total: results.length,
  page: 1,
  page_size: 12,
  has_more: false,
  results,
  ...overrides,
});

test('default buyer catalogue renders API data and details use the same server estimate', async ({ page }) => {
  const requests: URL[] = [];
  const item = listing('listing-canal-1');
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    const url = new URL(route.request().url());
    requests.push(url);
    const byId = url.searchParams.get('listing_id');
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(response(byId ? [item] : [item], { total: 1 })),
    });
  });

  await page.goto('/browse.html#/');
  await expect(page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Market map' }))
    .toHaveAttribute('href', '/map.html');
  const card = page.locator('.live-card').first();
  await expect(card.getByRole('heading', { name: 'Canal View Home' })).toBeVisible();
  await expect(card.getByText('List price')).toBeVisible();
  await expect(card.getByText('AED 2,500,000')).toBeVisible();
  await expect(card.getByText('All-in estimate')).toBeVisible();
  await expect(card.getByText('1/7 results marked passed')).toBeVisible();
  await expect(page.getByText('SAMPLE', { exact: true })).toHaveCount(0);
  await card.locator('.live-card-link').click();
  await expect(page.getByRole('heading', { name: 'Canal View Home', level: 1 })).toBeVisible();
  await expect(page.locator('.live-price-panel > strong').nth(1)).toHaveText('AED 2,500,000');
  await expect(page.getByText('Passed result recorded')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Next steps' })).toBeVisible();
  await expect(page.getByText(/Save this home to your browser shortlist/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open shortlist to compare homes' })).toBeVisible();
  await expect(page.getByText(/No viewing booking, seller contact, offer submission, or payment is connected here/)).toBeVisible();
  await page.getByRole('button', { name: 'Save Canal View Home to shortlist' }).click();
  await page.getByRole('button', { name: 'Open shortlist to compare homes' }).click();
  await expect(page).toHaveURL(/#\/shortlist$/);
  await expect(page.getByText('Canal View Home')).toBeVisible();
  expect(requests.some((url) => url.searchParams.get('listing_id') === 'listing-canal-1')).toBe(true);
});

test('monthly rent is shown only from an explicit frequency and never gets a purchase estimate', async ({ page }) => {
  const sampleRoom = {
    ...listing('sample-room-monthly', 'Sample room'),
    listing_type: 'rent',
    rent_frequency: 'monthly',
    price: 13_000,
    currency: 'INR',
  };
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(response([sampleRoom], { total: 1 })),
    });
  });

  await page.goto('/browse.html#/');
  const card = page.locator('.live-card').first();
  await expect(card.getByText('Rent', { exact: true })).toBeVisible();
  await expect(card.getByText('₹13,000/month')).toBeVisible();
  await expect(card.locator('.live-estimate-block')).toHaveCount(0);
  await expect(page.getByText('All-in estimate', { exact: true })).toHaveCount(0);
  await card.locator('.live-card-link').click();
  await expect(page.getByRole('heading', { name: 'Rental price' })).toBeVisible();
  await expect(page.getByRole('complementary').getByText('₹13,000/month')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Cost estimate' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Use list price in cost estimator' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Save Sample room to shortlist' }).click();
  await page.getByRole('button', { name: 'Open shortlist to compare homes' }).click();
  const saved = page.locator('.live-shortlist-card').first();
  await expect(saved.getByText('Rent', { exact: true })).toBeVisible();
  await expect(saved.getByText('₹13,000/month')).toBeVisible();
  await expect(saved.getByText('All-in estimate', { exact: true })).toHaveCount(0);
});

test('missing and unknown rent frequencies show the amount with period not stated', async ({ page }) => {
  const missing = {
    ...listing('rent-no-period', 'Rent with no period'),
    listing_type: 'rent',
    rent_frequency: null,
    price: 13_000,
    currency: 'INR',
  };
  const unknown = {
    ...listing('rent-unknown-period', 'Rent with unknown period'),
    listing_type: 'rent',
    rent_frequency: 'monthly-ish',
    price: 15_000,
    currency: 'INR',
  };
  await page.route('**/api/v1/markets/catalogue/search**', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify(response([missing, unknown])),
  }));

  await page.goto('/browse.html#/');
  const cards = page.locator('.live-card');
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0).getByText('Rent · period not stated')).toBeVisible();
  await expect(cards.nth(0).getByText('₹13,000', { exact: true })).toBeVisible();
  await expect(cards.nth(1).getByText('Rent · period not stated')).toBeVisible();
  await expect(cards.nth(1).getByText('₹15,000', { exact: true })).toBeVisible();
  await expect(cards.locator('.live-estimate-block')).toHaveCount(0);
  await expect(page.getByText('All-in estimate', { exact: true })).toHaveCount(0);
});

test('an invalid live buyer route has a not-found state and an Explore recovery link', async ({ page }) => {
  await page.route('**/api/v1/markets/catalogue/search**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([])) }),
  );
  await page.goto('/browse.html#/not-a-buyer-page');

  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explore homes' })).toHaveAttribute('href', '#/');
  await page.getByRole('link', { name: 'Explore homes' }).click();
  await expect(page.getByRole('heading', { name: 'Explore homes with recorded costs and checks' })).toBeVisible();
});

test('search filters and pagination are sent to the server', async ({ page }) => {
  const requests: URL[] = [];
  const firstPage = Array.from({ length: 12 }, (_, index) => listing(`home-${index + 1}`, `Example home ${index + 1}`));
  const last = listing('home-13', 'Property 13', 'Mumbai');
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    const url = new URL(route.request().url());
    requests.push(url);
    const isPageTwo = url.searchParams.get('page') === '2';
    const results = isPageTwo ? [last] : firstPage;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(response(results, { total: 13, page: isPageTwo ? 2 : 1, has_more: !isPageTwo })),
    });
  });

  await page.goto('/browse.html#/');
  await expect(page.locator('.live-card')).toHaveCount(12);
  await page.getByLabel('Search title or city').fill('Mumbai');
  await page.getByLabel('City', { exact: true }).fill('Mumbai');
  await page.getByRole('button', { name: 'Search homes' }).click();
  await expect.poll(() => requests.at(-1)?.searchParams.get('search')).toBe('Mumbai');
  await expect.poll(() => requests.at(-1)?.searchParams.get('city')).toBe('Mumbai');
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByRole('heading', { name: 'Property 13' })).toBeVisible();
  await expect.poll(() => requests.at(-1)?.searchParams.get('page')).toBe('2');
});

test('a city search preserves its country/region code to avoid cross-market ambiguity', async ({ page }) => {
  const requests: URL[] = [];
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    requests.push(new URL(route.request().url()));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([])) });
  });

  await page.goto('/browse.html#/search?city=Dubai&country_code=AE');
  await expect(page.getByLabel('City', { exact: true })).toHaveValue('Dubai');
  await expect(page.getByLabel('Country or region')).toHaveValue('AE');
  await expect.poll(() => requests.at(-1)?.searchParams.get('country_code')).toBe('AE');
  await page.getByRole('button', { name: 'Search homes' }).click();
  await expect.poll(() => requests.at(-1)?.searchParams.get('city')).toBe('Dubai');
  await expect.poll(() => requests.at(-1)?.searchParams.get('country_code')).toBe('AE');
});

test('country options load the selected country’s city suggestions and changing country clears the old city', async ({ page }) => {
  const requests: URL[] = [];
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    requests.push(new URL(route.request().url()));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([])) });
  });
  await page.goto('/browse.html#/');

  const country = page.getByLabel('Country or region');
  const city = page.getByLabel('City', { exact: true });
  await expect(country.locator('option')).toHaveCount(251);
  await country.selectOption('IN');
  await expect(page.locator('#live-city-filter-help [role="status"]')).toContainText(/major-city names loaded for India/);
  await expect(page.locator('#live-city-options option[value="Mumbai"]')).toHaveCount(1);
  await expect(page.locator('#live-city-options option[value="Dubai"]')).toHaveCount(0);

  await city.fill('Mumbai');
  await page.getByRole('button', { name: 'Search homes' }).click();
  await expect.poll(() => requests.at(-1)?.searchParams.get('country_code')).toBe('IN');
  await expect.poll(() => requests.at(-1)?.searchParams.get('city')).toBe('Mumbai');
  await expect(country).toHaveValue('IN');
  await country.selectOption('AE');
  await expect(city).toHaveValue('');
  await expect(page.locator('#live-city-filter-help [role="status"]')).toContainText(/major-city names loaded for United Arab Emirates/);
  await expect(page.locator('#live-city-options option[value="Dubai"]')).toHaveCount(1);
  await expect(page.locator('#live-city-options option[value="Mumbai"]')).toHaveCount(0);
  await expect(page.getByText(/geographic options do not indicate Teyrano inventory or service support/)).toBeVisible();
});

test('empty results and service failures never fall back to sample homes', async ({ page }) => {
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get('search') === 'fail') {
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ detail: 'temporarily unavailable' }) });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([], { total: 0 })) });
  });

  await page.goto('/browse.html#/');
  await expect(page.getByText('No active homes match these filters yet.')).toBeVisible();
  await page.goto('/browse.html#/search?search=fail');
  await expect(page.getByRole('alert')).toContainText('The catalogue could not be reached');
  await expect(page.locator('.live-card')).toHaveCount(0);
  await expect(page.getByText('Canal View Home')).toHaveCount(0);
});

test('catalogue 429 shows an accessible wait and honors only the supplied Retry-After', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    requests += 1;
    if (requests === 1) {
      await route.fulfill({
        status: 429,
        headers: { 'Retry-After': '2' },
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'rate limited' }),
      });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([listing('retry-home')])) });
  });

  await page.goto('/browse.html#/');
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('Too many requests');
  await expect(alert).toContainText('asked you to wait');
  const retry = alert.getByRole('button', { name: 'Try again' });
  await expect(retry).toBeDisabled();
  expect(requests).toBe(1);
  await expect(retry).toBeEnabled({ timeout: 4_000 });
  expect(requests).toBe(1);

  await retry.click();
  await expect(page.getByRole('heading', { name: 'Canal View Home' })).toBeVisible();
  expect(requests).toBe(2);
});

test('listing-detail 429 without Retry-After gives manual retry guidance without inventing a cooldown', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    requests += 1;
    if (requests === 1) {
      await route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ detail: 'rate limited' }) });
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([listing('retry-detail')])) });
  });

  await page.goto('/browse.html#/home/retry-detail');
  await expect(page.getByRole('heading', { name: 'Listing details', level: 1 })).toBeVisible();
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('Too many requests');
  await expect(alert).toContainText('did not provide a retry time');
  const retry = alert.getByRole('button', { name: 'Try again' });
  await expect(retry).toBeEnabled();
  expect(requests).toBe(1);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await retry.click();
  await expect(page.getByRole('heading', { name: 'Canal View Home', level: 1 })).toBeVisible();
  expect(requests).toBe(2);
});

test('demo catalogue records are visibly labelled as sample data', async ({ page }) => {
  const demoItem = listing('sample-home-1', 'Sample Dubai home');
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([demoItem], { demo: true, total: 1 })) });
  });
  await page.goto('/browse.html#/');
  await expect(page.getByText('Sample inventory is marked as a demonstration snapshot.')).toBeVisible();
  await expect(page.locator('.live-sample-chip')).toHaveText('SAMPLE');
});

test('sample preview is available only from its explicit query', async ({ page }) => {
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([])) });
  });
  await page.goto('/browse.html?preview=sample#/');
  await expect(page.getByText('You are viewing the labelled sample design preview.')).toBeVisible();
  await expect(page.locator('.card .sampl').first()).toHaveText('SAMPLE · ILLUSTRATION');
});

test('shortlist saves only a listing ID locally and refreshes it from the public catalogue', async ({ page }) => {
  const requests: URL[] = [];
  const item = listing('listing-canal-1');
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    const url = new URL(route.request().url());
    requests.push(url);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([item], { total: 1 })) });
  });

  await page.goto('/browse.html#/');
  await page.getByRole('button', { name: 'Save Canal View Home to shortlist' }).click();
  await expect(page.getByRole('button', { name: 'Remove Canal View Home from shortlist' })).toHaveAttribute('aria-pressed', 'true');
  const stored = await page.evaluate(() => localStorage.getItem('teyrano:buyer-shortlist:v1'));
  expect(stored).toBe('["listing-canal-1"]');
  expect(stored).not.toContain('Canal View');

  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Shortlist (1)' }).click();
  await expect(page.getByRole('heading', { name: 'Your shortlist' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Canal View Home' })).toBeVisible();
  await expect(page.getByText(/not synced to another browser or device/)).toBeVisible();
  expect(requests.some((url) => url.searchParams.get('listing_id') === 'listing-canal-1')).toBe(true);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Canal View Home' })).toBeVisible();
});

test('shortlist keeps successful homes visible when one refresh fails and retries only that home', async ({ page }) => {
  const homes = [
    listing('short-a', 'Shortlist Home A'),
    listing('short-b', 'Shortlist Home B'),
    listing('short-c', 'Shortlist Home C'),
    listing('short-d', 'Shortlist Home D'),
    listing('short-fail', 'Recovered Shortlist Home'),
  ];
  await page.addInitScript((ids: string[]) => localStorage.setItem(
    'teyrano:buyer-shortlist:v1', JSON.stringify(ids),
  ), homes.map((home) => home.id));
  let activeRequests = 0;
  let maximumActiveRequests = 0;
  let shouldFail = true;
  const requestedIds: string[] = [];
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    const id = new URL(route.request().url()).searchParams.get('listing_id') ?? '';
    requestedIds.push(id);
    activeRequests += 1;
    maximumActiveRequests = Math.max(maximumActiveRequests, activeRequests);
    await new Promise((resolve) => setTimeout(resolve, 80));
    activeRequests -= 1;
    if (id === 'short-fail' && shouldFail) {
      shouldFail = false;
      await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ detail: 'temporarily unavailable' }) });
      return;
    }
    const item = homes.find((home) => home.id === id);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response(item ? [item] : [], { total: item ? 1 : 0 })) });
  });

  await page.goto('/browse.html#/shortlist');
  await expect(page.locator('.live-shortlist-card h2')).toHaveCount(4);
  await expect(page.getByRole('button', { name: 'Retry saved home short-fail' })).toBeVisible();
  expect(maximumActiveRequests).toBe(4);
  expect(requestedIds).toHaveLength(5);

  await page.getByRole('button', { name: 'Retry saved home short-fail' }).click();
  await expect(page.getByRole('heading', { name: 'Recovered Shortlist Home' })).toBeVisible();
  await expect(page.locator('.live-shortlist-card h2')).toHaveCount(5);
  expect(requestedIds.filter((id) => id === 'short-fail')).toHaveLength(2);
  expect(maximumActiveRequests).toBeLessThanOrEqual(4);
});

test('comparison refreshes public data, preserves each currency, and caps selection at three homes', async ({ page }) => {
  const base = listing('home-aed', 'Canal View Home', 'Dubai');
  const usdHome = {
    ...listing('home-usd', 'Harbor Apartment', 'New York'),
    country_code: 'US', currency: 'USD', price: 200_000,
    all_in: { ...listing('home-usd').all_in, list_price: 200_000, total: 210_000, currency: 'USD', listing_currency: 'USD' },
  };
  const gbpHome = {
    ...listing('home-gbp', 'Garden Flat', 'London'),
    country_code: 'GB', currency: 'GBP', price: 180_000,
    all_in: { ...listing('home-gbp').all_in, list_price: 180_000, total: 190_000, currency: 'GBP', listing_currency: 'GBP' },
  };
  const inrHome = {
    ...listing('home-inr', 'City Apartment', 'Mumbai'),
    country_code: 'IN', currency: 'INR', price: 9_000_000,
    all_in: { ...listing('home-inr').all_in, list_price: 9_000_000, total: 9_500_000, currency: 'INR', listing_currency: 'INR' },
  };
  const homes = [base, usdHome, gbpHome, inrHome];
  await page.addInitScript(() => localStorage.setItem(
    'teyrano:buyer-shortlist:v1', JSON.stringify(['home-aed', 'home-usd', 'home-gbp', 'home-inr']),
  ));
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    const url = new URL(route.request().url());
    const id = url.searchParams.get('listing_id');
    const item = homes.find((home) => home.id === id);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response(item ? [item] : [], { total: item ? 1 : 0 })) });
  });

  await page.goto('/browse.html#/shortlist');
  await expect(page.locator('.live-compare-option')).toHaveCount(4);
  await page.locator('.live-compare-option input').nth(0).check();
  await page.locator('.live-compare-option input').nth(1).check();
  await page.locator('.live-compare-option input').nth(2).check();
  await expect(page.locator('.live-compare-option input').nth(3)).toBeDisabled();
  await page.getByRole('button', { name: 'Compare selected' }).click();

  const table = page.getByRole('table');
  await expect(table).toBeVisible();
  const listPriceRow = page.getByRole('row', { name: 'Price as listed' });
  await expect(listPriceRow).toContainText('AED 2,400,000');
  await expect(listPriceRow).toContainText('USD 200,000');
  await expect(listPriceRow).toContainText('GBP 180,000');
  await expect(page.getByText(/Prices keep their listed currencies/)).toBeVisible();
  await expect(table).not.toContainText('Lowest');
  await expect(table).not.toContainText('You can buy here');
});

test('a saved ID missing from the active catalogue is described cautiously and removable', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('teyrano:buyer-shortlist:v1', JSON.stringify(['removed-home'])));
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([], { total: 0 })) });
  });

  await page.goto('/browse.html#/shortlist');
  await expect(page.getByText('This home is not in the current active catalogue.')).toBeVisible();
  await expect(page.getByText(/does not establish that it was sold/)).toBeVisible();
  await page.getByRole('button', { name: 'Remove saved home' }).click();
  await expect(page.getByText('No homes saved yet.')).toBeVisible();
  await expect(page.evaluate(() => localStorage.getItem('teyrano:buyer-shortlist:v1'))).resolves.toBe('[]');
});

test('the saved-home comparison remains contained and horizontally scrollable at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const first = listing('small-home-1', 'Compact Home One', 'Lisbon');
  const second = { ...listing('small-home-2', 'Compact Home Two', 'Toronto'), country_code: 'CA', currency: 'CAD' };
  await page.addInitScript(() => localStorage.setItem(
    'teyrano:buyer-shortlist:v1', JSON.stringify(['small-home-1', 'small-home-2']),
  ));
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    const id = new URL(route.request().url()).searchParams.get('listing_id');
    const item = id === first.id ? first : id === second.id ? second : null;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response(item ? [item] : [], { total: item ? 1 : 0 })) });
  });

  await page.goto('/browse.html#/shortlist');
  await page.locator('.live-compare-option input').nth(0).check();
  await page.locator('.live-compare-option input').nth(1).check();
  await page.getByRole('button', { name: 'Compare selected' }).click();
  await expect(page.getByRole('table')).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    panel: document.querySelector('.live-compare-scroll')?.clientWidth ?? 0,
    table: document.querySelector('.live-compare-table')?.scrollWidth ?? 0,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.table).toBeGreaterThan(dimensions.panel);
});


test('personal ranking is manually ordered and persists only in this browser', async ({ page }) => {
  const homes = [
    listing('rank-aed', 'Canal View Home', 'Dubai'),
    listing('rank-usd', 'Harbor Apartment', 'New York'),
  ];
  await page.addInitScript(() => localStorage.setItem(
    'teyrano:buyer-shortlist:v1', JSON.stringify(['rank-aed', 'rank-usd']),
  ));
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    const id = new URL(route.request().url()).searchParams.get('listing_id');
    const item = homes.find((home) => home.id === id);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response(item ? [item] : [], { total: item ? 1 : 0 })) });
  });

  await page.goto('/browse.html#/shortlist');
  await expect(page.locator('.live-shortlist-card h2')).toHaveText(['Canal View Home', 'Harbor Apartment']);
  await expect(page.getByText('Your ranking is personal, not a Teyrano recommendation.')).toBeVisible();
  const moveUp = page.getByRole('button', { name: 'Move up Harbor Apartment in your personal ranking' });
  await moveUp.focus();
  await expect(moveUp).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.live-shortlist-card h2')).toHaveText(['Harbor Apartment', 'Canal View Home']);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);

  const stored = await page.evaluate(() => localStorage.getItem('teyrano:buyer-private-plan:v1'));
  expect(stored).toContain('rank-usd');
  expect(stored).not.toContain('Harbor Apartment');
  await page.reload();
  await expect(page.locator('.live-shortlist-card h2')).toHaveText(['Harbor Apartment', 'Canal View Home']);
});

test('offer plans stay local and never submit a bid or seller message', async ({ page }) => {
  const item = listing('draft-home', 'Canal View Home');
  const methods: string[] = [];
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    methods.push(route.request().method());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([item], { total: 1 })) });
  });

  await page.goto('/browse.html#/');
  await page.getByRole('button', { name: 'Save Canal View Home to shortlist' }).click();
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Shortlist (1)' }).click();
  await expect(page.getByRole('heading', { name: 'Private offer plan' })).toBeVisible();
  await page.getByLabel('Private planned amount in AED').fill('2250000');
  await page.getByLabel('Private planning note (optional)').fill('Check title and service charges before deciding.');
  await page.getByRole('button', { name: 'Save private draft' }).click();
  await expect(page.locator('.live-offer-feedback')).toContainText('Private draft saved on this browser.');
  await expect(page.locator('.live-private-plan-notice')).toContainText('not a submitted bid, a legal offer, or a commitment');

  const saved = await page.evaluate(() => ({
    shortlist: localStorage.getItem('teyrano:buyer-shortlist:v1'),
    plan: localStorage.getItem('teyrano:buyer-private-plan:v1'),
  }));
  expect(saved.shortlist).toBe('["draft-home"]');
  expect(saved.plan).toContain('2250000');
  expect(saved.plan).toContain('Check title and service charges before deciding.');
  expect(methods.every((method) => method === 'GET')).toBe(true);
  await page.reload();
  await expect(page.getByText('Saved private draft: AED 2250000')).toBeVisible();
});

test('a changed listing currency is never applied to an old private draft', async ({ page }) => {
  let item: PublicCatalogueCard = {
    ...listing('currency-change-home', 'Cross-border Home'),
    currency: 'USD',
    price: 200_000,
    all_in: { ...listing('currency-change-home').all_in, list_price: 200_000, total: 210_000, currency: 'USD', listing_currency: 'USD' },
  };
  await page.addInitScript(() => localStorage.setItem(
    'teyrano:buyer-shortlist:v1', JSON.stringify(['currency-change-home']),
  ));
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([item], { total: 1 })) });
  });

  await page.goto('/browse.html#/shortlist');
  await page.getByLabel('Private planned amount in USD').fill('185000');
  await page.getByRole('button', { name: 'Save private draft' }).click();
  await expect(page.locator('.live-offer-feedback')).toContainText('Private draft saved');

  item = {
    ...item,
    currency: 'AED',
    price: 700_000,
    all_in: { ...item.all_in, list_price: 700_000, total: 735_000, currency: 'AED', listing_currency: 'AED' },
  };
  await page.reload();
  await expect(page.getByText(/Your saved draft is USD 185000; the current catalogue record lists AED/)).toBeVisible();
  await expect(page.getByLabel('Private planned amount in AED')).toHaveValue('');
  await expect(page.getByText(/not converted or compared/)).toBeVisible();
});

test('ranking and private-plan controls fit a 360px viewport without page overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const item = listing('mobile-plan-home', 'Compact Home');
  await page.addInitScript(() => localStorage.setItem(
    'teyrano:buyer-shortlist:v1', JSON.stringify(['mobile-plan-home']),
  ));
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([item], { total: 1 })) });
  });

  await page.goto('/browse.html#/shortlist');
  await expect(page.getByRole('heading', { name: 'Private offer plan' })).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
});


test('removing a saved home also removes its local offer draft', async ({ page }) => {
  const item = listing('remove-draft-home', 'Saved Plan Home');
  await page.addInitScript(() => localStorage.setItem(
    'teyrano:buyer-shortlist:v1', JSON.stringify(['remove-draft-home']),
  ));
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([item], { total: 1 })) });
  });

  await page.goto('/browse.html#/shortlist');
  await page.getByLabel('Private planned amount in AED').fill('100000');
  await page.getByRole('button', { name: 'Save private draft' }).click();
  await expect(page.locator('.live-offer-feedback')).toContainText('Private draft saved');
  await page.getByRole('button', { name: 'Remove from shortlist' }).click();
  await expect(page.getByText('No homes saved yet.')).toBeVisible();
  const savedPlan = await page.evaluate(() => localStorage.getItem('teyrano:buyer-private-plan:v1'));
  expect(savedPlan).not.toContain('remove-draft-home');
  expect(savedPlan).not.toContain('100000');
});

test('blocked local storage never reports a private draft as saved', async ({ page }) => {
  const item = listing('storage-blocked-home', 'Storage Blocked Home');
  await page.addInitScript(() => {
    localStorage.setItem('teyrano:buyer-shortlist:v1', JSON.stringify(['storage-blocked-home']));
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
      if (key === 'teyrano:buyer-private-plan:v1') throw new DOMException('blocked', 'QuotaExceededError');
      return originalSetItem.call(this, key, value);
    };
  });
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([item], { total: 1 })) });
  });

  await page.goto('/browse.html#/shortlist');
  await page.getByLabel('Private planned amount in AED').fill('300000');
  await page.getByRole('button', { name: 'Save private draft' }).click();
  await expect(page.locator('.live-storage-error')).toContainText('local saving');
  await expect(page.locator('.live-offer-feedback')).toContainText('This browser did not save the private draft.');
  const savedPlan = await page.evaluate(() => localStorage.getItem('teyrano:buyer-private-plan:v1'));
  expect(savedPlan).toBeNull();
});

test('malformed detail URL remains usable instead of crashing the buyer app', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response([])) });
  });

  await page.goto('/browse.html#/home/%E0%A4%A');
  await expect(page.getByText('This home is not in the active catalogue.')).toBeVisible();
  expect(pageErrors).toEqual([]);
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Explore', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Explore homes with recorded costs and checks' })).toBeVisible();
});

test('live catalogue and detail have matching button names, accessible markup and contained layouts', async ({ page }) => {
  const item = listing('accessible-live-home', 'Accessible Live Home');
  await page.route('**/api/v1/markets/catalogue/search**', (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify(response([item])),
  }));
  await page.goto('/browse.html');
  const saveButton = page.getByRole('button', { name: 'Save Accessible Live Home to shortlist', exact: true });
  await expect(saveButton).toHaveText('Save');
  const controls = await page.locator('.live-search-form input, .live-search-form select').evaluateAll((elements) => elements.map((element) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.x, y: rect.y, right: rect.right };
  }));
  for (let index = 1; index < controls.length; index++) {
    const current = controls[index];
    const previous = controls[index - 1];
    if (current && previous && Math.abs(current.y - previous.y) < 30) expect(previous.right).toBeLessThanOrEqual(current.x);
  }
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await saveButton.click();
  await expect(page.getByRole('button', { name: 'Remove Accessible Live Home from shortlist', exact: true })).toHaveText('Remove');
  await page.locator('.live-card-link').click();
  await expect(page.getByRole('heading', { name: 'Accessible Live Home', exact: true })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: '← Back to catalogue', exact: true }).click();
  await expect(page.locator('.live-card')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('unavailable and failed listing details keep a page heading and accessible navigation', async ({ page }) => {
  let failed = false;
  await page.route('**/api/v1/markets/catalogue/search**', (route) => route.fulfill({
    status: failed ? 503 : 200, contentType: 'application/json', body: JSON.stringify(failed ? { detail: 'unavailable' } : response([])),
  }));
  await page.goto('/browse.html#/home/not-current');
  await expect(page.getByText('This home is not in the active catalogue.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Listing details', level: 1 })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  failed = true;
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('The listing could not be reached');
  await expect(page.getByRole('heading', { name: 'Listing details', level: 1 })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
