import { expect, Page, Route, test } from '@playwright/test';
import type {
  CrossBorderPoAResponse,
  OffPlanConstructionMilestoneResponse,
  SellerRepatriationClearanceResponse,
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
    { id: 'm-2', title: 'Conveyancing & PoA', stage: 'conveyancing', status: 'in_progress' },
  ],
  documents: [],
  messages: [],
};

const poaState: CrossBorderPoAResponse = {
  id: 'poa-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  principal_user_id: USER.id,
  attorney_name: 'Baker & McKenzie Legal Partner',
  attorney_id_ref: 'BAR-UAE-2026-8812',
  poa_scope: 'property_purchase',
  origin_country: 'IN',
  target_jurisdiction: 'dubai_dld',
  draft_document_url: '/documents/poa-bilingual-draft-sample.pdf',
  notary_status: 'pending',
  apostille_ref: null,
  mofa_attestation_status: 'pending',
  mofa_attestation_number: null,
  consular_stamp_verified: false,
  status: 'drafting',
  expiry_date: '2027-11-23',
  notes: 'Cross-border bilingual Power of Attorney drafted for overseas conveyance.',
  statutory_disclaimer: 'Teyrano is a technology platform, NOT a legal notary, law firm, or embassy consular service. Power of Attorney validity requires independent notarization, Apostille / MOFA attestation, and formal acceptance by the jurisdictional land registry. Teyrano NEVER holds customer funds.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

const offplanState: OffPlanConstructionMilestoneResponse = {
  id: 'offplan-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  project_name: 'Burj Crown Residences',
  developer_name: 'Emaar Properties PJSC',
  rera_project_number: 'RERA-PRJ-2026-904',
  escrow_account_number: 'ESC-DLD-99210-441',
  escrow_bank_name: 'Emirates NBD Escrow Trust',
  oqood_registration_number: 'OQOOD-2026-DXB-771',
  construction_stage: 'superstructure_structure',
  completion_percentage: 45.0,
  inspection_authority: 'rera_dld_audit',
  last_inspection_date: '2026-11-15',
  developer_disbursement_authorized: false,
  disbursement_amount_usd: 65000.0,
  liquidated_damages_risk_flag: false,
  status: 'on_schedule',
  notes: '45% superstructure certified by RERA engineering audit.',
  statutory_disclaimer: 'Construction progress and escrow disbursements reflect third-party engineering audits and statutory RERA/DLD escrow disclosures. Teyrano is a technology platform, NOT a project engineer or escrow holder. Funds are held exclusively in licensed project escrow accounts. Teyrano NEVER holds customer funds.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

const repatriationState: SellerRepatriationClearanceResponse = {
  id: 'repat-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  seller_user_id: 'user-00000000-0000-0000-0000-000000000002',
  gross_sale_proceeds_usd: 750000.0,
  original_purchase_cost_usd: 500000.0,
  indexed_cost_of_acquisition_usd: 550000.0,
  capital_gains_usd: 200000.0,
  withholding_tax_tds_usd: 40000.0,
  dtaa_tax_rate_percent: 20.0,
  form_15ca_acknowledgment_number: null,
  form_15cb_udin_number: null,
  chartered_accountant_name: 'Deloitte & Touche / Ernst Partner',
  net_repatriable_amount_usd: 710000.0,
  destination_bank_country: 'AE',
  clearance_status: 'assessment_pending',
  notes: 'Capital gains tax computation completed under India-UAE DTAA Article 13.',
  statutory_disclaimer: 'Cross-border capital gains calculations and 15CA/CB repatriation certificates represent estimates for repatriation clearance. Teyrano is a technology platform, NOT a chartered accountancy firm or tax authority. Remittances must be processed directly through authorized AD Category-I dealer banks. Teyrano NEVER holds customer funds.',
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

    // --- S66: Cross-Border PoA Desk ---
    if (url.includes('/cross-border-poa/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      poaState.attorney_name = payload.attorney_name ?? poaState.attorney_name;
      poaState.notary_status = payload.notary_status ?? poaState.notary_status;
      poaState.apostille_ref = payload.apostille_ref ?? 'APOST-DELHI-2026-99120';
      poaState.mofa_attestation_status = payload.mofa_attestation_status ?? poaState.mofa_attestation_status;
      poaState.mofa_attestation_number = payload.mofa_attestation_number ?? 'MOFA-DXB-2026-5541';
      poaState.consular_stamp_verified = payload.consular_stamp_verified ?? true;
      poaState.status = 'fully_attested';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(poaState) });
    }
    if (url.includes('/cross-border-poa') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(poaState) });
    }

    // --- S67: Expat Off-Plan Construction Tracker ---
    if (url.includes('/offplan-construction/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      offplanState.construction_stage = payload.construction_stage ?? offplanState.construction_stage;
      offplanState.completion_percentage = payload.completion_percentage ?? 65.0;
      offplanState.developer_disbursement_authorized = payload.developer_disbursement_authorized ?? true;
      offplanState.disbursement_amount_usd = payload.disbursement_amount_usd ?? 120000.0;
      offplanState.status = 'disbursement_approved';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(offplanState) });
    }
    if (url.includes('/offplan-construction') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(offplanState) });
    }

    // --- S68: Seller Capital Gains Repatriation Desk ---
    if (url.includes('/seller-repatriation/calculate') && method === 'POST') {
      const payload = req.postDataJSON() || {};
      repatriationState.gross_sale_proceeds_usd = payload.gross_sale_proceeds_usd ?? 1000000.0;
      repatriationState.original_purchase_cost_usd = payload.original_purchase_cost_usd ?? 600000.0;
      repatriationState.indexed_cost_of_acquisition_usd = 690000.0;
      repatriationState.capital_gains_usd = 310000.0;
      repatriationState.withholding_tax_tds_usd = 62000.0;
      repatriationState.net_repatriable_amount_usd = 938000.0;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(repatriationState) });
    }
    if (url.includes('/seller-repatriation/clearance') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      repatriationState.form_15cb_udin_number = payload.form_15cb_udin_number ?? '26099120AAAA11928';
      repatriationState.clearance_status = payload.clearance_status ?? 'udin_verified';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(repatriationState) });
    }
    if (url.includes('/seller-repatriation') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(repatriationState) });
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

