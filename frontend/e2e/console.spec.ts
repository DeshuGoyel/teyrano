import { expect, Route, test } from '@playwright/test';

// The public homepage reads three anonymous ledger feeds. For the boot smoke test the
// catalogue is stubbed so a card is guaranteed to appear; the map and FX feeds are
// answered with the smallest shape the page accepts so a failed fetch cannot mask a real
// one. The full data behaviour lives in e2e/public-catalogue.spec.ts.
const CARD = {
  id: 'home-dxb-1', path: '/homes/home-dxb-1', title: 'Marina apartment with a balcony',
  city: 'Dubai', country_code: 'AE', price: 2400000, currency: 'AED', price_per_sqft: 2526,
  is_negotiable: false, property_type: 'apartment', bedrooms: 2, bathrooms: 2,
  carpet_area_sqft: 950, rera_id: null, oc_cc_status: null, listed_on: '2026-10-01',
  checks: [], checks_filed: 0, checks_passed: 0, checks_total: 7,
  all_in: { list_price: 2400000, total: 2654500, currency: 'AED', listing_currency: 'AED',
    currency_mismatch: false, tds_withheld: 0, state_code: null, construction_stage: null,
    lines: [{ key: 'stamp_duty', label: 'Stamp duty', amount: 96000 }], provenance: [] },
};
const MARKET = {
  city: 'Dubai', country_code: 'AE', slug: 'dubai', homes: 1, with_evidence: 0, with_result: 0,
  fully_verified: 0, checks_possible: 7, checks_filed: 0, checks_passed: 0,
  latest_verified_on: null, price_range: [{ currency: 'AED', min: 2400000, max: 2400000 }],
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
    tiles_url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: '\u00a9 OpenStreetMap',
    note: 'Markers show markets, never a home.', totals: { active_listings: 1, cities: 1 },
    markets: [{ city: 'Dubai', country_code: 'AE', slug: 'dubai', lat: 25.2048, lng: 55.2708,
      homes: 1, with_evidence: 0, with_result: 0, fully_verified: 0, checks_possible: 7,
      checks_filed: 0, checks_passed: 0, price_range: [{ currency: 'AED', min: 2400000, max: 2400000 }] }],
    unplaced: [],
  }));
  await page.route('**/api/v1/fx/latest', (r: Route) => json(r, {
    base: 'USD', usd_per_unit: { INR: 0.012, AED: 0.2722, USD: 1 }, source: 'static',
    as_of: '2026-10-31T00:00:00+00:00', note: 'Reference table.',
  }));
}

/**
 * Browser journeys over the two things a static page cannot prove:
 *
 * 1. An unauthenticated visitor sees a real sign-in gate — no seeded identity, no
 *    phantom session, no demo banner unless the mock layer is genuinely on.
 * 2. A failed sign-in surfaces the error and leaves the visitor signed out. This is
 *    the anti-fabrication rule at the one place it matters most: "signed in" must
 *    never be a client-side guess.
 *
 * The API is aborted rather than mocked, so the assertion is about behaviour when
 * the backend is unreachable — exactly the case that used to be papered over.
 */
test.describe('console sign-in gate', () => {
  test('an unauthenticated visitor gets a real sign-in form', async ({ page }) => {
    await page.goto('/app.html');

    await expect(page.getByRole('heading', { name: 'Sign in', level: 2 })).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeEnabled();

    // The fixture-session warning is only honest while the mock layer is on; the
    // default build has it off, so the banner must not be there.
    await expect(page.getByText('Demo mode:')).toHaveCount(0);
  });

  test('a failed sign-in shows the error and never opens the console', async ({ page }) => {
    await page.route('**/api/v1/**', (route) => route.abort());
    await page.goto('/app.html');

    await page.getByLabel('Email').fill('buyer@example.com');
    await page.getByLabel('Password').fill('CorrectHorse1!');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByText(/Failed to fetch|Request failed|Sign-in failed/i)).toBeVisible();

    // Still on the gate: no workspace navigation, no token.
    await expect(page.getByRole('heading', { name: 'Sign in', level: 2 })).toBeVisible();
    await expect(page.getByRole('navigation')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('teyrano_token'))).toBeNull();
  });
});

test.describe('public site', () => {
  test('renders the product promise rather than placeholder copy', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/Teyrano/);
    const body = page.locator('body');
    await expect(body).toContainText('Teyrano');
    await expect(body).not.toContainText('Lorem ipsum');
  });

  /**
   * The public page is one inline classic script that fills #grid, #map and the cost
   * panel from the ledger feeds. A single SyntaxError in it — an unescaped apostrophe in
   * one string did exactly this on an earlier build — leaves an empty grid and every
   * text-only check still passes because the static sections carry the copy. So prove the
   * script ran: with the catalogue stubbed, a card must actually render into #grid, the
   * all-in figure must reach the DOM, and no uncaught error may fire anywhere in the load.
   */
  test('the inline script runs and renders the ledger catalogue without throwing', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await stubFeeds(page);
    await page.goto('/');

    // #grid .card can only exist if the script parsed, fetched and rendered: the static
    // HTML ships an empty grid, so a SyntaxError would leave it empty and fail here.
    await expect(page.locator('#grid .card').first()).toBeVisible();
    await expect(page.locator('#gTitle')).toContainText('Homes in Dubai');
    // The all-in figure is a server value the script moves into the card, not copy.
    await expect(page.locator('#grid .card .allin').first()).toContainText('AED');

    expect(errors).toEqual([]);
  });

  test('the primary destinations are available through a keyboard-operable mobile menu', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await stubFeeds(page);
    await page.goto('/');

    const navigation = page.getByRole('navigation', { name: 'Primary' });
    const menu = page.locator('#mobileNavToggle');
    await expect(navigation).toBeHidden();
    await expect(menu).toBeVisible();
    await menu.focus();
    await page.keyboard.press('Enter');
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(navigation).toBeVisible();
    for (const name of ['Buy', 'Map', 'How we verify', 'Costs', 'For agents']) {
      await expect(navigation.getByRole('link', { name, exact: true })).toBeVisible();
    }

    await page.keyboard.press('Escape');
    await expect(navigation).toBeHidden();
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
  });

  test('a mobile menu link closes after activation while desktop navigation stays visible', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await stubFeeds(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Buy', exact: true }).click();
    await expect(page).toHaveURL(/#homes$/);
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeHidden();

    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeHidden();
  });
});
