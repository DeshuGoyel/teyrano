import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * The D1 design-system gate, in a real browser (docs/DESIGN_BUYER.md + the UI Pack §4.1).
 *
 * /dev/ui is the one page that mounts every shared buyer component in every state, so it
 * is where two claims can actually be proven rather than asserted in prose:
 *   - the design system renders (AC1): each signature section is on screen, and the
 *     honesty-critical marks — the ALL-IN figure, a passport EligibilityChip, the LensBar
 *     "Viewing as" lens — are real DOM, not copy. A component that throws on render would
 *     drop its section heading and fail here, which is what makes this a gate.
 *   - it is usable (AC3/AC4): axe reports 0 serious/critical issues and there is no
 *     horizontal scroll at 375px.
 *
 * The component showcase is preserved in explicit sample-preview mode.
 * Screenshots are written to test-results/ (git-ignored) as review evidence at 1280 + 375.
 */

const SHOWCASE = '/browse.html?preview=sample#/dev/ui';

// Every component section /dev/ui is meant to mount. If one stops rendering, the
// corresponding heading disappears and the desktop journey fails — the mutation-proven
// part of AC1. Grouped by the row titles in src/browse/DevUi.tsx.
const SECTIONS = [
  'Badges',
  'ProofBar + VerifiedRing',
  'EligibilityChip',
  'CheckRow',
  'Photo + Skeleton + EmptyState',
  'AllInPrice + PriceBox',
  'Search pill + CategoryRow',
  'ListingCard',
  'Gallery',
  'Calculator',
  'MapPanel',
  'Home sections',
];

async function openShowcase(page: import('@playwright/test').Page) {
  await page.goto(SHOWCASE);
  await expect(page.getByRole('heading', { name: 'Component showcase' })).toBeVisible();
}

// Returns only the serious/critical violations — the pack tolerates "moderate/minor" but
// draws the line at issues that block a user. Kept explicit so the failure message names
// the offending rule instead of dumping the whole report.
async function seriousViolations(page: import('@playwright/test').Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => ({ id: v.id, impact: v.impact, count: v.nodes.length }));
}

test.describe('buyer design system @1280px (AC1, AC4)', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('mounts every signature component and clears axe', async ({ page }) => {
    await openShowcase(page);

    for (const title of SECTIONS) {
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
    }

    // The three marks that make the layout Teyrano's, not a generic Zillow clone.
    await expect(page.getByText(/Viewing as/).first()).toBeVisible();
    await expect(page.getByText('ALL-IN').first()).toBeVisible();
    // The eligibility chip is a disclosure button named by its visible verdict text.
    await expect(page.getByRole('button', { name: /buy here|Buy with conditions/ }).first()).toBeVisible();

    await page.screenshot({ path: 'test-results/dev-ui-1280.png', fullPage: true });
    expect(await seriousViolations(page)).toEqual([]);
  });
});

test.describe('buyer design system @375px (AC3, AC4)', () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test('has no horizontal scroll and clears axe', async ({ page }) => {
    await openShowcase(page);

    // AC3: nothing may force a sideways scroll at the smallest target width.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    // The mobile tab bar is the ≤860px navigation and must be reachable here.
    await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();

    await page.screenshot({ path: 'test-results/dev-ui-375.png', fullPage: true });
    expect(await seriousViolations(page)).toEqual([]);
  });
});

/**
 * The public homepage (`index.html`) is now the same v3 design as the buyer app, so it is
 * held to the same two mechanical proofs the showcase is: the token sheet is actually
 * applied (white page, Plus Jakarta Sans, weight-800 display heading with tightened
 * tracking) and the retired v2 look is gone (no serif in the heading stack). It reads the
 * ledger, so a boot with no backend shows the honest unreachable state — the tokens and
 * type scale are pure CSS and independent of the data, which is exactly why they can be
 * asserted on the static document. Contrast on the rendered cards is covered in
 * e2e/public-catalogue.spec.ts.
 */
test.describe('public page v3 tokens + type scale @1280px', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('applies the v3 sheet: white page, Jakarta only, weight-800 display heading', async ({ page }) => {
    await page.goto('/');

    const body = page.locator('body');
    await expect(body).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    const fontFamily = await body.evaluate((el) => getComputedStyle(el).fontFamily);
    expect(fontFamily).toContain('Plus Jakarta Sans');

    // The hero h1 is the display scale: weight 800, negative tracking, serif retired out.
    const h1 = page.locator('h1').first();
    await expect(h1).toHaveCSS('font-weight', '800');
    const h1Style = await h1.evaluate((el) => {
      const s = getComputedStyle(el);
      return { family: s.fontFamily, tracking: s.letterSpacing, size: parseFloat(s.fontSize) };
    });
    expect(h1Style.family).not.toMatch(/Instrument Serif|Georgia/i);
    expect(h1Style.tracking).toMatch(/-/); // a negative letter-spacing at display size
    expect(h1Style.size).toBeGreaterThanOrEqual(38);

    // The single brand green fills the primary button — no second accent hue.
    await expect(page.locator('.btn.p').first()).toHaveCSS('background-color', 'rgb(14, 122, 85)');

    expect(await seriousViolations(page)).toEqual([]);
  });
});

test.describe('public page v3 tokens @360px', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('keeps Jakarta, no serif and no horizontal scroll', async ({ page }) => {
    await page.goto('/');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    const h1Family = await page.locator('h1').first().evaluate((el) => getComputedStyle(el).fontFamily);
    expect(h1Family).toContain('Plus Jakarta Sans');
    expect(h1Family).not.toMatch(/Instrument Serif|Georgia/i);
  });
});
