import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
for (const width of [1280, 360]) {
  test(`consented browse is keyboard-accessible and contained at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('**/api/listings?**', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({
      items: [], page: 1, total: 0, empty_reason: 'no_authorized_listings',
    }) }));
    await page.goto('/browse.html');
    await expect(page.getByText('Abhi koi authorized listing nahi hai.')).toBeVisible();
    await page.getByLabel('Country', { exact: true }).focus();
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('City', { exact: true })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Search homes' })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
