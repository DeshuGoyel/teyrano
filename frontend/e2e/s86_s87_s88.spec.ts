import { expect, Page, Route, test } from '@playwright/test';
import type {
  DualCitizenProbateRecord,
  DelayedHandoverCompensationRecord,
  FamilyOfficeGovernanceRecord,
} from '../src/types/api';

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'closing',
  agreed_price: 850000,
  currency: 'USD',
  earnest_money_amount: 85000,
  earnest_money_status: 'completed',
  escrow_partner: 'Emirates Trustee & Fiduciary Corp',
  escrow_reference: 'ESC-2026-DIFC-9011',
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

const dualCitizenProbateState: DualCitizenProbateRecord = {
  id: 'prob-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  applicant_user_id: USER.id,
  primary_citizenship: 'in_india',
  secondary_citizenship: 'ae_uae',
  probate_jurisdiction: 'difc_wills_court',
  estate_gross_value_usd: 850000.0,
  estimated_stamp_duty_usd: 17000.0,
  applicable_treaty: 'India-UAE Bilateral Investment Treaty & Judicial Enforcement Protocol',
  probate_grant_reference: null,
  testamentary_executor_name: 'Emirates Trustee & Fiduciary Corp',
  apostilled_death_cert_ref: null,
  letters_of_administration_issued: false,
  statutory_stamp_duty_cleared: false,
  status: 'dossier_compilation',
  notes: null,
  statutory_disclaimer:
    'Teyrano is a technology platform, NOT a legal probate registry, succession court, or executor fiduciary. Cross-border probate grants, letters of administration, and estate stamp duty assessments are issued exclusively by sovereign judicial probate registries (DIFC Courts / High Courts of India). Teyrano NEVER holds customer funds.',
  created_at: '2026-11-24T12:00:00Z',
  updated_at: '2026-11-24T12:00:00Z',
};

const delayedHandoverCompState: DelayedHandoverCompensationRecord = {
  id: 'dhc-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  applicant_user_id: USER.id,
  contractual_completion_date: '2025-12-31',
  projected_actual_handover_date: '2026-11-24',
  delay_months: 11,
  statutory_penal_rate_annual_pct: 9.0,
  purchase_price_base_usd: 500000.0,
  accumulated_compensation_usd: 41250.0,
  rera_notice_reference: 'RERA-COMP-DXB-2026-881',
  escrow_retention_depository_bank: 'Mashreq Bank Escrow Div',
  developer_settlement_acknowledged: false,
  compensation_disbursed_to_buyer: false,
  status: 'claim_lodged',
  notes: null,
  statutory_disclaimer:
    'Teyrano is a technology platform, NOT a real estate regulatory tribunal, statutory arbiter, or compensation escrow agent. Delayed completion liquidated damages, RERA penal interest awards, and escrow offsets are governed exclusively by real estate regulatory authorities (RERA / DLD / MahaRERA). Teyrano NEVER holds customer funds.',
  created_at: '2026-11-24T12:00:00Z',
  updated_at: '2026-11-24T12:00:00Z',
};

const familyOfficeGovState: FamilyOfficeGovernanceRecord = {
  id: 'fog-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  applicant_user_id: USER.id,
  family_office_name: 'Al Zahrani & Singhania Global Heritage SFO',
  holding_jurisdiction: 'difc_family_office',
  statutory_license_number: 'FO-REG-DIFC-2026-119',
  portfolio_properties_count: 6,
  aggregate_holding_equity_usd: 12500000.0,
  cross_border_beneficiaries_count: 4,
  charter_document_ref: null,
  supervisory_council_chair: 'Karan Singhania',
  statutory_audit_firm: 'PricewaterhouseCoopers ME',
  governance_charter_ratified: false,
  kyc_fatca_crs_cleared: true,
  status: 'charter_drafting',
  notes: null,
  statutory_disclaimer:
    'Teyrano is a technology platform, NOT a licensed single-family office fiduciary, corporate secretarial manager, or wealth custodian. Family business charters, multi-jurisdiction holding trust deeds, and statutory asset segregations are administered exclusively by regulated corporate services providers and registered financial center authorities (DIFC / ADGM / MAS). Teyrano NEVER holds customer funds.',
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

    // --- S86: Dual-Citizen Probate Desk ---
    if (url.includes('/dual-citizen-probate/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      dualCitizenProbateState.status = payload.status ?? 'probate_granted';
      dualCitizenProbateState.probate_grant_reference = payload.probate_grant_reference ?? 'DIFC-PROB-2026-904';
      dualCitizenProbateState.letters_of_administration_issued = payload.letters_of_administration_issued ?? true;
      dualCitizenProbateState.statutory_stamp_duty_cleared = payload.statutory_stamp_duty_cleared ?? true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(dualCitizenProbateState) });
    }
    if (url.includes('/dual-citizen-probate') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(dualCitizenProbateState) });
    }

    // --- S87: Delayed Handover Compensation Desk ---
    if (url.includes('/delayed-handover-compensation/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      delayedHandoverCompState.status = payload.status ?? 'settlement_credited';
      delayedHandoverCompState.developer_settlement_acknowledged = payload.developer_settlement_acknowledged ?? true;
      delayedHandoverCompState.compensation_disbursed_to_buyer = payload.compensation_disbursed_to_buyer ?? true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(delayedHandoverCompState) });
    }
    if (url.includes('/delayed-handover-compensation') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(delayedHandoverCompState) });
    }

    // --- S88: Family Office Governance Desk ---
    if (url.includes('/family-office-governance/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      familyOfficeGovState.status = payload.status ?? 'regulatory_stamped';
      familyOfficeGovState.charter_document_ref = payload.charter_document_ref ?? 'DIFC-SFO-CHARTER-2026-08';
      familyOfficeGovState.governance_charter_ratified = payload.governance_charter_ratified ?? true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(familyOfficeGovState) });
    }
    if (url.includes('/family-office-governance') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(familyOfficeGovState) });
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
      url.includes('/remote-poa') ||
      url.includes('/fractional-trust') ||
      url.includes('/defect-warranty') ||
      url.includes('/rental-tax-remittance')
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
    if (url.includes('/offers')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }

    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
  });
}

