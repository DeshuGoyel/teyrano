import { expect, Page, Route, test } from '@playwright/test';
import type {
  LeaseholdConversionResponse,
  GoldenVisaClearanceResponse,
  RemotePoAResponse,
} from '../src/types/api';

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'conveyancing',
  agreed_price: 750000,
  currency: 'USD',
  earnest_money_amount: 75000,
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
    { id: 'm-2', title: 'Conveyancing & Freehold Deed', stage: 'conveyancing', status: 'in_progress' },
  ],
  documents: [],
  messages: [],
};

const leaseholdConversionState: LeaseholdConversionResponse = {
  id: 'conv-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  applicant_user_id: USER.id,
  jurisdiction: 'dubai_dld',
  current_tenure: 'leasehold_99yr',
  target_tenure: 'absolute_freehold',
  conversion_authority: 'Dubai Land Department',
  application_reference: 'DLD-CONV-2026-8801',
  land_premium_fee_usd: 12500.0,
  statutory_surcharge_pct: 1.5,
  title_deed_number: 'DLD-FH-2026-90412',
  freehold_deed_issued: false,
  status: 'authority_submitted',
  notes: 'Application lodged with Dubai Land Department for leasehold enfranchisement.',
  statutory_disclaimer: 'Teyrano is a technology platform, NOT a land registry, municipal development authority, or deed conveyance lawyer. Leasehold enfranchisement, statutory land premium computations, and freehold conversion deeds are adjudicated and issued strictly by the competent land department or municipal authority. Teyrano NEVER holds customer funds.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

const goldenVisaClearanceState: GoldenVisaClearanceResponse = {
  id: 'gv-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  applicant_user_id: USER.id,
  jurisdiction: 'uae_dubai',
  qualifying_property_value_aed: 2750000.0,
  mortgage_equity_paid_aed: 2000000.0,
  investment_threshold_aed: 2000000.0,
  is_eligible: true,
  dld_certificate_reference: 'DLD-GV-EVAL-2026-108',
  gdrfa_application_number: 'GDRFA-RES-2026-5509',
  medical_insurance_cleared: false,
  dependent_quota_count: 3,
  status: 'dld_attested',
  notes: 'DLD property valuation certificate verified. Minimum AED 2,000,000 equity confirmed.',
  statutory_disclaimer: 'Teyrano is a technology platform, NOT an immigration consultancy, government agency, or visa issuance authority. 10-Year Real Estate Golden Visa pre-clearances, property equity verifications, and residence permits are evaluated and approved exclusively by the General Directorate of Residency and Foreigners Affairs (GDRFA) and the Federal Authority for Identity, Citizenship, Customs and Port Security (ICP). Teyrano NEVER holds customer funds.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

const remotePoAState: RemotePoAResponse = {
  id: 'poa-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  applicant_user_id: USER.id,
  principal_name: 'Rahul Verma',
  attorney_name: 'Al Mansoori Legal Consultancy LLC',
  poa_scope: 'specific_purchase',
  notarization_jurisdiction: 'uae_digital_notary',
  notary_public_reference: 'DXB-NOTARY-VID-2026-902',
  apostille_sticker_number: null,
  mofa_digital_stamp_id: null,
  video_session_scheduled: true,
  notarization_completed: false,
  status: 'video_notarization_pending',
  notes: 'Remote video notary session scheduled for cross-border deed conveyance representation.',
  statutory_disclaimer: 'Teyrano is a technology platform, NOT a law firm, notary public, or consular attestation mission. Cross-border digital powers of attorney, remote video notarizations, MEA apostille certifications, and MoFA electronic attestations are executed directly by certified notaries and sovereign foreign affairs ministries. Teyrano NEVER holds customer funds.',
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

    // --- S80: Leasehold-to-Freehold Enfranchisement Desk ---
    if (url.includes('/leasehold-conversion/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      leaseholdConversionState.status = payload.status ?? 'freehold_issued';
      leaseholdConversionState.title_deed_number = payload.title_deed_number ?? 'DLD-FH-2026-99120';
      leaseholdConversionState.land_premium_fee_usd = payload.land_premium_fee_usd ?? 15000.0;
      leaseholdConversionState.freehold_deed_issued = payload.freehold_deed_issued ?? true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(leaseholdConversionState) });
    }
    if (url.includes('/leasehold-conversion') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(leaseholdConversionState) });
    }

    // --- S81: Golden Visa Real Estate Investment Desk ---
    if (url.includes('/golden-visa-clearance/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      goldenVisaClearanceState.status = payload.status ?? 'approved_in_principle';
      goldenVisaClearanceState.mortgage_equity_paid_aed = payload.mortgage_equity_paid_aed ?? 2200000.0;
      goldenVisaClearanceState.gdrfa_application_number = payload.gdrfa_application_number ?? 'GDRFA-2026-88009';
      goldenVisaClearanceState.medical_insurance_cleared = payload.medical_insurance_cleared ?? true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(goldenVisaClearanceState) });
    }
    if (url.includes('/golden-visa-clearance') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(goldenVisaClearanceState) });
    }

    // --- S82: Cross-Border Remote PoA & Apostille Desk ---
    if (url.includes('/remote-poa/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      remotePoAState.status = payload.status ?? 'mofa_attested';
      remotePoAState.notarization_completed = payload.notarization_completed ?? true;
      remotePoAState.apostille_sticker_number = payload.apostille_sticker_number ?? 'MEA-APOSTILLE-2026-559';
      remotePoAState.mofa_digital_stamp_id = payload.mofa_digital_stamp_id ?? 'MOFA-EATTEST-2026-118';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(remotePoAState) });
    }
    if (url.includes('/remote-poa') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(remotePoAState) });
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
      url.includes('/commercial-vat')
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

