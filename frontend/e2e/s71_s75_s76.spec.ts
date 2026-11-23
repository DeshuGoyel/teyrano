import { expect, Page, Route, test } from '@playwright/test';
import type {
  ResaleNocResponse,
  PoaRevocationResponse,
  OwnershipPartitionResponse,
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

const resaleNocState: ResaleNocResponse = {
  id: 'noc-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  seller_user_id: USER.id,
  developer_name: 'Emaar Properties PJSC',
  developer_project_name: 'Downtown Dubai - Unit 402',
  title_deed_number: 'TD-EMAAR-2026-0044',
  noc_application_number: null,
  outstanding_service_charges_usd: 1250.0,
  service_charge_cleared: false,
  noc_fee_usd: 1360.0,
  noc_issue_date: null,
  noc_expiry_date: null,
  transfer_trustee_office: null,
  transfer_appointment_date: null,
  status: 'charges_pending',
  notes: 'Pending final service charge settlement before developer NOC release.',
  statutory_disclaimer: 'Teyrano is a technology platform, NOT a property developer, conveyancer, or trustee office. Developer NOCs and trustee transfer appointments are issued directly by the master developer and certified Trustee Offices in accordance with statutory land registration regulations. Teyrano NEVER holds customer funds.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

const poaRevocationState: PoaRevocationResponse = {
  id: 'rev-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  principal_user_id: USER.id,
  attorney_name: 'Tariq Mansoor',
  original_poa_registration_number: 'POA-DXB-2024-8891',
  revocation_reason: 'Principal-revoked general authority',
  jurisdiction: 'uae_and_overseas',
  mofa_cancellation_number: null,
  notary_revocation_ref: null,
  embassy_attestation_ref: null,
  registry_notice_served: false,
  status: 'drafting',
  effective_date: null,
  notes: 'Notice of revocation served to attorney. Awaiting registry gazette confirmation.',
  statutory_disclaimer: 'Teyrano is a technology platform, NOT a legal notary, law firm, or diplomatic mission. Power of Attorney revocation and cancellation filings must be formally processed and certified through official Notary Public and Ministry of Foreign Affairs (MOFA) channels. Teyrano NEVER holds customer funds.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
};

const ownershipPartitionState: OwnershipPartitionResponse = {
  id: 'part-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  initiator_user_id: USER.id,
  property_title_ref: 'TITLE-DEED-DXB-99812',
  ownership_structure: 'tenancy_in_common',
  co_owners_count: 2,
  share_distribution_json: '{"owner1": 50, "owner2": 50}',
  partition_type: 'partner_buyout',
  exit_party_name: 'Sanjay Verma',
  agreed_buyout_valuation_usd: 500000.0,
  buyout_escrow_deposit_usd: 50000.0,
  settlement_agreement_ref: null,
  status: 'settlement_drafted',
  notes: 'Tenancy-in-common partition drafted. Awaiting partner buyout settlement.',
  statutory_disclaimer: 'Teyrano is a technology platform, NOT a real estate brokerage, law firm, or escrow depository. Joint ownership partition, buyout agreements, and title re-registration are executed through licensed escrow partners and competent land registration authorities. Teyrano NEVER holds customer funds.',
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

    // --- S71: Resale NOC Desk ---
    if (url.includes('/resale-noc/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      resaleNocState.status = payload.status ?? 'noc_issued';
      resaleNocState.service_charge_cleared = payload.service_charge_cleared ?? true;
      resaleNocState.outstanding_service_charges_usd = payload.outstanding_service_charges_usd ?? 0.0;
      resaleNocState.noc_application_number = payload.noc_application_number ?? 'NOC-EMAAR-2026-9988';
      resaleNocState.transfer_trustee_office = payload.transfer_trustee_office ?? 'Al Tabu Trustee Office';
      resaleNocState.transfer_appointment_date = payload.transfer_appointment_date ?? '2026-12-15';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(resaleNocState) });
    }
    if (url.includes('/resale-noc') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(resaleNocState) });
    }

    // --- S75: PoA Revocation Desk ---
    if (url.includes('/poa-revocation/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      poaRevocationState.status = payload.status ?? 'fully_cancelled';
      poaRevocationState.mofa_cancellation_number = payload.mofa_cancellation_number ?? 'MOFA-CAN-DXB-55441';
      poaRevocationState.notary_revocation_ref = payload.notary_revocation_ref ?? 'NOT-REV-2026-8812';
      poaRevocationState.registry_notice_served = payload.registry_notice_served ?? true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(poaRevocationState) });
    }
    if (url.includes('/poa-revocation') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(poaRevocationState) });
    }

    // --- S76: Joint Ownership Partition Desk ---
    if (url.includes('/ownership-partition/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      ownershipPartitionState.status = payload.status ?? 'partition_registered';
      ownershipPartitionState.settlement_agreement_ref = payload.settlement_agreement_ref ?? 'SETTLE-DXB-2026-9901';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ownershipPartitionState) });
    }
    if (url.includes('/ownership-partition') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ownershipPartitionState) });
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