test.describe('Triad S86, S87, S88: Probate, Handover Delay, and Family Office Desks', () => {
  test('S88: Family Office Governance Desk in Closing Deeds & Notary tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s88-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Closing Deeds & Notary tab
    const closingTab = page.getByTestId('tab-closing');
    await expect(closingTab).toBeVisible();
    await closingTab.click();

    // Verify S88 Family Office Governance card is visible
    const foCard = page.getByTestId('family-office-governance-card');
    await expect(foCard).toBeVisible();
    await expect(foCard.getByText('High-Net-Worth Cross-Border Family Office Real Estate Holding Trust Governance Desk')).toBeVisible();
    await expect(foCard.getByText('S88')).toBeVisible();
    await expect(foCard.getByText('Al Zahrani & Singhania Global Heritage SFO')).toBeVisible();
    await expect(foCard.getByText('$12,500,000')).toBeVisible();
    await expect(foCard.getByText('Karan Singhania (Chair)')).toBeVisible();
    await expect(foCard.getByText('PricewaterhouseCoopers ME')).toBeVisible();
    await expect(foCard.getByText('Teyrano NEVER holds customer funds.')).toBeVisible();

    // Click ratify charter button
    const ratifyBtn = page.getByTestId('ratify-fo-charter-btn');
    await expect(ratifyBtn).toBeVisible();
    await ratifyBtn.click();

    // Verify updated charter state
    await expect(foCard.getByText('DIFC-SFO-CHARTER-2026-08')).toBeVisible();
    await expect(foCard.getByText('Charter Ratified')).toBeVisible();
  });

  test('S87: Developer Delayed Handover Compensation Desk in Possession & Handover tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s87-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Possession & Handover tab
    const possessionTab = page.getByTestId('tab-possession');
    await expect(possessionTab).toBeVisible();
    await possessionTab.click();

    // Verify S87 Delayed Handover Compensation card is visible
    const dhCard = page.getByTestId('delayed-handover-compensation-card');
    await expect(dhCard).toBeVisible();
    await expect(dhCard.getByText('Off-Plan Developer Delayed Handover Statutory Compensation & Liquidated Damages Escrow Desk')).toBeVisible();
    await expect(dhCard.getByText('S87')).toBeVisible();
    await expect(dhCard.getByText('11 Months Delayed')).toBeVisible();
    await expect(dhCard.getByText('$41,250')).toBeVisible();
    await expect(dhCard.getByText('9% p.a. Penal Rate')).toBeVisible();
    await expect(dhCard.getByText('RERA-COMP-DXB-2026-881')).toBeVisible();
    await expect(dhCard.getByText('Mashreq Bank Escrow Div')).toBeVisible();
    await expect(dhCard.getByText('Teyrano NEVER holds customer funds.')).toBeVisible();

    // Click settle compensation button
    const settleBtn = page.getByTestId('settle-delay-comp-btn');
    await expect(settleBtn).toBeVisible();
    await settleBtn.click();

    // Verify updated settlement state
    await expect(dhCard.getByText('Developer Acknowledged')).toBeVisible();
    await expect(dhCard.getByText('Credited to Buyer')).toBeVisible();
  });

  test('S86: Dual-Citizen Estate Stamp Duty & Cross-Border Succession Probate Desk in Estate & Succession tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s86-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Estate & Succession tab
    const successionTab = page.getByTestId('tab-succession');
    await expect(successionTab).toBeVisible();
    await successionTab.click();

    // Verify S86 Dual-Citizen Probate card is visible
    const probCard = page.getByTestId('dual-citizen-probate-card');
    await expect(probCard).toBeVisible();
    await expect(probCard.getByText('Dual-Citizen Estate Stamp Duty & Cross-Border Succession Probate Fast-Track Desk')).toBeVisible();
    await expect(probCard.getByText('S86')).toBeVisible();
    await expect(probCard.getByText('$850,000')).toBeVisible();
    await expect(probCard.getByText('Duty: $17,000')).toBeVisible();
    await expect(probCard.getByText('Emirates Trustee & Fiduciary Corp')).toBeVisible();
    await expect(probCard.getByText('Teyrano NEVER holds customer funds.')).toBeVisible();

    // Click issue probate grant button
    const issueBtn = page.getByTestId('issue-probate-grant-btn');
    await expect(issueBtn).toBeVisible();
    await issueBtn.click();

    // Verify updated grant state
    await expect(probCard.getByText('DIFC-PROB-2026-904')).toBeVisible();
    await expect(probCard.getByText('Letters Issued')).toBeVisible();
  });
});
