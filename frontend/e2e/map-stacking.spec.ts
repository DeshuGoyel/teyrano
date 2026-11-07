import { expect, Route, test } from '@playwright/test';

/**
 * Nothing inside the map may paint above the page's own overlays.
 *
 * Leaflet gives its controls `z-index:1000` and its marker pane `600`, and those numbers
 * belong to the library, not to this repo. A positioned element without a z-index does not
 * create a stacking context, so the map's internals joined the page's root layering and
 * walked straight over the modals: on `/`, with the compare dialog open, the point the zoom
 * control occupies answered `elementFromPoint` with a Leaflet element, not the dialog (the
 * reported bug, measured). In the labs preview the world-map panel — `z-index:500` — sat
 * under the pins it was meant to cover. Raising the modal is not the fix; it loses the next
 * round against a library update. Containing the map is the one that cannot drift.
 *
 * The gate is the containment rule rather than the CDN, so it bites with or without unpkg
 * answering. Where the library does load, the same journey also asks the browser what is
 * actually on top, which is the thing the rule exists to guarantee.
 */

const CARD = {
  id: 'dxb-1', path: '/homes/dxb-1', title: 'Marina apartment, full sea view',
  city: 'Dubai', country_code: 'AE', price: 2400000, currency: 'AED',
  price_per_sqft: null, is_negotiable: true, property_type: 'apartment',
  bedrooms: 2, bathrooms: 2, carpet_area_sqft: 950, rera_id: null, oc_cc_status: null,
  listed_on: '2026-10-01',
  checks: Array.from({ length: 7 }, (_, i) => ({
    key: `check_${i + 1}`, label: `Registry check ${i + 1}`,
    filed: i < 7, passed: i < 7, source: 'Land registry', reference: null, verified_on: '2026-10-10',
  })),
  checks_filed: 7, checks_passed: 7, checks_total: 7,
  all_in: {
    list_price: 2400000, total: 2653000, currency: 'AED', listing_currency: 'AED',
    currency_mismatch: false, tds_withheld: 0, state_code: null,
    construction_stage: 'ready',
    lines: [{ key: 'stamp_duty', label: 'Stamp duty', amount: 96000 }],
    provenance: ['Off published reference rates.'],
  },
};

const MARKET = {
  city: 'Dubai', country_code: 'AE', slug: 'dubai', homes: 1, with_evidence: 1, with_result: 1,
  fully_verified: 1, checks_possible: 7, checks_filed: 7, checks_passed: 7,
  latest_verified_on: '2026-10-10',
  price_range: [{ currency: 'AED', min: 2400000, max: 2400000 }],
  listings: [CARD],
};

async function stubFeeds(page: import('@playwright/test').Page) {
  const json = (route: Route, body: unknown) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await page.route('**/api/v1/markets/catalogue', (r: Route) => json(r, {
    snapshot_at: '2026-10-31T10:00:00+00:00', demo: false, note: 'Ledger read.',
    totals: { active_listings: 1, cities: 1 }, markets: [MARKET],
  }));
  await page.route('**/api/v1/markets/map', (r: Route) => json(r, {
    snapshot_at: '2026-10-31T10:00:00+00:00', demo: false,
    tiles_url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '\u00a9 Esri', note: 'Markers show markets.',
    totals: {}, markets: [{ city: 'Dubai', lat: 25.2048, lng: 55.2708, homes: 1, checks_passed: 7, checks_possible: 7, price_range: [] }],
    unplaced: [],
  }));
  await page.route('**/api/v1/fx/latest', (r: Route) => json(r, {
    base: 'USD', usd_per_unit: { INR: 0.012, AED: 0.2722, USD: 1 }, source: 'live',
    as_of: '2026-10-31T00:00:00+00:00', note: 'Live feed.',
  }));
}

/** A positioned element with a numeric z-index is what traps every z-index inside it. */
async function stackingContext(page: import('@playwright/test').Page, selector: string) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const cs = getComputedStyle(el);
    return { position: cs.position, zIndex: cs.zIndex, isolate: cs.isolation };
  }, selector);
}

function contained(ctx: { position: string; zIndex: string; isolate: string } | null) {
  if (!ctx) return 'the element is not on the page';
  if (ctx.position === 'static') return 'position:static cannot hold a stacking context';
  const numeric = /^\d+$/.test(ctx.zIndex) || Number(ctx.zIndex) < 0;
  if (!numeric && ctx.isolate !== 'isolate') return `z-index:${ctx.zIndex} leaves the map in the page's own layering`;
  return 'contained';
}

test.describe('the map cannot escape its own layer @1280px', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('the public homepage map creates a stacking context', async ({ page }) => {
    await stubFeeds(page);
    await page.goto('/');
    await expect(page.locator('#grid .card')).toHaveCount(1);
    expect(contained(await stackingContext(page, '#map'))).toBe('contained');
  });

  test('the labs results map and the world map both create one', async ({ page }) => {
    await page.goto('/labs.html#/search?mode=buy', { waitUntil: 'networkidle' });
    expect(contained(await stackingContext(page, '#map'))).toBe('contained');
    await page.goto('/labs.html#/map', { waitUntil: 'networkidle' });
    // The world map is the labs build's own copy of the same bug: the panel over it is
    // z-index 500 and the pins are 600, so without containment the panel loses to the map.
    // `#wmap` is static markup from pageMap(), not something Leaflet draws, so requiring it
    // is safe - and requiring it is the point, or a rename would silently empty this gate.
    await expect(page.locator('#wmap')).toHaveCount(1);
    expect(contained(await stackingContext(page, '#wmap'))).toBe('contained');
  });

  test('with a home open, the modal is what the browser actually paints on top', async ({ page }) => {
    await stubFeeds(page);
    await page.goto('/');
    await expect(page.locator('#grid .card')).toHaveCount(1);

    const zoom = page.locator('.leaflet-control-zoom-in');
    if (!(await zoom.count())) {
      // Leaflet comes from a CDN. The containment rule above is the part that can be
      // gated offline; this one only runs when the library really rendered.
      test.skip(true, 'leaflet did not load - the control layering cannot be measured');
      return;
    }
    await page.locator('#grid .card').click();
    await expect(page.locator('#ov.on')).toBeVisible();

    // elementFromPoint answers in viewport coordinates. The map sits below the fold, so
    // measure only once its control is actually on screen - a box above the viewport is
    // not a layering result, it is the browser honestly saying "nothing there".
    await zoom.scrollIntoViewIfNeeded();
    const box = await zoom.boundingBox();
    expect(box).not.toBeNull();
    const at: number[] = [box!.x + box!.width / 2, box!.y + box!.height / 2];
    const top = await page.evaluate((c: number[]) => {
      const el = document.elementFromPoint(c[0] as number, c[1] as number);
      if (!el) return 'nothing';
      return el.closest('#ov') ? 'modal' : `${el.tagName.toLowerCase()}.${(el.className || '').toString().trim().split(/\s+/)[0]}`;
    }, at);
    // Injecting the old markup back (deleting the z-index from #map in the built file) makes
    // this same assertion answer the map's own attribution span - the reported bug, measured
    // rather than read. The name of the escaping element depends on which part of Leaflet is
    // under the point, so the assertion is only ever about who is on top: the dialog or not.
    expect(top).toBe('modal');
  });
});
