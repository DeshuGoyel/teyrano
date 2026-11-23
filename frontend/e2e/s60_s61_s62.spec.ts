import { expect, Page, Route, test } from '@playwright/test';
import type {
  MortgagePreApprovalResponse,
  HandoverSnaggingResponse,
  MunicipalTaxResponse,
} from '../src/types/api';

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'possession',
  agreed_price: 500000,
  currency: 'USD',
  earnest_money_amount: 50000,
  earnest_money_status: 'completed',
  escrow_partner: 'Standard Chartered Escrow Trust',
  escrow_reference: 'ESC-2026-IND-8812',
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

const mortgageState: MortgagePreApprovalResponse = {
  id: 'mort-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  buyer_id: USER.id,
  jurisdiction: 'in',
  employment_type: 'expat_nri',
  annual_income_usd: 120000.0,
  existing_emi_usd: 1500.0,
  property_value_usd: 500000.0,
  requested_loan_amount_usd: 350000.0,
  max_eligible_loan_amount_usd: 375000.0,
  indicative_ltv_pct: 70.0,
  foir_pct: 42.5,
  indicative_interest_rate_pct: 8.45,
  eligible_tenor_months: 240,
  pre_approval_status: 'indicative_eligible',
  partner_bank_name: 'ICICI NRI Home Finance & Emirates NBD',
  dossier_reference: 'DOSSIER-MORT-8812',
  notes: 'Indicative pre-approval underwriting calculated against cross-border NRI credit guidelines.',
  disclaimer: 'Indicative underwriting estimate only. Teyrano is a technology platform, NOT a mortgage lender or broker.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

const snaggingState: HandoverSnaggingResponse = {
  id: 'snag-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_id: DEAL_ROOM.listing_id,
  inspector_role: 'rics_certified_partner',
  snags_total_count: 3,
  snags_resolved_count: 0,
  critical_snags_count: 1,
  major_snags_count: 1,
  minor_snags_count: 1,
  snags_data: [
    {
      id: 'snag-1',
      category: 'electrical',
      title: 'Main DB board tripping under continuous load',
      location: 'Main Distribution Board (DB-1)',
      severity: 'critical',
      status: 'open',
      contractor_response: 'Electrician deployed for rewiring.',
    },
    {
      id: 'snag-2',
      category: 'plumbing',
      title: 'Angle valve drip in guest powder room',
      location: 'Guest Powder Room',
      severity: 'major',
      status: 'open',
      contractor_response: 'Gasket replacement scheduled.',
    },
    {
      id: 'snag-3',
      category: 'finishing',
      title: 'Hairline plaster crack near balcony lintel',
      location: 'Balcony',
      severity: 'minor',
      status: 'open',
      contractor_response: 'Putty touch-up scheduled.',
    },
  ],
  inspection_date: '2026-11-20',
  rectification_deadline: '2026-12-05',
  rera_defect_liability_active: true,
  status: 'snags_logged',
  contractor_signoff: false,
  buyer_signoff: false,
  disclaimer: 'Handover inspection and snag tracking records are technology logging tools. Teyrano does not inspect buildings directly.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

const municipalTaxState: MunicipalTaxResponse = {
  id: 'tax-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_id: DEAL_ROOM.listing_id,
  tax_authority: 'bbmp_property_tax',
  assessment_year: '2026-2027',
  annual_tax_due: 450.0,
  currency: 'USD',
  challan_reference_no: 'CHALLAN-BBMP-8812',
  payment_status: 'assessed',
  ca_form_15cb_required: true,
  ca_form_15cb_status: 'documents_uploaded',
  ca_membership_no: 'ICAI-294810',
  dossier_url: 'https://vault.teyrano.internal/dossiers/tax-8812.pdf',
  disclaimer: 'Statutory municipal assessment record and Form 15CA/CB documentation tracker. Teyrano is not a tax authority or chartered accountancy firm.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

async function mockCommonApis(page: Page) {
  await page.route('**/api/v1/**', async (route: Route) => {
    const url = route.request().url();
    const method = route.request().method();

    if (url.includes('/auth/me')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USER) });
    }
    if (url.includes('/workspaces/current')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(WS) });
    }
    if (url.includes('/workspaces') && !url.includes('/members')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([WS]) });
    }
    if (url.includes('/notifications')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }
    if (url.includes('/fx/rates') || url.includes('/fx/latest')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          source: 'static',
          fetched_at: '2026-11-22T10:00:00Z',
          usd_per_unit: { USD: 1.0, AED: 0.272, INR: 0.0116 },
        }),
      });
    }
    if (url.includes('/deals/offers')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }
    if (url.includes('/deals/conveyance') || url.includes('/conveyance-requests')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }
    if (url.includes('/escrow-tracker')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          agreed_price: 500000,
          currency: 'USD',
          earnest_money_amount: 50000,
          milestones: [],
        }),
      });
    }

    // S60: Mortgage Pre-Approval
    if (url.includes('/mortgage-preapproval/calculate') && method === 'POST') {
      mortgageState.annual_income_usd = 150000.0;
      mortgageState.max_eligible_loan_amount_usd = 420000.0;
      mortgageState.indicative_ltv_pct = 68.0;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mortgageState) });
    }
    if (url.includes('/mortgage-preapproval/status') && method === 'PATCH') {
      mortgageState.pre_approval_status = 'submitted_to_bank';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mortgageState) });
    }
    if (url.includes('/mortgage-preapproval')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mortgageState) });
    }

    // S61: Handover Snagging
    if (url.includes('/handover-snagging/log-snags') && method === 'POST') {
      snaggingState.snags_total_count = 2;
      snaggingState.snags_resolved_count = 1;
      snaggingState.critical_snags_count = 1;
      snaggingState.snags_data = [
        {
          id: 'snag-001',
          category: 'electrical',
          title: 'Loose earthing connection in kitchen island power point',
          location: 'Modular Kitchen',
          severity: 'critical',
          status: 'open',
          contractor_response: 'Electrician deployed for rewiring.',
        },
        {
          id: 'snag-002',
          category: 'finishing',
          title: 'Paint discoloration on foyer ceiling panel',
          location: 'Entrance Foyer',
          severity: 'minor',
          status: 'verified_resolved',
          contractor_response: 'Ceiling touched up with primer and top coat.',
        },
      ];
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snaggingState) });
    }
    if (url.includes('/handover-snagging/status') && method === 'PATCH') {
      snaggingState.status = 'signoff_completed';
      snaggingState.contractor_signoff = true;
      snaggingState.buyer_signoff = true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snaggingState) });
    }
    if (url.includes('/handover-snagging')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snaggingState) });
    }

    // S62: Municipal Property Tax & Form 15CA/CB
    if (url.includes('/municipal-tax/status') && method === 'PATCH') {
      municipalTaxState.payment_status = 'paid_verified';
      municipalTaxState.ca_form_15cb_status = 'ca_certified';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(municipalTaxState) });
    }
    if (url.includes('/municipal-tax') && method === 'POST') {
      municipalTaxState.tax_authority = 'bmc_property_tax';
      municipalTaxState.annual_tax_due = 620.0;
      municipalTaxState.challan_reference_no = 'CHALLAN-BMC-9912';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(municipalTaxState) });
    }
    if (url.includes('/municipal-tax')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(municipalTaxState) });
    }

    // Null fallbacks for other deal room desks to prevent rendering errors
    if (url.includes('/title-anomaly-report')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(null) });
    }
    if (url.includes('/currency-hedging')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(null) });
    }
    if (url.includes('/tenancy-registration')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(null) });
    }
    if (url.includes('/closing-execution')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(null) });
    }
    if (url.includes('/possession-handover')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(null) });
    }
    if (url.includes('/rental-asset') || url.includes('/asset-management')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(null) });
    }
    if (url.includes('/repatriation-desk') || url.includes('/repatriation')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(null) });
    }
    if (url.includes('/estate-succession') || url.includes('/succession')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(null) });
    }
    if (url.includes('/property-passport') || url.includes('/passport')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(null) });
    }
    if (url.includes('/dtaa-relief') || url.includes('/dtaa')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(null) });
    }
    if (url.includes('/escrow-split')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(null) });
    }
    if (url.includes('/utility-desk') || url.includes('/utility-manager')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(null) });
    }

    // Generic deal rooms listing and detail
    if (url.endsWith('/deals/rooms') || url.endsWith('/deals/rooms/')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([DEAL_ROOM]) });
    }
    if (url.includes(`/deals/rooms/${DEAL_ROOM.id}`)) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(DEAL_ROOM_DETAIL) });
    }

    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
  });
}

