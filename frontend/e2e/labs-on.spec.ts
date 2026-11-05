import { expect, Page, Route, test } from '@playwright/test';

/**
 * R1b journeys with the labs modules ON - the shipped default of VITE_LABS_MODULES
 * (the e2e build never sets it, and an unset flag now means "everything on", so this
 * spec would go red the moment a build accidentally reverted to hiding the surface).
 *
 * Two promises, asserted at the 360px width the build contract demands:
 *  1. the gated views are reachable and render their real module, never the
 *     "This module is not enabled" refusal that R1 showed when a module was off;
 *  2. the nav surfaces (drawer, bottom bar, header quick action) expose the gated
 *     views because the build actually ships them.
 *
 * The opt-out path (an explicit VITE_LABS_MODULES='') is a non-default build config,
 * so its refusal behaviour is covered by resolveEnabledLabs in src/lib/labs.test.ts
 * rather than here - a single e2e build can only ship one surface.
 */
test.use({ viewport: { width: 360, height: 740 } });

const MEMBER = {
  id: 'user-labs-1',
  email: 'labs@example.test',
  name: 'Labs On User',
  is_admin: false,
  created_at: '2026-01-04T09:00:00Z',
};

const WORKSPACE = {
  id: 'ws-labs-1',
  name: 'Labs Workspace',
  owner_id: MEMBER.id,
  plan: 'pro',
  role: 'owner',
  created_at: '2026-01-04T09:00:00Z',
};

const STATS = {
  workspace_id: WORKSPACE.id,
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

/** Views R1 gated that a bookmark can name; under R1b each must render its module,
 *  never the refusal panel. */
const FORMERLY_GATED_VIEWS = [
  'reports',
  'library',
  'chat',
  'dashboard',
  'memory',
  'tasks',
  'automations',
  'youtube',
  'invest',
  'monetization',
];

async function openConsole(page: Page, hash = '') {
  await page.addInitScript(() => localStorage.setItem('teyrano_token', 'e2e-session-token'));
  await page.route('**/api/v1/**', (route: Route) => {
    const url = new URL(route.request().url());
    // Strip the /api/v1 prefix and any trailing slash so the key matches the client
    // paths exactly (e.g. the wallet is fetched at `/wallet/`, not `/wallet`).
    const key = `${route.request().method()} ${url.pathname.replace(/\/+$/, '').replace(/^\/api\/v1/, '')}`;
    const table: Record<string, unknown> = {
      'GET /auth/me': MEMBER,
      'GET /workspaces': [WORKSPACE],
      [`GET /workspaces/${WORKSPACE.id}/stats`]: STATS,
      'GET /verifications/queue': { queue_length: 0, items: [] },
      [`GET /workspaces/${WORKSPACE.id}/members`]: [],
      [`GET /workspaces/${WORKSPACE.id}/automations`]: [],
      [`GET /workspaces/${WORKSPACE.id}/tasks`]: [],
      [`GET /workspaces/${WORKSPACE.id}/reports`]: [],
      [`GET /workspaces/${WORKSPACE.id}/documents`]: [],
      [`GET /workspaces/${WORKSPACE.id}/chat/sessions`]: [],
      [`GET /workspaces/${WORKSPACE.id}/memory`]: [],
      [`GET /workspaces/${WORKSPACE.id}/youtube`]: [],
      'GET /listings': { results: [], total: 0, page: 1, page_size: 100 },
      'GET /properties': [],
      'GET /search/properties': [],
      'GET /deals': [],
      'GET /wallet': { workspace_id: WORKSPACE.id, balance: 0, credits_unit: 'credits', transactions: [] },
      'GET /fx/latest': { base: 'USD', usd_per_unit: {}, source: 'static' },
    };
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(table[key] ?? []),
    });
  });
  await page.goto(`/app.html${hash}`);
  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible();
}

const drawer = (page: Page) => page.getByRole('dialog', { name: 'Console navigation' });

test.describe('console with the labs modules on (R1b default)', () => {
  test('a direct link to a formerly-gated view renders its module, not the refusal', async ({ page }) => {
    for (const tab of FORMERLY_GATED_VIEWS) {
      // The query busts the URL so each iteration is a fresh document: a hash-only
      // change would be a same-page navigation, and the initial-tab read happens on
      // load - exactly like a bookmark opened in a new tab.
      await openConsole(page, `?probe=${tab}#/${tab}`);
      await expect(page.getByText('This module is not enabled')).toHaveCount(0);
      // The shell survived: the view rendered rather than crashing the app to blank.
      await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible();
    }
  });

  test('the gated Reports view renders its real heading', async ({ page }) => {
    await openConsole(page, '?probe=reports#/reports');
    await expect(page.getByRole('heading', { name: 'Executive Knowledge Reports & Analytics' }).first()).toBeVisible();
    await expect(page.getByText('This module is not enabled')).toHaveCount(0);
  });

  test('the labs views are reachable by name from the drawer', async ({ page }) => {
    await openConsole(page);
    await page.getByRole('button', { name: 'Open navigation' }).click();
    for (const label of ['Valuation & Legal Reports', 'Memory & Consent', 'Workflow Automations']) {
      await expect(
        drawer(page).getByRole('button', { name: new RegExp(label, 'i') }).first(),
      ).toBeVisible();
    }
  });

  test('the bottom bar now carries the gated Wallet tab', async ({ page }) => {
    await openConsole(page);
    const bottomBar = page.locator('nav.md\\:hidden.fixed.bottom-0');
    await expect(bottomBar.getByRole('button', { name: 'Catalogue' })).toBeVisible();
    await expect(bottomBar.getByRole('button', { name: 'Wallet' })).toBeVisible();
  });

  test('the header quick action follows the flag: the Wallet button is present', async ({ page }) => {
    await openConsole(page);
    await expect(page.getByRole('button', { name: 'Wallet & Plans' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ask the assistant' })).toBeVisible();
  });
});
