import { expect, test } from '@playwright/test';
import type { AuthorizedListing, AuthorizedListingsResponse } from '../src/browse/authorizedListings';
const home: AuthorizedListing = {
  id: 'consented-home-1', title: 'Owner supplied Mumbai home', price: { amount: 2500000, currency: 'INR' },
  location: { city: 'Mumbai', country: 'IN', approx_lat: 19, approx_lng: 72.8 },
  source: 'agent-provided', last_updated: '2026-11-17T04:00:00Z', checks_done: ['photos', 'location'], status: 'unknown',
};
const body = (overrides: Partial<AuthorizedListingsResponse> = {}): AuthorizedListingsResponse => ({
  items: [home], page: 1, total: 1, empty_reason: null, ...overrides,
});
for (const [reason, message] of [
  ['no_authorized_listings', 'Abhi koi authorized listing nahi hai.'],
  ['filters_no_match', 'Is filter par kuch nahi mila — filters badlein.'],
] as const) {
  test(`empty reason ${reason} has honest copy and no cards`, async ({ page }) => {
    await page.route('**/api/listings?**', (route) => route.fulfill({ contentType: 'application/json',
      body: JSON.stringify(body({ items: [], total: 0, empty_reason: reason })) }));
    await page.goto('/browse.html');
    await expect(page.getByRole('status')).toHaveText(message);
    await expect(page.locator('.live-card')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });
}
test('renders API facts without a blanket badge or invented availability', async ({ page }) => {
  const calls: URL[] = [];
  await page.route('**/api/listings?**', (route) => {
    calls.push(new URL(route.request().url()));
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify(body()) });
  });
  await page.goto('/browse.html');
  const card = page.getByRole('article');
  await expect(card.getByRole('heading', { name: home.title })).toBeVisible();
  await expect(card.getByText('INR 25,00,000')).toBeVisible();
  await expect(card.getByText('Mumbai · IN')).toBeVisible();
  await expect(card.getByText('Source: agent-provided')).toBeVisible();
  await expect(card.locator('time')).toHaveAttribute('datetime', home.last_updated);
  await expect(card.getByRole('heading', { name: 'Kya check hua' })).toBeVisible();
  await expect(card.getByRole('listitem')).toHaveText(['photos', 'location']);
  await expect(card.getByText('Status: Availability unknown')).toBeVisible();
  await expect(page.getByText(/verified|live|sample/i)).toHaveCount(0);
  expect(calls.at(-1)?.pathname).toBe('/api/listings');
  expect(calls.at(-1)?.searchParams.get('limit')).toBe('20');
});
test('only explicit availability is shown and no checks are invented', async ({ page }) => {
  await page.route('**/api/listings?**', (route) => route.fulfill({ contentType: 'application/json',
    body: JSON.stringify(body({ items: [{ ...home, status: 'available', checks_done: [] }] })) }));
  await page.goto('/browse.html');
  await expect(page.getByText('Status: available', { exact: true })).toBeVisible();
  await expect(page.getByText('Abhi koi check record nahi hua.')).toBeVisible();
  await expect(page.getByRole('article').getByRole('listitem')).toHaveCount(0);
});
test('shows a loading spinner before the response arrives', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/api/listings?**', async (route) => {
    await gate;
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify(body()) });
  });
  await page.goto('/browse.html');
  await expect(page.getByRole('status')).toContainText('Listings load ho rahi hain');
  await expect(page.locator('.consent-spinner')).toBeVisible();
  release();
  await expect(page.getByRole('heading', { name: home.title })).toBeVisible();
  await expect(page.locator('.consent-spinner')).toHaveCount(0);
});
for (const mode of ['http', 'network', 'malformed'] as const) {
  test(`${mode} failure has exact error copy and retries without sample data`, async ({ page }) => {
    let fail = true;
    await page.route('**/api/listings?**', (route) => {
      if (!fail) return route.fulfill({ contentType: 'application/json', body: JSON.stringify(body()) });
      if (mode === 'network') return route.abort();
      return route.fulfill({ status: mode === 'http' ? 503 : 200, contentType: 'application/json',
        body: JSON.stringify(mode === 'malformed' ? { items: [{ title: 'Do not render me' }] } : { detail: 'unavailable' }) });
    });
    await page.goto('/browse.html');
    await expect(page.getByRole('alert')).toContainText('Data load nahi hua, retry karein.');
    await expect(page.locator('.live-card')).toHaveCount(0);
    fail = false;
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await expect(page.getByRole('heading', { name: home.title })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
}
test('direct country/city/page parameters, pagination and filter reset use the real contract', async ({ page }) => {
  const requests: URL[] = [];
  await page.route('**/api/listings?**', (route) => {
    const url = new URL(route.request().url()); requests.push(url);
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify(body({ page: Number(url.searchParams.get('page')), total: 41 })) });
  });
  await page.goto('/browse.html?country=IN&city=Mumbai&page=2');
  await expect(page.getByText('Page 2 of 3 · 41 listings')).toBeVisible();
  expect(requests.at(-1)?.searchParams.get('country')).toBe('IN');
  expect(requests.at(-1)?.searchParams.get('city')).toBe('Mumbai');
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByText('Page 3 of 3 · 41 listings')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next page' })).toBeDisabled();
  await page.getByRole('button', { name: 'Previous page' }).click();
  await expect(page.getByText('Page 2 of 3 · 41 listings')).toBeVisible();
  await page.getByLabel('Country', { exact: true }).fill('AE');
  await page.getByLabel('City', { exact: true }).fill('Dubai');
  await page.getByRole('button', { name: 'Search homes' }).click();
  await expect(page.getByText('Page 1 of 3 · 41 listings')).toBeVisible();
  expect(requests.at(-1)?.searchParams.get('country')).toBe('AE');
  expect(requests.at(-1)?.searchParams.get('city')).toBe('Dubai');
  await page.goBack();
  await expect(page.getByText('Page 2 of 3 · 41 listings')).toBeVisible();
  await expect(page.getByLabel('Country', { exact: true })).toHaveValue('IN');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByLabel('Country', { exact: true })).toHaveValue('');
  await expect.poll(() => requests.at(-1)?.searchParams.has('country')).toBe(false);
});
test('map hash links keep country disambiguation on the new API', async ({ page }) => {
  let requested: URL | undefined;
  await page.route('**/api/listings?**', (route) => {
    requested = new URL(route.request().url());
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify(body()) });
  });
  await page.goto('/browse.html#/search?country_code=AE&city=Dubai&page=1');
  await expect(page.getByRole('heading', { name: home.title })).toBeVisible();
  expect(requested?.searchParams.get('country')).toBe('AE');
  expect(requested?.searchParams.get('city')).toBe('Dubai');
  expect(requested?.searchParams.has('country_code')).toBe(false);
});

