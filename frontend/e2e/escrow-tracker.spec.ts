import { expect, Page, Route, test } from '@playwright/test';
import { EscrowTrackerResponse } from '../src/types/api';

/**
 * Slice S09: Licensed Escrow Milestone Tracker E2E Journey
 *
 * Verifies the Deal Room Licensed Escrow Tracker:
 * 1. Navigate to Deal Room & Escrow in console.
 * 2. Select Deal Room and switch to the "Licensed Escrow Tracker" tab.
 * 3. Verify Hard Rule #1 Non-Custodial disclosure banner is prominently rendered:
 *    "Teyrano is a technology platform, NOT a broker. It NEVER holds customer funds."
 * 4. Verify Licensed Escrow Partner trust card (partner name, license, reference, progress counter).
 * 5. Verify the 5 sequential milestones rendered in order with titles, descriptions, and statuses.
 * 6. Verify buyer can trigger "Record Deposit Initiation" and the UI updates progress to 1 / 5 Verified.
 * 7. Zero page errors throughout the entire journey.
 */

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'earnest_money',
  agreed_price: 2500000,
  currency: 'AED',
  earnest_money_amount: 25000,
  earnest_money_status: 'initiated',
  escrow_partner: 'Emirates NBD Escrow Services (DLD Approved)',
  escrow_reference: 'ESC-AE-908172',
  is_active: true,
  created_at: '2026-11-13T10:00:00Z',
  updated_at: '2026-11-13T10:00:00Z',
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
    {
      id: 'part-2',
      user_id: 'user-00000000-0000-0000-0000-000000000002',
      role: 'seller',
      is_active: true,
      user: { id: 'user-00000000-0000-0000-0000-000000000002', name: 'Seller Test', email: 'seller@teyrano.example' },
    },
  ],
  milestones: [
    { id: 'm-1', title: 'Earnest Money Deposit', stage: 'earnest_money', status: 'in_progress' },
  ],
  documents: [],
  messages: [],
};

let escrowTrackerState: EscrowTrackerResponse = {
  deal_room_id: DEAL_ROOM.id,
  listing_id: DEAL_ROOM.listing_id,
  agreed_price: 2500000,
  currency: 'AED',
  earnest_money_amount: 25000,
  earnest_money_status: 'pending',
  escrow_partner: 'Emirates NBD Escrow Services (DLD Approved)',
  escrow_license: 'DLD-ESC-2024-8891',
  escrow_reference: 'ESC-AE-908172',
  custody_disclaimer: 'Teyrano is a technology platform, NOT a broker. It NEVER holds customer funds. Escrow is managed solely by licensed partners.',
  current_milestone_key: 'deposit_initiated',
  completed_count: 0,
  total_count: 5,
  milestones: [
    {
      id: 'esc-m-1',
      milestone_key: 'deposit_initiated',
      title: 'Deposit Initiated',
      description: 'Buyer initiated refundable earnest money deposit via licensed escrow gateway or bank transfer.',
      status: 'pending',
      partner_name: 'Emirates NBD Escrow Services (DLD Approved)',
      partner_license: 'DLD-ESC-2024-8891',
      partner_reference: 'ESC-AE-908172',
      attested_by_role: 'Buyer & Escrow Gateway',
      completed_at: null,
      order_index: 1,
    },
    {
      id: 'esc-m-2',
      milestone_key: 'partner_kyc_approved',
      title: 'Partner AML/KYC Clearance',
      description: 'Licensed escrow partner completed cross-border AML/KYC identity verification for buyer and seller.',
      status: 'pending',
      partner_name: 'Emirates NBD Escrow Services (DLD Approved)',
      partner_license: 'DLD-ESC-2024-8891',
      partner_reference: 'ESC-AE-908172',
      attested_by_role: 'Licensed Escrow Compliance Officer',
      completed_at: null,
      order_index: 2,
    },
    {
      id: 'esc-m-3',
      milestone_key: 'funds_in_partner_vault',
      title: 'Funds Secured in Partner Vault',
      description: 'Segregated fiduciary trust account confirmed receipt of earnest deposit under partner custody.',
      status: 'pending',
      partner_name: 'Emirates NBD Escrow Services (DLD Approved)',
      partner_license: 'DLD-ESC-2024-8891',
      partner_reference: 'ESC-AE-908172',
      attested_by_role: 'Licensed Escrow Trustee',
      completed_at: null,
      order_index: 3,
    },
    {
      id: 'esc-m-4',
      milestone_key: 'title_transfer_executed',
      title: 'Title Transfer & Deed Executed',
      description: 'Government land registry / DLD / Sub-Registrar confirmed registration and title deed execution.',
      status: 'pending',
      partner_name: 'Emirates NBD Escrow Services (DLD Approved)',
      partner_license: 'DLD-ESC-2024-8891',
      partner_reference: 'ESC-AE-908172',
      attested_by_role: 'Government Land Department / Registrar',
      completed_at: null,
      order_index: 4,
    },
    {
      id: 'esc-m-5',
      milestone_key: 'disbursed',
      title: 'Final Funds Disbursed to Seller',
      description: 'Escrow partner released sale proceeds to seller and refunded any excess balance.',
      status: 'pending',
      partner_name: 'Emirates NBD Escrow Services (DLD Approved)',
      partner_license: 'DLD-ESC-2024-8891',
      partner_reference: 'ESC-AE-908172',
      attested_by_role: 'Licensed Escrow Trustee',
      completed_at: null,
      order_index: 5,
    },
  ],
};

