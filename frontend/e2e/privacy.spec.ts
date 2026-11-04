import { expect, Page, Route, test } from '@playwright/test';

/**
 * Privacy self-service (S21) in a real browser.
 *
 * What is worth proving here is the wiring, not the algorithm: what appears on
 * screen comes only from the API, and an API refusal is shown as the server
 * returned it instead of being softened into a success. The behaviour behind the
 * routes (retention maths, the grace window, what erasure removes) is covered by
 * backend/tests/test_privacy_export_delete.py, so these specs stub `/api/*` and
 * assert what the console does with the answer.
 *
 * Deliberately not covered: the *successful* file download. The client turns the
 * response into a blob URL and clicks an anchor, which is browser save-dialog
 * behaviour rather than app logic - vitest covers that contract (object URL
 * revoked, server `detail` surfaced on non-OK).
 */
const MEMBER = {
  id: 'user-e2e-1',
  email: 'member@example.test',
  name: 'E2E Member',
  is_admin: false,
  created_at: '2026-01-04T09:00:00Z',
};

const WORKSPACE = {
  id: 'ws-e2e-1',
  name: 'E2E Workspace',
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

/** One completed export receipt, shaped exactly like ExportJobResponse. */
const EXPORT = {
  id: 'job-e2e-1',
  status: 'completed',
  filename: 'teyrano-account-export-job-e2e-2026-10-31.json',
  size_bytes: 71680,
  sections: { profile: 1, chat_messages: 12, audit_log: 9 },
  error: null,
  created_at: '2026-10-31T09:00:00Z',
  expires_at: '2026-11-07T09:00:00Z',
};

const RETAINED = [
  'Deal rooms and deal messages you exchanged with a counterparty',
  'The append-only audit chain (its hash covers the actor id, so rows cannot be rewritten or removed)',
];

const deletionStatus = (pending: unknown) => ({
  grace_days: 30,
  export_retention_days: 7,
  erased: false,
  pending,
  retained_after_deletion: RETAINED,
});

const pendingRequest = (eligibleAt: string) => ({
  id: 'del-e2e-1',
  status: 'pending',
  requested_at: '2026-09-30T09:00:00Z',
  eligible_at: eligibleAt,
  cancelled_at: null,
  completed_at: null,
  scope: null,
});

type Stub = { status: number; body: unknown };
/** A stub, or a function of how many times that key has been hit (1-based). */
type StubTable = Record<string, Stub | ((hit: number) => Stub)>;

async function signInOnStubbedApi(page: Page) {
  await page.addInitScript(() => localStorage.setItem('teyrano_token', 'e2e-session-token'));
}

/**
 * Opens the console on a stubbed API and lands on Privacy & Consent.
 *
 * Anything not in the table is a 500 naming the path, so a view that starts
 * calling something new fails loudly instead of being quietly satisfied by a
 * plausible-looking default.
 */
async function openPrivacyTab(page: Page, overrides: StubTable = {}) {
  const calls: string[] = [];
  const hits: Record<string, number> = {};
  const table: StubTable = {
    'GET /auth/me': { status: 200, body: MEMBER },
    'GET /workspaces': { status: 200, body: [WORKSPACE] },
    [`GET /workspaces/${WORKSPACE.id}/stats`]: { status: 200, body: STATS },
    [`GET /workspaces/${WORKSPACE.id}/documents`]: { status: 200, body: [] },
    [`GET /workspaces/${WORKSPACE.id}/tasks`]: { status: 200, body: [] },
    [`GET /workspaces/${WORKSPACE.id}/reports`]: { status: 200, body: [] },
    [`GET /workspaces/${WORKSPACE.id}/memory`]: { status: 200, body: [] },
    'GET /verifications/queue': { status: 200, body: { queue_length: 0, items: [] } },
    'GET /privacy/exports': { status: 200, body: [EXPORT] },
    'GET /privacy/deletion': { status: 200, body: deletionStatus(null) },
    ...overrides,
  };

  await signInOnStubbedApi(page);
  await page.route('**/api/v1/**', (route: Route) => {
    const url = new URL(route.request().url());
    const key = `${route.request().method()} ${url.pathname.replace(/^\/api\/v1/, '')}`;
    calls.push(key);
    hits[key] = (hits[key] ?? 0) + 1;
    const entry = table[key] ?? {
      status: 500,
      body: { detail: `No stub for ${key} - the console called something unexpected` },
    };
    const stub = typeof entry === 'function' ? entry(hits[key]) : entry;
    return route.fulfill({
      status: stub.status,
      contentType: 'application/json',
      body: JSON.stringify(stub.body),
    });
  });

  await page.goto('/app.html');
  const desk = page.locator('nav').getByRole('button', { name: /Trust & Safety Desk/ });
  await expect(desk).toBeVisible({ timeout: 15_000 });
  await desk.click();
  await page.getByRole('button', { name: /Privacy & Consent/ }).click();
  return { calls, hits };
}

test.describe('privacy self-service', () => {
  test('lists only the receipts the API returns', async ({ page }) => {
    const { calls } = await openPrivacyTab(page);

    await expect(page.getByRole('heading', { name: 'Export my data' })).toBeVisible();
    await expect(page.getByText(EXPORT.filename)).toBeVisible();
    // 1 + 12 + 9 rows, summed from the counts the API sent - not from the file.
    await expect(page.getByText('22 rows')).toBeVisible();
    await expect(page.getByText('No export has been requested from this account yet')).toHaveCount(0);

    expect(calls).toContain('GET /privacy/exports');
    expect(calls).toContain('GET /privacy/deletion');
  });

  test('shows the empty state when the account has never exported', async ({ page }) => {
    await openPrivacyTab(page, { 'GET /privacy/exports': { status: 200, body: [] } });

    await expect(page.getByText('No export has been requested from this account yet')).toBeVisible();
    await expect(page.getByText(EXPORT.filename)).toHaveCount(0);
  });

  test('a refused export reports the API reason and adds no receipt', async ({ page }) => {
    await openPrivacyTab(page, {
      'POST /privacy/exports': { status: 500, body: { detail: 'Storage backend is not writable' } },
    });

    await page.getByRole('button', { name: /Create export/ }).click();

    await expect(page.getByText('Storage backend is not writable')).toBeVisible();
    await expect(page.getByRole('button', { name: /Create export/ })).toBeEnabled();
    await expect(page.getByText(EXPORT.filename)).toBeVisible();
    // Still exactly one receipt: the failure created no invented row.
    await expect(page.getByText('rows ·')).toHaveCount(1);
  });

  test('an expired download surfaces the server reason and re-reads the ledger', async ({ page }) => {
    const { calls } = await openPrivacyTab(page, {
      'GET /privacy/exports': (hit) => ({ status: 200, body: hit === 1 ? [EXPORT] : [] }),
      'GET /privacy/exports/job-e2e-1/download': {
        status: 410,
        body: {
          detail:
            'This export passed its 7-day retention window and the file no longer exists. Create a new export.',
        },
      },
    });

    await page.getByRole('button', { name: 'Download' }).click();

    await expect(page.getByText(/passed its 7-day retention window/)).toBeVisible();
    await expect(page.getByText('No export has been requested from this account yet')).toBeVisible();
    expect(calls.filter((c) => c === 'GET /privacy/exports/job-e2e-1/download')).toHaveLength(1);
  });

  test('inside the grace period erasure is not offered, only cancellation', async ({ page }) => {
    await openPrivacyTab(page, {
      'GET /privacy/deletion': {
        status: 200,
        body: deletionStatus(pendingRequest('2056-01-01T00:00:00Z')),
      },
    });

    await expect(page.getByText(/Scheduled for/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel the request' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Erase my account now/ })).toHaveCount(0);
    await expect(page.getByText('What erasure does not delete')).toBeVisible();
  });

  test('after the grace period erasure posts to the execute route and the session ends', async ({ page }) => {
    const { calls } = await openPrivacyTab(page, {
      'GET /privacy/deletion': {
        status: 200,
        body: deletionStatus(pendingRequest('2020-01-01T00:00:00Z')),
      },
      'POST /privacy/deletion/del-e2e-1/execute': {
        status: 200,
        body: {
          request_id: 'del-e2e-1',
          status: 'completed',
          erased_at: '2026-10-31T12:00:00Z',
          scope: { listings_withdrawn: 2, sessions_revoked: 1, memberships_removed: 3 },
          message: 'Account erased. Sessions revoked, records removed or anonymised.',
        },
      },
    });

    await expect(page.getByRole('button', { name: /Erase my account now/ })).toBeVisible();
    await page.getByRole('button', { name: /Erase my account now/ }).click();

    await expect(page.getByText(/Account erased/)).toBeVisible();
    // Every later call would be refused by the server, so the client drops the
    // session - a few seconds later, so the confirmation is readable first. The
    // timeout is deliberately longer than that delay.
    await expect(page.getByRole('heading', { name: 'Sign in', level: 2 })).toBeVisible({ timeout: 15_000 });
    expect(await page.evaluate(() => localStorage.getItem('teyrano_token'))).toBeNull();
    expect(calls).toContain('POST /privacy/deletion/del-e2e-1/execute');
  });

  test('cancelling re-reads the status instead of assuming it worked', async ({ page }) => {
    const { hits } = await openPrivacyTab(page, {
      'GET /privacy/deletion': (hit) =>
        // The first read still holds the request; the re-read after cancelling
        // reports none, which is what the UI must then show.
        ({ status: 200, body: deletionStatus(hit === 1 ? pendingRequest('2056-01-01T00:00:00Z') : null) }),
      'POST /privacy/deletion/del-e2e-1/cancel': {
        status: 200,
        body: { ...pendingRequest('2056-01-01T00:00:00Z'), status: 'cancelled' },
      },
    });

    await page.getByRole('button', { name: 'Cancel the request' }).click();

    await expect(page.getByText(/Deletion cancelled/)).toBeVisible();
    await expect(page.getByLabel('Confirm your password')).toBeVisible();
    expect(hits['GET /privacy/deletion']).toBe(2);
  });

  test('the public preview no longer claims these endpoints do not exist', async ({ page }) => {
    const html = await (await page.request.get('/')).text();

    expect(html).toContain('Privacy &amp; Consent');
    expect(html).not.toContain('no data-export endpoint');
    expect(html).not.toContain('no self-service deletion');
  });
});
