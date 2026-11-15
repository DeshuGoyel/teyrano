import { expect, Page, Route, test } from '@playwright/test';

const ADMIN = {
  id: 'admin-e2e-1',
  email: 'admin@example.test',
  name: 'Platform Admin',
  is_admin: true,
  created_at: '2026-01-04T09:00:00Z',
};
const MEMBER = { ...ADMIN, id: 'member-e2e-1', email: 'member@example.test', name: 'Workspace Member', is_admin: false };
const WORKSPACE = {
  id: 'ws-license-e2e-1',
  name: 'License Review Workspace',
  owner_id: ADMIN.id,
  plan: 'pro',
  role: 'owner',
  created_at: '2026-01-04T09:00:00Z',
};
const STATS = {
  workspace_id: WORKSPACE.id, plan: 'pro', member_count: 1, document_count: 0,
  indexed_document_count: 0, chunk_count: 0, transcript_count: 0, chat_session_count: 0,
  message_count: 0, task_count: 0, open_task_count: 0, report_count: 0, memory_count: 0,
  consented_memory_count: 0, integration_count: 0,
};
const USAGE = {
  workspace_count: 1, user_count: 1, document_count: 0, indexed_chunk_count: 0,
  chat_session_count: 0, failed_job_count: 0,
};
const HEALTH = {
  status: 'healthy', environment: 'test', database: 'connected', redis: 'not_configured',
  storage: 'local', timestamp: '2026-11-15T00:00:00Z',
};
const PROFILE = {
  agent_id: 'agent-review-1', display_name: 'Eligible Agent', license_number: 'LIC-1042',
  license_country: 'IN', license_state: 'Maharashtra',
};

type Stub = { status: number; body: unknown };
type QueueStub = Stub | ((hit: number) => Stub);

async function openSettings(page: Page, options: {
  isAdmin?: boolean;
  queue?: QueueStub;
  decisions?: Stub;
} = {}) {
  const currentUser = options.isAdmin === false ? MEMBER : ADMIN;
  const calls: string[] = [];
  const decisionBodies: unknown[] = [];
  let queueHits = 0;
  await page.addInitScript(() => localStorage.setItem('teyrano_token', 'e2e-admin-session'));
  await page.route('**/api/v1/**', (route: Route) => {
    const url = new URL(route.request().url());
    const key = `${route.request().method()} ${url.pathname.replace(/^\/api\/v1/, '')}`;
    calls.push(key);

    let stub: Stub = { status: 200, body: [] };
    if (key === 'GET /auth/me') stub = { status: 200, body: currentUser };
    else if (key === 'GET /workspaces') stub = { status: 200, body: [WORKSPACE] };
    else if (key === `GET /workspaces/${WORKSPACE.id}/stats`) stub = { status: 200, body: STATS };
    else if (key === `GET /workspaces/${WORKSPACE.id}/members`) stub = { status: 200, body: [] };
    else if (key === 'GET /health') stub = { status: 200, body: HEALTH };
    else if (key === 'GET /admin/usage') stub = { status: 200, body: USAGE };
    else if (key === 'GET /admin/audit' || key === 'GET /agents/applications') stub = { status: 200, body: [] };
    else if (key === 'GET /agents/admin/license-verification-queue') {
      queueHits += 1;
      const entry = options.queue ?? { status: 200, body: [] };
      stub = typeof entry === 'function' ? entry(queueHits) : entry;
    } else if (key === 'POST /agents/admin/profiles/agent-review-1/license-verification') {
      decisionBodies.push(route.request().postDataJSON());
      stub = options.decisions ?? {
        status: 200,
        body: { agent_id: PROFILE.agent_id, decision: 'approve', license_verified: true },
      };
    }

    return route.fulfill({ status: stub.status, contentType: 'application/json', body: JSON.stringify(stub.body) });
  });
  await page.goto('/app.html#/settings');
  await expect(page.getByRole('heading', { name: 'Workspace Settings & Administration' })).toBeVisible();
  return { calls, decisionBodies, queueHits };
}

test.describe('platform-admin agent license review', () => {
  test('hides the private panel from non-admins and does not request its queue', async ({ page }) => {
    const { calls } = await openSettings(page, { isAdmin: false });

    await expect(page.getByRole('heading', { name: 'Agent license review' })).toHaveCount(0);
    expect(calls).not.toContain('GET /agents/admin/license-verification-queue');
  });

  test('shows queue rows and submits an explicit approval with evidence and reason', async ({ page }) => {
    const { calls, decisionBodies } = await openSettings(page, {
      queue: (hit) => ({ status: 200, body: hit === 1 ? [PROFILE] : [] }),
    });

    await expect(page.getByText('Eligible Agent', { exact: true })).toBeVisible();
    await expect(page.getByText('LIC-1042')).toBeVisible();
    const reviewCard = page.getByRole('article').filter({ hasText: 'Eligible Agent' });
    await reviewCard.getByLabel('Evidence reference', { exact: true }).fill('regulator-entry-1042');
    await reviewCard.getByLabel('Reason for approval').fill('Matched the official license record');
    await page.getByRole('button', { name: 'Approve license for Eligible Agent' }).click();

    await expect(page.getByText('No eligible license profiles are waiting for review.')).toBeVisible();
    expect(calls).toContain('GET /agents/admin/license-verification-queue');
    expect(calls).not.toContain('GET /agents/search');
    expect(decisionBodies).toEqual([{
      decision: 'approve',
      evidence_reference: 'regulator-entry-1042',
      reason: 'Matched the official license record',
    }]);
  });

  test('shows a real empty state for an empty admin queue', async ({ page }) => {
    await openSettings(page, { queue: { status: 200, body: [] } });

    await expect(page.getByText('No eligible license profiles are waiting for review.')).toBeVisible();
  });

  test('shows queue errors and lets an administrator retry', async ({ page }) => {
    const { calls } = await openSettings(page, {
      queue: (hit) => hit === 1
        ? { status: 503, body: { detail: 'Review queue unavailable' } }
        : { status: 200, body: [] },
    });

    await expect(page.getByRole('alert').filter({ hasText: 'Review queue unavailable' })).toBeVisible();
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page.getByText('No eligible license profiles are waiting for review.')).toBeVisible();
    expect(calls.filter((call) => call === 'GET /agents/admin/license-verification-queue')).toHaveLength(2);
  });

  test('submits explicit revocation through the existing decision route', async ({ page }) => {
    const { calls, decisionBodies } = await openSettings(page, { queue: { status: 200, body: [] } });

    await page.getByLabel('Agent profile ID').fill(PROFILE.agent_id);
    await page.getByLabel('Evidence reference', { exact: true }).last().fill('regulator-alert-1042');
    await page.getByLabel('Reason for revocation').fill('The regulator reports this license has expired');
    await page.getByRole('button', { name: 'Revoke license verification' }).click();

    await expect(page.getByText('No eligible license profiles are waiting for review.')).toBeVisible();
    expect(calls).toContain('POST /agents/admin/profiles/agent-review-1/license-verification');
    expect(decisionBodies).toEqual([{
      decision: 'revoke',
      evidence_reference: 'regulator-alert-1042',
      reason: 'The regulator reports this license has expired',
    }]);
  });
});
