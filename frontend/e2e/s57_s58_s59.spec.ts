import { expect, Page, Route, test } from '@playwright/test';
import type {
  TitleEncumbranceReportResponse,
  CurrencyForwardRateLockResponse,
  DigitalTenancyResponse,
} from '../src/types/api';

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'possession',
  agreed_price: 25000000,
  currency: 'INR',
  earnest_money_amount: 2500000,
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

const titleReportState: TitleEncumbranceReportResponse = {
  id: 'report-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_id: DEAL_ROOM.listing_id,
  document_reference: 'EC-FORM15-KA-BLR-2026-99120',
  ec_form_type: 'EC_FORM_15',
  search_period_years: 13,
  total_entries_scanned: 14,
  anomalies_detected_count: 1,
  risk_score: 15.5,
  status: 'advisory_flags',
  findings: [
    {
      entry_number: 12,
      entry_date: '2021-04-12',
      document_ref: 'DOC-MORT-HDFC-99182',
      nature_of_encumbrance: 'Equitable Mortgage',
      claimant_or_lender: 'HDFC Bank Ltd',
      amount_inr: 4500000.0,
      satisfaction_status: 'Active / Unreleased',
      severity: 'medium',
      clause_snippet: 'Charge created in favour of HDFC Bank against schedule property for housing loan facility.',
    },
  ],
  scanned_at: '2026-11-20T10:00:00Z',
  notes: '13-year continuous Sub-Registrar ledger scanned.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
  statutory_disclaimer: 'Teyrano provides algorithmic OCR clause extraction and encumbrance anomaly detection for convenience. This automated screening does not constitute legal title clearance, encumbrance guarantee, or statutory advocate search report.',
};

const currencyHedgingState: CurrencyForwardRateLockResponse = {
  id: 'fwd-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_id: DEAL_ROOM.listing_id,
  user_id: USER.id,
  ad_bank_partner: 'Standard Chartered Bank / Emirates NBD AD-Cat-I',
  base_currency: 'AED',
  target_currency: 'INR',
  spot_fx_rate: 22.85,
  forward_fx_rate: 23.15,
  hedged_amount_base: 500000.0,
  target_payout_amount: 11575000.0,
  tenor_days: 60,
  margin_bps: 30.0,
  expiry_date: '2027-01-20',
  lock_status: 'indicative_quote',
  mandate_ref: 'FX-LOCK-99120',
  notes: 'Indicative 60-day forward lock quote calculated via AD-Cat-I partner curve.',
  locked_at: null,
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
  statutory_disclaimer: 'Teyrano is a technology platform and NOT a licensed foreign exchange dealer, broker, or financial custodian.',
};

const tenancyState: DigitalTenancyResponse = {
  id: 'ten-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_id: DEAL_ROOM.listing_id,
  landlord_user_id: USER.id,
  tenant_name: 'Dr. Sameer Al-Mansoor',
  tenant_national_id_or_passport: 'EID-784-1988-912048-1',
  tenant_email: 'sameer.almansoor@example.com',
  tenant_phone: '+971-50-881-9921',
  lease_start_date: '2026-12-01',
  lease_end_date: '2027-11-30',
  annual_rent_amount: 165000.0,
  security_deposit_amount: 16500.0,
  currency: 'AED',
  ejari_or_municipal_system: 'DUBAI_REST_E_EJARI',
  municipal_contract_number: 'EJARI-PENDING',
  registration_status: 'signed_by_parties',
  deposit_custody_status: 'held_in_licensed_deposit_scheme',
  certificate_ref: 'CERT-EJARI-PENDING',
  notes: 'Digital standard unified tenancy contract mutually signed.',
  registered_at: null,
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
  statutory_disclaimer: 'Teyrano provides digital contract scaffolding and municipal filing preparation.',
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
          agreed_price: 25000000,
          currency: 'INR',
          earnest_money_amount: 2500000,
          milestones: [],
        }),
      });
    }

    // S57: Title Anomaly Report
    if (url.includes('/title-anomaly-report/scan') && method === 'POST') {
      titleReportState.status = 'clean';
      titleReportState.anomalies_detected_count = 0;
      titleReportState.risk_score = 0.0;
      titleReportState.findings = [];
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(titleReportState) });
    }
    if (url.includes('/title-anomaly-report')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(titleReportState) });
    }

    // S58: Currency Hedging & Forward Rate Lock
    if (url.includes('/currency-hedging/quote') && method === 'POST') {
      currencyHedgingState.hedged_amount_base = 500000.0;
      currencyHedgingState.tenor_days = 90;
      currencyHedgingState.forward_fx_rate = 23.35;
      currencyHedgingState.target_payout_amount = 11675000.0;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(currencyHedgingState) });
    }
    if (url.includes('/currency-hedging/lock') && method === 'PATCH') {
      currencyHedgingState.lock_status = 'rate_locked';
      currencyHedgingState.mandate_ref = 'FX-FWD-AD1-LOCKED';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(currencyHedgingState) });
    }
    if (url.includes('/currency-hedging')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(currencyHedgingState) });
    }

    // S59: Digital Tenancy Registration
    if (url.includes('/tenancy-registration/status') && method === 'PATCH') {
      tenancyState.registration_status = 'ejari_certificate_issued';
      tenancyState.municipal_contract_number = 'EJARI-DXB-2026-99210';
      tenancyState.certificate_ref = 'CERT-EJARI-88190';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(tenancyState) });
    }
    if (url.includes('/tenancy-registration')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(tenancyState) });
    }

    // Default mock fallbacks for other deal room desks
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

    if (url.includes(`/deals/rooms/${DEAL_ROOM.id}`)) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(DEAL_ROOM_DETAIL) });
    }
    if (url.includes('/deals/rooms')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([DEAL_ROOM]) });
    }

    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
  });
}

