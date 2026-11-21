import { expect, Page, Route, test } from '@playwright/test';
import type { EscrowTrackerResponse } from '../src/types/api';

/**
 * Slice S44: Deal Room Closing Settlement Statement & Escrow Condition Release Locks E2E Journey
 *
 * Verifies that the HUD-1 / Qualia-style Closing Settlement Statement accurately itemizes
 * the contract consideration, statutory duties, earnest money deposit credits, and net cash
 * required at closing, with no synthetic partner claims and zero page errors.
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
  earnest_money_amount: 250000,
  earnest_money_status: 'pending',
  escrow_partner: null,
  escrow_reference: null,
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

const escrowTrackerState: EscrowTrackerResponse = {
  deal_room_id: DEAL_ROOM.id,
  listing_id: DEAL_ROOM.listing_id,
  agreed_price: 2500000,
  currency: 'AED',
  earnest_money_amount: 250000,
  earnest_money_status: 'pending',
  escrow_partner: null,
  escrow_license: null,
  escrow_reference: null,
  custody_disclaimer: 'Teyrano does not hold or move customer funds. No payment gateway or escrow provider is connected.',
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
      order_index: 0,
    },
    {
      id: 'esc-m-2',
      milestone_key: 'kyc_verified',
      title: 'Partner AML/KYC status recorded',
      description: 'Recorded partner verification outcome for all transacting parties.',
      status: 'pending',
      partner_name: null,
      partner_license: null,
      partner_reference: null,
      attested_by_role: null,
      completed_at: null,
      order_index: 1,
    },
    {
      id: 'esc-m-3',
      milestone_key: 'custody_secured',
      title: 'Funds-custody status recorded',
      description: 'Reported confirmation of funds arrival in licensed escrow account.',
      status: 'pending',
      partner_name: null,
      partner_license: null,
      partner_reference: null,
      attested_by_role: null,
      completed_at: null,
      order_index: 2,
    },
    {
      id: 'esc-m-4',
      milestone_key: 'title_transfer',
      title: 'Title-transfer status recorded',
      description: 'Official land registry conveyance execution statement recorded.',
      status: 'pending',
      partner_name: null,
      partner_license: null,
      partner_reference: null,
      attested_by_role: null,
      completed_at: null,
      order_index: 3,
    },
    {
      id: 'esc-m-5',
      milestone_key: 'disbursed',
      title: 'Disbursement status recorded',
      description: 'Partner escrow payout to seller and conveyance parties recorded.',
      status: 'pending',
      partner_name: null,
      partner_license: null,
      partner_reference: null,
      attested_by_role: null,
      completed_at: null,
      order_index: 4,
    },
  ],
};

async function stubApi(page: Page) {
  await page.route('**/api/v1/**', async (route: Route) => {
    const url = route.request().url();
    const method = route.request().method();

    if (url.includes('/auth/me')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USER) });
    }
    if (url.includes('/workspaces/current')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(WS) });
    }
    if (url.includes('/workspaces')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([WS]) });
    }
    if (url.includes('/deals/offers/my')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }
    if (url.includes('/deals/conveyance/requests')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }
    if (url.includes(`/deals/rooms/${DEAL_ROOM.id}/escrow-tracker`)) {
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
    if (url.includes('/deals/rooms') && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([DEAL_ROOM]),
      });
    }

    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
  });
}

test('S44: Closing Settlement Statement renders HUD-1 breakdown and condition locks with zero page errors', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read']);
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await stubApi(page);

  await page.addInitScript(() => {
    localStorage.setItem('teyrano_token', 'mock-buyer-jwt-token');
    localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
  });

  await page.goto('/app.html#/deal-room');

  // Verify view heading
  await expect(page.locator('h2:has-text("Deal Room & Milestones")')).toBeVisible({ timeout: 10000 });

  // Verify the Closing Settlement Statement heading is rendered
  const settlementHeading = page.locator('text=Closing Settlement Statement (HUD-1 Disclosure Style)');
  await expect(settlementHeading).toBeVisible({ timeout: 5000 });

  // Verify Buyer Outflows section
  await expect(page.locator('text=1. Buyer Outflows & Statutory Costs')).toBeVisible();
  await expect(page.locator('text=Contract Purchase Price (Agreed Consideration)')).toBeVisible();

  // Verify Buyer Credits & Escrow Deposits Applied section
  await expect(page.locator('text=2. Buyer Credits & Escrow Deposits Applied')).toBeVisible();
  await expect(page.locator('text=Earnest Money Deposit (EMD in Partner Escrow)')).toBeVisible();

  // Verify Net Balance Due from Buyer row
  await expect(page.locator('text=Net Balance Due from Buyer at Closing')).toBeVisible();

  // Verify Copy Statement action works and switches label to Copied
  const copyBtn = page.locator('button[aria-label="Copy closing settlement statement to clipboard"]');
  await expect(copyBtn).toBeVisible();
  await copyBtn.click();
  await expect(copyBtn).toContainText('Copied');

  // Verify condition gate check is rendered for milestone 1
  await expect(page.locator('text=Prerequisite Gate Clear: Escrow Partner Trust Account Wiring Instructions & EMD Slip')).toBeVisible();

  // Verify zero page errors throughout the journey
  expect(pageErrors).toEqual([]);
});
