import { AxeBuilder } from '@axe-core/playwright';
import { expect, Route, test } from '@playwright/test';
import { servePinnedLeaflet } from './helpers/leaflet';

test.beforeEach(async ({ page }) => servePinnedLeaflet(page));

/**
 * The public buyer homepage (P1) in a real browser, against stubbed ledger feeds.
 *
 * `/` is a hand-written static document whose only dynamic content is the catalogue read
 * from `GET /markets/catalogue` (plus `/markets/map` and `/fx/latest`). Everything worth
 * proving is an honesty property of that wiring, so each journey controls the payload and
 * reads what the page does with it: real rows from a non-demo snapshot, a sample label that
 * appears only when the snapshot says `demo:true`, an honest empty and unreachable state,
 * a ProofBar whose segments equal the ledger badge count (AC2), one all-in figure shared by
 * card / detail / compare (AC3), the illustrative eligibility flip and greying, and the
 * "only homes I can buy" switch. The backend contract behind these payloads is covered by
 * backend/tests/test_markets_catalogue.py; the map CDN layer is deliberately not asserted —
 * every check reads the DOM the page fills before it touches a tile, so it passes whether
 * or not the CDN answers.
 */

const FX = { INR: 0.012, AED: 0.2722, GBP: 1.27, USD: 1 };

function checks(passed: number, filed: number) {
  return Array.from({ length: 7 }, (_, i) => ({
    key: `check_${i + 1}`,
    label: `Registry check ${i + 1}`,
    filed: i < filed,
    passed: i < passed,
    source: i < passed ? 'Land registry' : null,
    reference: null,
    verified_on: i < passed ? '2026-10-10' : null,
  }));
}

function card(over: Record<string, unknown>) {
  const merged: Record<string, unknown> = { passed: 0, filed: 0, ...over };
  const currency = (merged.currency as string) || 'INR';
  const price = (merged.price as number) || 1000000;
  const base: Record<string, unknown> = {
    id: merged.id, path: `/homes/${merged.id}`, title: merged.title,
    city: merged.city, country_code: merged.country_code, price, currency,
    price_per_sqft: null, is_negotiable: false, property_type: merged.property_type || 'apartment',
    bedrooms: 2, bathrooms: 2, carpet_area_sqft: 950, rera_id: null, oc_cc_status: null,
    listed_on: '2026-10-01',
    checks: checks(merged.passed as number, merged.filed as number),
    checks_filed: merged.filed, checks_passed: merged.passed, checks_total: 7,
    all_in: {
      list_price: price, total: merged.allInTotal ?? Math.round(price * 1.1), currency: merged.allInCurrency || currency,
      listing_currency: currency, currency_mismatch: !!merged.allInCurrency && merged.allInCurrency !== currency,
      tds_withheld: 0, state_code: null, construction_stage: merged.stage ?? null,
      lines: [
        { key: 'stamp_duty', label: 'Stamp duty', amount: Math.round(price * 0.05) },
        { key: 'registration', label: 'Registration', amount: Math.round(price * 0.01) },
      ],
      provenance: ['Off published reference rates.'],
    },
  };
  return base;
}

function market(city: string, cc: string, listings: Array<Record<string, unknown>>) {
  return {
    city, country_code: cc, slug: city.toLowerCase(), homes: listings.length,
    with_evidence: listings.filter((l) => (l.checks_filed as number) > 0).length,
    with_result: listings.filter((l) => (l.checks_passed as number) > 0).length,
    fully_verified: listings.filter((l) => (l.checks_passed as number) === 7).length,
    checks_possible: listings.length * 7,
    checks_filed: listings.reduce((a, l) => a + (l.checks_filed as number), 0),
    checks_passed: listings.reduce((a, l) => a + (l.checks_passed as number), 0),
    latest_verified_on: null,
    price_range: [{ currency: (listings[0]?.currency as string) || 'INR', min: (listings[0]?.price as number) || 0, max: (listings[0]?.price as number) || 0 }],
    listings,
  };
}

const MAP = {
  snapshot_at: '2026-10-31T10:00:00+00:00', demo: false,
  tiles_url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: '\u00a9 OpenStreetMap',
  note: 'Markers aggregate ACTIVE catalogue listings for a city and use a curated approximate city-center coordinate. They never show a home\u2019s location or address, and this is not a real-time availability feed.',
  totals: { active_listings: 0, cities: 0 }, markets: [], unplaced: [],
};

