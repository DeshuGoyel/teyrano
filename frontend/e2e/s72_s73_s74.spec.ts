import { expect, Page, Route, test } from '@playwright/test';
import type {
  SuccessionWillResponse,
  TenancyLeaseResponse,
  TaxResidencyResponse,
} from '../src/types/api';

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'conveyancing',
  agreed_price: 850000,
  currency: 'USD',
  earnest_money_amount: 85000,
  earnest_money_status: 'completed',
  escrow_partner: 'Standard Chartered Escrow Trust',
  escrow_reference: 'ESC-2026-DXB-9912',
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
  ],
  milestones: [
    { id: 'm-1', title: 'Earnest Money Deposit', stage: 'deposit', status: 'completed' },
    { id: 'm-2', title: 'Conveyancing & Succession', stage: 'conveyancing', status: 'in_progress' },
  ],
  documents: [],
  messages: [],
};

const willState: SuccessionWillResponse = {
  id: 'will-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  testator_user_id: USER.id,
  testator_full_name: 'Rajesh Sharma',
  jurisdiction: 'dubai_and_india',
  will_type: 'difc_registered_will',
  will_registration_number: null,
  executor_name: 'Al Tamimi Trust Services',
  executor_contact: 'trust@altamimi.example',
  beneficiaries_summary: 'Spouse 50%, Children 50%',
  probate_registry: 'difc_wills_registry',
  witness_count: 2,
  notarized: false,
  status: 'drafting',
  notes: 'Registered mirror will drafted for UAE and India assets.',
  statutory_disclaimer: 'Teyrano is a technology platform, NOT a legal practice or probate registry. Wills require formal witness execution and official registration with the DIFC Wills Service Centre or competent court. Teyrano NEVER holds customer funds.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

const tenancyState: TenancyLeaseResponse = {
  id: 'lease-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  landlord_user_id: USER.id,
  tenant_name: 'David Vance',
  tenant_email: 'david.vance@example.com',
  tenant_phone: '+971 50 123 4567',
  lease_start_date: '2026-12-01',
  lease_end_date: '2027-11-30',
  annual_rent_usd: 36000.0,
  security_deposit_usd: 3000.0,
  payment_frequency: 'quarterly',
  ejari_certificate_number: null,
  rent_collection_status: 'active',
  smart_cheques_count: 4,
  maintenance_deduction_usd: 0.0,
  notes: 'Annual tenancy lease managed under Ejari registration framework.',
  statutory_disclaimer: 'Teyrano is a technology platform, NOT a property brokerage or leasing agent. Tenancy contracts and Ejari registrations must comply with local real estate laws (Law No. 26 of 2007). Rent payments and deposits are settled directly between parties. Teyrano NEVER holds customer funds.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

const taxResidencyState: TaxResidencyResponse = {
  id: 'trc-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  applicant_user_id: USER.id,
  fiscal_year: '2026',
  origin_country: 'AE',
  target_tax_country: 'IN',
  trc_certificate_number: null,
  form_10f_filing_number: null,
  form_10f_status: 'pending',
  uae_fta_approval_number: null,
  dtaa_treaty_article: 'Article 13(4) - Capital Gains',
  statutory_withholding_rate_pct: 20.0,
  dtaa_relief_rate_pct: 0.0,
  net_tax_saved_usd: 50000.0,
  status: 'drafting',
  notes: 'DTAA Article 13 relief claim filed under UAE-India tax treaty.',
  statutory_disclaimer: 'Teyrano is a technology platform, NOT a tax advisory or government tax authority. Dual Tax Residency Certificates and Form 10F filings require official validation by the UAE Federal Tax Authority (FTA) and Indian Income Tax Department. Teyrano NEVER holds customer funds.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

async function installMocks(page: Page) {
  await page.route('**/api/v1/**', async (route: Route) => {
    const req = route.request();
    const url = req.url();
    const method = req.method();

    if (url.includes('/users/me')) {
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
    if (url.includes('/verifications/conveyance-requests') || url.includes('/deals/conveyancing/requests')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }
    if (url.includes('/deals/offers')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }

    // --- S72: Succession Will Desk ---
    if (url.includes('/succession-will/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      willState.status = payload.status ?? 'registered';
      willState.will_registration_number = payload.will_registration_number ?? 'DIFC-WILL-2026-991';
      willState.notarized = payload.notarized ?? true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(willState) });
    }
    if (url.includes('/succession-will') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(willState) });
    }

    // --- S73: Tenancy Lease Desk ---
    if (url.includes('/tenancy-lease/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      tenancyState.rent_collection_status = payload.rent_collection_status ?? 'active';
      tenancyState.ejari_certificate_number = payload.ejari_certificate_number ?? 'EJARI-DXB-2026-5541';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(tenancyState) });
    }
    if (url.includes('/tenancy-lease') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(tenancyState) });
    }

    // --- S74: Tax Residency & DTAA Relief Desk ---
    if (url.includes('/tax-residency/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      taxResidencyState.status = payload.status ?? 'approved';
      taxResidencyState.trc_certificate_number = payload.trc_certificate_number ?? 'FTA-TRC-2026-9901';
      taxResidencyState.form_10f_status = payload.form_10f_status ?? 'verified';
      taxResidencyState.form_10f_filing_number = payload.form_10f_filing_number ?? 'ITD-10F-2026-00441';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(taxResidencyState) });
    }
    if (url.includes('/tax-residency') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(taxResidencyState) });
    }

    // Other deal room sub-routes return null fallback
    if (
      url.includes('/property-insurance') ||
      url.includes('/golden-visa') ||
      url.includes('/hoa-maintenance') ||
      url.includes('/mortgage-preapproval') ||
      url.includes('/handover-snagging') ||
      url.includes('/municipal-tax') ||
      url.includes('/title-anomaly') ||
      url.includes('/hedging-advisory') ||
      url.includes('/currency-hedging') ||
      url.includes('/tenancy-registration') ||
      url.includes('/repatriation-desk') ||
      url.includes('/repatriation') ||
      url.includes('/seller-repatriation') ||
      url.includes('/offplan-construction') ||
      url.includes('/cross-border-poa') ||
      url.includes('/property-passport') ||
      url.includes('/passport') ||
      url.includes('/dtaa-relief') ||
      url.includes('/dtaa') ||
      url.includes('/rental-assets') ||
      url.includes('/rental-asset') ||
      url.includes('/asset-management') ||
      url.includes('/utility-manager') ||
      url.includes('/utility-desk') ||
      url.includes('/escrow-tracker') ||
      url.includes('/escrow-split') ||
      url.includes('/closing-execution')
    ) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(null) });
    }

    // Parent deal room routes
    if (url.endsWith('/deals/rooms') || url.endsWith('/deals/rooms/')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([DEAL_ROOM]) });
    }
    if (url.endsWith(`/deals/rooms/${DEAL_ROOM.id}`) || url.endsWith(`/deals/rooms/${DEAL_ROOM.id}/`)) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(DEAL_ROOM_DETAIL) });
    }

    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
  });
}