test.describe('Slices S80, S81, S82: Leasehold Conversion Desk, Golden Visa Desk, and Remote PoA Desk', () => {
  test('S80: Leasehold-to-Freehold Enfranchisement Desk in Legal & Title Desk', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s80-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Conveyancing Tab
    const conveyancingTab = page.getByTestId('tab-conveyancing');
    await expect(conveyancingTab).toBeVisible();
    await conveyancingTab.click();

    // Verify S80 card and initial state
    const card = page.getByTestId('leasehold-conversion-card');
    await expect(card).toBeVisible();
    await expect(card.getByText('Leasehold-to-Freehold Enfranchisement Desk')).toBeVisible();
    await expect(card.getByText('Slice S80')).toBeVisible();
    await expect(card.getByText('Dubai Land Department')).toBeVisible();
    await expect(card.getByText('Teyrano NEVER holds customer funds.')).toBeVisible();

    // Click Issue Freehold Deed button
    const actionBtn = page.getByTestId('issue-freehold-btn');
    await expect(actionBtn).toBeVisible();
    await actionBtn.click();

    // Confirm updated status and deed number
    await expect(card.getByText('Freehold Issued')).toBeVisible();
    await expect(card.getByText('DLD-FH-2026-99120')).toBeVisible();
  });

  test('S81: Golden Visa Real Estate Investment Desk in Closing Deeds Tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s81-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Closing Tab
    const closingTab = page.getByTestId('tab-closing');
    await expect(closingTab).toBeVisible();
    await closingTab.click();

    // Verify S81 card and initial state
    const card = page.getByTestId('golden-visa-clearance-card');
    await expect(card).toBeVisible();
    await expect(card.getByText('Golden Visa Real Estate Investment Desk')).toBeVisible();
    await expect(card.getByText('Slice S81')).toBeVisible();
    await expect(card.getByText('AED 2,000,000').first()).toBeVisible();
    await expect(card.getByText('Threshold Met · Eligible')).toBeVisible();

    // Click Attest Golden Visa button
    const actionBtn = page.getByTestId('attest-golden-visa-btn');
    await expect(actionBtn).toBeVisible();
    await actionBtn.click();

    // Confirm updated status and application number
    await expect(card.getByText('Approved In Principle')).toBeVisible();
    await expect(card.getByText('GDRFA-2026-88009')).toBeVisible();
  });

  test('S82: Cross-Border Remote PoA & Apostille Desk in Closing Deeds Tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s82-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Closing Tab
    const closingTab = page.getByTestId('tab-closing');
    await expect(closingTab).toBeVisible();
    await closingTab.click();

    // Verify S82 card and initial state
    const card = page.getByTestId('remote-poa-card');
    await expect(card).toBeVisible();
    await expect(card.getByText('Cross-Border Remote PoA & Apostille Desk')).toBeVisible();
    await expect(card.getByText('Slice S82')).toBeVisible();
    await expect(card.getByText('Rahul Verma')).toBeVisible();
    await expect(card.getByText('Al Mansoori Legal Consultancy LLC')).toBeVisible();
    await expect(card.getByText('Teyrano NEVER holds customer funds.')).toBeVisible();

    // Click Attest Remote PoA button
    const actionBtn = page.getByTestId('attest-remote-poa-btn');
    await expect(actionBtn).toBeVisible();
    await actionBtn.click();

    // Confirm updated status and stamps
    await expect(card.getByText('Mofa Attested')).toBeVisible();
    await expect(card.getByText('MEA-APOSTILLE-2026-559')).toBeVisible();
  });
});
