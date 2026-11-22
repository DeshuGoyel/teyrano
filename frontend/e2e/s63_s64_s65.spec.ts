import { expect, Page, Route, test } from '@playwright/test';
import type {
  PropertyInsurancePolicyResponse,
  GoldenVisaQualificationResponse,
  CommunityHOAMaintenanceResponse,
} from '../src/types/api';

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'possession',
  agreed_price: 600000,
  currency: 'USD',
  earnest_money_amount: 60000,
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
    { id: 'm-2', title: 'Possession & Handover', stage: 'possession', status: 'in_progress' },
  ],
  documents: [],
  messages: [],
};

const insuranceState: PropertyInsurancePolicyResponse = {
  id: 'ins-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_id: DEAL_ROOM.listing_id,
  policy_type: 'comprehensive_package',
  underwriter_name: 'First American Title / AXA Gulf Partner',
  policy_number: 'POL-TEY-ROOM-0-01',
  coverage_amount_usd: 500000.0,
  deductible_amount_usd: 1500.0,
  annual_premium_usd: 850.0,
  title_defect_indemnity_active: true,
  natural_hazard_coverage: true,
  landlord_liability_active: true,
  status: 'quote_requested',
  binder_document_url: '/documents/binder-sample.pdf',
  effective_date: null,
  expiry_date: null,
  notes: 'Indicative quote generated via cross-border underwriting desk.',
  disclaimer: 'Indicative premium estimate only. Teyrano is a technology platform, NOT an insurance underwriter or broker.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

const goldenVisaState: GoldenVisaQualificationResponse = {
  id: 'visa-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_id: DEAL_ROOM.listing_id,
  buyer_id: USER.id,
  jurisdiction: 'uae_golden_visa',
  qualifying_threshold_usd: 545000.0,
  property_equity_value_usd: 600000.0,
  mortgage_encumbrance_usd: 0.0,
  unencumbered_equity_ratio: 100.0,
  fema_compliance_status: 'compliant',
  qualification_status: 'eligible',
  family_dependents_included: 2,
  authority_reference_number: 'GDRFA-GV-ROOM-0-99',
  notes: 'Initial assessment confirms equity satisfies AED 2M statutory threshold.',
  disclaimer: 'Statutory residency assessment estimate only. Teyrano is a technology platform, NOT an immigration consultancy or government authority.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

const hoaState: CommunityHOAMaintenanceResponse = {
  id: 'hoa-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_id: DEAL_ROOM.listing_id,
  community_name: 'Downtown Dubai Community / RERA Mollak',
  management_company: 'Emaar Community Management / Approved OA',
  regulatory_authority: 'mollak_rera',
  annual_service_charge_sqft: 18.5,
  total_area_sqft: 1250.0,
  currency: 'AED',
  general_fund_amount: 18500.0,
  sinking_reserve_fund_amount: 4625.0,
  total_annual_charge: 23125.0,
  payment_frequency: 'quarterly',
  last_cleared_invoice_date: '2026-10-01',
  next_due_date: '2027-01-01',
  clearance_status: 'no_dues_cleared',
  escrow_autopay_authorized: true,
  notes: 'Mollak approved rate verified against official land department OA register.',
  disclaimer: 'Community service charges calculated per registered authority audit tables (e.g. Mollak / RERA). Teyrano is a technology platform and NEVER holds customer funds.',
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

    // --- S63: Property Insurance Desk ---
    if (url.includes('/property-insurance/calculate') && method === 'POST') {
      const payload = req.postDataJSON() || {};
      insuranceState.coverage_amount_usd = payload.coverage_amount_usd ?? insuranceState.coverage_amount_usd;
      insuranceState.deductible_amount_usd = payload.deductible_amount_usd ?? insuranceState.deductible_amount_usd;
      insuranceState.annual_premium_usd = 1147.5;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(insuranceState) });
    }
    if (url.includes('/property-insurance/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      insuranceState.status = payload.status ?? insuranceState.status;
      insuranceState.policy_number = payload.policy_number ?? 'POL-UAE-ROOM-0-99';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(insuranceState) });
    }
    if (url.includes('/property-insurance') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(insuranceState) });
    }

    // --- S64: Golden Visa Desk ---
    if (url.includes('/golden-visa/calculate') && method === 'POST') {
      const payload = req.postDataJSON() || {};
      goldenVisaState.property_equity_value_usd = payload.property_equity_value_usd ?? goldenVisaState.property_equity_value_usd;
      goldenVisaState.mortgage_encumbrance_usd = payload.mortgage_encumbrance_usd ?? goldenVisaState.mortgage_encumbrance_usd;
      const net = goldenVisaState.property_equity_value_usd - goldenVisaState.mortgage_encumbrance_usd;
      goldenVisaState.unencumbered_equity_ratio = (net / goldenVisaState.property_equity_value_usd) * 100;
      goldenVisaState.qualification_status = net >= goldenVisaState.qualifying_threshold_usd ? 'eligible' : 'ineligible';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(goldenVisaState) });
    }
    if (url.includes('/golden-visa/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      goldenVisaState.qualification_status = payload.qualification_status ?? goldenVisaState.qualification_status;
      goldenVisaState.authority_reference_number = payload.authority_reference_number ?? 'GDRFA-GV-ROOM-0-88';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(goldenVisaState) });
    }
    if (url.includes('/golden-visa') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(goldenVisaState) });
    }

    // --- S65: Multi-Currency HOA Maintenance Desk ---
    if (url.includes('/hoa-maintenance/recalculate') && method === 'POST') {
      const payload = req.postDataJSON() || {};
      hoaState.annual_service_charge_sqft = payload.annual_service_charge_sqft ?? hoaState.annual_service_charge_sqft;
      hoaState.total_area_sqft = payload.total_area_sqft ?? hoaState.total_area_sqft;
      hoaState.total_annual_charge = hoaState.annual_service_charge_sqft * hoaState.total_area_sqft;
      hoaState.sinking_reserve_fund_amount = hoaState.total_annual_charge * 0.2;
      hoaState.general_fund_amount = hoaState.total_annual_charge * 0.8;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(hoaState) });
    }
    if (url.includes('/hoa-maintenance/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      hoaState.clearance_status = payload.clearance_status ?? hoaState.clearance_status;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(hoaState) });
    }
    if (url.includes('/hoa-maintenance') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(hoaState) });
    }

    // Null fallbacks for other deal room desks
    if (
      url.includes('/mortgage-preapproval') ||
      url.includes('/handover-snagging') ||
      url.includes('/municipal-tax') ||
      url.includes('/title-anomaly') ||
      url.includes('/hedging-advisory') ||
      url.includes('/tenancy-registration') ||
      url.includes('/repatriation-desk') ||
      url.includes('/repatriation') ||
      url.includes('/estate-succession') ||
      url.includes('/succession') ||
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
    if (url.includes(`/deals/rooms/${DEAL_ROOM.id}`)) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(DEAL_ROOM_DETAIL) });
    }

    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
  });
}

