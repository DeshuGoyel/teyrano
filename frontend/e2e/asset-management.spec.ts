import { expect, Page, Route, test } from '@playwright/test';
import type { RentalAssetRecord } from '../src/types/api';

/**
 * Slice S47: Post-Closing Rental Yield & NRI Asset Management Desk E2E Journey
 *
 * Verifies tenancy terms tracking, non-resident withholding tax estimation,
 * gross and net yield calculations with zero page errors and strict statutory honesty.
 */

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'possession',
  agreed_price: 3200000,
  currency: 'AED',
  earnest_money_amount: 320000,
  earnest_money_status: 'completed',
  escrow_partner: 'First Abu Dhabi Trust Escrow',
  escrow_reference: 'ESC-2026-DXB-9021',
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
    { id: 'm-1', title: 'Asset Handover & Leasing Desk', stage: 'possession', status: 'completed' },
  ],
  documents: [],
  messages: [],
};

const rentalAssetState: RentalAssetRecord = {
  id: 'rent-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_id: 'prop-00000000-0000-0000-0000-000000000001',
  owner_id: USER.id,
  lease_status: 'vacant',
  tenant_name: null,
  tenant_email: null,
  lease_start_date: null,
  lease_end_date: null,
  annual_rent: 0,
  currency: 'AED',
  security_deposit_amount: 0,
  security_deposit_status: 'held_in_escrow',
  registration_authority_ref: null,
  annual_hoa_maintenance: 0,
  annual_property_insurance: 0,
  property_management_fee: 0,
  withholding_tax_pct: 0,
  gross_yield_pct: 0,
  net_yield_pct: 0,
  net_annual_income: 0,
  notes: null,
  created_at: '2026-11-21T10:00:00Z',
  updated_at: '2026-11-21T10:00:00Z',
  disclaimer:
    'Teyrano is a technology platform and does not manage properties, collect tenant rents, or hold security deposits. All yields and tax deductions (such as Indian Section 195 TDS) are estimates for cross-border planning.',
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

    // Asset Management Endpoints
    if (url.includes('/asset-management/compute-yield') && method === 'POST') {
      const payload = JSON.parse(req.postData() || '{}');
      const annualRent = payload.annual_rent || 0;
      const acqPrice = payload.acquisition_price || 3200000;
      const hoa = payload.annual_hoa_maintenance || 0;
      const ins = payload.annual_property_insurance || 0;
      const pm = payload.property_management_fee || 0;
      const taxRate = payload.withholding_tax_pct || 0;
      const expenses = hoa + ins + pm;
      const tax = (annualRent * taxRate) / 100;
      const net = annualRent - expenses - tax;
      const grossYield = acqPrice > 0 ? (annualRent / acqPrice) * 100 : 0;
      const netYield = acqPrice > 0 ? (net / acqPrice) * 100 : 0;
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          annual_rent: annualRent,
          acquisition_price: acqPrice,
          total_operating_expenses: expenses,
          withholding_tax_amount: tax,
          net_annual_income: net,
          gross_yield_pct: Number(grossYield.toFixed(2)),
          net_yield_pct: Number(netYield.toFixed(2)),
          currency: payload.currency || 'AED',
          tax_rule_notice: 'Statutory Section 195 TDS rate is 31.2% for non-residents of India.',
          disclaimer: rentalAssetState.disclaimer,
        }),
      });
    }

    if (url.includes('/asset-management') && method === 'PATCH') {
      const payload = JSON.parse(req.postData() || '{}');
      if (payload.lease_status !== undefined) rentalAssetState.lease_status = payload.lease_status;
      if (payload.tenant_name !== undefined) rentalAssetState.tenant_name = payload.tenant_name;
      if (payload.tenant_email !== undefined) rentalAssetState.tenant_email = payload.tenant_email;
      if (payload.lease_start_date !== undefined) rentalAssetState.lease_start_date = payload.lease_start_date;
      if (payload.lease_end_date !== undefined) rentalAssetState.lease_end_date = payload.lease_end_date;
      if (payload.annual_rent !== undefined) rentalAssetState.annual_rent = payload.annual_rent;
      if (payload.security_deposit_amount !== undefined) rentalAssetState.security_deposit_amount = payload.security_deposit_amount;
      if (payload.security_deposit_status !== undefined) rentalAssetState.security_deposit_status = payload.security_deposit_status;
      if (payload.registration_authority_ref !== undefined) rentalAssetState.registration_authority_ref = payload.registration_authority_ref;
      if (payload.annual_hoa_maintenance !== undefined) rentalAssetState.annual_hoa_maintenance = payload.annual_hoa_maintenance;
      if (payload.annual_property_insurance !== undefined) rentalAssetState.annual_property_insurance = payload.annual_property_insurance;
      if (payload.property_management_fee !== undefined) rentalAssetState.property_management_fee = payload.property_management_fee;
      if (payload.withholding_tax_pct !== undefined) rentalAssetState.withholding_tax_pct = payload.withholding_tax_pct;

      // Calculate yields based on DEAL_ROOM.agreed_price
      const acqPrice = DEAL_ROOM.agreed_price;
      const rent = rentalAssetState.annual_rent;
      const hoa = rentalAssetState.annual_hoa_maintenance;
      const ins = rentalAssetState.annual_property_insurance;
      const pm = rentalAssetState.property_management_fee;
      const taxRate = rentalAssetState.withholding_tax_pct;
      const expenses = hoa + ins + pm;
      const tax = (rent * taxRate) / 100;
      rentalAssetState.net_annual_income = rent - expenses - tax;
      rentalAssetState.gross_yield_pct = acqPrice > 0 ? (rent / acqPrice) * 100 : 0;
      rentalAssetState.net_yield_pct = acqPrice > 0 ? (rentalAssetState.net_annual_income / acqPrice) * 100 : 0;
      rentalAssetState.updated_at = new Date().toISOString();

      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rentalAssetState) });
    }

    if (url.includes('/asset-management') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rentalAssetState) });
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