test.describe('Slices S71, S75, S76: Resale NOC Desk, PoA Revocation Desk, and Joint Ownership Partition Desk', () => {
  test('S71: Secondary Market Property Resale NOC & Developer Clearance Desk in Closing Tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s71-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Closing Tab
    const closingTab = page.getByTestId('tab-closing');
    await expect(closingTab).toBeVisible();
    await closingTab.click();

    // Verify S71 header and initial state
    await expect(page.getByText('Secondary Market Property Resale NOC & Clearance Desk')).toBeVisible();
    await expect(page.getByText('Slice S71')).toBeVisible();
    await expect(page.getByText('Emaar Properties PJSC')).toBeVisible();

    // Clear service charges & issue developer NOC
    const clearNocBtn = page.getByTestId('clear-noc-charges-btn');
    await expect(clearNocBtn).toBeVisible();
    await clearNocBtn.click();

    // Confirm updated status and trustee assignment
    await expect(page.getByText('NOC-EMAAR-2026-9988')).toBeVisible();
    await expect(page.getByText('Zero Dues Cleared')).toBeVisible();
    await expect(page.getByText('Dubai Land Department Trustee Al Barsha')).toBeVisible();
  });

  test('S75: Overseas Power of Attorney Revocation & Registry Cancellation Desk in Conveyancing Tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s75-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Conveyancing Tab
    const conveyancingTab = page.getByTestId('tab-conveyancing');
    await expect(conveyancingTab).toBeVisible();
    await conveyancingTab.click();

    // Verify S75 header and initial state
    await expect(page.getByText('Overseas Power of Attorney Revocation & Registry Cancellation Desk')).toBeVisible();
    await expect(page.getByText('Slice S75')).toBeVisible();
    await expect(page.getByText('POA-DXB-2024-8891')).toBeVisible();
    await expect(page.getByText('Tariq Mansoor')).toBeVisible();

    // File registry cancellation
    const cancelPoaBtn = page.getByTestId('cancel-poa-btn');
    await expect(cancelPoaBtn).toBeVisible();
    await cancelPoaBtn.click();

    // Confirm cancellation status and references
    await expect(page.getByText('MOFA-CAN-DXB-55441')).toBeVisible();
    await expect(page.getByText('NOT-REV-2026-99100')).toBeVisible();
    await expect(page.getByText('Gazette Notice Recorded')).toBeVisible();
  });

  test('S76: Cross-Border Joint Ownership Partition & Separation Desk in Succession Tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s76-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // Switch to Succession Tab
    const successionTab = page.getByTestId('tab-succession');
    await expect(successionTab).toBeVisible();
    await successionTab.click();

    // Verify S76 header and initial state
    await expect(page.getByText('Cross-Border Joint Ownership Partition & Separation Desk')).toBeVisible();
    await expect(page.getByText('Slice S76')).toBeVisible();
    await expect(page.getByText('TITLE-DEED-DXB-99812')).toBeVisible();
    await expect(page.getByText('Sanjay Verma')).toBeVisible();

    // Execute buyout settlement
    const fundBuyoutBtn = page.getByTestId('fund-buyout-btn');
    await expect(fundBuyoutBtn).toBeVisible();
    await fundBuyoutBtn.click();

    // Confirm settlement record
    await expect(page.getByText('SETTLE-DXB-2026-9901')).toBeVisible();
    await expect(page.getByText('DLD Partition Recorded')).toBeVisible();
  });
});
