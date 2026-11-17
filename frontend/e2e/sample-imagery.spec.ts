import { expect, test } from '@playwright/test';
for (const suffix of ['', '?preview=sample', '?preview=sample#/dev/ui']) {
  test(`browse never mounts sample listings or artwork with suffix ${suffix || '(none)'}`, async ({ page }) => {
    const samples: string[] = [];
    page.on('request', (request) => { if (request.url().includes('/sample-imagery/')) samples.push(request.url()); });
    await page.route('**/api/listings?**', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({
      items: [], page: 1, total: 0, empty_reason: 'no_authorized_listings',
    }) }));
    await page.goto(`/browse.html${suffix}`);
    if (suffix.includes('dev/ui')) await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    else await expect(page.getByText('Abhi koi authorized listing nahi hai.')).toBeVisible();
    await expect(page.locator('.card .sampl, .live-card, img[src*="sample-imagery"]')).toHaveCount(0);
    expect(samples).toEqual([]);
  });
}