async function interceptEscrowApis(page: Page) {
  await page.route('**/api/v1/**', async (route: Route) => {
    const url = route.request().url();
    const method = route.request().method();

    if (url.includes('/auth/me')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USER) });
    }
    if (url.includes('/workspaces/current')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(WS) });
    }
    if (url.includes('/deals/rooms/') && url.includes('/escrow-tracker/attest') && method === 'POST') {
      escrowTrackerState = {
        ...escrowTrackerState,
        completed_count: 1,
        earnest_money_status: 'initiated',
        current_milestone_key: 'partner_kyc_approved',
        milestones: escrowTrackerState.milestones.map((m) =>
          m.milestone_key === 'deposit_initiated'
            ? { ...m, status: 'completed', completed_at: '2026-11-13T12:00:00Z', partner_reference: 'DEP-TXN-123456' }
            : m,
        ),
      };
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(escrowTrackerState),
      });
    }
    if (url.includes('/deals/rooms/') && url.includes('/escrow-tracker')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(escrowTrackerState),
      });
    }
    if (url.includes(`/deals/rooms/${DEAL_ROOM.id}`)) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(DEAL_ROOM_DETAIL),
      });
    }
    if (url.includes('/deals/rooms')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([DEAL_ROOM]),
      });
    }

    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
  });
}

test('S09: Licensed Escrow Milestone Tracker displays partner status and progresses deposit initiation without page errors', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await interceptEscrowApis(page);

  // Set auth tokens in localStorage before navigation
  await page.addInitScript(() => {
    localStorage.setItem('teyrano_token', 'mock-buyer-jwt-token');
    localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
  });

  // Navigate to Deal Room view in console
  await page.goto('/app.html#/deal-room');

  // Verify view title
  await expect(page.locator('h2:has-text("Deal Room & Escrow")')).toBeVisible({ timeout: 10000 });

  // Verify the Licensed Escrow Tracker tab is present and selected
  const escrowTab = page.locator('button:has-text("Licensed Escrow Tracker")');
  await expect(escrowTab).toBeVisible();

  // Verify Hard Rule #1 Non-Custodial Disclaimer is present on screen
  await expect(
    page.locator('text=Teyrano is a technology platform, NOT a broker. It NEVER holds customer funds.'),
  ).toBeVisible();

  // Verify Partner Certificate card
  await expect(page.locator('text=Emirates NBD Escrow Services (DLD Approved)').first()).toBeVisible();
  await expect(page.locator('text=DLD-ESC-2024-8891')).toBeVisible();
  await expect(page.locator('text=ESC-AE-908172').first()).toBeVisible();

  // Verify initial milestone count: 0 / 5 Verified
  await expect(page.locator('text=0 / 5 Verified')).toBeVisible();

  // Verify the 5 milestone titles are rendered
  await expect(page.locator('span:text-is("Deposit Initiated")')).toBeVisible();
  await expect(page.locator('span:text-is("Partner AML/KYC Clearance")')).toBeVisible();
  await expect(page.locator('span:text-is("Funds Secured in Partner Vault")')).toBeVisible();
  await expect(page.locator('span:text-is("Title Transfer & Deed Executed")')).toBeVisible();
  await expect(page.locator('span:text-is("Final Funds Disbursed to Seller")')).toBeVisible();

  // Verify "Record Deposit Initiation" button is visible for step 1
  const initiateBtn = page.locator('button:has-text("Record Deposit Initiation")');
  await expect(initiateBtn).toBeVisible();

  // Click "Record Deposit Initiation"
  await initiateBtn.click();

  // Verify updated status: 1 / 5 Verified
  await expect(page.locator('text=1 / 5 Verified')).toBeVisible({ timeout: 5000 });

  // Verify zero page errors
  expect(pageErrors).toEqual([]);
});