test.describe('Slices S72, S73, S74: Cross-Border Succession Will, Tenant Management & Smart Rent Ledger, and Dual Tax Residency Certificate Desk', () => {
  test('S72: Cross-Border Inheritance & Succession Will Desk in Succession Tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s72-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Succession Tab
    const successionTab = page.getByTestId('tab-succession');
    await expect(successionTab).toBeVisible();
    await successionTab.click();

    // Verify S72 header and initial state
    await expect(page.getByText('Cross-Border Succession & Mirror Will Desk')).toBeVisible();
    await expect(page.getByText('Slice S72')).toBeVisible();
    await expect(page.getByText('Al Tamimi Trust Services')).toBeVisible();

    // Lodge will
    const lodgeBtn = page.getByTestId('lodge-will-btn');
    await expect(lodgeBtn).toBeVisible();
    await lodgeBtn.click();

    // Confirm updated status and registration number
    await expect(page.getByText('DIFC-PROBATE-2026-9901')).toBeVisible();
    await expect(page.getByText('Notarized & Sealed')).toBeVisible();
  });

  test('S73: Tenant Management & Smart Rent Ledger Desk in Asset Management Tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s73-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Asset Management Tab
    const assetTab = page.getByTestId('tab-asset-management');
    await expect(assetTab).toBeVisible();
    await assetTab.click();

    // Verify S73 header and initial details
    await expect(page.getByText('Tenant Management & Smart Rent Ledger Desk')).toBeVisible();
    await expect(page.getByText('Slice S73')).toBeVisible();
    await expect(page.getByText('David Vance')).toBeVisible();
    await expect(page.getByText('4 Automated Cheques')).toBeVisible();

    // Verify Ejari contract
    const verifyEjariBtn = page.getByTestId('verify-ejari-btn');
    await expect(verifyEjariBtn).toBeVisible();
    await verifyEjariBtn.click();

    // Confirm verified certificate
    await expect(page.getByText('EJARI-2027-DXB-9988')).toBeVisible();
  });

  test('S74: Cross-Border Dual Tax Residency Certificate (TRC) & DTAA Relief Desk in Repatriation Tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s74-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Repatriation & Tax Tab
    const repatTab = page.getByTestId('tab-repatriation');
    await expect(repatTab).toBeVisible();
    await repatTab.click();

    // Verify S74 header and initial figures
    await expect(page.getByText('Dual Tax Residency Certificate (TRC) & DTAA Relief Desk')).toBeVisible();
    await expect(page.getByText('Slice S74')).toBeVisible();
    await expect(page.getByText('0% Treaty Rate')).toBeVisible();

    // Claim DTAA Relief & File Form 10F
    const claimBtn = page.getByTestId('claim-dtaa-btn');
    await expect(claimBtn).toBeVisible();
    await claimBtn.click();

    // Confirm updated status and numbers
    await expect(page.getByText('TRC-FTA-2026-99001')).toBeVisible();
    await expect(page.getByText('ACK-10F-ITD-88221')).toBeVisible();
  });
});
