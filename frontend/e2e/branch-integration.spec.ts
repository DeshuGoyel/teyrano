import { expect, test } from '@playwright/test';

test('signup requires explicit required choices and sends optional choices separately', async ({ page }) => {
  const submitted: unknown[] = [];
  await page.route('**/api/v1/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/register')) {
      submitted.push(route.request().postDataJSON());
      await route.fulfill({ status: 503, json: { detail: 'Registration test refusal' } });
    } else await route.fulfill({ json: { google_enabled: false } });
  });
  await page.goto('/app.html');
  await page.getByRole('button', { name: 'Need an account? Create one' }).click();
  await page.getByLabel('Full name').fill('Consent test');
  await page.getByLabel('Email', { exact: true }).fill('consent@example.com');
  await page.getByLabel('Password', { exact: true }).fill('StrongPass123!');
  const checks = page.getByRole('checkbox');
  await expect(checks).toHaveCount(4);
  for (const check of await checks.all()) await expect(check).not.toBeChecked();
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  expect(submitted).toHaveLength(0);
  await checks.nth(0).check();
  await checks.nth(1).check();
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByText('Registration test refusal')).toBeVisible();
  expect(submitted).toEqual([expect.objectContaining({ accepted_terms: true,
    accepted_privacy_notice: true, optional_ai_memory_opt_in: false, optional_marketing_opt_in: false })]);
  expect(await page.evaluate(() => localStorage.getItem('teyrano_token'))).toBeNull();
});

for (const failed of [false, true]) {
  test(`merged auction shows actual rank or unavailable state; failed=${failed}`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('teyrano_token', 'synthetic-branch-check'));
    await page.route('**/api/v1/**', async route => {
      const path = new URL(route.request().url()).pathname.replace('/api/v1', '');
      let body: unknown = [];
      let status = 200;
      if (path === '/auth/me') body = { id: 'u', name: 'Branch tester', email: 'test@example.test', is_admin: false };
      if (path === '/workspaces') body = [{ id: 'w', name: 'Test workspace', role: 'owner', plan: 'free' }];
      if (path === '/wallet/' || path === '/wallet') body = { balance: 20, transactions: [] };
      if (path === '/listings/my') {
        body = failed ? { detail: 'Auction unavailable' } : [{ id: 'listing-test', property_id: 'p', asking_price: 100,
          currency: 'INR', status: 'active', is_promoted: true, property: { title: 'Synthetic auction home', city: 'Mumbai' } }];
        status = failed ? 503 : 200;
      }
      if (path === '/listings/promotion-benchmark') body = { city: 'Mumbai', total_active_promotions: 2,
        top_bid_amount: 200, top_bid_currency: 'INR', minimum_bid_to_rank_first: 201 };
      if (path === '/listings/listing-test/promote') body = { listing_id: 'listing-test', bid: 100, currency: 'INR',
        is_promoted: true, is_outbid: true, market_rank: 2, minimum_bid_to_lead: 201 };
      await route.fulfill({ status, json: body });
    });
    await page.goto('/app.html#/monetization');
    await expect(page.getByRole('heading', { name: 'Sponsored Placement & Outbid Auction' })).toBeVisible();
    if (failed) {
      await expect(page.getByText('Managed listings could not be loaded. Refresh to retry.')).toBeVisible();
      await expect(page.getByText('No active sponsored listings recorded in this city.')).toHaveCount(0);
    } else {
      await expect(page.getByText('Outbid (Rank #2)')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Reclaim Rank 1 for listing-test' })).toBeVisible();
    }
    await expect(page.getByText('Live auctions update in real-time.')).toHaveCount(0);
  });
}
