import { expect, Page, Route, test } from '@playwright/test';
import type { DTAAReliefRecord, StatutoryChallanPackResponse, PropertyPassportVerificationResponse } from '../src/types/api';

/**
 * Slice S51/S52/S53: Cross-Border Tax Treaty (DTAA), Public Verification Portal, and Form 15CA/CB Challan Pack
 */

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'registration',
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
  ],
  milestones: [
    { id: 'm-1', title: 'Tax Clearance & DTAA Relief', stage: 'registration', status: 'completed' },
  ],
  documents: [],
  messages: [],
};

const REPAT_RECORD = {
  id: 'repat-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_id: 'prop-00000000-0000-0000-0000-000000000001',
  owner_id: 'user-00000000-0000-0000-0000-000000000002',
  status: 'form_15ca_filed',
  currency: 'INR',
  acquisition_cost: 20000000,
  projected_sale_price: 25000000,
  holding_period_months: 36,
  is_long_term: true,
  estimated_capital_gain: 5000000,
  applicable_tax_rate_pct: 12.5,
  estimated_cgt_amount: 625000,
  section_195_tds_pct: 20.0,
  remittance_currency: 'AED',
  remittance_fx_rate: 22.5,
  remittance_amount_fc: 1083333,
  disclaimer: 'Teyrano is a technology platform...',
};

const dtaaRecordState: DTAAReliefRecord = {
  id: 'dtaa-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_id: 'prop-00000000-0000-0000-0000-000000000001',
  buyer_country: 'AE',
  property_country: 'IN',
  treaty_name: 'India-UAE Double Tax Avoidance Agreement (DTAA)',
  applicable_article: 'Article 13(1) Capital Gains & Article 25 Relief',
  status: 'draft',
  domestic_tax_rate_pct: 20.0,
  treaty_tax_rate_pct: 10.0,
  effective_withholding_rate_pct: 10.0,
  foreign_tax_credit_eligible: true,
  ftc_reporting_form: 'Indian Form 67 & UAE Corporate/Personal Residency Filing',
  trc_reference_no: null,
  trc_valid_until: null,
  form_10f_acknowledged: false,
  tax_sparing_clause_active: true,
  challan_reference_no: 'ITR-CHALLAN-280-TDS',
  challan_amount: 2500000.0,
  challan_date: '2026-11-20',
  statutory_notes: 'Treaty benefits mapped under Section 90 of Income Tax Act 1961.',
  created_at: '2026-11-22T10:00:00Z',
  updated_at: '2026-11-22T10:00:00Z',
  statutory_disclaimer:
    'Teyrano tax treaty optimization provides reference legal calculations and treaty article mappings, not chartered accountancy certification or statutory tax filing. Formal relief claims require a valid Tax Residency Certificate (TRC) and Form 10F submitted to an Authorized Dealer bank or the governing revenue authority.',
};

const challanPackState: StatutoryChallanPackResponse = {
  deal_room_id: DEAL_ROOM.id,
  property_id: 'prop-00000000-0000-0000-0000-000000000001',
  challan_type: 'Form 15CA Part C & Form 15CB UDIN Certification Pack',
  statutory_form_number: 'Form 15CA (Part C) & Form 15CB',
  applicable_section: 'Section 195 read with Section 90 (DTAA Relief)',
  remitter_jurisdiction: 'IN',
  beneficiary_jurisdiction: 'AE',
  schedule_fields: [
    {
      field_code: '15CA_PART_C_SEC195',
      field_name: 'Section of Income-tax Act under which remittance is covered',
      field_value: 'Section 195 / Section 90 (Double Tax Avoidance Agreement)',
      guidance_note: 'Governing section for payments to non-resident entities/individuals.',
    },
    {
      field_code: '15CB_CA_UDIN_REF',
      field_name: 'Chartered Accountant UDIN Certificate Status',
      field_value: 'TRC-UAE-MOF-2026-88129',
      guidance_note: 'Unique Document Identification Number issued by ICAI.',
    },
  ],
  ad_bank_remittance_mandate: 'NRO to NRE / Foreign Currency Outward Remittance Schedule A2',
  udin_validation_checklist: [
    'Verified Tax Residency Certificate (TRC) issued by competent foreign authority',
    'Form 10F online self-declaration verified on Indian e-filing tax portal',
  ],
  generated_at: '2026-11-22T10:00:00Z',
  statutory_disclaimer:
    'Teyrano tax treaty optimization provides reference legal calculations and treaty article mappings, not chartered accountancy certification or statutory tax filing.',
};