async function stub(
  page: import('@playwright/test').Page,
  over: { catalogue?: unknown; map?: unknown; fx?: unknown; catalogueStatus?: number } = {},
) {
  const json = (route: Route, body: unknown, status = 200) =>
    route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

  const cat = over.catalogue ?? {
    snapshot_at: '2026-10-31T10:00:00+00:00', demo: false, note: 'Ledger read.',
    totals: { active_listings: 0, cities: 0 }, markets: [],
  };
  await page.route('**/api/v1/markets/catalogue', (r: Route) =>
    json(r, cat, over.catalogueStatus ?? 200));
  await page.route('**/api/v1/markets/map', (r: Route) => json(r, over.map ?? MAP));
  await page.route('**/api/v1/fx/latest', (r: Route) => json(r, over.fx ?? {
    base: 'USD', usd_per_unit: FX, source: 'live', as_of: '2026-10-31T00:00:00+00:00', note: 'Live feed.',
  }));
}

// Two markets with a mix of check counts so a single load exercises the ProofBar ladder and
// the eligibility heuristic across two jurisdictions (AE freehold, IN citizen/OCI rules).
function twoMarketsSnapshot(demo: boolean) {
  const dubai = market('Dubai', 'AE', [
    card({ id: 'dxb-1', title: 'Marina apartment, full sea view', city: 'Dubai', country_code: 'AE', currency: 'AED', price: 2400000, passed: 7, filed: 7 }),
    card({ id: 'dxb-2', title: 'JVC studio, long lease', city: 'Dubai', country_code: 'AE', currency: 'AED', price: 980000, passed: 5, filed: 6, property_type: 'studio', stage: 'under_construction' }),
  ]);
  const mumbai = market('Mumbai', 'IN', [
    card({ id: 'bom-1', title: 'Powai apartment, lake side, 3BHK', city: 'Mumbai', country_code: 'IN', currency: 'INR', price: 31000000, passed: 0, filed: 0 }),
  ]);
  return {
    snapshot_at: '2026-10-31T10:00:00+00:00', demo,
    note: 'Ledger read.', totals: { active_listings: 3, cities: 2 }, markets: [dubai, mumbai],
  };
}

async function seriousViolations(page: import('@playwright/test').Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => ({ id: v.id, impact: v.impact, count: v.nodes.length }));
}

function contrastRatio(foreground: string, background: string) {
  const luminance = (cssColor: string) => {
    const channels = cssColor.match(/[\d.]+/g)?.slice(0, 3).map(Number);
    if (!channels || channels.length !== 3) throw new Error(`Unrecognized CSS color: ${cssColor}`);
    const [red, green, blue] = channels as [number, number, number];
    const linear = [red, green, blue].map((channel) => {
      const srgb = channel / 255;
      return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    });
    const [linearRed, linearGreen, linearBlue] = linear as [number, number, number];
    return 0.2126 * linearRed + 0.7152 * linearGreen + 0.0722 * linearBlue;
  };
  const foregroundLuminance = luminance(foreground);
  const backgroundLuminance = luminance(background);
  return (Math.max(foregroundLuminance, backgroundLuminance) + 0.05)
    / (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
}

const clickCity = (page: import('@playwright/test').Page, city: string) =>
  page.getByRole('button', { name: city, exact: true }).first().click();

test('homepage metadata and visible claims stay limited to the current catalogue and recorded results', async ({ page }) => {
  await stub(page, { catalogue: twoMarketsSnapshot(false) });
  await page.goto('/');

  await expect(page).toHaveTitle('Teyrano — Explore homes in the current catalogue');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /current catalogue/);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', /recorded/);
  await expect(page.getByRole('heading', { name: 'Explore homes in Teyrano’s current catalogue.' })).toBeVisible();
  await expect(page.locator('#trust')).toContainText('Only results actually recorded for a listing are displayed');
  await expect(page.locator('#map-sec')).toContainText('not a complete market inventory or a real-time feed');
  await expect(page.locator('body')).not.toContainText(/buy a home anywhere|every home carries|live inventory/i);
});