test('a failed filter request removes previously rendered cards', async ({ page }) => {
  await page.route('**/api/listings?**', (route) => {
    const fail = new URL(route.request().url()).searchParams.get('city') === 'Failure';
    return route.fulfill({ status: fail ? 500 : 200, contentType: 'application/json',
      body: JSON.stringify(fail ? { detail: 'unavailable' } : body()) });
  });
  await page.goto('/browse.html');
  await expect(page.getByRole('heading', { name: home.title })).toBeVisible();
  await page.getByLabel('City', { exact: true }).fill('Failure');
  await page.getByRole('button', { name: 'Search homes' }).click();
  await expect(page.getByRole('alert')).toContainText('Data load nahi hua, retry karein.');
  await expect(page.locator('.live-card')).toHaveCount(0);
});

test('an obsolete request cannot replace newer filter results', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/api/listings?**', async (route) => {
    const city = new URL(route.request().url()).searchParams.get('city');
    if (city === 'Old') await gate;
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify(body({
      items: [{ ...home, title: city === 'Old' ? 'Obsolete result' : 'New result' }],
    })) }).catch(() => { /* request may already have been aborted */ });
  });
  await page.goto('/browse.html?city=Old');
  await expect(page.getByRole('status')).toContainText('Listings load ho rahi hain');
  await page.getByLabel('City', { exact: true }).fill('New');
  await page.getByRole('button', { name: 'Search homes' }).click();
  await expect(page.getByRole('heading', { name: 'New result' })).toBeVisible();
  release();
  await expect(page.getByRole('heading', { name: 'Obsolete result' })).toHaveCount(0);
});
