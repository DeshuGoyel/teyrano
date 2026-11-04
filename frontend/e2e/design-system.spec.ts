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
 * The app is fully sample-data and makes no backend calls, so nothing is intercepted.
 * Screenshots are written to test-results/ (git-ignored) as review evidence at 1280 + 375.
 */

const SHOWCASE = '/browse.html#/dev/ui';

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