const publicVerificationState: PropertyPassportVerificationResponse = {
  is_valid: true,
  passport_number: 'TEY-PASSPORT-ROOM0000',
  sha256_checksum: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  issued_to_name: 'Buyer Test',
  property_id: 'prop-00000000-0000-0000-0000-000000000001',
  property_title: 'Bandra West Premium Sea-Facing Penthouse',
  city: 'Mumbai',
  country_code: 'IN',
  jurisdiction: 'IN_SUB_REGISTRAR',
  status: 'sealed',
  sealed_at: '2026-11-22T10:00:00Z',
  statutory_disclaimer:
    'Teyrano Property Passport is an immutable cryptographic transaction ledger record. Official statutory property registration remains vested with the government land department or sub-registrar in the governing jurisdiction.',
  dossier_items: [
    {
      category: 'Title & Registry Verification',
      item_title: '7-Check Sourced Title & Registry Verification Dossier',
      reference_id: 'TITLE-PROP0000-VERIFIED',
      status: 'Verified (Trust Score: 100/100)',
      verification_source: 'Teyrano Sourced Provenance Ledger',
      timestamp: '2026-11-22T10:00:00Z',
    },
  ],
  verified_at: '2026-11-22T10:00:00Z',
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
          fetched_at: '2026-11-22T10:00:00Z',
          usd_per_unit: { USD: 1.0, AED: 0.272, INR: 0.0116, GBP: 1.25 },
        }),
      });
    }

    if (url.includes('/dtaa/challan-pack')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(challanPackState),
      });
    }

    if (url.includes('/dtaa')) {
      if (method === 'PATCH') {
        const payload = req.postDataJSON() || {};
        Object.assign(dtaaRecordState, payload, { updated_at: new Date().toISOString() });
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(dtaaRecordState),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(dtaaRecordState),
      });
    }

    if (url.includes('/passport/verify')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(publicVerificationState),
      });
    }

    if (url.includes('/repatriation')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(REPAT_RECORD),
      });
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

test.describe('Slice S51/S52/S53: Tax Treaty DTAA, Public Portal & Challan Pack', () => {
  test('verifies DTAA relief, generates Form 15CA/CB challan pack, and tests standalone public verification portal', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await installApiMocks(page);

    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s51-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    // 1. Visit Deal Room
    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // 2. Click Repatriation & Tax Desk tab
    const repatTab = page.getByRole('button', { name: /Repatriation & Tax Desk/i });
    await expect(repatTab).toBeVisible();
    await repatTab.click();

    // 3. Verify DTAA treaty relief section is visible
    await expect(page.getByText(/Cross-Border Double Tax Treaty \(DTAA\)/i)).toBeVisible();
    await expect(page.getByText('India-UAE Double Tax Avoidance Agreement (DTAA)')).toBeVisible();
    await expect(page.getByText('10%')).toBeVisible();

    // 4. Update TRC reference
    const trcInput = page.getByLabel('Tax Residency Certificate Reference');
    await expect(trcInput).toBeVisible();
    await trcInput.fill('TRC-UAE-MOF-2026-88129');

    const form10fCheckbox = page.getByLabel('Form 10F Online Self-Declaration Acknowledged');
    await form10fCheckbox.check();

    const updateTreatyBtn = page.getByRole('button', { name: /Update.*Treaty Records/i });
    await updateTreatyBtn.click();

    // 5. Click "Generate 15CA/CB Challan Pack"
    const challanBtn = page.getByRole('button', { name: /Generate.*15CA\/CB Challan Pack/i });
    await expect(challanBtn).toBeVisible();
    await challanBtn.click();

    // 6. Verify Challan Pack modal displays
    await expect(page.getByText('Statutory Form 15CA/CB Challan Pack')).toBeVisible();
    await expect(page.getByText('Chartered Accountant UDIN Checklist')).toBeVisible();

    // Close modal
    await page.getByRole('button', { name: 'Done' }).click();

    // 7. Test Public Verification Portal (Slice S52)
    await page.goto('/app.html#/verify/TEY-PASSPORT-ROOM0000');
    await page.waitForLoadState('networkidle');

    // Verify Public Verification Portal header & authentic status
    await expect(page.getByRole('heading', { level: 2, name: /Public Property Passport & Ledger Verification/i })).toBeVisible();
    await expect(page.getByText(/Cryptographically Sealed & Authentic/i)).toBeVisible();
    await expect(page.getByText('TEY-PASSPORT-ROOM0000')).toBeVisible();
    await expect(page.getByText('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')).toBeVisible();
    await expect(page.getByText(/Official statutory property registration remains vested with the government land department/i)).toBeVisible();

    // Assert zero page errors
    expect(pageErrors).toEqual([]);
  });
});
