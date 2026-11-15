import { expect, Page, Route, test } from '@playwright/test';

/**
 * The console at 360px - the width the build contract demands.
 *
 * Below `md:` the sidebar disappears and a bottom bar replaces part of it, so the
 * drawer behind the hamburger is the only route to the views not on that bar. That
 * makes the drawer worth testing as a path, not as styling: if its entry point has no
 * accessible name, or it cannot be dismissed, a keyboard or screen-reader user on a
 * phone is stuck on the catalogue.
 *
 * R1b (docs/slices/R1b.md): labs modules ship ON by default, so the e2e build
 * (VITE_LABS_MODULES unset) shows the full console nav - the optional labs entries
 * (Wallet, Cross-Border Desk, Telemetry, Reports, Vault, Automations, Memory) are
 * present, not hidden. The expectations below are the labs-on surface; the opt-out
 * (VITE_LABS_MODULES='') refusal path is covered by resolveEnabledLabs in
 * src/lib/labs.test.ts, since a single e2e build can only ship one surface.
 *
 * `/api/*` is stubbed per test, so the console opens without a backend; the views are
 * not under test here, only the way you reach them.
 */
test.use({ viewport: { width: 360, height: 740 } });

const MEMBER = {
  id: 'user-mobile-1',
  email: 'mobile@example.test',
  name: 'Mobile Member',
  is_admin: false,
  created_at: '2026-01-04T09:00:00Z',
};

const WORKSPACE = {
  id: 'ws-mobile-1',
  name: 'Mobile Workspace',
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

/** Every entry `navSections` exposes with the labs modules ON (the R1b default),
 *  in drawer order. */
const NAV_LABELS = [
  'Profile & Account',
  'Property Catalogue',
  'Agent Console',
  'Broker OS & CRM',
  'Deal Room & Milestones',
  'Wallet & Plans',
  'Cross-Border Desk',
  'Family Decision Room',
  'Trust & Safety Desk',
  'Intelligence Telemetry',
  'Valuation & Legal Reports',
  'Verification Vault',
  'Workflow Automations',
  'Memory & Consent',
  'Compliance & Settings',
];

/** Entries the R1 flag used to remove when off; R1b ships them, so they must now
 *  be present in the drawer. */
const LABS_NAV_LABELS = [
  'Wallet & Plans',
  'Cross-Border Desk',
  'Intelligence Telemetry',
  'Valuation & Legal Reports',
  'Verification Vault',
  'Workflow Automations',
  'Memory & Consent',
];

async function openConsole(page: Page, path = '/app.html', workspaces: unknown[] = [WORKSPACE], failDashboard = false) {
  await page.addInitScript(() => localStorage.setItem('teyrano_token', 'e2e-session-token'));
  await page.route('**/api/v1/**', (route: Route) => {
    const url = new URL(route.request().url());
    const key = `${route.request().method()} ${url.pathname.replace(/^\/api\/v1/, '')}`;
    if (failDashboard && (url.pathname.includes('/documents') || url.pathname.includes('/tasks'))) {
      return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ detail: 'Workspace metrics unavailable' }) });
    }
    const table: Record<string, unknown> = {
      'GET /auth/me': MEMBER,
      'GET /workspaces': workspaces,
      [`GET /workspaces/${WORKSPACE.id}/stats`]: STATS,
      'GET /verifications/queue': { queue_length: 0, items: [] },
      'GET /documents': [],
      'GET /ai/actions': [],
      'GET /ai/conversations': [],
    };
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(table[key] ?? []),
    });
  });
  await page.goto(path);
  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible();
}

const drawer = (page: Page) => page.getByRole('dialog', { name: 'Console navigation' });

