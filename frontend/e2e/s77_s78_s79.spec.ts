import { expect, Page, Route, test } from '@playwright/test';
import type {
  RefinanceRepatriationResponse,
  ProjectLiquidationResponse,
  CommercialVatResponse,
} from '../src/types/api';

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'conveyancing',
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
    { id: 'm-2', title: 'Conveyancing & Succession', stage: 'conveyancing', status: 'in_progress' },
  ],
  documents: [],
  messages: [],
};

const refinanceRepatState: RefinanceRepatriationResponse = {
  id: 'repat-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  applicant_user_id: USER.id,
  remittance_type: 'outward_repatriation',
  source_country: 'AE',
  destination_country: 'IN',
  repatriation_amount_usd: 300000.0,
  authorized_dealer_bank: 'Emirates NBD AD Category 1',
  rbi_lrs_clearance_ref: 'RBI-LRS-PENDING',
  fema_15cb_cert_number: null,
  central_bank_approval_number: null,
  tax_withholding_usd: 0.0,
  funds_credited: false,
  status: 'central_bank_cleared',
  notes: 'Remittance application initiated under RBI LRS route.',
  statutory_disclaimer: 'Teyrano is a technology platform, NOT an authorized dealer foreign exchange bank, chartered accountant, or central bank depository. Cross-border capital repatriations, RBI LRS / FEMA 15CA/15CB filings, and UAE Central Bank outward remittance clearances are handled directly through authorized dealer category banks. Teyrano NEVER holds customer funds.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

const projectLiqState: ProjectLiquidationResponse = {
  id: 'liq-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  investor_user_id: USER.id,
  project_name: 'The Palm Crest Tower C',
  developer_name: 'Stallion Properties FZE',
  rera_project_number: 'RERA-PRJ-2022-8819',
  cancellation_order_ref: 'DLD-CAN-DECREE-2025-104',
  liquidation_committee: 'Dubai Special Judicial Committee for Cancelled Projects',
  court_appointed_liquidator: 'Special Judicial Committee',
  total_invested_amount_usd: 150000.0,
  approved_claim_amount_usd: 135000.0,
  liquidation_dividend_pct: 90.0,
  claim_registration_number: null,
  payout_status: 'dividend_approved',
  notes: 'Claim approved by Special Judicial Committee; liquidation trust dividend scheduled for payout.',
  statutory_disclaimer: 'Teyrano is a technology platform, NOT a judicial liquidation committee, bankruptcy court, or insolvency practitioner. Project cancellation orders, creditor claim adjudications, and liquidation fund dividends are governed exclusively by competent Real Estate Courts and statutory Special Judicial Committees. Teyrano NEVER holds customer funds.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

const commercialVatState: CommercialVatResponse = {
  id: 'vat-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_classification: 'commercial_office',
  seller_fta_trn: '100456789012345',
  buyer_fta_trn: null,
  taxable_consideration_usd: 600000.0,
  vat_rate_pct: 5.0,
  statutory_vat_amount_usd: 30000.0,
  input_tax_recoverable: false,
  reverse_charge_applicable: false,
  fta_tax_invoice_number: null,
  status: 'tax_invoice_issued',
  notes: 'Commercial property standard 5% VAT invoice pending issuance.',
  statutory_disclaimer: 'Teyrano is a technology platform, NOT a registered tax agency or FTA tax agent. Commercial property VAT calculations, tax invoice issuances, and reverse charge declarations are governed by UAE Federal Decree-Law No. (8) of 2017 on Value Added Tax. Transacting parties must file formal tax declarations with the Federal Tax Authority (FTA). Teyrano NEVER holds customer funds.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

async function installMocks(page: Page) {
  await page.route('**/api/**', async (route: Route) => {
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

    // --- S77: NRI Refinance Repatriation Clearance Desk ---
    if (url.includes('/refinance-repatriation/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      refinanceRepatState.status = payload.status ?? 'funds_transferred';
      refinanceRepatState.remittance_type = payload.remittance_type ?? 'refinance_equity_release';
      refinanceRepatState.rbi_lrs_clearance_ref = payload.rbi_lrs_clearance_ref ?? 'RBI-LRS-2026-DEL-9912';
      refinanceRepatState.fema_15cb_cert_number = payload.fema_15cb_cert_number ?? 'CA-15CB-2026-5544';
      refinanceRepatState.central_bank_approval_number = payload.central_bank_approval_number ?? 'CBUAE-APP-2026-00441';
      refinanceRepatState.funds_credited = payload.funds_credited ?? true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(refinanceRepatState) });
    }
    if (url.includes('/refinance-repatriation') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(refinanceRepatState) });
    }

    // --- S78: Developer Delay & Off-Plan Project Cancellation Liquidation Desk ---
    if (url.includes('/project-liquidation/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      projectLiqState.payout_status = payload.payout_status ?? 'dividend_paid';
      projectLiqState.cancellation_order_ref = payload.cancellation_order_ref ?? 'COURT-DEC-2026-8899';
      projectLiqState.court_appointed_liquidator = payload.court_appointed_liquidator ?? 'Deloitte Middle East Insolvency Practice';
      projectLiqState.claim_registration_number = payload.claim_registration_number ?? 'LIQ-DXB-COURT-2026-4401';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(projectLiqState) });
    }
    if (url.includes('/project-liquidation') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(projectLiqState) });
    }

    // --- S79: Commercial Property VAT Apportionment & Reverse Charge Desk ---
    if (url.includes('/commercial-vat/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      commercialVatState.status = payload.status ?? 'rcm_declared';
      commercialVatState.property_classification = payload.property_classification ?? 'retail_shop';
      commercialVatState.buyer_fta_trn = payload.buyer_fta_trn ?? '100889977665544';
      commercialVatState.reverse_charge_applicable = payload.reverse_charge_applicable ?? true;
      commercialVatState.input_tax_recoverable = payload.input_tax_recoverable ?? true;
      commercialVatState.fta_tax_invoice_number = payload.fta_tax_invoice_number ?? 'FTA-TAX-INV-2026-9900';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(commercialVatState) });
    }
    if (url.includes('/commercial-vat') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(commercialVatState) });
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
      url.includes('/closing-execution') ||
      url.includes('/succession-will') ||
      url.includes('/tenancy-lease') ||
      url.includes('/tax-residency') ||
      url.includes('/resale-noc') ||
      url.includes('/poa-revocation') ||
      url.includes('/ownership-partition') ||
      url.includes('/mortgage-refinancing') ||
      url.includes('/tourism-permit')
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

