import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * The D2 buyer-journey gate (docs/PAGES_BUYER.md, UI Pack A-4.2): the promise the whole
 * preview is built on, checked in a real browser at 1280px and 375px:
 *   - AC3  the lens is load-bearing: switching passport flips the EligibilityChip and the
 *     "only homes I can buy" switch filters the grid - live, without a reload;
 *   - AC1  the same all-in figure never disagrees: the card's ALL-IN and the detail page's
 *     PriceBox total come from one allInCost() and must render identically;
 *   - AC4  no icon-only control ships unnamed, axe reports 0 serious/critical, and 375px
 *     has no horizontal scroll with the mobile tab bar visible (<=860 rule).
 *
 * Sample data only - the app never calls the backend, so nothing is intercepted.
 */

const HOME = '/browse.html#/';

// "Mumbai" also names a calculator market button and a city tile, so scope to the
// grid's city tab strip (role=group, aria-label="Cities") to stay under strict mode.
const cityTab = (page: import('@playwright/test').Page, name: string) =>
  page.getByRole('group', { name: 'Cities' }).getByRole('button', { name });

async function seriousViolations(page: import('@playwright/test').Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => ({ id: v.id, impact: v.impact, count: v.nodes.length }));
}

async function openHome(page: import('@playwright/test').Page) {
  // Each worker starts at the documented defaults (IN lens, INR prices) so the two
  // money surfaces under test are provably rendered through the same conversion path.
  await page.goto(HOME);
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await expect(page.locator('.card').first()).toBeVisible();
}

test.describe('buyer journey @1280px (AC1, AC3)', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('passport lens flips eligibility and the grid, without a reload', async ({ page }) => {
    await openHome(page);
    // Dubai homes are freehold (open to every passport), so they cannot demo the flip.
    // Indian homes are the honest switch: an Indian passport is allowed, others are not.
    await cityTab(page, 'Mumbai').click();
    const chip = page.locator('.card').first().getByRole('button', { name: /buy here|Buy with conditions|Cannot buy here/ });
    await expect(chip).toBeVisible();
    const firstVerdict = await chip.textContent();

    // Switch the lens passport to British through the header select (one switch, whole
    // page re-renders - there is no navigation between these two states). The hero
    // search has its own "Your passport" field, so scope to the header lens.
    await page.locator('.bheader').getByLabel('Your passport').selectOption('GB');
    await expect(chip).toBeVisible();
    expect(await chip.textContent()).not.toEqual(firstVerdict);

    // With the British lens on Mumbai, "only homes I can buy" hides them all (AC3).
    const cardsBefore = await page.locator('.card').count();
    expect(cardsBefore).toBeGreaterThan(0);
    await page.getByText('Only homes I can buy').click();
    await expect(async () => {
      expect(await page.locator('.card').count()).toBeLessThan(cardsBefore);
    }).toPass();

    await page.screenshot({ path: 'test-results/home-1280.png', fullPage: true });
    expect(await seriousViolations(page)).toEqual([]);
  });

  test('card ALL-IN equals the detail page total (one cost model)', async ({ page }) => {
    await openHome(page);
    // INR (the default lens) formats identically short or long, so the two surfaces
    // render the same string only if they read the same allInCost() total. The
    // default grid is Dubai (AED), so take the Mumbai tab, whose homes are INR.
    await cityTab(page, 'Mumbai').click();
    const card = page.locator('.card').first();
    const allIn = (await card.locator('.allin b').textContent())!.trim();
    const title = (await card.locator('.r1 span').first().textContent())!.trim();

    // The whole card is the open affordance; click its title (not a stopPropagation
    // child button) so the click routes to /home/:id.
    await card.locator('.r1').click();
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
    await expect(page.locator('.box .big')).toHaveText(allIn);
  });

  test('every icon-only control carries an accessible name', async ({ page }) => {
    await openHome(page);
    const unnamed = await page.evaluate(() =>
      Array.from(document.querySelectorAll('button'))
        .filter((b) => !b.textContent!.trim() && !b.getAttribute('aria-label') && !b.getAttribute('title'))
        .map((b) => b.className),
    );
    expect(unnamed).toEqual([]);
  });
});

test.describe('buyer journey @375px (AC3, AC4)', () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test('no horizontal scroll, mobile tab bar visible, axe clean', async ({ page }) => {
    await openHome(page);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    // <=860px the tab bar is the navigation (buyer.css controls its visibility).
    await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible();

    // And it actually navigates: Costs is one tap away.
    await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: /Costs/ }).click();
    await expect(page.getByRole('heading', { name: 'What it really costs' })).toBeVisible();

    await page.goto(HOME);
    await page.screenshot({ path: 'test-results/home-375.png', fullPage: true });
    expect(await seriousViolations(page)).toEqual([]);
  });
});