test.describe('Slice S47: Rental Yield & NRI Asset Management Desk', () => {
  test('updates tenancy agreement, calculates net yield and verifies statutory honesty disclaimer', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await installApiMocks(page);

    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s47-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    // 1. Visit Deal Room in App
    await page.goto('/app.html#/deal-room');
    await expect(page.locator('h2:has-text("Deal Room & Milestones")')).toBeVisible({ timeout: 10000 });

    // 2. Open Rental Yield & Asset Desk tab
    const assetTab = page.locator('button[aria-label="Rental Yield & Asset Desk"]');
    await expect(assetTab).toBeVisible({ timeout: 10000 });
    await assetTab.click();

    // 3. Verify desk header and honesty notice
    await expect(page.locator('h3:has-text("Post-Closing Rental Yield & NRI Asset Management Desk")')).toBeVisible();
    await expect(
      page.locator('text=Teyrano is a technology platform and does not manage properties, collect tenant rents, or hold security deposits.')
    ).toBeVisible();

    // 4. Initial status check
    await expect(page.locator('span:has-text("Vacant")').first()).toBeVisible();

    // 5. Open Update Lease modal
    const updateBtn = page.getByRole('button', { name: 'Update Lease Terms' });
    await expect(updateBtn).toBeVisible();
    await updateBtn.click();

    await expect(page.locator('h3:has-text("Update Lease Terms & NRI Expenses")')).toBeVisible();

    // 6. Fill in lease and operating costs
    await page.selectOption('select', 'active_lease');
    await page.fill('input[placeholder="e.g. EJARI-2026-9921"]', 'EJARI-2026-DXB-8831');
    await page.fill('input[placeholder="Full Name"]', 'Marcus Vance');
    await page.fill('input[placeholder="tenant@example.com"]', 'marcus.v@corporate.ae');

    // Numbers
    const annualRentInput = page.locator('input[type="number"]').nth(0);
    await annualRentInput.fill('180000');

    const depositInput = page.locator('input[type="number"]').nth(1);
    await depositInput.fill('15000');

    const taxInput = page.locator('input[type="number"]').nth(2);
    await taxInput.fill('0');

    const hoaInput = page.locator('input[type="number"]').nth(3);
    await hoaInput.fill('12000');

    const insInput = page.locator('input[type="number"]').nth(4);
    await insInput.fill('3000');

    const pmInput = page.locator('input[type="number"]').nth(5);
    await pmInput.fill('8000');

    // Submit modal
    await page.click('button:has-text("Save Lease Terms")');

    // 7. Verify updated state in the UI
    await expect(page.locator('text=Marcus Vance')).toBeVisible();
    await expect(page.locator('text=EJARI-2026-DXB-8831')).toBeVisible();
    await expect(page.locator('span:has-text("Active Lease")').first()).toBeVisible();

    // Verify gross and net yield calculations:
    // Gross: 180,000 / 3,200,000 = 5.63%
    // Net: (180,000 - 23,000) / 3,200,000 = 157,000 / 3,200,000 = 4.91%
    await expect(page.locator('text=5.63%')).toBeVisible();
    await expect(page.locator('text=4.91%')).toBeVisible();

    // 8. Assert zero uncaught browser page errors
    expect(pageErrors).toEqual([]);
  });
});
