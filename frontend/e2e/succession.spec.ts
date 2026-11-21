import { expect, Page, Route, test } from '@playwright/test';
import type { EstateSuccessionRecord } from '../src/types/api';

/**
 * Slice S49: Cross-Border Estate Succession & Will Registration Desk E2E Journey
 *
 * Verifies statutory will registration, DIFC non-Muslim wills jurisdiction,
 * beneficiary quota allocation, executor safe custody vault, and statutory honesty disclaimer.
 */

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'possession',
  agreed_price: 25000000,
  currency: 'AED',
  earnest_money_amount: 2500000,
  earnest_money_status: 'completed',
  escrow_partner: 'Emirates NBD Escrow Trust',
  escrow_reference: 'ESC-2026-AE-7721',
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
    { id: 'm-1', title: 'Estate Succession & Will Registration', stage: 'possession', status: 'completed' },
  ],
  documents: [],
  messages: [],
};

const successionRecordState: EstateSuccessionRecord = {
  id: 'succ-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_id: 'prop-00000000-0000-0000-0000-000000000001',
  owner_id: USER.id,
  status: 'draft',
  jurisdiction: 'AE_DIFC',
  registry_authority: 'DIFC Wills Service Centre',
  will_registration_ref: null,
  registration_date: null,
  primary_beneficiary_name: null,
  primary_beneficiary_relationship: null,
  primary_beneficiary_allocation_pct: 100.0,
  contingent_beneficiary_name: null,
  contingent_beneficiary_allocation_pct: 0.0,
  executor_name: null,
  executor_contact: null,
  custody_location: null,
  witness_count: 0,
  is_notarized: false,
  notes: null,
  created_at: '2026-11-21T10:00:00Z',
  updated_at: '2026-11-21T10:00:00Z',
  statutory_disclaimer:
    'Teyrano provides technology recordkeeping and document templates, not legal representation, formal probate administration, or statutory will execution. Cross-border estate succession plans must be executed before accredited legal authorities in the governing jurisdiction.',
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
    if (url.includes('/notifications')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }
    if (url.includes('/fx/rates')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          source: 'static',
          fetched_at: '2026-11-21T10:00:00Z',
          usd_per_unit: { USD: 1.0, AED: 0.272, INR: 0.0116, GBP: 1.25 },
        }),
      });
    }

    if (url.includes('/succession')) {
      if (method === 'PATCH') {
        const payload = req.postDataJSON() || {};
        Object.assign(successionRecordState, payload, { updated_at: new Date().toISOString() });
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(successionRecordState),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(successionRecordState),
      });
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

test.describe('Slice S49: Estate Succession & Will Registration Desk', () => {
  test('navigates to deal room, reviews succession desk, and updates registered will details', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await installApiMocks(page);

    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s49-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    // 1. Visit Deal Room in App
    await page.goto('/app.html#/deal-room');
    await expect(page.locator('h2:has-text("Deal Room & Milestones")')).toBeVisible({ timeout: 10000 });

    // 2. Open Estate & Succession Desk tab
    const succTab = page.locator('button[aria-label="Estate & Succession Desk"]');
    await expect(succTab).toBeVisible({ timeout: 10000 });
    await succTab.click();

    // 3. Verify Tab Header & Honest Disclaimer
    await expect(page.locator('h3:has-text("Cross-Border Estate Succession & Will Desk")')).toBeVisible();
    await expect(
      page.locator('text=Teyrano provides technology recordkeeping and document templates, not legal representation')
    ).toBeVisible();

    // 4. Verify 3 Cards are visible in draft state
    await expect(page.locator('h4:has-text("Will Registration & Registry")')).toBeVisible();
    await expect(page.locator('h4:has-text("Beneficiaries & Allocations")')).toBeVisible();
    await expect(page.locator('h4:has-text("Executor & Custody Vault")')).toBeVisible();
    await expect(page.getByText('Draft / Unregistered')).toBeVisible();
    await expect(page.getByText('Not Nominated')).toBeVisible();

    // 5. Open Update Will & Beneficiaries modal
    const updateBtn = page.locator('button[aria-label="Update Will & Beneficiaries"]');
    await expect(updateBtn).toBeVisible();
    await updateBtn.click();

    // Modal should be visible
    await expect(page.getByText('Update Cross-Border Will & Succession')).toBeVisible();

    // Fill in registration reference and beneficiaries
    await page.getByPlaceholder('e.g. DIFC-WSC-2026-9812').fill('DIFC-WSC-2026-9812');
    await page.getByPlaceholder('e.g. Priya Sharma').fill('Priya Sharma');
    await page.getByPlaceholder('e.g. Spouse / Child / Sibling').fill('Spouse');
    await page.getByPlaceholder('e.g. Emirates Legal Custody Partners LLP').fill('Emirates Legal Custody Partners LLP');

    // Submit modal
    const saveBtn = page.getByRole('button', { name: 'Save Will & Beneficiaries' });
    await expect(saveBtn).toBeVisible();
    await saveBtn.click();

    // Verify cards updated with newly registered will info
    await expect(page.getByText('DIFC-WSC-2026-9812')).toBeVisible();
    await expect(page.getByText('Priya Sharma')).toBeVisible();
    await expect(page.getByText('Emirates Legal Custody Partners LLP')).toBeVisible();

    // Confirm no uncaught page errors
    expect(pageErrors).toEqual([]);
  });
});
