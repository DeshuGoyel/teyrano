import { expect, test, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';

const item = { id: 'request-one', listing_id: 'listing-one', listing_title: 'Synthetic Viewing Home', role: 'buyer',
  status: 'requested', proposed_at: '2026-12-01T10:00:00Z', proposed_by_me: true, can_accept: false,
  listing_actionable: true, version: 1, confirmed_at: null as string | null, created_at: '2026-11-19T00:00:00Z', updated_at: '2026-11-19T00:00:00Z' };

test('signed-out buyer action opens sign-in while preserving listing reference', async ({ page }) => {
  await page.route('**/api/v1/auth/providers', r => r.fulfill({ json: { google_enabled: false } }));
  await page.route('**/api/listings?**', r => r.fulfill({ json: { items: [{ id: 'listing-one', title: 'Synthetic public home',
    price: { amount: 100000, currency: 'INR' }, location: { city: 'Mumbai', country: 'IN', approx_lat: 19, approx_lng: 72 },
    source: 'owner-provided', last_updated: '2026-11-19T00:00:00Z', checks_done: [], status: 'unknown' }],
    page: 1, total: 1, empty_reason: null } }));
  await page.goto('/browse.html');
  const card = page.getByRole('article');
  await expect(card.getByRole('link', { name: 'Report listing', exact: true })).toHaveAttribute('href', '/app.html?listing=listing-one&form=report#/listing-requests');
  await card.getByRole('link', { name: 'Request viewing', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Sign in', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/listing=listing-one.*listing-requests/);
  await expect(page.getByRole('button', { name: 'Send viewing request' })).toHaveCount(0);
});

async function session(page: Page) {
  await page.addInitScript(() => localStorage.setItem('teyrano_token', 'synthetic-listing-request-session'));
}

test('buyer submits a private request, sees pending then accepts the owners counterproposal', async ({ page }) => {
  await session(page); await page.setViewportSize({ width: 390, height: 844 });
  let items: typeof item[] = [];
  let incoming = false;
  await page.route('**/api/v1/**', async route => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1', '');
    const post = route.request().method() === 'POST';
    let body: unknown = []; let status = 200;
    if (path === '/auth/me') body = { id: 'u', name: 'Buyer', email: 'buyer@example.test', is_admin: false };
    if (path === '/workspaces') body = [{ id: 'w', name: 'Workspace', plan: 'free', role: 'viewer' }];
    if (path === '/viewing-requests') body = { items, page: 1, total: items.length };
    if (path === '/listing-issue-reports') body = { items: [], page: 1, total: 0 };
    if (path === '/listings/listing-one/viewing-requests' && post) {
      const payload = route.request().postDataJSON();
      expect(Object.keys(payload)).toEqual(['proposed_at']);
      expect(payload.proposed_at).toMatch(/Z$/);
      items = [{ ...item, proposed_at: payload.proposed_at }]; body = items[0]; status = 201;
    }
    if (path === '/viewing-requests/request-one') {
      expect(route.request().postDataJSON()).toEqual({ action: 'accept', version: 2 });
      items = [{ ...item, status: 'confirmed', version: 3, confirmed_at: '2026-11-19T10:00:00Z', can_accept: false }]; body = items[0];
    }
    if (incoming && path === '/viewing-requests') body = { items, page: 1, total: items.length };
    await route.fulfill({ status, json: body });
  });
  await page.goto('/app.html?listing=listing-one&form=viewing#/listing-requests');
  await expect(page.getByLabel('Listing reference')).toHaveValue('listing-one');
  await page.getByLabel(/Preferred date and time/).fill('2026-12-01T12:00');
  await page.getByRole('button', { name: 'Send viewing request' }).click();
  await expect(page.getByText(/Viewing request saved/)).toBeVisible();
  const row = page.getByRole('article', { name: 'Viewing request for Synthetic Viewing Home' });
  await expect(row).toContainText('Status: requested');
  await expect(row.getByRole('button', { name: 'Agree to proposed time' })).toHaveCount(0);
  incoming = true; items = [{ ...item, status: 'proposed', version: 2, proposed_by_me: false, can_accept: true }];
  await page.getByRole('button', { name: 'Refresh requests', exact: true }).click();
  await row.getByRole('button', { name: 'Agree to proposed time' }).click();
  await expect(row).toContainText('Status: confirmed');
  await expect(row).toContainText('No external appointment or message was created.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('request error is visible and report success remains private without hiding listing', async ({ page }) => {
  await session(page); let reports: unknown[] = [];
  await page.route('**/api/v1/**', async route => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1', '');
    let body: unknown = []; let status = 200;
    if (path === '/auth/me') body = { id: 'u', name: 'Buyer', email: 'buyer@example.test', is_admin: false };
    if (path === '/workspaces') body = [{ id: 'w', name: 'Workspace', plan: 'free', role: 'viewer' }];
    if (path === '/viewing-requests') body = { items: [], page: 1, total: 0 };
    if (path === '/listing-issue-reports') body = { items: reports, page: 1, total: reports.length };
    if (path.endsWith('/viewing-requests') && route.request().method() === 'POST') { body = { detail: 'Request service unavailable' }; status = 503; }
    if (path.endsWith('/issue-reports')) {
      expect(route.request().postDataJSON()).toEqual({ category: 'price', description: 'Displayed asking price appears incorrect.' });
      reports = [{ id: 'r', listing_id: 'listing-one', category: 'price', description: 'Displayed asking price appears incorrect.', status: 'open', version: 1 }]; body = reports[0]; status = 201;
    }
    await route.fulfill({ status, json: body });
  });
  await page.goto('/app.html?listing=listing-one#/listing-requests');
  await page.getByLabel(/Preferred date and time/).fill('2026-12-01T12:00');
  await page.getByRole('button', { name: 'Send viewing request' }).click();
  await expect(page.getByRole('alert')).toContainText('Request service unavailable');
  await expect(page.getByText(/Viewing request saved/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Report listing', exact: true }).click();
  await page.getByLabel('What needs review?').fill('Displayed asking price appears incorrect.');
  await page.getByRole('button', { name: 'Submit private report' }).click();
  await expect(page.getByText(/Report saved to the private admin queue/)).toBeVisible();
  await expect(page.getByText(/has not been automatically hidden/)).toBeVisible();
  await expect(page.getByText('Status: open')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Private listing issue queue' })).toHaveCount(0);
});

test('owner inbox proposes a future time and does not manufacture confirmation', async ({ page }) => {
  await session(page); let record = { ...item, role: 'manager', proposed_by_me: false, can_accept: true };
  await page.route('**/api/v1/**', async route => {
    const url = new URL(route.request().url()); const path = url.pathname.replace('/api/v1', '');
    let body: unknown = [];
    if (path === '/auth/me') body = { id: 'owner', name: 'Owner', email: 'owner@example.test', is_admin: false };
    if (path === '/workspaces') body = [{ id: 'w', name: 'Workspace', plan: 'free', role: 'owner' }];
    if (path === '/viewing-requests') body = { items: url.searchParams.get('scope') === 'incoming' ? [record] : [], page: 1, total: url.searchParams.get('scope') === 'incoming' ? 1 : 0 };
    if (path === '/listing-issue-reports') body = { items: [], page: 1, total: 0 };
    if (path === '/viewing-requests/request-one') {
      expect(route.request().postDataJSON()).toMatchObject({ action: 'propose', version: 1 });
      record = { ...record, status: 'proposed', version: 2, proposed_by_me: true, can_accept: false };
      body = record;
    }
    await route.fulfill({ json: body });
  });
  await page.goto('/app.html#/listing-requests');
  await page.getByRole('button', { name: 'Owner / agent inbox' }).click();
  const row = page.getByRole('article', { name: 'Viewing request for Synthetic Viewing Home' });
  await row.getByRole('button', { name: 'Propose another time' }).click();
  await row.getByLabel(/Alternative time/).fill('2026-12-02T12:00');
  await row.getByRole('button', { name: 'Send time proposal' }).click();
  await expect(row).toContainText('Status: proposed');
  await expect(row.getByText(/Agreed time recorded/)).toHaveCount(0);
});

test('admin issue queue submits audited review and keeps stale-review failures visible', async ({ page }) => {
  await session(page); let reviewed = false;
  await page.route('**/api/v1/**', async route => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1', '');
    let body: unknown = []; let status = 200;
    if (path === '/auth/me') body = { id: 'admin', name: 'Admin', email: 'admin@example.test', is_admin: true };
    if (path === '/workspaces') body = [{ id: 'w', name: 'Workspace', plan: 'free', role: 'owner' }];
    if (path === '/workspaces/w/stats') body = { workspace_id: 'w', plan: 'free' };
    if (path === '/admin/listing-publications') body = { items: [], page: 1, total: 0 };
    if (path === '/admin/listing-issue-reports') body = { items: [{ id: 'report-one', listing_id: 'listing-one', reporter_id: 'buyer',
      category: 'photos', description: 'Private photo concern', status: 'open', version: 1, reviewed_by: null, review_note: null, reviewed_at: null }], page: 1, total: 1 };
    if (path === '/admin/listing-issue-reports/report-one') {
      expect(route.request().postDataJSON()).toEqual({ status: 'resolved', reason: 'Reviewed photo concern', version: 1 });
      reviewed = true; body = { detail: 'Report changed; refresh the queue' }; status = 409;
    }
    await route.fulfill({ status, json: body });
  });
  await page.goto('/app.html#/settings');
  const panel = page.getByRole('region', { name: 'Private listing issue queue' });
  await expect(panel.getByText('Private photo concern')).toBeVisible();
  await panel.getByLabel('Review outcome').selectOption('resolved');
  await panel.getByLabel('Private review reason').fill('Reviewed photo concern');
  await panel.getByRole('button', { name: 'Save report review' }).click();
  await expect(panel.getByRole('alert')).toContainText('Report changed; refresh the queue');
  expect(reviewed).toBe(true);
});

test('inbox failures never become empty success and real reference lengths fit mobile', async ({ page }) => {
  await session(page); await page.setViewportSize({ width: 360, height: 800 }); let fail = true;
  await page.route('**/api/v1/**', async route => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1', '');
    let body: unknown = []; let status = 200;
    if (path === '/auth/me') body = { id: 'buyer', name: 'Buyer', email: 'buyer@example.test', is_admin: false };
    if (path === '/workspaces') body = [{ id: 'w', name: 'Workspace', role: 'viewer', plan: 'free' }];
    if (path === '/viewing-requests') { body = fail ? { detail: 'Viewing inbox unavailable' } : { items: [], page: 1, total: 0 }; status = fail ? 503 : 200; }
    if (path === '/listing-issue-reports') body = { items: [{ id: 'report-one', listing_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
      category: 'misleading_details', description: 'AnUnbrokenPrivateReportReference'.repeat(10), status: 'open', version: 1 }], page: 1, total: 1 };
    await route.fulfill({ status, json: body });
  });
  await page.goto('/app.html#/listing-requests');
  await expect(page.getByRole('alert')).toContainText('Viewing inbox unavailable');
  await expect(page.getByText('No viewing requests in this inbox.')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  fail = false;
  await page.getByRole('button', { name: 'Refresh requests', exact: true }).click();
  await expect(page.getByText('No viewing requests in this inbox.')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});
