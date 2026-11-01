import { expect, Route, test } from '@playwright/test';

/**
 * The public live market map (S04) in a real browser.
 *
 * `/map.html` is a static page that draws only what `GET /markets/map` returns. These
 * journeys stub that one route and assert what the page does with the answer - the
 * honesty properties that matter: a real market becomes a list entry and a status stamped
 * "as of" the snapshot, an empty ledger says so instead of inventing a marker, a market
 * with no curated centre is reported unmapped rather than pinned, and an unreachable feed
 * is surfaced rather than papered over. The backend contract behind the payload is covered
 * by backend/tests/test_markets_map.py; the map layer itself (Leaflet from a CDN) is not
 * asserted here on purpose - every check reads the DOM the page fills before it touches
 * the map, so it passes whether or not the CDN answered.
 */
const FEED = '**/api/v1/markets/map';

function payload(over: Record<string, unknown>) {
  return JSON.stringify({
    snapshot_at: '2026-10-31T10:00:00+00:00',
    demo: false,
    tiles_url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '\u00a9 OpenStreetMap contributors',
    note: 'Markers show markets with live inventory, placed at an approximate city center. They never show a home\u2019s location or address.',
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

test.describe('live market map', () => {
  test('a real market is listed and stamped as of the snapshot', async ({ page }) => {
    await stubFeed(page, payload({ markets: [DUBAI], totals: { active_listings: 3, cities: 1, uncitied_listings: 0 } }));
    await page.goto('/map.html');

    await expect(page.locator('#statustext')).toContainText('Live');
    await expect(page.locator('#statustext')).toContainText('data as of');
    await expect(page.locator('#listhead')).toContainText('(1)');
    await expect(page.locator('#mlist .mk')).toContainText('Dubai');
    await expect(page.locator('#mlist .mk')).toContainText('3 homes');
  });

  test('an empty ledger is shown as empty, never a fabricated marker', async ({ page }) => {
    await stubFeed(page, payload({}));
    await page.goto('/map.html');

    await expect(page.locator('#mlist')).toContainText('No market has live inventory');
    await expect(page.locator('#mlist .mk')).toHaveCount(0);
  });

  test('an unmapped market is reported, not placed on a guess', async ({ page }) => {
    await stubFeed(page, payload({
      markets: [],
      unplaced: [{ city: 'Frampton upon Trym', country_code: 'UK', homes: 2 }],
      totals: { active_listings: 2, cities: 1, uncitied_listings: 0 },
    }));
    await page.goto('/map.html');

    await expect(page.locator('#unplaced')).toContainText('not mapped');
    await expect(page.locator('#unplaced')).toContainText('Frampton upon Trym');
  });

  test('sample inventory is labelled as not live', async ({ page }) => {
    await stubFeed(page, payload({ demo: true, markets: [DUBAI] }));
    await page.goto('/map.html');

    await expect(page.locator('#statustext')).toContainText('Sample inventory');
  });

  test('an unreachable feed is surfaced, not softened into a success', async ({ page }) => {
    await stubFeed(page, payload({}), 500);
    await page.goto('/map.html');

    await expect(page.locator('#statustext')).toContainText('not reachable');
  });
});
