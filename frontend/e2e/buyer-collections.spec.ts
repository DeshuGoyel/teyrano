import { stubAuthorizedListings } from './helpers/authorizedListings';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { PublicCatalogueCard, PublicCatalogueSearchResponse } from '../src/browse/publicCatalogue';

const listing = (id: string, title: string, city = 'Dubai'): PublicCatalogueCard => ({
  id,
  path: `/homes/${id}.html`,
  title,
  city,
  country_code: city === 'Dubai' ? 'AE' : 'IN',
  price: 2_400_000,
  currency: city === 'Dubai' ? 'AED' : 'INR',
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
    currency: city === 'Dubai' ? 'AED' : 'INR',
    listing_currency: city === 'Dubai' ? 'AED' : 'INR',
    currency_mismatch: false,
    tds_withheld: 0,
    state_code: null,
    construction_stage: 'ready',
    lines: [{ key: 'registration', label: 'Registration', amount: 100_000 }],
    provenance: ['Test reference schedule.'],
  },
});

function response(results: PublicCatalogueCard[]): PublicCatalogueSearchResponse {
  return {
    snapshot_at: '2026-11-14T10:00:00+00:00',
    demo: false,
    note: 'Recorded results and reference-rate cost estimates.',
    total: results.length,
    page: 1,
    page_size: 12,
    has_more: false,
    results,
  };
}

const collectionKey = 'teyrano:buyer-property-collections:v1';
const homes = [listing('home-dubai', 'Canal View Home'), listing('home-mumbai', 'Garden Flat', 'Mumbai')];

async function stubCatalogue(page: import('@playwright/test').Page, results = homes, requests: string[] = []) {
  await stubAuthorizedListings(page, results);
  await page.route('**/api/v1/markets/catalogue/search**', async (route) => {
    requests.push(`${route.request().method()} ${route.request().url()}`);
    const id = new URL(route.request().url()).searchParams.get('listing_id');
    const matched = id ? results.filter((item) => item.id === id) : results;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response(matched)) });
  });
}

test('a buyer can create a private group, add shortlist homes, and reopen it after reload', async ({ page }) => {
  const requests: string[] = [];
  await stubCatalogue(page, homes, requests);
  await page.goto('/browse.html#/');
  const firstHome = page.locator('.live-card').filter({ has: page.getByRole('heading', { name: 'Canal View Home' }) });
  await firstHome.getByRole('button', { name: 'Save Canal View Home to shortlist' }).click();

  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: /Collections/ }).click();
  await page.getByLabel('Create a collection').fill('Dubai options');
  await page.getByRole('button', { name: 'Create collection' }).click();
  await expect(page.getByRole('heading', { name: 'Dubai options' })).toBeVisible();
  await expect(page.getByText('Collection created on this browser.')).toBeVisible();

  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: /Saved homes/ }).click();
  const savedHome = page.locator('.live-shortlist-card').filter({ has: page.getByRole('heading', { name: 'Canal View Home' }) });
  await expect(savedHome.getByLabel('Choose a collection for Canal View Home')).toBeVisible();
  await savedHome.getByLabel('Choose a collection for Canal View Home').selectOption({ label: 'Dubai options' });
  await savedHome.getByRole('button', { name: 'Add to collection' }).click();
  await expect(savedHome.getByRole('status')).toContainText('Added Canal View Home to Dubai options on this browser.');

  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: /Collections/ }).click();
  await page.getByRole('link', { name: 'Open Dubai options' }).click();
  await expect(page.getByRole('heading', { name: 'Canal View Home' })).toBeVisible();
  await expect(page.getByText('Catalogue snapshot: Nov 14, 2026. A snapshot is not an availability guarantee.')).toBeVisible();
  await expect(page.getByText(/Opening this collection sends those IDs in read-only lookups/)).toBeVisible();
  await expect(page.getByText(/The collection itself stays in this browser/)).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Canal View Home' })).toBeVisible();
  const persisted = await page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) ?? 'null'), collectionKey);
  expect(persisted).toHaveLength(1);
  expect(Object.keys(persisted[0]).sort()).toEqual(['id', 'listingIds', 'name']);
  expect(persisted[0]).toMatchObject({ name: 'Dubai options', listingIds: ['home-dubai'] });
  expect(JSON.stringify(persisted)).not.toContain('Canal View Home');
  expect(requests.length).toBeGreaterThan(0);
  expect(requests.every((request) => request.startsWith('GET '))).toBe(true);
});

test('stale listing IDs remain removable without a sold claim; collections can be renamed and deleted', async ({ page }) => {
  await page.addInitScript((key) => {
    window.localStorage.setItem(key, JSON.stringify([{ id: 'collection-stale', name: 'Old homes', listingIds: ['old-home'] }]));
  }, collectionKey);
  await stubCatalogue(page, []);
  await page.goto('/browse.html#/collections/collection-stale');
  await expect(page.getByText('This saved ID is not in the current active catalogue.')).toBeVisible();
  await expect(page.getByText(/does not establish that it was sold/)).toBeVisible();
  await page.getByRole('button', { name: 'Remove saved ID' }).click();
  await expect(page.locator('.live-empty[role="status"]')).toContainText('This collection is empty.');
  expect(await page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) ?? 'null'), collectionKey))
    .toMatchObject([{ id: 'collection-stale', listingIds: [] }]);

  await page.getByRole('button', { name: /All collections/ }).click();
  await page.getByText('Rename collection').click();
  await page.getByLabel('New name').fill('Current ideas');
  await page.getByRole('button', { name: 'Save name' }).click();
  await expect(page.getByRole('heading', { name: 'Current ideas' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete Current ideas' }).click();
  await expect(page.locator('.live-empty[role="status"]')).toContainText('No collections yet.');
});

test('collection library is usable at 360px without horizontal overflow or serious accessibility violations', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await stubCatalogue(page, []);
  await page.goto('/browse.html#/collections');
  await page.getByLabel('Create a collection').fill('Local choices');
  await page.getByRole('button', { name: 'Create collection' }).click();
  await expect(page.getByRole('link', { name: 'Open Local choices' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical'))
    .toEqual([]);
});
