import { stubAuthorizedListings } from './helpers/authorizedListings';
import { expect, test } from '@playwright/test';
import type { PublicCatalogueCard, PublicCatalogueSearchResponse } from '../src/browse/publicCatalogue';

const listing = (id: string, title: string, overrides: Partial<PublicCatalogueCard> = {}): PublicCatalogueCard => ({
  id,
  path: `/homes/${id}.html`,
  title,
  city: 'Dubai',
  country_code: 'AE',
  price: 120_000,
  currency: 'AED',
  listing_type: 'sale',
  rent_frequency: null,
  price_per_sqft: 2_000,
  is_negotiable: false,
  property_type: 'apartment',
  bedrooms: 2,
  bathrooms: 1,
  carpet_area_sqft: 800,
  rera_id: null,
  oc_cc_status: null,
  listed_on: '2026-10-10',
  checks: Array.from({ length: 7 }, (_, index) => ({
    key: `check_${index + 1}`,
    label: `Registry check ${index + 1}`,
    filed: index === 0,
    passed: index === 0,
    source: index === 0 ? 'Land records office' : null,
    reference: null,
    verified_on: index === 0 ? '2026-10-09' : null,
  })),
  checks_filed: 1,
  checks_passed: 1,
  checks_total: 7,
  all_in: {
    list_price: 120_000,
    total: 125_000,
    currency: 'AED',
    listing_currency: 'AED',
    currency_mismatch: false,
    tds_withheld: 0,
    state_code: null,
    construction_stage: 'ready',
    lines: [{ key: 'reference', label: 'Reference estimate', amount: 5_000 }],
    provenance: ['Browser fixture only.'],
  },
  ...overrides,
});

const homes = [
  listing('shared-sale-1', 'Shared assumption home one'),
  listing('shared-sale-2', 'Shared assumption home two', { price: 240_000, all_in: { ...listing('tmp', 'tmp').all_in, list_price: 240_000, total: 250_000 } }),
  listing('shared-rent-1', 'Weekly rent home', { listing_type: 'rent', rent_frequency: 'weekly', price: 500 }),
];
const response = (results: PublicCatalogueCard[]): PublicCatalogueSearchResponse => ({
  snapshot_at: '2026-11-14T10:00:00+00:00',
  demo: false,
  note: 'Browser fixture response.',
  total: results.length,
  page: 1,
  page_size: 12,
  has_more: false,
  results,
});

async function installCatalogue(page: import('@playwright/test').Page) {
  await stubAuthorizedListings(page, homes);
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    const url = new URL(route.request().url());
    const id = url.searchParams.get('listing_id');
    const results = id ? homes.filter((home) => home.id === id) : homes;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response(results)) });
  });
}

test('listing detail organizes sourced facts and check gaps without presenting missing data as a claim', async ({ page }) => {
  await installCatalogue(page);
  await page.goto('/browse.html#/home/shared-sale-1');
  const brief = page.getByRole('region', { name: 'Property brief' });
  await expect(brief.getByRole('heading', { name: 'Property brief' })).toBeVisible();
  await expect(brief).toContainText('Facts below are from the public catalogue record, not independent confirmation.');
  await expect(brief).toContainText('Catalogue snapshot: Nov 14, 2026');
  await expect(brief).toContainText('Bedrooms2');
  await expect(brief).toContainText('Carpet area800 sq ft');
  await expect(brief).toContainText('Source: Land records office');
  await expect(brief).toContainText('Check date: Oct 9, 2026');
  await expect(brief).toContainText('No result recorded');
  await expect(brief).toContainText('Source: Not recorded');
  await expect(brief).toContainText('Recorded results may be manually entered. They do not establish independent third-party verification.');
});

test('the same session assumptions drive estimate and comparison, with currency and rent periods explicit', async ({ page }) => {
  await installCatalogue(page);
  await page.goto('/browse.html#/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Shared assumption home one' })).toBeVisible();
  for (const home of homes) {
    await page.getByRole('button', { name: `Save ${home.title} to shortlist` }).click();
  }

  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Cost calculator' }).click();
  await page.locator('#estimator-currency').fill('AED');
  await page.locator('#estimator-price').fill('120000');
  await page.locator('#estimator-one-off').fill('0');
  await page.locator('#estimator-down-payment').fill('20');
  await page.locator('#estimator-interest').fill('0');
  await page.locator('#estimator-term').fill('10');
  await page.locator('#estimator-monthly-costs').fill('100');
  await page.locator('#estimator-budget').fill('1500');
  await page.locator('#estimator-rent-period').selectOption('month');
  await expect(page.getByText('AED 900', { exact: true })).toBeVisible();

  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: /Saved homes/ }).click();
  await expect(page.getByRole('heading', { name: 'Your shortlist' })).toBeVisible();
  const compareOptions = page.getByLabel('Compare this home');
  await expect(compareOptions).toHaveCount(3);
  for (let index = 0; index < 3; index += 1) await compareOptions.nth(index).check();
  await page.getByRole('button', { name: 'Compare selected' }).click();

  const table = page.locator('.live-compare-table');
  await expect(table.getByRole('row', { name: /Buyer-entered upfront cash estimate/ }).locator('td').nth(0)).toHaveText('AED 24,000');
  await expect(table.getByRole('row', { name: /Buyer-entered monthly housing outflow estimate/ }).locator('td').nth(0)).toHaveText('AED 900');
  await expect(table.getByRole('row', { name: /Compared with entered monthly budget/ }).locator('td').nth(0)).toContainText('Within entered budget by AED 600');
  await expect(table.getByRole('row', { name: /Buyer-entered upfront cash estimate/ }).locator('td').nth(1)).toHaveText('AED 48,000');
  await expect(table.getByRole('row', { name: /Buyer-entered monthly housing outflow estimate/ }).locator('td').nth(1)).toHaveText('AED 1,700');
  await expect(table.getByRole('row', { name: /Compared with entered monthly budget/ }).locator('td').nth(1)).toContainText('Above entered budget by AED 200');
  await expect(table.getByRole('row', { name: /Rental price at selected period/ }).locator('td').nth(2)).toContainText('AED 2,167 / month (simple annualized estimate)');
  await expect(table.getByRole('row', { name: /Compared with entered monthly budget/ }).locator('td').nth(2)).toContainText('Above entered monthly budget by AED 666.67');
  await expect(page.getByText(/Cross-currency estimates are withheld; no FX conversion is used/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Change shared assumptions' })).toBeVisible();
});
