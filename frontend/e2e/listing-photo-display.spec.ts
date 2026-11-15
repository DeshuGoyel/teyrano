import { expect, test } from '@playwright/test';

const imagePath = '/api/v1/properties/photo-property/photos/photo-media/display';
const photoCard = {
  id: 'photo-listing',
  path: '/homes/photo-listing',
  title: 'Bright apartment with balcony',
  city: 'Pune',
  country_code: 'IN',
  photo_url: imagePath,
  price: 12_000_000,
  currency: 'INR',
  price_per_sqft: null,
  is_negotiable: false,
  property_type: 'apartment',
  bedrooms: 2,
  bathrooms: 2,
  carpet_area_sqft: 950,
  rera_id: null,
  oc_cc_status: null,
  listed_on: '2026-11-10',
  checks: Array.from({ length: 7 }, (_, index) => ({
    key: `check-${index + 1}`, label: `Check ${index + 1}`, filed: false,
    passed: false, source: null, reference: null, verified_on: null,
  })),
  checks_filed: 0,
  checks_passed: 0,
  checks_total: 7,
  all_in: {
    list_price: 12_000_000, total: 13_000_000, currency: 'INR',
    listing_currency: 'INR', currency_mismatch: false, tds_withheld: 0,
    state_code: null, construction_stage: null, lines: [], provenance: ['Reference estimate.'],
  },
};
const market = {
  city: 'Pune', country_code: 'IN', slug: 'pune', homes: 1, with_evidence: 0,
  with_result: 0, fully_verified: 0, checks_possible: 7, checks_filed: 0,
  checks_passed: 0, checks: [], latest_verified_on: null,
  price_range: [{ currency: 'INR', min: 12_000_000, max: 12_000_000 }],
  listings: [photoCard],
};
const catalogue = {
  snapshot_at: '2026-11-10T12:00:00Z', demo: false, note: 'Active catalogue.',
  totals: { active_listings: 1, cities: 1 }, markets: [market],
};

async function stubImage(page: import('@playwright/test').Page) {
  await page.route('**/api/v1/properties/photo-property/photos/photo-media/display', (route) => route.fulfill({
    status: 200,
    contentType: 'image/jpeg',
    body: Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABBQJ//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAGPwJ//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPyF//9oADAMBAAIAAwAAABD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/EAH/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/EAH/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAwE/EAH/2Q==', 'base64'),
  }));
}

test('homepage buyer card shows the uploaded display derivative, not the no-photo placeholder', async ({ page }) => {
  await page.route('**/api/v1/markets/catalogue', (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify(catalogue),
  }));
  await page.route('**/api/v1/markets/map', (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify({
      snapshot_at: catalogue.snapshot_at, demo: false, tiles_url: '', attribution: '',
      note: 'Market summary.', totals: { active_listings: 1, cities: 1 }, markets: [], unplaced: [],
    }),
  }));
  await page.route('**/api/v1/fx/latest', (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify({
      base: 'USD', usd_per_unit: { INR: 0.012, AED: 0.2722, GBP: 1.27, USD: 1 },
      source: 'live', as_of: catalogue.snapshot_at, note: 'Reference rates.',
    }),
  }));
  await stubImage(page);
  await page.goto('/');

  const card = page.locator('#grid .card[data-id="photo-listing"]');
  const image = card.locator('img.listing-photo');
  await expect(image).toHaveAttribute('src', imagePath);
  await expect(image).toHaveAttribute('alt', 'Bright apartment with balcony listing photo');
  await expect(card.locator('.ph')).toHaveCount(0);
  await expect(card.locator('.photo-note')).toContainText('Display-adjusted preview');
});

test('buyer catalogue card and detail page use the display derivative', async ({ page }) => {
  await page.route('**/api/v1/markets/catalogue/search**', (route) => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify({
      snapshot_at: catalogue.snapshot_at, demo: false, note: 'Active catalogue.',
      total: 1, page: 1, page_size: 12, has_more: false, results: [photoCard],
    }),
  }));
  await stubImage(page);
  await page.goto('/browse.html');

  await expect(page.locator('article.live-card img.live-photo-image')).toHaveAttribute('src', new RegExp('photo-property/photos/photo-media/display'));
  await expect(page.locator('article.live-card .live-photo-placeholder')).toHaveCount(0);
  await page.locator('a.live-card-link').click();
  const detailImage = page.locator('.live-detail-photo img');
  await expect(detailImage).toBeVisible();
  await expect(detailImage).toHaveAttribute('src', new RegExp('photo-property/photos/photo-media/display'));
  await expect(page.locator('.live-detail-photo figcaption')).toContainText('Display-adjusted preview');
});