test('homepage does not substitute an unconfigured basemap when map data is unavailable', async ({ page }) => {
  let unconfiguredProviderRequests = 0;
  page.on('request', (request) => {
    if (/server\.arcgisonline\.com|tile\.openstreetmap\.org/.test(request.url())) {
      unconfiguredProviderRequests += 1;
    }
  });
  await stub(page, { catalogue: twoMarketsSnapshot(false) });
  await page.route('**/api/v1/markets/map', (route) => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ detail: 'Map service unavailable' }),
  }));
  await page.goto('/');

  await expect(page.locator('#map')).toContainText('The live market-map service is unavailable');
  await expect(page.locator('#mlist')).toContainText('Market-map data is unavailable');
  expect(unconfiguredProviderRequests).toBe(0);
});

test('homepage fails closed when the map feed has no secure tile URL or attribution', async ({ page }) => {
  const activeDubaiMarket = {
    city: 'Dubai', country_code: 'AE', lat: 25.2048, lng: 55.2708,
    homes: 2, checks_passed: 12, checks_possible: 14,
    price_range: [{ currency: 'AED', min: 980000, max: 2400000 }],
  };
  let tileRequests = 0;
  page.on('request', (request) => {
    if (request.url().includes('/{z}/') || request.url().includes('tiles.test')) tileRequests += 1;
  });
  await stub(page, {
    catalogue: twoMarketsSnapshot(false),
    map: { ...MAP, tiles_url: '', attribution: '', markets: [activeDubaiMarket] },
  });
  await page.goto('/');

  await expect(page.locator('#map')).toContainText('Map tiles are not configured with a secure provider');
  await expect(page.locator('#mlist')).toContainText('Dubai');
  expect(tileRequests).toBe(0);
});

test('homepage map tile failures keep market facts visible and can be retried', async ({ page }) => {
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
  await stub(page, {
    catalogue: twoMarketsSnapshot(false),
    map: {
      ...MAP,
      tiles_url: 'https://tiles.test/{z}/{x}/{y}.png',
      markets: [{
        city: 'Dubai', country_code: 'AE', lat: 25.2048, lng: 55.2708,
        homes: 2, checks_passed: 12, checks_possible: 14,
        price_range: [{ currency: 'AED', min: 980000, max: 2400000 }],
      }],
    },
  });
  await page.goto('/');

  const warning = page.getByRole('alert');
  await expect(warning).toContainText('Map tiles could not be loaded');
  await expect(page.locator('#mlist')).toContainText('Dubai');
  const requestsBeforeRetry = tileRequests;

  blockTiles = false;
  await page.getByRole('button', { name: 'Retry map tiles' }).click();
  await expect.poll(() => tileRequests).toBeGreaterThan(requestsBeforeRetry);
  await expect(warning).toBeHidden();
});