test.describe('Slice S57, S58, and S59: Title Anomaly, Currency Hedging & Municipal Tenancy Desks', () => {
  test('S57: Legal Desk loads Title Anomaly Report and triggers clean EC scan', async ({ page }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (err) => pageErrors.push(err));

    await mockCommonApis(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s57-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Legal & Title Desk tab
    const legalTab = page.getByRole('button', { name: /Legal & Title Desk/i });
    await expect(legalTab).toBeVisible();
    await legalTab.click();

    // Verify S57 Header
    await expect(page.getByText('AI-Assisted Title Encumbrance Anomaly Detector')).toBeVisible();

    // Check EC ref and finding
    await expect(page.getByText('EC-FORM15-KA-BLR-2026-99120')).toBeVisible();
    await expect(page.getByText('DOC-MORT-HDFC-99182')).toBeVisible();

    // Click Run Sourced 13-Year EC Scan
    const scanBtn = page.getByTestId('trigger-title-scan-btn');
    await expect(scanBtn).toBeVisible();
    await scanBtn.click();

    // Verify scan results show clean status with zero active encumbrances
    await expect(page.getByText('0 Active').first()).toBeVisible();
    await expect(page.getByText(/No unreleased mortgages, court attachments, or caveat liens detected/i)).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('S58: Repatriation Desk loads Currency Hedging, calculates quote, and locks forward rate', async ({ page }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (err) => pageErrors.push(err));

    await mockCommonApis(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s58-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Repatriation & Tax Desk tab
    const repatTab = page.getByRole('button', { name: /Repatriation & Tax Desk/i });
    await expect(repatTab).toBeVisible();
    await repatTab.click();

    // Verify S58 Header
    await expect(page.getByText('Cross-Border Currency Hedging & Forward Rate Lock')).toBeVisible();
    await expect(page.getByText('1 AED = 22.85 INR')).toBeVisible();

    // Lock Forward Rate
    const lockBtn = page.getByTestId('lock-forward-rate-btn');
    await expect(lockBtn).toBeVisible();
    await lockBtn.click();

    // Verify forward rate locked state
    await expect(page.getByText('Forward Rate Locked').first()).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('S59: Asset Desk loads Digital Tenancy and submits to municipal portal', async ({ page }) => {
    const pageErrors: Error[] = [];
    page.on('pageerror', (err) => pageErrors.push(err));

    await mockCommonApis(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s59-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Rental Yield & Asset Desk tab
    const assetTab = page.getByRole('button', { name: /Rental Yield & Asset Desk/i });
    await expect(assetTab).toBeVisible();
    await assetTab.click();

    // Verify S59 Header
    await expect(page.getByText('Digital Tenant Onboarding & Municipal Tenancy Desk')).toBeVisible();
    await expect(page.getByText('Dr. Sameer Al-Mansoor')).toBeVisible();

    // Submit to Government Tenancy Portal
    const submitBtn = page.getByTestId('submit-tenancy-portal-btn');
    await expect(submitBtn).toBeVisible();
    await submitBtn.click();

    // Verify certificate ref and contract number
    await expect(page.getByText('EJARI-DXB-2026-99210')).toBeVisible();
    await expect(page.getByText('CERT-EJARI-88190')).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
