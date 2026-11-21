import { expect, Page, Route, test } from '@playwright/test';
import type { PossessionHandoverResponse, PossessionSnagItem } from '../src/types/api';

/**
 * Slice S46: Post-Closing Possession Handover & Utility Transition Desk E2E Journey
 *
 * Verifies walkthrough snag logging, dual-key release and buyer acknowledgment,
 * and utility meter transition records with zero page errors and strict statutory honesty.
 */

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'registration',
  agreed_price: 3200000,
  currency: 'AED',
  earnest_money_amount: 320000,
  earnest_money_status: 'completed',
  escrow_partner: 'First Abu Dhabi Trust Escrow',
  escrow_reference: 'ESC-2026-DXB-9021',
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
    { id: 'm-1', title: 'Handover & Inspection', stage: 'possession', status: 'in_progress' },
  ],
  documents: [],
  messages: [],
};

const possessionHandoverState: PossessionHandoverResponse = {
  id: 'poss-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  status: 'scheduled',
  possession_type: 'vacant_possession',
  scheduled_date: '2026-11-25T10:00:00Z',
  electricity_meter_reading: null,
  water_meter_reading: null,
  gas_meter_reading: null,
  utility_noc_status: 'pending',
  utility_noc_ref: null,
  utility_cleared_at: null,
  keys_released_by_seller: false,
  keys_released_at: null,
  keys_acknowledged_by_buyer: false,
  keys_acknowledged_at: null,
  handover_token: 'POSS-78A9B2C1',
  snag_count: 0,
  snags_resolved_count: 0,
  inspection_notes: null,
  created_at: '2026-11-21T10:00:00Z',
  updated_at: '2026-11-21T10:00:00Z',
  snags: [],
  disclaimer:
    'Teyrano records possession inspection reports, snag checklists, and utility meter transition tokens as a technology platform. Physical handover of keys and utility service connections are executed directly between transacting parties and certified utility authorities.',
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
    if (url.includes('/deals/offers/my')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }
    if (url.includes('/conveyancing/requests')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }
    if (url.includes('/possession-handover/snags/') && method === 'PATCH') {
      const payload = JSON.parse(req.postData() || '{}');
      const snagId = url.split('/possession-handover/snags/')[1];
      const target = possessionHandoverState.snags.find((s) => s.id === snagId);
      if (target) {
        target.status = payload.status;
        target.resolution_note = payload.resolution_note;
      }
      possessionHandoverState.snags_resolved_count = possessionHandoverState.snags.filter(
        (s) => s.status === 'rectified' || s.status === 'accepted_as_is'
      ).length;
      if (possessionHandoverState.snags_resolved_count === possessionHandoverState.snags.length) {
        possessionHandoverState.status = 'snags_resolved';
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(possessionHandoverState) });
    }
    if (url.includes('/possession-handover/snags') && method === 'POST') {
      const payload = JSON.parse(req.postData() || '{}');
      const newSnag: PossessionSnagItem = {
        id: `snag-${Date.now()}`,
        handover_id: possessionHandoverState.id,
        title: payload.title,
        area_name: payload.area_name || 'General',
        severity: payload.severity || 'minor',
        status: 'open',
        photo_url: payload.photo_url || null,
        resolution_note: null,
        reported_by: USER.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      possessionHandoverState.snags.push(newSnag);
      possessionHandoverState.snag_count = possessionHandoverState.snags.length;
      possessionHandoverState.status = 'inspected';
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(possessionHandoverState) });
    }
    if (url.includes('/possession-handover/meter-readings') && method === 'POST') {
      const payload = JSON.parse(req.postData() || '{}');
      if (payload.electricity_meter_reading) possessionHandoverState.electricity_meter_reading = payload.electricity_meter_reading;
      if (payload.water_meter_reading) possessionHandoverState.water_meter_reading = payload.water_meter_reading;
      if (payload.gas_meter_reading) possessionHandoverState.gas_meter_reading = payload.gas_meter_reading;
      if (payload.utility_noc_status) possessionHandoverState.utility_noc_status = payload.utility_noc_status;
      if (payload.utility_noc_ref) possessionHandoverState.utility_noc_ref = payload.utility_noc_ref;
      possessionHandoverState.utility_cleared_at = new Date().toISOString();
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(possessionHandoverState) });
    }
    if (url.includes('/possession-handover/acknowledge-keys') && method === 'POST') {
      const payload = JSON.parse(req.postData() || '{}');
      if (payload.action === 'seller_release') {
        possessionHandoverState.keys_released_by_seller = true;
        possessionHandoverState.keys_released_at = new Date().toISOString();
        if (payload.handover_token) possessionHandoverState.handover_token = payload.handover_token;
      } else if (payload.action === 'buyer_acknowledge') {
        possessionHandoverState.keys_acknowledged_by_buyer = true;
        possessionHandoverState.keys_acknowledged_at = new Date().toISOString();
      }
      if (payload.inspection_notes) possessionHandoverState.inspection_notes = payload.inspection_notes;
      if (possessionHandoverState.keys_released_by_seller && possessionHandoverState.keys_acknowledged_by_buyer) {
        possessionHandoverState.status = 'completed';
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(possessionHandoverState) });
    }
    if (url.includes('/possession-handover')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(possessionHandoverState) });
    }
    if (url.includes('/closing-execution')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'exec-1',
          deal_room_id: DEAL_ROOM.id,
          deed_title: 'Contract of Sale',
          status: 'draft',
          currency: 'AED',
          signers: [],
          disclaimer: 'Teyrano is a technology platform.',
        }),
      });
    }
    if (url.includes(`/deals/rooms/${DEAL_ROOM.id}/escrow-tracker`)) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          deal_room_id: DEAL_ROOM.id,
          escrow_partner: 'First Abu Dhabi Trust Escrow',
          escrow_account_ref: 'ESC-2026-DXB-9021',
          currency: 'AED',
          total_agreed_price: 3200000,
          current_stage: 'registration',
          milestones: [],
          disclaimer: 'Teyrano is a technology platform and NEVER holds customer funds.',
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

