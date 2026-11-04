import { expect, Page, Route, test } from '@playwright/test';

/**
 * R1 refocus journeys with every labs module OFF - the production default of
 * VITE_LABS_MODULES (the e2e build never sets it, so this spec would go red the
 * moment a build accidentally ships the labs surface as default).
 *
 * Two promises, asserted at the 360px width the build contract demands:
 *  1. every nav item a user can see opens a real view - no visible dead end;
 *  2. a direct link to a hidden view answers "This module is not enabled", and
 *     never renders the disabled module itself.
 */
test.use({ viewport: { width: 360, height: 740 } });

const MEMBER = {
  id: 'user-labs-1',
  email: 'labs@example.test',
  name: 'Labs Off User',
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

/** Each visible drawer entry and the heading its view actually renders. */
const VISIBLE_NAV_TO_HEADING: [string, string][] = [
  ['Profile & Account', 'Profile & Account'],
  ['Property Catalogue', 'Property Catalogue & Passport'],
  ['Agent Console', 'Property assistant'],
  ['Broker OS & CRM', 'Lead Pipeline & Kanban'],
  ['Deal Room & Escrow', 'Deal Room & Escrow'],
  ['Family Decision Room', 'Family Decision Room'],
  ['Trust & Safety Desk', 'Safety Desk & Privacy Centre'],
  ['Compliance & Settings', 'Workspace Settings & Administration'],
];

/** Tabs the R1 flag must drop from the mobile bottom bar when off. */
const HIDDEN_BOTTOM_TABS = ['Wallet'];

/** Views a bookmark can name but this build must refuse to render, with the
 *  module each one is bound to ('memory'/'knowledge'/'tasks'/'reports'/...). */
const DISABLED_VIEWS: [string, string][] = [
  ['reports', 'reports'],
  ['library', 'knowledge'],
  ['chat', 'knowledge'],
  ['dashboard', 'knowledge'],
  ['memory', 'memory'],
  ['tasks', 'tasks'],
  ['automations', 'automations'],
  ['youtube', 'youtube'],
  ['invest', 'invest'],
  ['monetization', 'capital'],
];

async function openConsole(page: Page, hash = '') {
  await page.addInitScript(() => localStorage.setItem('teyrano_token', 'e2e-session-token'));
  await page.route('**/api/v1/**', (route: Route) => {
    const url = new URL(route.request().url());
    const key = `${route.request().method()} ${url.pathname.replace(/^\/api\/v1/, '')}`;
    const table: Record<string, unknown> = {
      'GET /auth/me': MEMBER,
      'GET /workspaces': [WORKSPACE],
      [`GET /workspaces/${WORKSPACE.id}/stats`]: {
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
      },
      'GET /verifications/queue': { queue_length: 0, items: [] },
      [`GET /workspaces/${WORKSPACE.id}/members`]: [],
      [`GET /workspaces/${WORKSPACE.id}/automations`]: [],
      [`GET /workspaces/${WORKSPACE.id}/tasks`]: [],
      'GET /listings': [],
      'GET /properties': [],
      'GET /search/properties': [],
      'GET /deals': [],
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

test.describe('console with all labs modules off', () => {
  test('every nav item the drawer shows opens its real view, not a refusal', async ({ page }) => {
    await openConsole(page);
    for (const [label, heading] of VISIBLE_NAV_TO_HEADING) {
      await page.getByRole('button', { name: 'Open navigation' }).click();
      await drawer(page).getByRole('button', { name: new RegExp(label, 'i') }).first().click();
      await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible();
      await expect(page.getByText('This module is not enabled')).toHaveCount(0);
    }
  });

  test('a direct link to a hidden view says so instead of rendering the module', async ({ page }) => {
    for (const [tab, module] of DISABLED_VIEWS) {
      // The query busts the URL so each iteration is a fresh document: a
      // hash-only change would be a same-page navigation, and the initial-tab
      // read happens on load - exactly like a bookmark opened in a new tab.
      await openConsole(page, `?probe=${tab}#/${tab}`);
      await expect(page.getByText('This module is not enabled')).toBeVisible();
      // The panel names the missing piece an operator can flip (honesty doctrine:
      // say what is absent, never pretend the view exists).
      await expect(page.getByText(`'${module}' is an optional labs module`)).toBeVisible();
    }
  });

  test('the refusal panel offers a working way back to the catalogue', async ({ page }) => {
    await openConsole(page, '?probe=refusal#/reports');
    await expect(page.getByText('This module is not enabled')).toBeVisible();
    await page.getByRole('button', { name: 'Back to the catalogue' }).click();
    await expect(page.getByRole('heading', { name: 'Property Catalogue & Passport' })).toBeVisible();
  });

  test('the bottom bar drops the gated tab and keeps the core four', async ({ page }) => {
    await openConsole(page);
    const bottomBar = page.locator('nav.md\\:hidden.fixed.bottom-0');
    await expect(bottomBar.getByRole('button', { name: 'Catalogue' })).toBeVisible();
    await expect(bottomBar.getByRole('button', { name: 'Assistant' })).toBeVisible();
    await expect(bottomBar.getByRole('button', { name: 'CRM' })).toBeVisible();
    await expect(bottomBar.getByRole('button', { name: 'Deals' })).toBeVisible();
    for (const label of HIDDEN_BOTTOM_TABS) {
      await expect(bottomBar.getByRole('button', { name: label })).toHaveCount(0);
    }
  });

  test('the header quick action follows the flag: no Wallet button when the view is off', async ({ page }) => {
    await openConsole(page);
    await expect(page.getByRole('button', { name: 'Wallet & Plans' })).toHaveCount(0);
    // The assistant quick action is core and stays.
    await expect(page.getByRole('button', { name: 'Ask the assistant' })).toBeVisible();
  });

  test('a core hash still lands on its view', async ({ page }) => {
    await openConsole(page, '?probe=core#/crm');
    await expect(page.getByRole('heading', { name: 'Lead Pipeline & Kanban' })).toBeVisible();
  });
});
