import { AxeBuilder } from '@axe-core/playwright';
import { expect, Route, test } from '@playwright/test';
import { servePinnedLeaflet } from './helpers/leaflet';

test.beforeEach(async ({ page }) => servePinnedLeaflet(page));

/**
 * The public catalogue map reads only GET /markets/map. These browser journeys check
 * the user-facing trust contract: approximate city-centre aggregates, explicit snapshot
 * wording, no guessed marker for uncurated cities, and links back to filtered catalogue
 * results. The backend separately asserts that exact property coordinates never leave.
 */
const FEED = '**/api/v1/markets/map';

function payload(over: Record<string, unknown>) {
  return JSON.stringify({
    snapshot_at: '2026-10-31T10:00:00+00:00',
    demo: false,
    tiles_url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '\u00a9 OpenStreetMap contributors',
    note: 'Markers aggregate ACTIVE catalogue listings for a city and use a curated approximate city-center coordinate. They never show a home\u2019s location or address, and this is not a real-time availability feed.',
    totals: { active_listings: 0, cities: 0, uncitied_listings: 0 },
    markets: [],
    unplaced: [],
    ...over,
  });
}

async function stubFeed(page: import('@playwright/test').Page, body: string, status = 200) {
  await page.route(FEED, (route: Route) =>
    route.fulfill({ status, contentType: 'application/json', body })
  );
}

const DUBAI = {
  city: 'Dubai', country_code: 'AE', slug: 'dubai', lat: 25.2048, lng: 55.2708,
  homes: 3, with_evidence: 2, with_result: 2, fully_verified: 0,
  checks_possible: 21, checks_filed: 6, checks_passed: 4,
  price_range: [{ currency: 'AED', min: 2400000, max: 5000000 }],
};

test.describe('catalogue market map', () => {
  test('a city is labelled as approximate and links to its catalogue results', async ({ page }) => {
    await stubFeed(page, payload({ markets: [DUBAI], totals: { active_listings: 3, cities: 1, uncitied_listings: 0 } }));
    await page.goto('/map.html');

    await expect(page.locator('#statustext')).toContainText('Catalogue snapshot read at');
    await expect(page.locator('#statustext')).toContainText('Not real-time availability');
    await expect(page.locator('#listhead')).toContainText('(1)');
    const city = page.getByRole('link', { name: 'Dubai, AE — 3 active listings' });
    await expect(city).toHaveAttribute('href', '/browse.html#/search?city=Dubai&country_code=AE');
    await expect(page.locator('#mapnote')).toContainText('approximate city-center coordinate');
    await expect(page.locator('#foot')).toContainText('not a complete market map');
  });

  test('tile failures show a recoverable map warning without hiding city links', async ({ page }) => {
    let blockTiles = true;
    let tileRequests = 0;
    await page.route('https://tiles.test/**', async (route) => {
      tileRequests += 1;
      if (blockTiles) return route.abort();
      return route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+k3eYAAAAASUVORK5CYII=', 'base64'),
      });
    });
    await stubFeed(page, payload({
      tiles_url: 'https://tiles.test/{z}/{x}/{y}.png',
      markets: [DUBAI],
      totals: { active_listings: 3, cities: 1, uncitied_listings: 0 },
    }));
    await page.goto('/map.html');

    const warning = page.getByRole('alert');
    await expect(warning).toContainText('Map tiles could not be loaded');
    await expect(page.getByRole('link', { name: 'Dubai, AE — 3 active listings' })).toBeVisible();
    const requestsBeforeRetry = tileRequests;

    blockTiles = false;
    await page.getByRole('button', { name: 'Retry map tiles' }).click();
    await expect.poll(() => tileRequests).toBeGreaterThan(requestsBeforeRetry);
    await expect(warning).toBeHidden();
  });

  test('missing secure tile settings do not trigger an unconfigured basemap', async ({ page }) => {
    let providerRequests = 0;
    page.on('request', (request) => {
      if (/server\.arcgisonline\.com|tile\.openstreetmap\.org|tiles\.test/.test(request.url())) {
        providerRequests += 1;
      }
    });
    await stubFeed(page, payload({
      tiles_url: '',
      attribution: '',
      markets: [DUBAI],
      totals: { active_listings: 3, cities: 1, uncitied_listings: 0 },
    }));
    await page.goto('/map.html');

    await expect(page.locator('#map .fallback')).toContainText('secure map provider is not configured');
    await expect(page.getByRole('link', { name: 'Dubai, AE — 3 active listings' })).toBeVisible();
    expect(providerRequests).toBe(0);
  });

  test('an empty catalogue snapshot shows no fabricated city or marker', async ({ page }) => {
    await stubFeed(page, payload({}));
    await page.goto('/map.html');

    await expect(page.locator('#mlist')).toContainText('No city has active listings in this catalogue snapshot');
    await expect(page.locator('#mlist .mk')).toHaveCount(0);
  });

  test('a city without a curated centre is linked as unmapped, never pinned', async ({ page }) => {
    await stubFeed(page, payload({
      markets: [],
      unplaced: [{ city: 'Frampton upon Trym', country_code: 'UK', homes: 2 }],
      totals: { active_listings: 2, cities: 1, uncitied_listings: 0 },
    }));
    await page.goto('/map.html');

    await expect(page.locator('#unplaced')).toContainText('not mapped');
    const unplaced = page.locator('#unplaced a');
    await expect(unplaced).toHaveText('Frampton upon Trym, UK (2)');
    await expect(unplaced).toHaveAttribute('href', '/browse.html#/search?city=Frampton%20upon%20Trym&country_code=UK');
    await expect(page.locator('#mlist .mk')).toHaveCount(0);
  });

  test('sample catalogue data is labelled as a demonstration snapshot', async ({ page }) => {
    await stubFeed(page, payload({ demo: true, markets: [DUBAI] }));
    await page.goto('/map.html');

    await expect(page.locator('#statustext')).toContainText('Sample catalogue snapshot');
    await expect(page.locator('#demobadge')).toHaveText('Sample snapshot');
  });

  test('an unreachable catalogue feed is surfaced instead of softened into success', async ({ page }) => {
    await stubFeed(page, payload({}), 500);
    await page.goto('/map.html');

    await expect(page.locator('#statustext')).toContainText('not reachable');
    await expect(page.locator('#mlist')).toContainText('No cities are shown');
    await expect(page.locator('#mlist')).not.toContainText('Loading');
  });
});