test.describe('console navigation at 360px', () => {
  test('the menu button is named, and opening it announces a dialog', async ({ page }) => {
    await openConsole(page);
    await page.getByRole('button', { name: 'Open navigation' }).click();

    await expect(drawer(page)).toBeVisible();
    // aria-expanded is what tells an assistive technology the menu it opened is open.
    await expect(page.getByRole('button', { name: 'Open navigation' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  test('every console view is reachable from the drawer', async ({ page }) => {
    await openConsole(page);
    await page.getByRole('button', { name: 'Open navigation' }).click();

    for (const label of NAV_LABELS) {
      await expect(
        drawer(page).getByRole('button', { name: new RegExp(label, 'i') }).first(),
      ).toBeVisible();
    }
  });

  test('the labs views are present in the drawer (R1b ships them on by default)', async ({ page }) => {
    // R1 hid these behind a flag; R1b enables them by default, so the honest mobile
    // surface now advertises the capability because the build actually ships it.
    await openConsole(page);
    await page.getByRole('button', { name: 'Open navigation' }).click();

    for (const label of LABS_NAV_LABELS) {
      await expect(
        drawer(page).getByRole('button', { name: new RegExp(label, 'i') }).first(),
      ).toBeVisible();
    }
  });

  test('the drawer carries the same data-provenance tag the sidebar shows', async ({ page }) => {
    // Desktop renders "Live"/"Demo" next to the catalogue entry; the mobile grid must
    // not drop it, or a phone user is never told the catalogue is fixtures (the
    // honesty contract says the label has to sit where the user looks).
    await openConsole(page);
    await page.getByRole('button', { name: 'Open navigation' }).click();

    await expect(drawer(page).getByRole('button', { name: /Property Catalogue (Live|Demo)/ })).toBeVisible();
  });

  test('a drawer entry opens its view and dismisses the drawer', async ({ page }) => {
    await openConsole(page);
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await drawer(page).getByRole('button', { name: /Deal Room & Milestones/ }).click();

    await expect(drawer(page)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Deal Room & Milestones' })).toBeVisible();
  });

  test('workspace tabs stay in sync with reload and browser Back/Forward without duplicate entries', async ({ page }) => {
    await openConsole(page, '/app.html#/dashboard');
    await expect(page).toHaveURL(/#\/dashboard$/);
    await expect(page.getByText('Knowledge Assets', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Open navigation' }).click();
    await drawer(page).getByRole('button', { name: /Profile & Account/ }).click();
    await expect(page).toHaveURL(/#\/profile$/);
    await expect(page.getByRole('heading', { name: 'Profile & Account' })).toBeVisible();
    const entriesAfterNavigation = await page.evaluate(() => history.length);

    await page.getByRole('button', { name: 'Open navigation' }).click();
    await drawer(page).getByRole('button', { name: /Profile & Account/ }).click();
    expect(await page.evaluate(() => history.length)).toBe(entriesAfterNavigation);

    await page.goBack();
    await expect(page).toHaveURL(/#\/dashboard$/);
    await expect(page.getByText('Knowledge Assets', { exact: true })).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(/#\/profile$/);
    await expect(page.getByRole('heading', { name: 'Profile & Account' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Profile & Account' })).toBeVisible();
  });

  test('dashboard hides its isolation badge and counts without an attached workspace', async ({ page }) => {
    await openConsole(page, '/app.html#/dashboard', []);

    await expect(page.getByText('Workspace Isolation Enforced')).toHaveCount(0);
    await expect(page.getByText('Attach a workspace to view recent documents.')).toBeVisible();
    const metrics = page.locator('div.grid').filter({ has: page.getByText('Knowledge Assets', { exact: true }) });
    await expect(metrics.getByText('—', { exact: true })).toHaveCount(3);
    await expect(metrics).toContainText('— Failed');
  });

  test('dashboard hides the isolation badge and stale workspace data after a load error', async ({ page }) => {
    await openConsole(page, '/app.html#/dashboard', [WORKSPACE], true);

    await expect(page.getByText(/showing blanks rather than placeholder numbers/)).toBeVisible();
    await expect(page.getByText('Workspace Isolation Enforced')).toHaveCount(0);
    await expect(page.getByText('Workspace documents are unavailable.')).toBeVisible();
    const metrics = page.locator('div.grid').filter({ has: page.getByText('Knowledge Assets', { exact: true }) });
    await expect(metrics.getByText('—', { exact: true })).toHaveCount(3);
    await expect(metrics).toContainText('— Failed');
  });

  test('Escape closes the drawer and focus returns to the button that opened it', async ({ page }) => {
    await openConsole(page);
    const menu = page.getByRole('button', { name: 'Open navigation' });
    await menu.click();
    await expect(drawer(page)).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(drawer(page)).toHaveCount(0);
    await expect(menu).toBeFocused();
  });

  test('tapping the backdrop closes it, and the close button is named', async ({ page }) => {
    await openConsole(page);
    await page.getByRole('button', { name: 'Open navigation' }).click();

    await expect(drawer(page).getByRole('button', { name: 'Close navigation' })).toBeVisible();
    // Tap the dimmed area above the sheet, not the sheet itself.
    await page.mouse.click(180, 30);
    await expect(drawer(page)).toHaveCount(0);
  });

  test('Tab cannot walk out of the open drawer', async ({ page }) => {
    // aria-modal="true" tells assistive technology the rest of the page is hidden; if
    // Tab still lands on the bottom bar behind the overlay, that claim is false, so
    // the trap is tested with the role rather than instead of it.
    await openConsole(page);
    await page.getByRole('button', { name: 'Open navigation' }).click();

    await drawer(page).getByRole('button').last().focus();
    await page.keyboard.press('Tab');
    await expect(drawer(page).getByRole('button', { name: 'Close navigation' })).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    await expect(drawer(page).getByRole('button').last()).toBeFocused();
  });
});
