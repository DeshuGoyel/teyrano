import { expect, Page, Route, test } from '@playwright/test';
import type {
  FractionalTrustRecord,
  DefectWarrantyRecord,
  RentalTaxRemittanceRecord,
} from '../src/types/api';

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'closing',
  agreed_price: 600000,
  currency: 'USD',
  earnest_money_amount: 60000,
  earnest_money_status: 'completed',
  escrow_partner: 'Apex Fund & Corporate Services Ltd',
  escrow_reference: 'ESC-2026-DIFC-8812',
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
    { id: 'm-2', title: 'Closing Deeds & Notary', stage: 'closing', status: 'in_progress' },
  ],
  documents: [],
  messages: [],
};

const fractionalTrustState: FractionalTrustRecord = {
  id: 'ft-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  applicant_user_id: USER.id,
  spv_name: 'Teyrano DIFC SPV Ltd',
  jurisdiction: 'ae_difc',
  trustee_name: 'Apex Fund & Corporate Services Ltd',
  total_fractions: 100,
  fraction_price_usd: 6000.0,
  investor_fraction_count: 15,
  investor_equity_share_pct: 15.0,
  trust_deed_reference: null,
  spv_registration_number: null,
  trust_deed_sealed: false,
  status: 'structuring',
  notes: null,
  statutory_disclaimer:
    'Teyrano is a technology platform, NOT a financial investment syndicate manager, corporate trust provider, or broker-dealer. Fractional equity structuring, trust declarations, and SPV share allotments are executed exclusively by licensed corporate trustees and statutory company registrars (DIFC / ROC GIFT City). Teyrano NEVER holds customer funds.',
  created_at: '2026-11-24T12:00:00Z',
  updated_at: '2026-11-24T12:00:00Z',
};

const defectWarrantyState: DefectWarrantyRecord = {
  id: 'dw-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  applicant_user_id: USER.id,
  contractor_name: 'Arabtec Construction LLC',
  decennial_liability_years: 10,
  statutory_regime: 'uae_civil_code_art880',
  retention_escrow_amount_usd: 30000.0,
  retention_pct: 5.0,
  defects_liability_end_date: '2027-11-24',
  snagging_audit_cleared: false,
  retention_released: false,
  warranty_certificate_number: null,
  escrow_retention_release_ref: null,
  status: 'active_liability',
  notes: null,
  statutory_disclaimer:
    'Teyrano is a technology platform, NOT a structural engineering firm, warranty insurer, or retention escrow depository. Decennial liability assessments and retention fund disbursements are governed exclusively by certified structural auditors and licensed project escrow banks. Teyrano NEVER holds customer funds.',
  created_at: '2026-11-24T12:00:00Z',
  updated_at: '2026-11-24T12:00:00Z',
};

const rentalTaxRemitState: RentalTaxRemittanceRecord = {
  id: 'rt-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  applicant_user_id: USER.id,
  landlord_residency: 'non_resident_expat',
  tax_jurisdiction: 'in_incometax_sec195',
  gross_annual_rent_usd: 36000.0,
  withholding_tax_rate_pct: 31.2,
  statutory_tds_deducted_usd: 11232.0,
  net_remittable_rent_usd: 24768.0,
  tan_deductor_number: 'DELT12345E',
  form_15cb_cert_number: null,
  form_15ca_ack_number: null,
  lower_deduction_cert_197: null,
  remittance_cleared: false,
  status: 'assessment_pending',
  notes: null,
  statutory_disclaimer:
    'Teyrano is a technology platform, NOT a chartered accountant, tax withholding agency, or banking institution. Withholding tax deductions under Section 195, lower deduction certificates (Section 197), and Form 15CA/15CB filings are certified directly by qualified tax practitioners and processed via authorized dealer category banks. Teyrano NEVER holds customer funds.',
  created_at: '2026-11-24T12:00:00Z',
  updated_at: '2026-11-24T12:00:00Z',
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

    // --- S83: Fractional Trust Desk ---
    if (url.includes('/fractional-trust/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      fractionalTrustState.status = payload.status ?? 'deed_executed';
      fractionalTrustState.investor_fraction_count = payload.investor_fraction_count ?? 25;
      fractionalTrustState.investor_equity_share_pct = payload.investor_equity_share_pct ?? 25.0;
      fractionalTrustState.spv_registration_number = payload.spv_registration_number ?? 'DIFC-PRESPI-2026-0042';
      fractionalTrustState.trust_deed_sealed = payload.trust_deed_sealed ?? true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fractionalTrustState) });
    }
    if (url.includes('/fractional-trust') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fractionalTrustState) });
    }

    // --- S84: Defect Warranty Desk ---
    if (url.includes('/defect-warranty/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      defectWarrantyState.status = payload.status ?? 'retention_released';
      defectWarrantyState.snagging_audit_cleared = payload.snagging_audit_cleared ?? true;
      defectWarrantyState.retention_released = payload.retention_released ?? true;
      defectWarrantyState.warranty_certificate_number = payload.warranty_certificate_number ?? 'DEC-2026-DXB-CERT-01';
      defectWarrantyState.escrow_retention_release_ref = payload.escrow_retention_release_ref ?? 'RET-ESCROW-REL-9921';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(defectWarrantyState) });
    }
    if (url.includes('/defect-warranty') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(defectWarrantyState) });
    }

    // --- S85: Rental Tax Remittance Desk ---
    if (url.includes('/rental-tax-remittance/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      rentalTaxRemitState.status = payload.status ?? 'remittance_dispatched';
      rentalTaxRemitState.form_15cb_cert_number = payload.form_15cb_cert_number ?? 'CB-2026-MUM-889';
      rentalTaxRemitState.form_15ca_ack_number = payload.form_15ca_ack_number ?? 'ACK-15CA-77621';
      rentalTaxRemitState.remittance_cleared = payload.remittance_cleared ?? true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rentalTaxRemitState) });
    }
    if (url.includes('/rental-tax-remittance') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rentalTaxRemitState) });
    }

    // Fallbacks for other deal room sub-routes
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
      url.includes('/tourism-permit') ||
      url.includes('/refinance-repatriation') ||
      url.includes('/project-liquidation') ||
      url.includes('/commercial-vat') ||
      url.includes('/leasehold-conversion') ||
      url.includes('/golden-visa-clearance') ||
      url.includes('/remote-poa')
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