test('map refreshes the sample badge when snapshot mode changes', async ({ page }) => {
  let demo = true;
  await page.clock.install();
  await page.route(FEED, (route: Route) => route.fulfill({
    status: 200, contentType: 'application/json', body: payload({ demo, markets: [DUBAI] }),
  }));
  await page.goto('/map.html');
  await expect(page.locator('#demobadge')).toHaveText('Sample snapshot');

  demo = false;
  await page.clock.fastForward(45_000);
  await expect(page.locator('#statustext')).toContainText('Catalogue snapshot read at');
  await expect(page.locator('#statustext')).toContainText('refresh check every 45s');
  await expect(page.locator('#demobadge')).toHaveCount(0);

  demo = true;
  await page.clock.fastForward(45_000);
  await expect(page.locator('#statustext')).toContainText('Sample catalogue snapshot');
  await expect(page.locator('#demobadge')).toHaveText('Sample snapshot');
});

test('catalogue map contains its content in a main landmark and clears axe', async ({ page }) => {
  await stubFeed(page, payload({ demo: true, markets: [DUBAI] }));
  await page.goto('/map.html');
  await expect(page.getByRole('link', { name: 'Dubai, AE — 3 active listings', exact: true })).toBeVisible();
  await expect(page.getByRole('main')).toHaveCount(1);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('pinned Leaflet assets use the official 1.9.4 integrity values', async ({ page }) => {
  await page.route('https://unpkg.com/leaflet@1.9.4/dist/*', (route) => route.abort());
  await stubFeed(page, payload({}));
  await page.goto('/map.html');
  await expect(page.locator('link[href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"]')).toHaveAttribute('integrity', 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=');
  await expect(page.locator('script[src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"]')).toHaveAttribute('integrity', 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=');
});
