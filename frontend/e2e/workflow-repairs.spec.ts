import { expect, test } from '@playwright/test';

for (const pipelineFailure of [false, true]) {
  test(`CRM creates missing pipeline before lead; setup failure=${pipelineFailure}`, async ({ page }) => {
    let contacts = 0;
    let leads = 0;
    await page.addInitScript(() => localStorage.setItem('teyrano_token', 'repair-test-session'));
    await page.route('**/api/v1/**', async (route) => {
      const path = new URL(route.request().url()).pathname.replace('/api/v1', '');
      const post = route.request().method() === 'POST';
      let body: unknown = [];
      let status = 200;
      if (path === '/auth/me') body = { id: 'u', name: 'Repair User', email: 'repair@example.test', is_admin: false };
      if (path === '/workspaces') body = [{ id: 'w', name: 'Repair workspace', role: 'owner', plan: 'free' }];
      if (path === '/crm/dashboard') body = { active_leads: 0, conversion_rate: 0 };
      if (path === '/crm/pipelines' && post) {
        expect(route.request().postDataJSON()).toMatchObject({ pipeline_type: 'selling' });
        body = pipelineFailure ? { detail: 'Pipeline setup unavailable' } : { id: 'created-pipeline' };
        status = pipelineFailure ? 503 : 201;
      }
      if (path === '/crm/contacts' && post) { contacts++; body = { id: 'created-contact' }; status = 201; }
      if (path === '/crm/leads' && post) {
        leads++;
        expect(route.request().postDataJSON()).toMatchObject({ pipeline_id: 'created-pipeline', contact_id: 'created-contact' });
        body = { id: 'created-lead' }; status = 201;
      }
      await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    });
    await page.goto('/app.html#/crm');
    await page.getByRole('button', { name: 'New Lead / Contact', exact: true }).click();
    await page.getByLabel('First name', { exact: true }).fill('Repair Buyer');
    await page.getByRole('button', { name: 'Add lead to pipeline', exact: true }).click();
    if (pipelineFailure) {
      await expect(page.getByText('Pipeline setup unavailable', { exact: true })).toBeVisible();
      expect(contacts).toBe(0); expect(leads).toBe(0);
    } else {
      await expect(page.getByText('Repair Buyer', { exact: true }).first()).toBeVisible();
      expect(contacts).toBe(1); expect(leads).toBe(1);
    }
  });
}