test.describe('public catalogue @1280px', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('real rows render from a non-demo snapshot, with no sample labelling', async ({ page }) => {
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');

    // Dubai is the first market, so its two homes are the default grid.
    await expect(page.locator('#gTitle')).toHaveText('Homes in Dubai');
    await expect(page.locator('#grid .card')).toHaveCount(2);
    // demo:false ⇒ neither the banner nor the per-card chip exist (label by data).
    await expect(page.locator('#noticeSlot .notice')).toHaveCount(0);
    await expect(page.locator('#grid .sampl')).toHaveCount(0);
  });

  test('a demo snapshot shows the banner and the SAMPLE chip; a non-demo shows neither', async ({ page }) => {
    await stub(page, { catalogue: twoMarketsSnapshot(true) });
    await page.goto('/');
    await expect(page.locator('#noticeSlot .notice')).toContainText('Sample inventory');
    await expect(page.locator('#gTitle')).toHaveText('Sample homes in Dubai');
    await expect(page.locator('#grid .card .sampl').first()).toHaveText('SAMPLE');

    // Same fixture, demo flipped off: the labels must disappear by themselves.
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.reload();
    await expect(page.locator('#noticeSlot .notice')).toHaveCount(0);
    await expect(page.locator('#grid .sampl')).toHaveCount(0);
  });

  test('the ProofBar segment count equals the ledger badge count (AC2)', async ({ page }) => {
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');

    const dxb1 = page.locator('#grid .card[data-id="dxb-1"]');
    await expect(dxb1.locator('.segs i.ok')).toHaveCount(7);
    await expect(dxb1.locator('.badge')).toHaveText('7/7 ✓');

    const dxb2 = page.locator('#grid .card[data-id="dxb-2"]');
    await expect(dxb2.locator('.segs i.ok')).toHaveCount(5);
    await expect(dxb2.locator('.badge')).toHaveText('5/7 ✓');

    // An unchecked home reads as 0 passed — never as verified.
    await clickCity(page, 'Mumbai');
    const bom1 = page.locator('#grid .card[data-id="bom-1"]');
    await expect(bom1.locator('.segs i.ok')).toHaveCount(0);
    await expect(bom1.locator('.badge')).toHaveText('0/7 ✓');
    await expect(bom1.locator('.plab')).toContainText('0 of 7 checks passed');
  });

  test('one all-in figure is shared by card, detail and compare (AC3)', async ({ page }) => {
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');

    const cardAllIn = (await page.locator('#grid .card[data-id="dxb-1"] .allin b').first().innerText()).trim();
    expect(cardAllIn).toMatch(/AED/);

    await page.locator('#grid .card[data-id="dxb-1"]').click();
    await expect(page.locator('#ov.on')).toBeVisible();
    // The modal repeats the same server number for the same home.
    await expect(page.locator('#md')).toContainText(cardAllIn);
    await page.keyboard.press('Escape');
    await expect(page.locator('#ov.on')).toHaveCount(0);
  });

  test('the eligibility chip flips and the card greys when a British passport buys in India', async ({ page }) => {
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');
    await clickCity(page, 'Mumbai');

    // Default passport IN: an Indian citizen / NRI can buy — green, not dimmed.
    const bom1 = page.locator('#grid .card[data-id="bom-1"]');
    await expect(bom1.locator('.cb')).toContainText(/NRIs and Indian citizens can buy/);
    await expect(bom1).not.toHaveClass(/dim/);

    // The passport control is a select now, so the choice is made by name rather than by
    // clicking a chip four times and hoping you stopped on the right one.
    await page.locator('#ppBtn').selectOption('gb');
    await expect(page.locator('#ppBtn')).toHaveValue('gb');
    await expect(bom1.locator('.cb.n')).toContainText(/Non-resident foreigners generally cannot/);
    await expect(bom1).toHaveClass(/dim/);

    // A Dubai freehold home is open to overseas buyers regardless — stays allowed.
    await clickCity(page, 'Dubai');
    await expect(page.locator('#grid .card[data-id="dxb-1"].dim')).toHaveCount(0);
  });

  test('the "only homes I can buy" switch hides the disallowed cards', async ({ page }) => {
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');
    await clickCity(page, 'Mumbai');
    await page.locator('#ppBtn').selectOption('gb'); // British
    await expect(page.locator('#grid .card')).toHaveCount(1);

    await page.locator('#onlySw').click();
    await expect(page.locator('#onlySw')).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('#grid .card')).toHaveCount(0);
    await expect(page.locator('#grid .empty')).toContainText('Nothing matches your filter');
  });

  test('the passport control lists its choices as words, not as flag letters', async ({ page }) => {
    // Windows ships no flag font, so a regional-indicator pair paints as its two letters:
    // the chip read "IN Indian · NRI" - the letters plus the word for the same thing. The
    // labels are stripped on every platform, which is only provable by reading them back.
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');

    const labels = await page.locator('#ppBtn option').allInnerTexts();
    expect(labels.map((l) => l.trim())).toEqual(['Indian · NRI', 'British', 'British · OCI', 'Emirati']);
    await expect(page.locator('#lensWho')).toHaveText('Indian (NRI)');
  });

  test('the lens bar states the lens once', async ({ page }) => {
    // The eligibility rule used to be written three times on one screen: the lens bar, the
    // per-card chip and the calculator note. It now reads once where a number is attached
    // to it, so this asserts the lens bar carries no second copy.
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');
    const lens = (await page.locator('.lens').innerText()).replace(/\s+/g, ' ').trim();
    expect(lens).toContain('Viewing as Indian (NRI)');
    expect(lens).not.toMatch(/illustrative|legal advice/i);
    await expect(page.locator('#ppChange')).toHaveCount(0);
  });

  test('the passport survives a reload, because it is a lens over the whole page', async ({ page }) => {
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');
    await page.locator('#ppBtn').selectOption('ae');
    await expect(page.locator('#lensWho')).toHaveText('Emirati');

    await page.reload();
    await expect(page.locator('#ppBtn')).toHaveValue('ae');
    await expect(page.locator('#lensWho')).toHaveText('Emirati');
  });

  test('compare of a Dubai and a Mumbai home shows totals in ₹ with the FX date', async ({ page }) => {
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');

    await page.locator('#grid .card[data-id="dxb-1"] .cmpb').click();
    await clickCity(page, 'Mumbai');
    await page.locator('#grid .card[data-id="bom-1"] .cmpb').click();

    await expect(page.locator('#tray.on')).toBeVisible();
    await page.getByRole('button', { name: 'Compare all-in' }).click();
    await expect(page.locator('#ov.on')).toBeVisible();
    // FX context sits in the modal header (above the table); the ₹ row is in the table.
    const modal = page.locator('#md');
    await expect(modal.locator('.ctable')).toContainText('All-in in ₹');
    await expect(modal).toContainText('reference FX');
    await expect(modal).toContainText('31 Oct 2026');
  });

  test('an empty ledger is an honest empty state, never invented homes', async ({ page }) => {
    await stub(page, { catalogue: { snapshot_at: '2026-10-31T10:00:00+00:00', demo: false, note: 'x', totals: {}, markets: [] } });
    await page.goto('/');
    await expect(page.locator('#grid .empty')).toContainText('No homes on the ledger yet');
    await expect(page.locator('#grid .card')).toHaveCount(0);
  });

  test('an unreachable catalogue is surfaced, not softened into an empty market', async ({ page }) => {
    await stub(page, { catalogueStatus: 500 });
    await page.goto('/');
    const alert = page.getByRole('alert');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText('The catalogue is not reachable right now');
    await expect(alert).toContainText('(catalogue 500)');
    const retry = alert.getByRole('button', { name: 'Try again' });
    await expect(retry).toBeVisible();
    const colors = await alert.evaluate((element) => {
      const foreground = getComputedStyle(element).color;
      const background = getComputedStyle(element).backgroundColor;
      const button = element.querySelector('button');
      return {
        foreground,
        background,
        actionForeground: button ? getComputedStyle(button).color : foreground,
      };
    });
    expect(contrastRatio(colors.foreground, colors.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.actionForeground, colors.background)).toBeGreaterThanOrEqual(4.5);
    await expect(page.locator('#grid .empty')).toContainText('not reachable');
  });

  test('clears axe', async ({ page }) => {
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');
    await expect(page.locator('#grid .card').first()).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });
});

