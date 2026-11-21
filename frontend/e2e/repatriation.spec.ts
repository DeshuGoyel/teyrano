import { expect, Page, Route, test } from '@playwright/test';
import type { RepatriationDeskRecord } from '../src/types/api';

/**
 * Slice S48: Capital Gains Tax (CGT) & Repatriation (Form 15CA/CB) Desk E2E Journey
 *
 * Verifies capital gains calculations, statutory Form 15CA/15CB filings,
 * Authorized Dealer bank remittance tracking with zero page errors and strict statutory honesty.
 */

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'possession',
  agreed_price: 45000000,
  currency: 'INR',
  earnest_money_amount: 4500000,
  earnest_money_status: 'completed',
  escrow_partner: 'Standard Chartered Escrow Services',
  escrow_reference: 'ESC-2026-IN-9021',
  is_active: true,
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

const DEAL_ROOM_DETAIL = {
  ...DEAL_ROOM,
  participants: [
    {
      id: 'part-1',
      user_id: 'user-00000000-0000-0000-0000-000000000001',
      role: 'buyer',
      is_active: true,
      user: { id: 'user-00000000-0000-0000-0000-000000000001', name: 'Buyer Test', email: 'buyer@teyrano.example' },
    },
    {
      id: 'part-2',
      user_id: 'user-00000000-0000-0000-0000-000000000002',
      role: 'seller',
      is_active: true,
      user: { id: 'user-00000000-0000-0000-0000-000000000002', name: 'Seller Test', email: 'seller@teyrano.example' },
    },
  ],
  milestones: [
    { id: 'm-1', title: 'Asset Handover & Repatriation Desk', stage: 'possession', status: 'completed' },
  ],
  documents: [],
  messages: [],
};

const repatRecordState: RepatriationDeskRecord = {
  id: 'repat-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_id: 'prop-00000000-0000-0000-0000-000000000001',
  owner_id: USER.id,
  status: 'draft',
  currency: 'INR',
  acquisition_date: null,
  acquisition_cost: 45000000,
  sale_date: null,
  projected_sale_price: 45000000,
  holding_period_months: 0,
  is_long_term: false,
  estimated_capital_gain: 0,
  applicable_tax_rate_pct: 12.5,
  estimated_cgt_amount: 0,
  section_195_tds_pct: 20.0,
  form_15cb_ca_name: null,
  form_15cb_udin: null,
  form_15cb_cert_date: null,
  form_15ca_ack_number: null,
  form_15ca_filing_date: null,
  ad_bank_name: null,
  ad_bank_branch: null,
  remittance_currency: 'USD',
  remittance_amount_fc: 0,
  remittance_fx_rate: 86.5,
  notes: null,
  created_at: '2026-11-21T10:00:00Z',
  updated_at: '2026-11-21T10:00:00Z',
  disclaimer:
    'Teyrano is a technology platform and not a Chartered Accountant, tax practitioner, or Authorized Dealer bank. All capital gains estimates and Form 15CA/CB compliance checklists are indicative figures based on statutory tax rules for cross-border planning.',
};

async function installApiMocks(page: Page) {
  await page.route('**/api/v1/**', async (route: Route) => {
    const req = route.request();
    const url = req.url();
    const method = req.method();

    if (url.includes('/auth/me')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USER) });
    }
    if (url.includes('/workspaces/current')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(WS) });
    }
    if (url.includes('/workspaces')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([WS]) });
    }
    if (url.includes('/deals/offers/my')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }
    if (url.includes('/conveyancing/requests')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }

    // Repatriation Endpoints
    if (url.includes('/repatriation/calculate-cgt') && method === 'POST') {
      const payload = JSON.parse(req.postData() || '{}');
      const acqCost = payload.acquisition_cost || 45000000;
      const salePrice = payload.projected_sale_price || 60000000;
      const gain = Math.max(0, salePrice - acqCost);
      const taxRate = payload.applicable_tax_rate_pct || 12.5;
      const tax = (gain * taxRate) / 100;
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          holding_period_months: 36,
          is_long_term: true,
          net_sale_consideration: salePrice,
          total_cost_of_acquisition: acqCost,
          estimated_capital_gain: gain,
          applicable_tax_rate_pct: taxRate,
          estimated_cgt_amount: tax,
          section_195_tds_pct: 20.0,
          estimated_section_195_tds_amount: (salePrice * 20.0) / 100,
          currency: payload.currency || 'INR',
          fema_repatriation_eligible: true,
          tax_rule_notice: 'Statutory Section 112 LTCG rate is 12.5% for immovable property.',
          disclaimer: repatRecordState.disclaimer,
        }),
      });
    }

    if (url.includes('/repatriation') && method === 'PATCH') {
      const payload = JSON.parse(req.postData() || '{}');
      if (payload.status !== undefined) repatRecordState.status = payload.status;
      if (payload.acquisition_date !== undefined) repatRecordState.acquisition_date = payload.acquisition_date;
      if (payload.acquisition_cost !== undefined) repatRecordState.acquisition_cost = payload.acquisition_cost;
      if (payload.sale_date !== undefined) repatRecordState.sale_date = payload.sale_date;
      if (payload.projected_sale_price !== undefined) repatRecordState.projected_sale_price = payload.projected_sale_price;
      if (payload.applicable_tax_rate_pct !== undefined) repatRecordState.applicable_tax_rate_pct = payload.applicable_tax_rate_pct;
      if (payload.section_195_tds_pct !== undefined) repatRecordState.section_195_tds_pct = payload.section_195_tds_pct;
      if (payload.form_15cb_ca_name !== undefined) repatRecordState.form_15cb_ca_name = payload.form_15cb_ca_name;
      if (payload.form_15cb_udin !== undefined) repatRecordState.form_15cb_udin = payload.form_15cb_udin;
      if (payload.form_15cb_cert_date !== undefined) repatRecordState.form_15cb_cert_date = payload.form_15cb_cert_date;
      if (payload.form_15ca_ack_number !== undefined) repatRecordState.form_15ca_ack_number = payload.form_15ca_ack_number;
      if (payload.form_15ca_filing_date !== undefined) repatRecordState.form_15ca_filing_date = payload.form_15ca_filing_date;
      if (payload.ad_bank_name !== undefined) repatRecordState.ad_bank_name = payload.ad_bank_name;
      if (payload.ad_bank_branch !== undefined) repatRecordState.ad_bank_branch = payload.ad_bank_branch;
      if (payload.remittance_currency !== undefined) repatRecordState.remittance_currency = payload.remittance_currency;
      if (payload.remittance_fx_rate !== undefined) repatRecordState.remittance_fx_rate = payload.remittance_fx_rate;

      // Calculate CGT: 60M - 45M = 15M; CGT @ 12.5% = 1.875M
      repatRecordState.holding_period_months = 36;
      repatRecordState.is_long_term = true;
      repatRecordState.estimated_capital_gain = 15000000;
      repatRecordState.estimated_cgt_amount = 1875000;
      repatRecordState.remittance_amount_fc = Math.round((60000000 - 1875000) / (repatRecordState.remittance_fx_rate || 86.5));
      repatRecordState.updated_at = new Date().toISOString();

      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(repatRecordState) });
    }

    if (url.includes('/repatriation') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(repatRecordState) });
    }

    // Default Deal Room endpoints
    if (url.includes(`/deals/rooms/${DEAL_ROOM.id}`)) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(DEAL_ROOM_DETAIL) });
    }
    if (url.includes('/deals/rooms')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([DEAL_ROOM]) });
    }

    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
  });
}

