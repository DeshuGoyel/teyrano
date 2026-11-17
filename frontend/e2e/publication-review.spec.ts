import { expect, test, type Page } from '@playwright/test';

const item = {
  listing_id: 'review-home', title: 'Consent review home', city: 'Mumbai', country: 'IN', listing_status: 'active',
  consent_verified: false, source: null, is_available: null, is_demo: false, location_supported: true,
  reviewed_at: null, evidence_reference: null, review_reason: null,
};
async function open(page: Page, admin = true, fail = false) {
  const decisions: Record<string, unknown>[] = [];
  let approved = false;
  let queueCalls = 0;
  await page.addInitScript(() => localStorage.setItem('teyrano_token', 'review-session'));
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    let body: unknown = [];
    if (path.endsWith('/auth/me')) body = { id: 'admin', email: 'admin@example.test', name: 'Operator', is_admin: admin };
    else if (path.endsWith('/workspaces')) body = [{ id: 'ws', name: 'Workspace', owner_id: 'admin', role: 'owner', plan: 'pro' }];
    else if (path.endsWith('/health')) body = { status: 'healthy', database: 'connected', redis: 'not_configured', storage: 'local' };
    else if (path.endsWith('/stats')) body = { workspace_id: 'ws', plan: 'pro', member_count: 1,
      document_count: 0, indexed_document_count: 0, chunk_count: 0, transcript_count: 0,
      chat_session_count: 0, message_count: 0, task_count: 0, open_task_count: 0,
      report_count: 0, memory_count: 0, consented_memory_count: 0, integration_count: 0 };
    else if (path.endsWith('/admin/usage')) body = { workspace_count: 1, user_count: 1,
      document_count: 0, indexed_chunk_count: 0, chat_session_count: 0, failed_job_count: 0 };
    else if (path.endsWith('/admin/listing-publications')) {
      queueCalls += 1;
      if (fail && queueCalls === 1) return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ detail: 'Consent queue unavailable' }) });
      body = { items: [{ ...item, consent_verified: approved }], page: 1, total: 1, limit: 20 };
    } else if (path.endsWith('/admin/listing-publications/review-home')) {
      const payload = route.request().postDataJSON() as Record<string, unknown>;
      decisions.push(payload);
      approved = payload.decision === 'approve';
      body = { ...item, consent_verified: approved };
    }
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
  });
  await page.goto('/app.html#/settings');
  await expect(page.getByRole('heading', { name: 'Workspace Settings & Administration' })).toBeVisible();
  return { decisions, calls: () => queueCalls };
}

test('operator explicitly reviews evidence before approval and can revoke without invented checks', async ({ page }) => {
  const { decisions } = await open(page);
  const card = page.getByRole('article', { name: 'Consent review for Consent review home' });
  await expect(card.getByRole('button', { name: 'Approve consent' })).toBeDisabled();
  await card.getByLabel('Provider source').selectOption('owner-provided');
  await card.getByLabel('Private consent evidence reference').fill('PRIVATE-PERMISSION-REF');
  await card.getByLabel('Decision reason').fill('Provider permission reviewed');
  await card.getByLabel("I reviewed this provider's permission to publish this listing.").check();
  await card.getByRole('button', { name: 'Approve consent' }).click();
  await expect(card.getByRole('status')).toContainText('Consent approval recorded');
  expect(decisions[0]).toMatchObject({ decision: 'approve', evidence_reference: 'PRIVATE-PERMISSION-REF',
    acknowledge_consent_review: true, is_available: null });
  expect(decisions[0]).not.toHaveProperty('reviewed_by');
  expect(decisions[0]).not.toHaveProperty('approx_lat');
  await card.getByRole('button', { name: 'Revoke consent' }).click();
  await expect(card.getByRole('status')).toContainText('Consent revoked');
  expect(decisions[1]?.decision).toBe('revoke');
});

test('consent queue errors are retryable and do not create approvals', async ({ page }) => {
  const result = await open(page, true, true);
  await expect(page.getByRole('alert').filter({ hasText: 'Consent queue unavailable' })).toBeVisible();
  await page.getByRole('button', { name: 'Refresh consent queue' }).click();
  await expect(page.getByRole('article', { name: 'Consent review for Consent review home' })).toBeVisible();
  expect(result.decisions).toEqual([]);
});

test('ordinary workspace owners cannot see or request the platform consent queue', async ({ page }) => {
  const result = await open(page, false);
  await expect(page.getByRole('heading', { name: 'Listing publication consent' })).toHaveCount(0);
  expect(result.calls()).toBe(0);
});
