import { expect, test } from '@playwright/test';

const SAMPLE_IMAGE_ALT = 'AI-generated sample architecture illustration; not a photograph of this listed home';

for (const viewport of [{ width: 1280, height: 800 }, { width: 360, height: 800 }]) {
  test(`sample card imagery is labelled and interactive at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/browse.html?preview=sample#/');
    const card = page.getByRole('article').filter({
      has: page.getByRole('link', { name: 'Marina-view apartment', exact: true }),
    });
    await card.scrollIntoViewIfNeeded();
    await expect(card.getByText('SAMPLE · ILLUSTRATION', { exact: true })).toBeVisible();
    const image = card.getByRole('img', { name: SAMPLE_IMAGE_ALT, exact: true }).first();
    await expect(image).toHaveAttribute('src', '/sample-imagery/sample-home-city.webp');
    await expect.poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const imagePositions = await card.getByRole('img', { name: SAMPLE_IMAGE_ALT, exact: true })
      .evaluateAll((images) => images.map((element) => element.getBoundingClientRect().x));
    expect(imagePositions).toHaveLength(3);
    const [firstX = 0, secondX = 0, thirdX = 0] = imagePositions;
    expect(secondX).toBeGreaterThan(firstX);
    expect(thirdX).toBeGreaterThan(secondX);
    await card.getByRole('button', { name: 'Next illustration', exact: true }).click();
    await expect(card.locator('.slides')).toHaveAttribute('style', /translateX\(-100%\)/);
    await card.getByRole('button', { name: 'Previous illustration', exact: true }).click();
    await expect(card.locator('.slides')).toHaveAttribute('style', /translateX\(0%\)/);
  });
}

test('the default active catalogue never requests sample artwork', async ({ page }) => {
  const artworkRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/sample-imagery/')) artworkRequests.push(request.url());
  });
  await page.route('**/api/v1/markets/catalogue/search**', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({
      snapshot_at: '2026-01-15T00:00:00Z', demo: false, note: 'Test catalogue snapshot.',
      total: 0, page: 1, page_size: 12, has_more: false, results: [],
    }),
  }));
  await page.goto('/browse.html#/');
  await expect(page.getByText('No active homes match these filters yet.', { exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: SAMPLE_IMAGE_ALT, exact: true })).toHaveCount(0);
  expect(artworkRequests).toEqual([]);
});
