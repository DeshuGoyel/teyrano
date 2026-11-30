import { expect, Page, Route, test } from '@playwright/test';

/**
 * The Profile & Account hub, in a real browser.
 *
 * The hub is a control center, so the things worth proving on screen are honest ones:
 * the identity comes from the signed-in session (GET /auth/me), the workspace switcher
 * re-points the tenant the console acts as, the "View as" label updates the header
 * breadcrumb without pretending to change permissions, a shortcut actually navigates to
 * the surface it names, and sign-out is a two-step confirm that clears the session. The
 * hub invents nothing - there is deliberately no name/email edit field because no
 * profile-update endpoint exists to back one.
 */
const MEMBER = {
  id: 'user-profile-1',
  email: 'member@example.test',
  name: 'E2E Member',
  phone: '+91 90000 00000',
  is_admin: false,
  created_at: '2026-01-04T09:00:00Z',
};

const WS_A = {
  id: 'ws-a',
  name: 'Workspace Alpha',
  owner_id: MEMBER.id,
  plan: 'pro',
  role: 'owner',
  created_at: '2026-01-04T09:00:00Z',
};

const WS_B = {
  id: 'ws-b',
  name: 'Workspace Beta',
  owner_id: 'someone-else',
  plan: 'starter',
  role: 'editor',
  created_at: '2026-02-02T09:00:00Z',
};

// Only needed because one journey navigates to Compliance & Settings, which reads these.
const STATS_A = {
  workspace_id: WS_A.id,
  plan: 'pro',
  member_count: 1,
  document_count: 0,
  indexed_document_count: 0,
  chunk_count: 0,
  transcript_count: 0,
  chat_session_count: 0,
  message_count: 0,
  task_count: 0,
  open_task_count: 0,
  report_count: 0,
  memory_count: 0,
  consented_memory_count: 0,
  integration_count: 0,
};

const HEALTH = {
  status: 'healthy',
  environment: 'development',
  database: 'connected',
  redis: 'not_configured',
  storage: 'local',
  timestamp: '2026-10-31T09:00:00Z',
};

async function openConsole(page: Page) {
  const table: Record<string, unknown> = {
    'GET /auth/me': MEMBER,
    // PATCH /auth/me echoes the submitted fields onto the stored identity, exactly
    // as the backend returns the updated User row.
    'PATCH /auth/me': (payload: Record<string, unknown>) => ({ ...MEMBER, ...payload }),
    'GET /workspaces': [WS_A, WS_B],
    'GET /listings/': { results: [] },
    [`GET /workspaces/${WS_A.id}/members`]: [],
    [`GET /workspaces/${WS_A.id}/stats`]: STATS_A,
    'GET /health': HEALTH,
  };

  await page.addInitScript(() => localStorage.setItem('teyrano_token', 'e2e-session-token'));
  await page.route('**/api/v1/**', (route: Route) => {
    const url = new URL(route.request().url());
    const key = `${route.request().method()} ${url.pathname.replace(/^\/api\/v1/, '')}`;
    const entry = table[key] ?? [];
    const body = typeof entry === 'function' ? entry(route.request().postDataJSON()) : entry;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });

  await page.goto('/app.html');
}

async function openProfile(page: Page) {
  await openConsole(page);
  await page.locator('header').getByRole('button', { name: 'Profile & Account' }).click();
}

test.describe('profile & account hub', () => {
  test('the avatar opens a hub that shows the real signed-in identity', async ({ page }) => {
    await openProfile(page);

    await expect(page.getByRole('heading', { name: 'Profile & Account' })).toBeVisible();
    await expect(page.locator('main').getByText('member@example.test')).toBeVisible();
    // The workspace name appears both in the summary line and the switch button, so
    // target the button inside the main content (the sidebar is a separate landmark).
    await expect(page.locator('main').getByRole('button', { name: /Workspace Alpha/ })).toBeVisible();
    await expect(page.getByText('your role: owner')).toBeVisible();
  });

  test('switching workspace re-points the tenant the console acts as', async ({ page }) => {
    await openProfile(page);

    await page.getByRole('button', { name: /Workspace Beta/ }).click();
    await expect(page.getByText('your role: editor')).toBeVisible();
    await expect(page.getByText(/managing as "Workspace Beta"/)).toBeVisible();
  });

  test('editing name and phone saves through the real endpoint and updates the card', async ({ page }) => {
    await openProfile(page);

    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await page.getByLabel(/Name/).fill('E2E Renamed');
    await page.getByLabel(/Phone/).fill('+91 98765 43210');
    await page.getByRole('button', { name: 'Save changes' }).click();

    // The card reflects the server's returned row, and the form closes.
    await expect(page.getByRole('heading', { level: 3, name: 'E2E Renamed' })).toBeVisible();
    await expect(page.getByText('+91 98765 43210')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save changes' })).toHaveCount(0);
  });

  test('the "View as" label updates the breadcrumb and is named as label-only', async ({ page }) => {
    await openProfile(page);

    // The honesty copy is on the control itself.
    await expect(page.getByText('label only — does not change server permissions')).toBeVisible();
    await page.getByRole('button', { name: /Buyer \/ Explorer/ }).click();

    await expect(page.getByText(/Currently viewing the console as Buyer \/ Explorer/)).toBeVisible();
    await expect(page.getByRole('button', { name: /Change workspace portal/ })).toContainText('Home Buyer');
  });

  test('a management shortcut navigates to the surface it names', async ({ page }) => {
    await openProfile(page);

    // Scope to the shortcut tile in main, not the identically-named sidebar nav button.
    await page.locator('main').getByRole('button', { name: /Compliance & Settings/ }).click();
    await expect(page.getByRole('heading', { name: /Workspace Settings & Administration/ })).toBeVisible();
  });

  test('sign-out is a confirmed two-step action that clears the session', async ({ page }) => {
    await openProfile(page);

    await page.getByRole('button', { name: 'Sign out', exact: true }).click();
    await page.getByRole('button', { name: 'Confirm sign out' }).click();

    expect(await page.evaluate(() => localStorage.getItem('teyrano_token'))).toBeNull();
    await expect(page.getByRole('heading', { name: 'Profile & Account' })).toHaveCount(0);
  });
});
