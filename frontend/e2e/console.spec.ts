import { expect, test } from '@playwright/test';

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
   * The public page is one inline classic script. A single SyntaxError in it — an
   * unescaped apostrophe in one string did exactly this — leaves the preview banner
   * over an empty #root, and the text check above still passes because the banner
   * contains "Teyrano". So prove the script ran: each main route must render what
   * only the script can render, with no uncaught error anywhere in the journey.
   */
  test('the app actually boots and every main route renders without throwing', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto('/');
    await expect(page.locator('#root .card').first()).toBeVisible();
    // The banner alone would satisfy toContainText('Teyrano'); #root content cannot.
    expect(await page.locator('#root').innerHTML()).toContain('card');

    const go = (hash: string) => page.evaluate((h) => { location.hash = h; }, hash);

    await go('#/search?mode=buy');
    await expect(page.locator('#grid .card').first()).toBeVisible();

    await go('#/home/1');
    await expect(page.getByRole('heading', { level: 1, name: /3BHK/ })).toBeVisible();

    await go('#/map');
    // Rows, not tiles: the price list must render whether or not the map CDN answers.
    await expect(page.locator('#plist .prow').first()).toBeVisible();

    expect(errors).toEqual([]);
  });
});