test.describe('Slice S48: Capital Gains & Repatriation Desk', () => {
  test('updates exit valuation, tracks Form 15CA/CB compliance and verifies statutory honesty disclaimer', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await installApiMocks(page);

    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s48-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    // 1. Visit Deal Room in App
    await page.goto('/app.html#/deal-room');
    await expect(page.locator('h2:has-text("Deal Room & Milestones")')).toBeVisible({ timeout: 10000 });

    // 2. Open Repatriation & Tax Desk tab
    const repatTab = page.locator('button[aria-label="Repatriation & Tax Desk"]');
    await expect(repatTab).toBeVisible({ timeout: 10000 });
    await repatTab.click();

    // 3. Verify desk header and honesty notice
    await expect(page.locator('h3:has-text("Capital Gains Tax & NRI Repatriation Desk")')).toBeVisible();
    await expect(
      page.locator('text=Teyrano is a technology platform and not a Chartered Accountant, tax practitioner, or Authorized Dealer bank.')
    ).toBeVisible();

    // 4. Initial status check
    await expect(page.locator('span:has-text("Draft")').first()).toBeVisible();

    // 5. Open Update Terms modal
    const updateBtn = page.getByRole('button', { name: 'Update Tax & Remittance Terms' });
    await expect(updateBtn).toBeVisible();
    await updateBtn.click();

    await expect(page.locator('h3:has-text("Update Capital Gains & 15CA/CB Repatriation")')).toBeVisible();

    // 6. Fill in valuation, 15CA/CB compliance, and bank details
    await page.selectOption('select >> nth=0', 'form_15ca_filed');
    await page.selectOption('select >> nth=1', 'USD');

    await page.fill('input[type="date"] >> nth=0', '2023-01-15');
    await page.fill('input[type="number"] >> nth=0', '45000000');

    await page.fill('input[type="date"] >> nth=1', '2026-06-15');
    await page.fill('input[type="number"] >> nth=1', '60000000');

    await page.fill('input[type="number"] >> nth=2', '12.5');
    await page.fill('input[type="number"] >> nth=3', '20.0');

    await page.fill('input[placeholder="e.g. R. Sharma & Co., Chartered Accountants"]', 'R. Sharma & Co., Chartered Accountants');
    await page.fill('input[placeholder="UDIN #"]', '26042188AAAAAB9921');
    await page.fill('input[placeholder="e.g. 15CA-2026-MUM-992140"]', '15CA-2026-MUM-992140');
    await page.fill('input[type="date"] >> nth=2', '2026-06-19');

    await page.fill('input[placeholder="e.g. HDFC Bank"]', 'HDFC Bank');
    await page.fill('input[placeholder="e.g. Fort, Mumbai"]', 'Fort, Mumbai');
    await page.fill('input[placeholder="e.g. 86.5"]', '86.5');

    // Submit modal
    await page.click('button:has-text("Save Repatriation Terms")');

    // 7. Verify updated state in the UI
    await expect(page.locator('text=R. Sharma & Co., Chartered Accountants')).toBeVisible();
    await expect(page.locator('text=26042188AAAAAB9921')).toBeVisible();
    await expect(page.locator('text=15CA-2026-MUM-992140')).toBeVisible();
    await expect(page.locator('text=HDFC Bank')).toBeVisible();
    await expect(page.locator('text=Long-Term (Sec 112)')).toBeVisible();

    // 8. Assert zero uncaught browser page errors
    expect(pageErrors).toEqual([]);
  });
});