test.describe('Slices S83, S84, S85: Fractional Trust, Defect Warranty, and Rental Tax Remittance Desks', () => {
  test('S83: Fractional Ownership Trust Desk in Closing Deeds tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s83-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Closing Deeds tab
    const closingTab = page.getByTestId('tab-closing');
    await expect(closingTab).toBeVisible();
    await closingTab.click();

    // Verify S83 Fractional Trust card is visible
    const ftCard = page.getByTestId('fractional-trust-card');
    await expect(ftCard).toBeVisible();
    await expect(ftCard.getByText('Cross-Border Fractional Ownership & Co-Investment Trust Desk')).toBeVisible();
    await expect(ftCard.getByText('Slice S83')).toBeVisible();
    await expect(ftCard.getByText('Teyrano DIFC SPV Ltd')).toBeVisible();
    await expect(ftCard.getByText('Apex Fund & Corporate Services Ltd')).toBeVisible();
    await expect(ftCard.getByText('Teyrano NEVER holds customer funds.')).toBeVisible();

    // Click execute trust deed button
    const executeBtn = page.getByTestId('execute-trust-deed-btn');
    await expect(executeBtn).toBeVisible();
    await executeBtn.click();

    // Verify updated status
    await expect(ftCard.getByText('25% Ownership')).toBeVisible();
    await expect(ftCard.getByText('DIFC-PRESPI-2026-0042')).toBeVisible();
    await expect(ftCard.getByText('Deed Sealed')).toBeVisible();
  });

  test('S84: Construction Defect Latent Warranty Desk in Possession Handover tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s84-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Possession tab
    const possessionTab = page.getByTestId('tab-possession');
    await expect(possessionTab).toBeVisible();
    await possessionTab.click();

    // Verify S84 Defect Warranty card is visible
    const dwCard = page.getByTestId('defect-warranty-card');
    await expect(dwCard).toBeVisible();
    await expect(dwCard.getByText('Construction Defect Latent Warranty & Contractor Retention Escrow Desk')).toBeVisible();
    await expect(dwCard.getByText('Slice S84')).toBeVisible();
    await expect(dwCard.getByText('Arabtec Construction LLC')).toBeVisible();
    await expect(dwCard.getByText('$30,000')).toBeVisible();
    await expect(dwCard.getByText('Teyrano NEVER holds customer funds.')).toBeVisible();

    // Click certify retention release button
    const releaseBtn = page.getByTestId('certify-retention-release-btn');
    await expect(releaseBtn).toBeVisible();
    await releaseBtn.click();

    // Verify certified retention released
    await expect(dwCard.getByText('Audit Cleared')).toBeVisible();
    await expect(dwCard.getByText('Escrow Released')).toBeVisible();
    await expect(dwCard.getByText('DEC-2026-DXB-CERT-01')).toBeVisible();
  });

  test('S85: Non-Resident Rental Income Remittance Desk in Repatriation & Tax tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s85-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Repatriation & Tax tab
    const repatTab = page.getByTestId('tab-repatriation');
    await expect(repatTab).toBeVisible();
    await repatTab.click();

    // Verify S85 Rental Tax Remittance card is visible
    const rtCard = page.getByTestId('rental-tax-remittance-card');
    await expect(rtCard).toBeVisible();
    await expect(rtCard.getByText('Non-Resident Direct Rental Income Remittance & Tax Clearance Desk')).toBeVisible();
    await expect(rtCard.getByText('Slice S85')).toBeVisible();
    await expect(rtCard.getByText('$36,000')).toBeVisible();
    await expect(rtCard.getByText('$11,232')).toBeVisible();
    await expect(rtCard.getByText('$24,768')).toBeVisible();
    await expect(rtCard.getByText('Teyrano NEVER holds customer funds.')).toBeVisible();

    // Click dispatch rental remittance button
    const dispatchBtn = page.getByTestId('dispatch-rental-remittance-btn');
    await expect(dispatchBtn).toBeVisible();
    await dispatchBtn.click();

    // Verify updated certificate and acknowledgment
    await expect(rtCard.getByText('CB-2026-MUM-889')).toBeVisible();
    await expect(rtCard.getByText('ACK-15CA-77621')).toBeVisible();
    await expect(rtCard.getByText('Remittance Cleared')).toBeVisible();
  });
});
