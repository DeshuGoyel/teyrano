import { expect, test } from '@playwright/test';
import type { PublicCatalogueCard, PublicCatalogueSearchResponse } from '../src/browse/publicCatalogue';

const listing: PublicCatalogueCard = {
  id: 'estimator-home',
  path: '/homes/estimator-home.html',
  title: 'Canal View Home',
  city: 'Dubai',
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
  checks: [],
  checks_filed: 0,
  checks_passed: 0,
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
    lines: [{ key: 'reference', label: 'Reference estimate', amount: 100_000 }],
    provenance: ['Reference schedule used for this browser-test fixture.'],
  },
};

const response = (item: PublicCatalogueCard): PublicCatalogueSearchResponse => ({
  snapshot_at: '2026-11-14T10:00:00+00:00',
  demo: false,
  note: 'Recorded results and reference-rate cost estimates.',
  total: 1,
  page: 1,
  page_size: 1,
  has_more: false,
  results: [item],
});

test('buyer-entered estimate stays in one currency and is not persisted', async ({ page }) => {
  const apiRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/')) apiRequests.push(request.url());
  });

  await page.goto('/browse.html#/costs');
  await expect(page.getByRole('heading', { name: 'Rent vs buy & purchase cost calculator' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Cost calculator' }))
    .toHaveAttribute('href', '#/costs');

  await page.locator('#estimator-currency').fill('usd');
  await page.locator('#estimator-price').fill('100000');
  await page.locator('#estimator-one-off').fill('5000');
  await page.locator('#estimator-down-payment').fill('20');
  await page.locator('#estimator-interest').fill('0');
  await page.locator('#estimator-term').fill('10');
  await page.locator('#estimator-monthly-costs').fill('100');
  await page.locator('#estimator-budget').fill('800');

  await expect(page.getByText('USD 20,000')).toBeVisible();
  await expect(page.getByText('USD 80,000')).toBeVisible();
  await expect(page.getByText('USD 666.67')).toBeVisible();
  await expect(page.getByText('USD 766.67')).toBeVisible();
  await expect(page.getByText('USD 105,000')).toBeVisible();
  await expect(page.getByTestId('monthly-budget-result')).toContainText('Within your entered monthly budget by USD 33.33');
  await expect(page.getByText(/all amounts stay in this currency and are not converted/)).toBeVisible();
  await expect(page.getByText(/rent-vs-buy inputs also stay in this page session/i)).toBeVisible();
  expect(apiRequests).toEqual([]);

  const storage = await page.evaluate(() => JSON.stringify(Object.fromEntries(
    Array.from({ length: localStorage.length }, (_, index) => {
      const key = localStorage.key(index)!;
      return [key, localStorage.getItem(key)];
    }),
  )));
  expect(storage).not.toContain('100000');
  expect(storage).not.toContain('5000');

  await page.reload();
  await expect(page.locator('#estimator-currency')).toHaveValue('');
  await expect(page.locator('#estimator-price')).toHaveValue('');
  await expect(page.getByRole('status')).toContainText('Enter a currency');
});

test('rent-versus-buy compares only entered values in one currency without sending or saving them', async ({ page }) => {
  const apiRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/')) apiRequests.push(request.url());
  });
  await page.goto('/browse.html#/costs');
  await page.locator('#estimator-currency').fill('USD');
  await page.locator('#estimator-price').fill('100000');
  await page.locator('#estimator-one-off').fill('5000');
  await page.locator('#estimator-down-payment').fill('20');
  await page.locator('#estimator-interest').fill('0');
  await page.locator('#estimator-term').fill('10');
  await page.locator('#estimator-monthly-costs').fill('100');
  await page.locator('#estimator-monthly-rent').fill('900');
  await page.locator('#estimator-renter-costs').fill('50');
  await page.locator('#estimator-comparison-years').fill('10');

  await expect(page.getByTestId('rent-vs-buy-rent-costs')).toHaveText('USD 114,000');
  await expect(page.getByTestId('rent-vs-buy-buy-costs')).toHaveText('USD 17,000');
  await expect(page.getByTestId('rent-vs-buy-difference')).toHaveText('Modeled rent costs are USD 97,000 higher than modeled buying costs.');
  await expect(page.getByText(/not a recommendation/)).toBeVisible();
  expect(apiRequests).toEqual([]);
  const storage = await page.evaluate(() => JSON.stringify(Object.fromEntries(
    Array.from({ length: localStorage.length }, (_, index) => {
      const key = localStorage.key(index)!;
      return [key, localStorage.getItem(key)];
    }),
  )));
  expect(storage).not.toContain('900');
  expect(storage).not.toContain('100000');
});

test('loan term accepts only half-year increments from the stated 0.5-year minimum', async ({ page }) => {
  await page.goto('/browse.html#/costs');
  await page.locator('#estimator-currency').fill('USD');
  await page.locator('#estimator-price').fill('10000');
  await page.locator('#estimator-down-payment').fill('20');
  await page.locator('#estimator-interest').fill('0');
  await page.locator('#estimator-monthly-costs').fill('50');

  const term = page.locator('#estimator-term');
  await expect(term).toHaveAttribute('min', '0.5');
  await expect(term).toHaveAttribute('step', '0.5');
  await expect(page.locator('label[for="estimator-term"]').getByText(/Minimum 0\.5 years; use half-year increments/)).toBeVisible();

  await term.fill('0.5');
  await expect(page.getByText('USD 1,333.33', { exact: true })).toBeVisible();
  await term.fill('0.25');
  await expect(page.getByRole('status')).toContainText('Enter a currency');
  await term.fill('1.25');
  await expect(page.getByRole('status')).toContainText('Enter a currency');
  await term.fill('1.5');
  await expect(page.getByText('USD 444.44', { exact: true })).toBeVisible();
});

test('a listing detail link prefills only its public price and currency', async ({ page }) => {
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response(listing)) });
  });

  await page.goto('/browse.html#/home/estimator-home');
  await expect(page.getByRole('heading', { name: 'Canal View Home', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Use list price in cost estimator' }).click();
  await expect(page).toHaveURL(/#\/costs\?price=2400000&currency=AED/);
  await expect(page.locator('#estimator-price')).toHaveValue('2400000');
  await expect(page.locator('#estimator-currency')).toHaveValue('AED');
  await expect(page.locator('#estimator-one-off')).toHaveValue('');
  await expect(page.locator('#estimator-down-payment')).toHaveValue('');
  await expect(page.getByRole('status')).toBeVisible();
});

test('the estimator is contained at a 360px viewport', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/browse.html#/costs');
  const widths = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(widths.document).toBeLessThanOrEqual(widths.viewport);
  await expect(page.locator('#estimator-price')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your estimate' })).toBeVisible();
});