test.describe('Slices S66, S67, S68: Cross-Border PoA Attestation, Off-Plan Construction Milestone Tracker, and Seller Capital Gains Repatriation', () => {
  test('S66: Cross-Border Power of Attorney (PoA) Drafting & Embassy Attestation Desk in Legal Tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s66-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Legal & Title Desk (conveyancing)
    const conveyancingTab = page.getByTestId('tab-conveyancing');
    await expect(conveyancingTab).toBeVisible();
    await conveyancingTab.click();

    // Verify S66 Desk header and initial state
    await expect(page.getByText('Slice S66')).toBeVisible();
    await expect(page.getByText('Cross-Border Power of Attorney (PoA) & Attestation Desk')).toBeVisible();
    await expect(page.getByText('Baker & McKenzie Legal Partner')).toBeVisible();
    await expect(page.getByText('Status: Drafting')).toBeVisible();

    // Click Attest & Verify Consular PoA
    const attestBtn = page.getByTestId('attest-poa-btn');
    await expect(attestBtn).toBeVisible();
    await attestBtn.click();

    // Verify updated status and consular fields
    await expect(page.getByText('Status: Fully Attested')).toBeVisible();
    await expect(page.getByText('Al Tamimi & Company Advocates')).toBeVisible();
    await expect(page.getByText('MOFA-DXB-2026-5541')).toBeVisible();

    // Verify statutory disclaimer
    await expect(
      page.getByText(/NOT a legal notary, law firm, or embassy consular service/i)
    ).toBeVisible();
  });

  test('S67: Expat Off-Plan Milestone Construction Tracker & Escrow Disbursement in Escrow Tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s67-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Escrow Milestone Tracker
    const escrowTab = page.getByTestId('tab-escrow');
    await expect(escrowTab).toBeVisible();
    await escrowTab.click();

    // Verify S67 Desk header and initial progress
    await expect(page.getByText('Slice S67')).toBeVisible();
    await expect(page.getByText('Expat Off-Plan Milestone Construction Tracker & Oqood Desk')).toBeVisible();
    await expect(page.getByText('Burj Crown Residences')).toBeVisible();
    await expect(page.getByText('45% Certified')).toBeVisible();
    await expect(page.getByText('Status: On Schedule')).toBeVisible();

    // Authorize developer milestone release
    const disburseBtn = page.getByTestId('authorize-offplan-disbursement-btn');
    await expect(disburseBtn).toBeVisible();
    await disburseBtn.click();

    // Verify updated stage and disbursement status
    await expect(page.getByText('Status: Disbursement Approved')).toBeVisible();
    await expect(page.getByText('65% Certified')).toBeVisible();

    // Verify statutory disclaimer
    await expect(
      page.getByText(/Teyrano is a technology platform, NOT a project engineer or escrow holder/i)
    ).toBeVisible();
  });

  test('S68: Cross-Border Seller Capital Gains & CA 15CB UDIN Repatriation Clearance Desk', async ({ page }) => {
    page.on('pageerror', err => console.log('PAGE ERROR:', err.message, err.stack));
    page.on('console', msg => console.log('CONSOLE:', msg.type(), msg.text()));

    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s68-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Repatriation & Tax Desk
    const repatTab = page.getByTestId('tab-repatriation');
    await expect(repatTab).toBeVisible();
    await repatTab.click();

    // Verify S68 Desk header and initial status
    await expect(page.getByText('Slice S68')).toBeVisible();
    await expect(page.getByText('Seller Capital Gains & 15CA/CB Repatriation Clearance Desk')).toBeVisible();
    await expect(page.getByText('Clearance: Assessment Pending')).toBeVisible();

    // Recalculate capital gains with $1,000,000 consideration
    const grossInput = page.getByTestId('repatriation-gross-input');
    await grossInput.fill('1000000');
    const costInput = page.getByTestId('repatriation-cost-input');
    await costInput.fill('600000');
    const calcBtn = page.getByTestId('calc-seller-repatriation-btn');
    await calcBtn.click();

    // Verify updated net repatriable amount
    await expect(page.getByText(/\$9[,.]?38[,.]?000/)).toBeVisible();

    // Verify CA 15CB UDIN certificate
    const udinBtn = page.getByTestId('verify-udin-btn');
    await expect(udinBtn).toBeVisible();
    await udinBtn.click();

    // Verify clearance status and UDIN
    await expect(page.getByText('Clearance: Udin Verified')).toBeVisible();
    await expect(page.getByText('26099120AAAA11928')).toBeVisible();

    // Verify statutory disclaimer
    await expect(
      page.getByText(/NOT a chartered accountancy firm or tax authority/i)
    ).toBeVisible();
  });
});
