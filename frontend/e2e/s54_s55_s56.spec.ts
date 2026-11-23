import { expect, Page, Route, test } from '@playwright/test';
import type {
  EscrowMilestoneSplitResponse,
  PropertyUtilityDeskResponse,
  PoAVideoKYCResponse,
  PoAWorkflow,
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

const escrowSplitState: EscrowMilestoneSplitResponse = {
  id: 'split-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_id: 'prop-00000000-0000-0000-0000-000000000001',
  licensed_escrow_partner: 'Standard Chartered Escrow Trust',
  escrow_account_reference: 'ESC-2026-IND-8812',
  buyer_deposit_currency: 'AED',
  total_deposit_amount: 1094091.9,
  seller_proceeds_currency: 'INR',
  total_seller_proceeds: 25000000.0,
  tds_withholding_amount: 250000.0,
  status: 'active',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
  statutory_disclaimer: 'Teyrano is a technology platform and NEVER holds customer funds.',
  disbursal_items: [
    {
      id: 'ms-1',
      split_record_id: 'split-00000000-0000-0000-0000-000000000001',
      milestone_code: 'deposit_10',
      milestone_name: 'Earnest Money Deposit (10%)',
      percentage: 10.0,
      amount_local: 2500000.0,
      amount_fc: 109409.19,
      partner_transaction_ref: 'DISB-DEP-001',
      status: 'pending',
      trigger_condition: 'Executed Token Agreement and Buyer Identity Verification',
      released_at: null,
      created_at: '2026-11-20T10:00:00Z',
      updated_at: '2026-11-20T10:00:00Z',
    },
    {
      id: 'ms-2',
      split_record_id: 'split-00000000-0000-0000-0000-000000000001',
      milestone_code: 'title_clearance_40',
      milestone_name: 'Title Clearance & Due Diligence (40%)',
      percentage: 40.0,
      amount_local: 10000000.0,
      amount_fc: 437636.76,
      partner_transaction_ref: 'DISB-TITLE-002',
      status: 'pending',
      trigger_condition: 'Unencumbered Search Report and Society NOC Clearance',
      released_at: null,
      created_at: '2026-11-20T10:00:00Z',
      updated_at: '2026-11-20T10:00:00Z',
    },
  ],
};

const utilityDeskState: PropertyUtilityDeskResponse = {
  deal_room_id: DEAL_ROOM.id,
  property_id: 'prop-00000000-0000-0000-0000-000000000001',
  currency_local: 'INR',
  currency_converted: 'AED',
  total_unpaid_local: 14500.0,
  total_unpaid_converted: 634.57,
  statutory_disclaimer: 'Teyrano provides civic billing aggregation.',
  accounts: [
    {
      id: 'acc-1',
      deal_room_id: DEAL_ROOM.id,
      property_id: 'prop-00000000-0000-0000-0000-000000000001',
      owner_id: 'user-00000000-0000-0000-0000-000000000001',
      utility_type: 'electricity',
      provider_name: 'BESCOM Electricity Bangalore',
      account_consumer_number: 'BESCOM-99120481',
      billing_cycle: 'monthly',
      mandate_bank: 'HDFC Bank',
      mandate_status: 'active',
      created_at: '2026-11-20T10:00:00Z',
      updated_at: '2026-11-20T10:00:00Z',
      bills: [
        {
          id: 'bill-1',
          account_id: 'acc-1',
          bill_period: 'Oct 2026',
          amount_local: 4500.0,
          currency_local: 'INR',
          amount_converted: 196.93,
          currency_converted: 'AED',
          due_date: '2026-11-28',
          status: 'unpaid',
          payment_clearance_ref: null,
          paid_at: null,
          created_at: '2026-11-20T10:00:00Z',
          updated_at: '2026-11-20T10:00:00Z',
        },
      ],
    },
    {
      id: 'acc-2',
      deal_room_id: DEAL_ROOM.id,
      property_id: 'prop-00000000-0000-0000-0000-000000000001',
      owner_id: 'user-00000000-0000-0000-0000-000000000001',
      utility_type: 'municipality_tax',
      provider_name: 'BBMP Property Tax Portal',
      account_consumer_number: 'PID-BBMP-882194',
      billing_cycle: 'annual',
      mandate_bank: 'HDFC Bank',
      mandate_status: 'active',
      created_at: '2026-11-20T10:00:00Z',
      updated_at: '2026-11-20T10:00:00Z',
      bills: [],
    },
  ],
};

const poaWorkflowState: PoAWorkflow = {
  id: 'wf-00000000-0000-0000-0000-000000000001',
  reference_code: 'POA-2026-AE-IN-8891',
  property_title: 'Godrej Woodsman Estate 3BHK',
  property_city: 'Bengaluru',
  property_country: 'IN',
  grantor_name: 'Vikramaditya Singhania',
  grantor_country: 'AE',
  attorney_name: 'Col. Ramesh Singhania (Retd.)',
  target_registry_office: 'Sub-Registrar Hebbal, Bengaluru',
  current_stage: 'notarization',
  created_at: '2026-11-22T10:00:00Z',
  updated_at: '2026-11-22T10:00:00Z',
  provenance_label: 'Sourced from consular attestation registry',
  milestones: [
    {
      stage: 'drafting',
      step_number: 1,
      title: 'Special PoA Drafting',
      description: 'Single-purpose deed with negative covenants',
      statutory_office: 'Teyrano Legal Scaffolding Desk',
      status: 'verified',
      statutory_fee_estimate: 'Included',
      reference_number: 'DRAFT-POA-001',
      requirements: ['No authority to sell or mortgage', 'Property-specific deed'],
      estimated_days: 2,
    },
  ],
};

const videoKycState: PoAVideoKYCResponse = {
  id: 'vkyc-00000000-0000-0000-0000-000000000001',
  attestation_workflow_id: 'wf-00000000-0000-0000-0000-000000000001',
  user_id: 'user-00000000-0000-0000-0000-000000000001',
  session_reference: 'VKYC-INIT-001',
  liveliness_score: 0.0,
  id_face_match_confidence: 0.0,
  geo_hash: '25.0763N_55.1328E',
  video_checksum_sha256: 'pending_checksum',
  notary_accreditation_number: null,
  notary_timestamp: null,
  statutory_seal: 'TEYRANO-SEAL-PENDING',
  notes: null,
  status: 'pending',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
  statutory_disclaimer:
    'Teyrano is a technology platform that verifies digital identity stream parameters and logs cryptographic audit trails.',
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
          usd_per_unit: { USD: 1.0, AED: 0.272, INR: 0.0116 },
        }),
      });
    }

    // S54: Escrow split
    if (url.includes('/escrow-split/milestones/')) {
      if (method === 'PATCH') {
        const mid = url.split('/milestones/')[1]?.split('?')[0];
        const m = escrowSplitState.disbursal_items.find((x) => x.id === mid);
        if (m) {
          m.status = 'released';
          m.released_at = new Date().toISOString();
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(escrowSplitState),
        });
      }
    }
    if (url.includes('/escrow-split')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(escrowSplitState),
      });
    }

    // S56: Utility billing & possession handover
    if (url.includes('/possession-handover')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'possession-001',
          deal_room_id: DEAL_ROOM.id,
          property_id: 'prop-001',
          buyer_id: DEAL_ROOM.buyer_id,
          seller_id: DEAL_ROOM.seller_id,
          status: 'scheduled',
          snags: [],
          snags_total_count: 0,
          snags_resolved_count: 0,
          electricity_meter_reading: '14280.5 kWh',
          water_meter_reading: '482.1 m3',
          gas_meter_reading: '210.0 m3',
          utility_noc_status: 'cleared',
          utility_noc_ref: 'NOC-BESCOM-2026-991',
          utility_cleared_at: '2026-11-20T10:00:00Z',
          key_custody_status: 'custody_released',
          statutory_disclaimer: 'Teyrano does not hold keys.',
          created_at: '2026-11-20T10:00:00Z',
          updated_at: '2026-11-20T10:00:00Z',
        }),
      });
    }

    if (url.includes('/utility-manager/bills/') && url.includes('/record-payment')) {
      if (method === 'POST') {
        const billId = url.split('/bills/')[1]?.split('/')[0];
        for (const acc of utilityDeskState.accounts) {
          const b = acc.bills.find((x) => x.id === billId);
          if (b) {
            b.status = 'paid';
            b.payment_clearance_ref = 'RCP-CLEARED-8821';
            b.paid_at = new Date().toISOString();
          }
        }
        utilityDeskState.total_unpaid_local = 0.0;
        utilityDeskState.total_unpaid_converted = 0.0;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(utilityDeskState),
        });
      }
    }
    if (url.includes('/utility-manager')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(utilityDeskState),
      });
    }

    // S55: PoA Video KYC & Notary
    if (url.includes('/video-kyc/submit')) {
      if (method === 'POST') {
        videoKycState.status = 'verified';
        videoKycState.liveliness_score = 99.2;
        videoKycState.id_face_match_confidence = 99.6;
        videoKycState.geo_hash = 'w47xh8';
        videoKycState.video_checksum_sha256 = '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08';
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(videoKycState),
        });
      }
    }
    if (url.includes('/video-kyc/notarize')) {
      if (method === 'PATCH') {
        videoKycState.notary_accreditation_number = 'DIFC-NOTARY-PUB-2026-881';
        videoKycState.notary_timestamp = new Date().toISOString();
        videoKycState.statutory_seal = 'SEAL-CONSUL-AE-DXB-9921';
        videoKycState.notes = 'Verified under Hague Apostille Convention';
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(videoKycState),
        });
      }
    }
    if (url.includes('/video-kyc')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(videoKycState),
      });
    }

    // PoA Workflows
    if (url.includes('/workflows')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([poaWorkflowState]),
      });
    }
    if (url.includes('/jurisdictions/')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          country_code: 'AE',
          jurisdiction_name: 'United Arab Emirates',
          consulate_name: 'Consulate General of India, Dubai',
          hague_apostille_eligible: true,
          notary_requirement: 'Notarization at local Dubai Courts or DIFC Wills Centre',
          apostille_or_embassy: 'MoFA Legalization & Indian Consulate Dubai Attestation',
          adjudication_rule: 'Adjudication under Section 18 of Indian Stamp Act',
          estimated_timeline_weeks: '2-3 weeks',
          statutory_authority_link_label: 'MoFA UAE e-Apostille Portal',
        }),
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

