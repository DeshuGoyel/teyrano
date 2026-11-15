import { expect, Page, Route, test } from '@playwright/test';
import { EscrowTrackerResponse } from '../src/types/api';

/**
 * Slice S09: workspace-scoped, record-only milestone tracker E2E journey
 *
 * Verifies the Deal Room milestone log clearly states that no provider is connected,
 * shows no fabricated partner/license/reference data, and records buyer statements only.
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
  earnest_money_status: 'reported',
  escrow_partner: null,
  escrow_reference: null,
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
  escrow_partner: null,
  escrow_license: null,
  escrow_reference: null,
  custody_disclaimer: 'Teyrano does not hold or move customer funds. No payment gateway or escrow provider is connected. This workspace stores manually recorded milestone statements; they are not payment confirmation, proof of custody, or independent registry verification.',
  current_milestone_key: 'deposit_initiated',
  completed_count: 0,
  total_count: 5,
  milestones: [
    {
      id: 'esc-m-1',
      milestone_key: 'deposit_initiated',
      title: 'Deposit initiation reported',
      description: 'This record stores a user report only; it does not initiate or verify a payment.',
      status: 'pending',
      partner_name: null,
      partner_license: null,
      partner_reference: null,
      attested_by_role: null,
      completed_at: null,
      order_index: 1,
    },
    {
      id: 'esc-m-2',
      milestone_key: 'partner_kyc_approved',
      title: 'Partner AML/KYC status recorded',
      description: 'Record externally confirmed status only; Teyrano does not perform identity checks.',
      status: 'pending',
      partner_name: null,
      partner_license: null,
      partner_reference: null,
      attested_by_role: null,
      completed_at: null,
      order_index: 2,
    },
    {
      id: 'esc-m-3',
      milestone_key: 'funds_in_partner_vault',
      title: 'Funds-custody status recorded',
      description: 'Record externally confirmed custody status only; Teyrano does not receive or confirm funds.',
      status: 'pending',
      partner_name: null,
      partner_license: null,
      partner_reference: null,
      attested_by_role: null,
      completed_at: null,
      order_index: 3,
    },
    {
      id: 'esc-m-4',
      milestone_key: 'title_transfer_executed',
      title: 'Title-transfer status recorded',
      description: 'Record an externally confirmed transfer event only; no registry integration is connected.',
      status: 'pending',
      partner_name: null,
      partner_license: null,
      partner_reference: null,
      attested_by_role: null,
      completed_at: null,
      order_index: 4,
    },
    {
      id: 'esc-m-5',
      milestone_key: 'disbursed',
      title: 'Disbursement status recorded',
      description: 'Record externally confirmed disbursement status only; Teyrano does not move funds.',
      status: 'pending',
      partner_name: null,
      partner_license: null,
      partner_reference: null,
      attested_by_role: null,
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
        earnest_money_status: 'reported',
        current_milestone_key: 'partner_kyc_approved',
        milestones: escrowTrackerState.milestones.map((m) =>
          m.milestone_key === 'deposit_initiated'
            ? { ...m, status: 'completed', completed_at: '2026-11-13T12:00:00Z', attested_by_role: 'Buyer' }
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

test('S09: milestone tracker stays provider-free and records buyer reports without page errors', async ({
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
  await expect(page.locator('h2:has-text("Deal Room & Milestones")')).toBeVisible({ timeout: 10000 });

  // Verify the local milestone tracker tab is present and selected
  const escrowTab = page.locator('button:has-text("Milestone Tracker")');
  await expect(escrowTab).toBeVisible();

  // The limitation is prominent and no fake provider identity or licence is shown.
  await expect(page.getByText(/No payment gateway or escrow provider is connected/)).toBeVisible();
  await expect(page.getByText('No partner name recorded')).toBeVisible();
  await expect(page.getByText('DLD-ESC-2024-8891')).toHaveCount(0);
  await expect(page.getByText('ESC-AE-908172')).toHaveCount(0);

  // All counts describe records, not independently verified events.
  await expect(page.locator('text=0 / 5 recorded')).toBeVisible();

  // Verify the 5 milestone titles are rendered
  await expect(page.locator('span:text-is("Deposit initiation reported")')).toBeVisible();
  await expect(page.locator('span:text-is("Partner AML/KYC status recorded")')).toBeVisible();
  await expect(page.locator('span:text-is("Funds-custody status recorded")')).toBeVisible();
  await expect(page.locator('span:text-is("Title-transfer status recorded")')).toBeVisible();
  await expect(page.locator('span:text-is("Disbursement status recorded")')).toBeVisible();

  // The available action records a report; it does not start a payment.
  const initiateBtn = page.locator('button:has-text("Record deposit report")');
  await expect(initiateBtn).toBeVisible();

  // Click "Record Deposit Initiation"
  await initiateBtn.click();

  // Verify updated status remains a record count and no synthetic transaction ID appears.
  await expect(page.locator('text=1 / 5 recorded')).toBeVisible({ timeout: 5000 });
  await expect(page.getByText('DEP-TXN-123456')).toHaveCount(0);

  // Verify zero page errors
  expect(pageErrors).toEqual([]);
});