test.describe('Slices S63, S64, S65: Property Insurance, Golden Visa, and HOA Maintenance Desks', () => {
  test('S63: Property Insurance Underwriting, Deductible Simulation, and Binder Issuance in Conveyancing Desk', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s63-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Legal & Title Desk (conveyancing)
    const conveyancingTab = page.getByTestId('tab-conveyancing');
    await expect(conveyancingTab).toBeVisible();
    await conveyancingTab.click();

    // Verify S63 Desk header and initial quote metrics
    await expect(page.getByText('Slice S63')).toBeVisible();
    await expect(page.getByText('Property & Title Insurance Protection Desk')).toBeVisible();
    await expect(page.getByText('Status: Quote Requested')).toBeVisible();
    await expect(page.getByText('First American Title / AXA Gulf Partner')).toBeVisible();
    await expect(page.getByText('Active Protection')).toBeVisible();

    // Recalculate quote
    const coverageInput = page.getByTestId('insurance-coverage-input');
    await coverageInput.fill('750000');
    const calcBtn = page.getByTestId('calc-insurance-btn');
    await calcBtn.click();

    // Issue underwriter binder
    const issueBtn = page.getByTestId('issue-insurance-binder-btn');
    await expect(issueBtn).toBeVisible();
    await issueBtn.click();

    // Verify updated status and policy number
    await expect(page.getByText('Status: Binder Issued')).toBeVisible();
    await expect(page.getByText('POL-UAE-ROOM-0-99')).toBeVisible();

    // Verify statutory honesty disclaimer
    await expect(
      page.getByText(/NOT an insurance underwriter or broker/i)
    ).toBeVisible();
  });

  test('S64: Expat / NRI Golden Visa & Real Estate Residency Qualification in Passport Tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s64-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Digital Property Passport tab
    const passportTab = page.getByRole('button', { name: /Digital Property Passport/i });
    await expect(passportTab).toBeVisible();
    await passportTab.click();

    // Verify S64 Golden Visa Desk
    await expect(page.getByText('Golden Visa & Real Estate Residency Qualification Desk')).toBeVisible();
    await expect(page.getByText('Slice S64')).toBeVisible();
    await expect(page.getByText('Status: Eligible')).toBeVisible();
    await expect(page.getByText('100.0%')).toBeVisible();

    // Simulate high mortgage encumbrance causing ineligibility
    const mortgageInput = page.getByTestId('visa-mortgage-input');
    await mortgageInput.fill('400000');
    const reauditBtn = page.getByTestId('calc-golden-visa-btn');
    await reauditBtn.click();

    // Verify status becomes ineligible and equity drops
    await expect(page.getByText('Status: Ineligible')).toBeVisible();
    await expect(page.getByText('33.3%')).toBeVisible();

    // Restore eligible equity
    await mortgageInput.fill('0');
    await reauditBtn.click();
    await expect(page.getByText('Status: Eligible')).toBeVisible();

    // Submit to GDRFA / immigration authority
    const submitBtn = page.getByTestId('submit-golden-visa-btn');
    await submitBtn.click();
    await expect(page.getByText('Status: Submitted To Authority')).toBeVisible();
    await expect(page.getByText('GDRFA-GV-ROOM-0-88')).toBeVisible();

    // Verify statutory disclaimer
    await expect(
      page.getByText(/NOT an immigration consultancy or government authority/i)
    ).toBeVisible();
  });

  test('S65: Multi-Currency HOA Maintenance & Community Sinking Fund Auto-Pay in Possession Tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s65-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Rental Yield & Asset Desk (where HOA maintenance is managed)
    const assetTab = page.getByTestId('tab-asset-management');
    await expect(assetTab).toBeVisible();
    await assetTab.click();

    // Verify S65 Desk header and initial breakdown
    await expect(page.getByText('Slice S65')).toBeVisible();
    await expect(page.getByText('Community HOA Maintenance & Sinking Fund Desk')).toBeVisible();
    await expect(page.getByText('Downtown Dubai Community / RERA Mollak')).toBeVisible();
    await expect(page.getByText('Clearance: No Dues Cleared')).toBeVisible();

    // Recalculate Mollak service charges
    const rateInput = page.getByTestId('hoa-rate-input');
    await rateInput.fill('22.0');
    const calcHoaBtn = page.getByTestId('calc-hoa-btn');
    await calcHoaBtn.click();

    // Confirm HOA Clearance
    const confirmClearanceBtn = page.getByTestId('authorize-hoa-clearance-btn');
    await confirmClearanceBtn.click();

    // Verify statutory disclaimer
    await expect(
      page.getByText(/Teyrano is a technology platform and NEVER holds customer funds/i)
    ).toBeVisible();
  });
});