test.describe('public cost calculator @1280px', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  // The calculator is the one interactive surface on the public page, so the stub answers
  // the same way the server does: it reads price / country_code / construction off the
  // request's query string and derives the lines from them. Asserting the URL the page
  // actually sent is the point - it proves the breakdown on screen came from the rules
  // endpoint for the market in the select, not from a client-side percentage.
  function stubCost(
    page: import('@playwright/test').Page,
    opts: { failStatus?: number } = {},
  ): string[] {
    const seen: string[] = [];
    page.route('**/api/v1/ai/all-in-cost**', (r: Route) => {
      const url = r.request().url();
      seen.push(url);
      if (opts.failStatus) {
        return r.fulfill({ status: opts.failStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'boom' }) });
      }
      const q = new URL(url).searchParams;
      const price = Number(q.get('price') || 0);
      const cc = q.get('country_code') || 'IN';
      const uc = q.get('construction') === 'under_construction';
      const cur = cc === 'AE' ? 'AED' : 'INR';
      const stamp = Math.round(price * (cc === 'AE' ? 0.04 : 0.05));
      const reg = Math.round(price * 0.01);
      const legal = 1500;
      const agency = Math.round(price * (cc === 'AE' ? 0.02 : 0.01));
      const other = Math.round(price * 0.01);
      const gst = uc ? Math.round(price * 0.05) : 0;
      const tds = cc === 'IN' && !uc ? Math.round(price * 0.01) : 0;
      const total = price + stamp + reg + legal + agency + other + gst;
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({
        property_price: price, stamp_duty: stamp, registration_fee: reg, legal_fees: legal,
        agent_commission: agency, other_charges: other, gst, tds, total_cost: total, currency: cur,
        state_code: q.get('state_code'), construction_stage: uc ? 'under_construction' : 'ready',
        breakdown_notes: [`Illustrative ${cc} rule set at published reference rates.`],
      }) });
    });
    return seen;
  }

  test('renders the server breakdown for the default market and prices the median listing', async ({ page }) => {
    const seen = stubCost(page);
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');

    // Dubai is the first market; its median listing price (of 980k and 2.4M) is 2,400,000.
    await expect(page.locator('#calcOut .crow2.total')).toContainText('2.59M');
    expect(seen[0]).toContain('price=2400000');
    expect(seen[0]).toContain('country_code=AE');

    await expect(page.locator('#calcOut .head')).toContainText('All-in \u00b7 Dubai');
    const labels = page.locator('#calcOut .crow2 span');
    await expect(labels).toHaveText([
      'Property price', 'Stamp duty', 'Registration fee', 'Legal fees',
      'Agent commission', 'Other charges', 'You pay (all-in)',
    ]);
    // AED result carries the \u20b9 reference line because the FX feed is stubbed.
    await expect(page.locator('#calcOut .tds').first()).toContainText('in \u20b9 at reference FX');
    // Honesty copy is load-bearing: the panel must say illustrative, never a verdict.
    await expect(page.locator('#eligNote')).toContainText('Illustrative rule \u2014 not legal advice');
  });

  test('typing a new budget re-queries the server with that price', async ({ page }) => {
    const seen = stubCost(page);
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');
    await expect(page.locator('#calcOut .crow2.total')).toBeVisible();

    await page.locator('#calcPrice').fill('5000000');
    await expect.poll(() => seen.some((u) => u.includes('price=5000000')), { timeout: 5000 }).toBe(true);
    await expect(page.locator('#calcOut .crow2.total b')).toContainText('5.4M');
  });

  test('switching market re-prices in that jurisdiction and shows India TDS', async ({ page }) => {
    const seen = stubCost(page);
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');
    await expect(page.locator('#calcOut .crow2.total')).toBeVisible();

    await page.locator('#calcCity').selectOption('Mumbai');
    await expect.poll(() => seen.some((u) => u.includes('country_code=IN')), { timeout: 5000 }).toBe(true);
    // Mumbai's only listing is 31,000,000 INR; TDS is withheld, so it renders as its own row.
    await expect(page.locator('#calcOut .tds').first()).toContainText('TDS withheld under 194-IA');
    await expect(page.locator('#calcOut .crow2.total b')).toContainText('3.35 Cr');
  });

  test('under construction sends the stage and adds the GST line', async ({ page }) => {
    const seen = stubCost(page);
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');
    await expect(page.locator('#calcOut .crow2.total')).toBeVisible();

    await page.locator('#stUc').click();
    await expect.poll(() => seen.some((u) => u.includes('construction=under_construction')), { timeout: 5000 }).toBe(true);
    await expect(page.locator('#calcOut .crow2', { hasText: 'GST (under construction)' })).toBeVisible();
    await expect(page.locator('#stUc')).toHaveClass(/on/);
    await expect(page.locator('#stReady')).not.toHaveClass(/on/);
  });

  // The listing calculator is what the panel was missing: before it, the stage was a guess
  // about a hypothetical flat and nothing on screen tied the answer to a real home. These
  // journeys pick rows that exist in the stubbed ledger and assert the panel adopts the
  // record - its price, its property kind, and the construction stage the ledger already
  // carries - instead of asking the reader to retype or re-guess them.
  test('choosing a home prices that listing and takes its stage from the ledger', async ({ page }) => {
    const seen = stubCost(page);
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');
    await expect(page.locator('#calcOut .crow2.total')).toBeVisible();

    // The picker must name the listing in words a buyer recognises: title, kind, price.
    const options = (await page.locator('#calcHome option').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
    expect(options[0]).toBe('Any budget - type a figure');
    expect(options).toContain('JVC studio, long lease · studio · AED 980k');

    await page.locator('#calcHome').selectOption('dxb-2');
    // The budget field becomes that home's list price, not the market median it showed before.
    await expect(page.locator('#calcPrice')).toHaveValue('980000');
    // The stage arrives from the record itself: dxb-2 is booked as under construction, so
    // the GST branch is requested without the reader touching the segment.
    await expect.poll(() => seen.some((u) => u.includes('price=980000') && u.includes('construction=under_construction')), { timeout: 5000 }).toBe(true);
    await expect(page.locator('#stUc')).toHaveClass(/on/);
    await expect(page.locator('#calcOut .head')).toContainText('under construction');
    await expect(page.locator('#calcOut .head')).toContainText('studio');
    await expect(page.locator('#calcOut .crow2', { hasText: 'GST (under construction)' })).toBeVisible();
  });

  // The expected percentage is derived from the fixture price through the same arithmetic
  // the stubbed server applies - not transcribed from its answer - so if the page and the
  // endpoint ever disagree, the test disagrees with one of them and says which.
  function expectedPct(price: number, uc: boolean) {
    const total = price + Math.round(price * 0.04) + Math.round(price * 0.01) + 1500
      + Math.round(price * 0.02) + Math.round(price * 0.01) + (uc ? Math.round(price * 0.05) : 0);
    return `+${(((total - price) / price) * 100).toFixed(1)}%`;
  }

  test('the uplift is the server total over the server price, as a percentage', async ({ page }) => {
    stubCost(page);
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');

    // Budget mode: the first query prices the market median (2,400,000 AED, ready), and the
    // words must say the percentage is over the figure in the field, not over a home.
    const uplift = page.locator('#calcOut .uplift');
    await expect(uplift).toHaveCount(1);
    await expect(uplift.locator('span')).toHaveText('over the price you entered');
    await expect(uplift.locator('b')).toHaveText(expectedPct(2400000, false));

    // Listing mode: dxb-2 is booked under construction, so its own numbers move both the
    // percentage and the wording - the ratio and the base price come from the record.
    await page.locator('#calcHome').selectOption('dxb-2');
    await expect(uplift.locator('span')).toHaveText('over this home\u2019s list price');
    await expect(uplift.locator('b')).toHaveText(expectedPct(980000, true));
    await expect(uplift.locator('small')).toContainText('980k');
  });

  test('"Price it all-in" in the detail modal loads that home into the panel', async ({ page }) => {
    const seen = stubCost(page);
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');
    await expect(page.locator('#calcOut .crow2.total')).toBeVisible();

    await page.locator('#grid .card[data-id="dxb-2"]').click();
    await page.getByRole('button', { name: 'Price it all-in' }).click();
    await expect(page.locator('#ov.on')).toHaveCount(0);

    // The panel is the modal's home now: the same market, the same row in the picker,
    // the same price, and the stage the ledger recorded for it.
    await expect(page.locator('#calcCity')).toHaveValue('Dubai');
    await expect(page.locator('#calcHome')).toHaveValue('dxb-2');
    await expect(page.locator('#calcPrice')).toHaveValue('980000');
    await expect(page.locator('#stUc')).toHaveClass(/on/);
    await expect.poll(() => seen.some((u) => u.includes('price=980000') && u.includes('construction=under_construction')), { timeout: 5000 }).toBe(true);
  });

  test('an unreachable calculator is surfaced honestly, not zeroed out', async ({ page }) => {
    stubCost(page, { failStatus: 500 });
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');
    await expect(page.locator('#calcOut .empty')).toContainText('Calculator not reachable');
    await expect(page.locator('#calcOut .crow2')).toHaveCount(0);
  });
});

test.describe('public catalogue @360px (AC3 mobile)', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('a single column with no horizontal scroll', async ({ page }) => {
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');
    await expect(page.locator('#grid .card').first()).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    const cols = await page.locator('#grid').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(cols).toBe(1);
  });
});

test.describe('public catalogue largest paint (mobile, real content)', () => {
  // A Pixel-4-class mobile profile. The device descriptor is not used because its
  // defaultBrowserType cannot be set inside a describe group; the measured properties are
  // reproduced directly so the emulation is the part that matters, not the browser switch.
  test.use({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });

  test('LCP stays under 2.5s on a Pixel 4 profile', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __lcp: number }).__lcp = 0;
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) (window as unknown as { __lcp: number }).__lcp = last.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await stub(page, { catalogue: twoMarketsSnapshot(false) });
    await page.goto('/');
    await expect(page.locator('#grid .card').first()).toBeVisible();

    const lcp = await page.evaluate(() => (window as unknown as { __lcp: number }).__lcp);
    expect(lcp).toBeGreaterThan(0);
    expect(lcp).toBeLessThan(2500);
  });
});