test.describe('Slice S46: Possession Handover & Utility Transition Desk', () => {
  test('inspects snags, updates utility meter readings, and acknowledges dual-key custody', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await installApiMocks(page);

    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s46-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    // 1. Visit Deal Room in App
    await page.goto('/app.html#/deal-room');
    await expect(page.locator('h2:has-text("Deal Room & Milestones")')).toBeVisible({ timeout: 10000 });

    // 2. Open Possession & Handover Desk tab
    const possessionTab = page.locator('button[aria-label="Possession & Handover"]');
    await expect(possessionTab).toBeVisible({ timeout: 10000 });
    await possessionTab.click();

    // 3. Verify desk header and honesty notice
    await expect(page.locator('h3:has-text("Post-Closing Possession Handover & Utility Transition Desk")')).toBeVisible();
    await expect(
      page.locator('text=Teyrano records possession inspection reports, snag checklists, and utility meter transition tokens as a technology platform.')
    ).toBeVisible();

    // 4. Report a new snag
    const reportSnagBtn = page.getByRole('button', { name: 'Report New Snag' });
    await expect(reportSnagBtn).toBeVisible();
    await reportSnagBtn.click();

    await page.fill('input[placeholder="e.g. Paint scuff near balcony sliding glass"]', 'Patio door latch loose');
    await page.click('button:has-text("Add Snag Item")');

    // Verify snag item appeared
    await expect(page.locator('span:has-text("Patio door latch loose")')).toBeVisible();

    // 5. Rectify snag item
    const rectifyBtn = page.locator('button:has-text("Mark Rectified")');
    await expect(rectifyBtn).toBeVisible();
    await rectifyBtn.click();
    await expect(page.locator('span:has-text("Rectified")')).toBeVisible();

    // 6. Record utility readings
    const utilityBtn = page.getByRole('button', { name: 'Record Meter Readings' }).first();
    await utilityBtn.click();

    await page.fill('input[placeholder="DEWA / BSES Reading & Meter No"]', 'DEWA-E-902148 (42,100 kWh)');
    await page.fill('input[placeholder="e.g. 3,142 m3"]', '2,950 m3');
    await page.fill('input[placeholder="NOC Certificate #"]', 'DEWA-NOC-2026-9921');
    await page.click('button:has-text("Save Meter Readings")');

    // Verify readings rendered
    await expect(page.locator('text=DEWA-E-902148 (42,100 kWh)')).toBeVisible();
    await expect(page.locator('text=DEWA-NOC-2026-9921')).toBeVisible();

    // 7. Execute key custody release & buyer acknowledgment
    const releaseBtn = page.getByRole('button', { name: 'Seller Release Keys' });
    await releaseBtn.click();
    await expect(page.locator('span:has-text("Released")')).toBeVisible();

    const ackBtn = page.getByRole('button', { name: 'Buyer Acknowledge Keys' });
    await ackBtn.click();
    await expect(page.locator('span:has-text("Acknowledged")')).toBeVisible();

    // 8. Assert zero uncaught browser page errors
    expect(pageErrors).toEqual([]);
  });
});
