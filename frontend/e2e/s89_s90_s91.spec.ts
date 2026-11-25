import { expect, Page, Route, test } from '@playwright/test';
import type {
  TitleInsuranceIndemnityRecord,
  DistressedLiquidationAuctionRecord,
  EscrowFxSpotFixingRecord,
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
  escrow_partner: 'Standard Chartered Cross-Border FX Desk',
  escrow_reference: 'ESC-2026-DIFC-9100',
  is_active: true,
  created_at: '2026-11-25T10:00:00Z',
  updated_at: '2026-11-25T10:00:00Z',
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

const titleInsuranceState: TitleInsuranceIndemnityRecord = {
  id: 'ti-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  applicant_user_id: USER.id,
  underwriter_name: 'First American Title Insurance Co.',
  policy_jurisdiction: 'ae_difc_dld',
  insured_property_value_usd: 850000.0,
  one_time_premium_usd: 3400.0,
  survey_defect_rider_included: true,
  unknown_heir_claim_covered: true,
  policy_binder_reference: null,
  commitment_schedule_b_cleared: false,
  indemnity_policy_issued: false,
  status: 'underwriting_review',
  notes: null,
  statutory_disclaimer:
    'Teyrano is a technology platform, NOT a licensed title insurance underwriter, indemnity carrier, or risk actuary. Title insurance commitments, Schedule B exception clearances, and indemnity policies are underwritten and issued exclusively by licensed title insurance carriers. Teyrano NEVER holds customer funds.',
  created_at: '2026-11-25T10:00:00Z',
  updated_at: '2026-11-25T10:00:00Z',
};

const distressedAuctionState: DistressedLiquidationAuctionRecord = {
  id: 'auc-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  applicant_user_id: USER.id,
  liquidation_reason: 'expat_repatriation_deadline',
  auction_platform_partner: 'Emirates Auction & DLD Liquidation Desk',
  market_valuation_usd: 900000.0,
  distressed_reserve_price_usd: 720000.0,
  auction_window_days: 14,
  outstanding_mortgage_payoff_usd: 320000.0,
  bank_liability_noc_reference: null,
  sub_registrar_expedite_slot: null,
  bank_debt_noc_cleared: false,
  auction_reserve_met: false,
  status: 'reserve_appraisal',
  notes: null,
  statutory_disclaimer:
    'Teyrano is a technology platform, NOT a licensed auctioneer, distressed debt liquidator, or sub-registrar. Distressed property auctions, reserve price bids, and bank liability NOC settlements are conducted exclusively by licensed auction houses, mortgagee banks, and land registries. Teyrano NEVER holds customer funds.',
  created_at: '2026-11-25T10:00:00Z',
  updated_at: '2026-11-25T10:00:00Z',
};

const escrowFxSpotState: EscrowFxSpotFixingRecord = {
  id: 'fx-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  applicant_user_id: USER.id,
  source_currency: 'INR',
  settlement_currency: 'AED',
  fx_counterparty_bank: 'Standard Chartered Cross-Border FX Desk',
  escrow_notional_source_amount: 75000000.0,
  spot_fixing_rate: 22.95,
  locked_settlement_amount: 3267973.86,
  variance_reserve_buffer_pct: 1.5,
  fx_deal_ticket_reference: null,
  lrs_swift_mt103_ref: null,
  spot_rate_locked: false,
  swift_settlement_dispatched: false,
  status: 'quote_requested',
  notes: null,
  statutory_disclaimer:
    'Teyrano is a technology platform, NOT a licensed foreign exchange dealer, AD-Category-I bank, or escrow custodian. Multi-currency spot fixings, forward hedges, and SWIFT MT103 settlements are executed exclusively by regulated banking counterparties and licensed escrow trustees. Teyrano NEVER holds customer funds.',
  created_at: '2026-11-25T10:00:00Z',
  updated_at: '2026-11-25T10:00:00Z',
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

    // --- S89: Title Insurance Indemnity Desk ---
    if (url.includes('/title-insurance-indemnity/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      titleInsuranceState.status = payload.status ?? 'policy_bound';
      titleInsuranceState.policy_binder_reference = payload.policy_binder_reference ?? 'FA-BINDER-DXB-2026-441';
      titleInsuranceState.commitment_schedule_b_cleared = payload.commitment_schedule_b_cleared ?? true;
      titleInsuranceState.indemnity_policy_issued = payload.indemnity_policy_issued ?? true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(titleInsuranceState) });
    }
    if (url.includes('/title-insurance-indemnity') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(titleInsuranceState) });
    }

    // --- S90: Distressed Liquidation Auction Desk ---
    if (url.includes('/distressed-liquidation-auction/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      distressedAuctionState.status = payload.status ?? 'noc_cleared_settled';
      distressedAuctionState.bank_liability_noc_reference = payload.bank_liability_noc_reference ?? 'ENBD-NOC-LIQ-2026-773';
      distressedAuctionState.sub_registrar_expedite_slot = payload.sub_registrar_expedite_slot ?? 'DLD-FAST-SLOT-2026-19';
      distressedAuctionState.bank_debt_noc_cleared = payload.bank_debt_noc_cleared ?? true;
      distressedAuctionState.auction_reserve_met = payload.auction_reserve_met ?? true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(distressedAuctionState) });
    }
    if (url.includes('/distressed-liquidation-auction') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(distressedAuctionState) });
    }

    // --- S91: Escrow FX Spot Fixing Desk ---
    if (url.includes('/escrow-fx-spot-fixing/status') && method === 'PATCH') {
      const payload = req.postDataJSON() || {};
      escrowFxSpotState.status = payload.status ?? 'settlement_confirmed';
      escrowFxSpotState.fx_deal_ticket_reference = payload.fx_deal_ticket_reference ?? 'SCB-FX-SPOT-2026-508';
      escrowFxSpotState.lrs_swift_mt103_ref = payload.lrs_swift_mt103_ref ?? 'MT103-IN-AE-99104';
      escrowFxSpotState.spot_rate_locked = payload.spot_rate_locked ?? true;
      escrowFxSpotState.swift_settlement_dispatched = payload.swift_settlement_dispatched ?? true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(escrowFxSpotState) });
    }
    if (url.includes('/escrow-fx-spot-fixing') && method === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(escrowFxSpotState) });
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
      url.includes('/rental-tax-remittance') ||
      url.includes('/dual-citizen-probate') ||
      url.includes('/delayed-handover-compensation') ||
      url.includes('/family-office-governance')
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