test.describe('Slice S60, S61, and S62: Mortgage Pre-Approval, Handover Snagging & Municipal Tax Desks', () => {
  test('S60: Offers Desk loads Mortgage Pre-Approval, recalculates underwriting, and submits to partner bank', async ({ page }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (err) => pageErrors.push(err));

    await mockCommonApis(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s60-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Offers & Negotiation tab
    const offersTab = page.getByRole('button', { name: /Offers & Negotiation/i });
    await expect(offersTab).toBeVisible();
    await offersTab.click();

    // Verify S60 Header
    await expect(page.getByText('Cross-Border Mortgage Eligibility & Underwriting Desk')).toBeVisible();
    await expect(page.getByText('ICICI NRI Home Finance & Emirates NBD')).toBeVisible();

    // Recalculate Underwriting
    const calcBtn = page.getByTestId('calculate-mortgage-btn');
    await expect(calcBtn).toBeVisible();
    await calcBtn.click();

    // Verify updated max eligible loan / LTV
    await expect(page.getByText('68.0%')).toBeVisible();

    // Submit to Partner Bank
    const submitBtn = page.getByTestId('submit-mortgage-bank-btn');
    await expect(submitBtn).toBeVisible();
    await submitBtn.click();

    // Verify status update
    await expect(page.getByText(/Status: Submitted To Bank/i)).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('S61: Possession Desk loads Handover Snagging, logs audit items, and confirms signoff', async ({ page }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (err) => pageErrors.push(err));

    await mockCommonApis(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s61-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Possession & Handover Desk tab
    const possTab = page.getByRole('button', { name: /Possession & Handover/i });
    await expect(possTab).toBeVisible();
    await possTab.click();

    // Verify S61 Header
    await expect(page.getByText('Handover Snagging Audit & Builder Defect Liability Desk')).toBeVisible();

    // Click Log Snags Audit
    const logBtn = page.getByTestId('log-sample-snags-btn');
    await expect(logBtn).toBeVisible();
    await logBtn.click();

    // Verify custom snags logged
    await expect(page.getByText('Loose earthing connection in kitchen island power point')).toBeVisible();

    // Click Sign Off Rectification
    const signoffBtn = page.getByTestId('signoff-snags-btn');
    await expect(signoffBtn).toBeVisible();
    await signoffBtn.click();

    // Verify signoff confirmation
    await expect(page.getByText('Signed & Confirmed').first()).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('S62: Asset Desk loads Municipal Tax, updates assessment, and certifies Form 15CB with CA', async ({ page }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (err) => pageErrors.push(err));

    await mockCommonApis(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s62-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Rental Yield & Asset Desk tab
    const assetTab = page.getByRole('button', { name: /Rental Yield & Asset Desk/i });
    await expect(assetTab).toBeVisible();
    await assetTab.click();

    // Verify S62 Header
    await expect(page.getByText('Municipal Property Tax & Form 15CA/CB Filing Desk')).toBeVisible();
    await expect(page.getByText('Bbmp Property Tax')).toBeVisible();

    // Click Update Assessment
    const updateBtn = page.getByTestId('update-tax-assessment-btn');
    await expect(updateBtn).toBeVisible();
    await updateBtn.click();

    // Verify BMC update
    await expect(page.getByText('Bmc Property Tax')).toBeVisible();
    await expect(page.getByText('CHALLAN-BMC-9912')).toBeVisible();

    // Click Certify Form 15CB with CA
    const certifyBtn = page.getByTestId('certify-ca-15cb-btn');
    await expect(certifyBtn).toBeVisible();
    await certifyBtn.click();

    // Verify CA certified status
    await expect(page.getByText(/Ca Certified/i)).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