test.describe('Slice S54, S55, S56: Escrow Split, Digital PoA Video KYC, and NRI Utility Desk', () => {
  test('verifies escrow milestone release, utility bill clearance, and PoA remote notary video KYC', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await installApiMocks(page);

    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s54-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    // 1. Visit Deal Room
    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // 2. Click Escrow Milestone Tracker tab (S54)
    const escrowTab = page.getByRole('button', { name: 'Milestone Tracker' });
    await expect(escrowTab).toBeVisible();
    await escrowTab.click();

    // Verify S54 Escrow Milestone Split section
    await expect(page.getByText(/Multi-Currency Escrow Milestone Split & Disbursal Desk/i)).toBeVisible();
    await expect(page.getByText('Standard Chartered Escrow Trust').first()).toBeVisible();
    await expect(page.getByText('ESC-2026-IND-8812').first()).toBeVisible();

    // Authorize first milestone release
    const authorizeBtn = page.getByTestId('authorize-milestone-btn').first();
    await expect(authorizeBtn).toBeVisible();
    await authorizeBtn.click();

    // Verify milestone status changes to released
    await expect(page.getByText('released').first()).toBeVisible();

    // 3. Click Possession & Handover tab (S56)
    const possessionTab = page.getByRole('button', { name: 'Possession & Handover' });
    await expect(possessionTab).toBeVisible();
    await possessionTab.click();

    // Verify S56 Post-Possession NRI Utility & Municipality Tax Auto-Debit section
    await expect(page.getByText(/Post-Possession NRI Utility & Municipality Tax Auto-Debit Desk/i)).toBeVisible();
    await expect(page.getByText('BESCOM Electricity Bangalore').first()).toBeVisible();
    await expect(page.getByText('BBMP Property Tax Portal').first()).toBeVisible();

    // Clear a utility bill
    const clearBillBtn = page.getByTestId('record-payment-btn').first();
    await expect(clearBillBtn).toBeVisible();
    await clearBillBtn.click();

    // Verify bill shows CLEARED / receipt
    await expect(page.getByText(/RCP-CLEARED-8821|CLEARED/i).first()).toBeVisible();

    // 4. Visit PoA Attestation Tracker View (S55)
    await page.goto('/app.html#/poa-attestation');
    await page.waitForLoadState('networkidle');

    // Verify PoA Video KYC & Remote Notary Desk
    await expect(page.getByText(/Automated Digital PoA Video KYC & Remote Notary Desk/i)).toBeVisible();

    // Complete Video KYC
    const completeKycBtn = page.getByTestId('complete-video-kyc-btn');
    await expect(completeKycBtn).toBeVisible();
    await completeKycBtn.click();

    // Verify verified score displays
    await expect(page.getByText('99.2%').first()).toBeVisible();
    await expect(page.getByText('w47xh8').first()).toBeVisible();

    // Notarize with accredited notary stamp
    const notarizeBtn = page.getByTestId('notarize-poa-btn');
    await expect(notarizeBtn).toBeVisible();
    await notarizeBtn.click();

    // Verify Notarized & Sealed state
    await expect(page.getByText(/Notarized & Sealed/i).first()).toBeVisible();
    await expect(page.getByText('DIFC-NOTARY-PUB-2026-881').first()).toBeVisible();

    // Assert zero page errors
    expect(pageErrors).toEqual([]);
  });
});