test.describe('Triad S89, S90, S91: Title Insurance Indemnity, Distressed Auction, and FX Spot Fixing Desks', () => {
  test('S89: Title Insurance Defect Indemnity Desk in Conveyancing tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s89-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    const conveyancingTab = page.getByTestId('tab-conveyancing');
    await expect(conveyancingTab).toBeVisible();
    await conveyancingTab.click();

    const tiCard = page.getByTestId('title-insurance-indemnity-card');
    await expect(tiCard).toBeVisible();
    await expect(tiCard.getByText('Cross-Border Real Estate Title Insurance Defect Indemnity & Underwriting Desk')).toBeVisible();
    await expect(tiCard.getByText('S89')).toBeVisible();
    await expect(tiCard.getByText('First American Title Insurance Co.')).toBeVisible();
    await expect(tiCard.getByText('$850,000')).toBeVisible();
    await expect(tiCard.getByText('Teyrano NEVER holds customer funds.')).toBeVisible();

    const bindBtn = page.getByTestId('bind-title-indemnity-btn');
    await expect(bindBtn).toBeVisible();
    await bindBtn.click();

    await expect(tiCard.getByText('FA-BINDER-DXB-2026-441')).toBeVisible();
    await expect(tiCard.getByText('Policy Bound', { exact: false }).first()).toBeVisible();
  });

  test('S90: Distressed Liquidation Auction & Bank NOC Desk in Closing Deeds tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s90-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    const closingTab = page.getByTestId('tab-closing');
    await expect(closingTab).toBeVisible();
    await closingTab.click();

    const aucCard = page.getByTestId('distressed-liquidation-auction-card');
    await expect(aucCard).toBeVisible();
    await expect(aucCard.getByText('Expat Distressed Property Fire-Sale Auction & Sub-Registrar NOC Expedited Liquidation Desk')).toBeVisible();
    await expect(aucCard.getByText('S90')).toBeVisible();
    await expect(aucCard.getByText('Emirates Auction & DLD Liquidation Desk')).toBeVisible();
    await expect(aucCard.getByText('$720,000 Reserve')).toBeVisible();
    await expect(aucCard.getByText('Teyrano NEVER holds customer funds.')).toBeVisible();

    const clearBtn = page.getByTestId('clear-auction-noc-btn');
    await expect(clearBtn).toBeVisible();
    await clearBtn.click();

    await expect(aucCard.getByText('ENBD-NOC-LIQ-2026-773')).toBeVisible();
    await expect(aucCard.getByText('DLD-FAST-SLOT-2026-19')).toBeVisible();
    await expect(aucCard.getByText('NOC Cleared & Settled')).toBeVisible();
  });

  test('S91: International Escrow FX Multi-Currency Spot Fixing Desk in Escrow & Milestones tab', async ({ page }) => {
    await installMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s91-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    const escrowTab = page.getByTestId('tab-escrow');
    await expect(escrowTab).toBeVisible();
    await escrowTab.click();

    const fxCard = page.getByTestId('escrow-fx-spot-fixing-card');
    await expect(fxCard).toBeVisible();
    await expect(fxCard.getByText('High-Value International Escrow FX Multi-Currency Spot Fixing & Hedging Desk')).toBeVisible();
    await expect(fxCard.getByText('S91')).toBeVisible();
    await expect(fxCard.getByText('Standard Chartered Cross-Border FX Desk')).toBeVisible();
    await expect(fxCard.getByText('INR / AED @ 22.95')).toBeVisible();
    await expect(fxCard.getByText('Teyrano NEVER holds customer funds.')).toBeVisible();

    const lockBtn = page.getByTestId('lock-fx-spot-btn');
    await expect(lockBtn).toBeVisible();
    await lockBtn.click();

    await expect(fxCard.getByText('SCB-FX-SPOT-2026-508')).toBeVisible();
    await expect(fxCard.getByText('MT103-IN-AE-99104')).toBeVisible();
    await expect(fxCard.getByText('SWIFT Dispatched')).toBeVisible();
  });
});