test.describe('Slices S77, S78, S79: Refinance Repatriation Desk, Project Liquidation Desk, and Commercial VAT Desk', () => {
  test('S77: NRI / Expat Cross-Border Mortgage Refinance Repatriation Clearance Desk in Repatriation Tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s77-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Repatriation Tab
    const repatTab = page.getByTestId('tab-repatriation');
    await expect(repatTab).toBeVisible();
    await repatTab.click();

    // Verify S77 header and initial state
    await expect(page.getByText('NRI Mortgage Refinance Repatriation Clearance Desk')).toBeVisible();
    await expect(page.getByText('Slice S77')).toBeVisible();
    await expect(page.getByText('Emirates NBD AD Category 1')).toBeVisible();

    // Execute capital repatriation
    const creditFundsBtn = page.getByTestId('credit-repat-funds-btn');
    await expect(creditFundsBtn).toBeVisible();
    await creditFundsBtn.click();

    // Confirm updated status and clearances
    await expect(page.getByText('RBI-LRS-2026-DEL-9912')).toBeVisible();
    await expect(page.getByText('CBUAE-APP-2026-00441')).toBeVisible();
    await expect(page.getByText('Funds Credited')).toBeVisible();
  });

  test('S78: Developer Delay & Off-Plan Project Cancellation Liquidation Desk in Escrow Tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s78-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Escrow Tab
    const escrowTab = page.getByTestId('tab-escrow');
    await expect(escrowTab).toBeVisible();
    await escrowTab.click();

    // Verify S78 header and initial state
    await expect(page.getByText('Off-Plan Project Cancellation & Liquidation Desk')).toBeVisible();
    await expect(page.getByText('Slice S78')).toBeVisible();
    await expect(page.getByText('The Palm Crest Tower C')).toBeVisible();
    await expect(page.getByText('RERA: RERA-PRJ-2022-8819')).toBeVisible();

    // Record dividend payout
    const disburseDividendBtn = page.getByTestId('disburse-dividend-btn');
    await expect(disburseDividendBtn).toBeVisible();
    await disburseDividendBtn.click();

    // Confirm cancellation decree and liquidator assignment
    await expect(page.getByText('LIQ-DXB-COURT-2026-4401')).toBeVisible();
    await expect(page.getByText('Deloitte Middle East Insolvency Practice')).toBeVisible();
    await expect(page.getByText('Dividend Paid')).toBeVisible();
  });

  test('S79: Commercial Property VAT Apportionment & Reverse Charge Desk in Closing Tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s79-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Closing Tab
    const closingTab = page.getByTestId('tab-closing');
    await expect(closingTab).toBeVisible();
    await closingTab.click();

    // Verify S79 header and initial state
    await expect(page.getByText('Commercial Property VAT & Reverse Charge Desk')).toBeVisible();
    await expect(page.getByText('Slice S79')).toBeVisible();
    await expect(page.getByText('100456789012345')).toBeVisible();

    // Declare reverse charge
    const declareRcmBtn = page.getByTestId('declare-rcm-btn');
    await expect(declareRcmBtn).toBeVisible();
    await declareRcmBtn.click();

    // Confirm RCM declaration and tax invoice reference
    await expect(page.getByText('100889977665544')).toBeVisible();
    await expect(page.getByText('FTA-TAX-INV-2026-9900')).toBeVisible();
    await expect(page.getByText('RCM Applicable')).toBeVisible();
    await expect(page.getByText('Rcm Declared')).toBeVisible();
  });
});
