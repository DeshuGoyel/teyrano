import { expect, Page, Route, test } from '@playwright/test';
import type { ClosingDeedExecutionResponse } from '../src/types/api';

/**
 * Slice S45: Digital Closing Signatures, Statutory e-Stamp Duty Verification & Remote Online Notary (RON) Workflow Desk
 *
 * Verifies multi-party digital signing, statutory e-stamp duty verification, and
 * remote online notary attestation with zero page errors and strict honesty disclosures.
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
    { id: 'm-1', title: 'Deed Signing & e-Stamp', stage: 'registration', status: 'in_progress' },
  ],
  documents: [],
  messages: [],
};

const closingExecutionState: ClosingDeedExecutionResponse = {
  id: 'exec-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  envelope_id: 'ENV-2026-DXB-9981',
  status: 'draft',
  deed_title: 'Bilingual Sale & Purchase Agreement (Form F / Transfer Deed)',
  currency: 'AED',
  e_stamp_certificate_no: null,
  stamp_duty_amount: 128000,
  e_stamp_verified_at: null,
  e_stamp_challan_ref: null,
  notary_session_id: null,
  notary_name: null,
  notary_license_no: null,
  notary_status: 'pending',
  notary_attested_at: null,
  execution_notes: 'Initial closing deed envelope created.',
  created_at: '2026-11-21T10:00:00Z',
  updated_at: '2026-11-21T10:00:00Z',
  signers: [
    {
      id: 'signer-1',
      execution_id: 'exec-00000000-0000-0000-0000-000000000001',
      user_id: 'user-00000000-0000-0000-0000-000000000001',
      role: 'buyer',
      signer_name: 'Buyer Test',
      signer_email: 'buyer@teyrano.example',
      status: 'pending',
      signed_at: null,
      signing_method: null,
      signature_ref: null,
    },
    {
      id: 'signer-2',
      execution_id: 'exec-00000000-0000-0000-0000-000000000001',
      user_id: 'user-00000000-0000-0000-0000-000000000002',
      role: 'seller',
      signer_name: 'Seller Test',
      signer_email: 'seller@teyrano.example',
      status: 'pending',
      signed_at: null,
      signing_method: null,
      signature_ref: null,
    },
    {
      id: 'signer-3',
      execution_id: 'exec-00000000-0000-0000-0000-000000000001',
      user_id: 'user-00000000-0000-0000-0000-000000000003',
      role: 'escrow_officer',
      signer_name: 'Licensed Escrow Officer',
      signer_email: 'trustee@licensedescrow.example',
      status: 'pending',
      signed_at: null,
      signing_method: null,
      signature_ref: null,
    },
  ],
  disclaimer:
    'Teyrano records digital signatures and verification tokens as a technology platform. Teyrano is not a certifying notary or land registry; legal conveyance requires government registry recording.',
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
    if (url.includes('/closing-execution/sign') && method === 'POST') {
      const payload = JSON.parse(req.postData() || '{}');
      const updated = {
        ...closingExecutionState,
        status: 'partially_signed',
        signers: closingExecutionState.signers.map((s) =>
          s.user_id === USER.id
            ? {
                ...s,
                status: 'signed',
                signed_at: '2026-11-21T11:00:00Z',
                signing_method: payload.signing_method || 'uae_pass',
                signature_ref: payload.signature_ref || 'SIG-REF-123',
              }
            : s
        ),
      };
      Object.assign(closingExecutionState, updated);
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(closingExecutionState) });
    }
    if (url.includes('/closing-execution/verify-estamp') && method === 'POST') {
      const payload = JSON.parse(req.postData() || '{}');
      const updated = {
        ...closingExecutionState,
        e_stamp_certificate_no: payload.e_stamp_certificate_no || 'IN-DL94820482018402U',
        e_stamp_status: 'verified',
        stamp_duty_amount: payload.stamp_duty_amount || 128000,
        e_stamp_verified_at: '2026-11-21T11:15:00Z',
        e_stamp_challan_ref: payload.e_stamp_challan_ref || 'CHN-2026-992144',
      };
      Object.assign(closingExecutionState, updated);
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(closingExecutionState) });
    }
    if (url.includes('/closing-execution/attest-notary') && method === 'POST') {
      const payload = JSON.parse(req.postData() || '{}');
      const updated = {
        ...closingExecutionState,
        notary_session_id: payload.notary_session_id || 'RON-2026-DXB-9841',
        notary_name: payload.notary_name || 'Advocate Tariq Al Mansoori',
        notary_license_no: payload.notary_license_no || 'MOJ-NOTARY-8829',
        notary_status: 'completed',
        notary_attested_at: '2026-11-21T11:30:00Z',
      };
      Object.assign(closingExecutionState, updated);
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(closingExecutionState) });
    }
    if (url.includes('/closing-execution')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(closingExecutionState) });
    }
    if (url.includes('/escrow-tracker')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          deal_room_id: DEAL_ROOM.id,
          listing_id: DEAL_ROOM.listing_id,
          agreed_price: 3200000,
          currency: 'AED',
          earnest_money_amount: 320000,
          earnest_money_status: 'completed',
          escrow_partner: 'First Abu Dhabi Trust Escrow',
          escrow_license: 'CBUAE-ESC-2024-88',
          escrow_reference: 'ESC-2026-DXB-9021',
          custody_disclaimer: 'Teyrano does not hold or move customer funds.',
          current_milestone_key: 'deposit_initiated',
          completed_count: 1,
          total_count: 5,
          milestones: [],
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

test.describe('Slice S45: Digital Closing Signatures & Remote Notary Desk', () => {
  test('authenticates digital deed signature, verifies statutory e-stamp, and records remote notary attestation', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await installApiMocks(page);

    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s45-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await expect(page.locator('h2:has-text("Deal Room & Milestones")')).toBeVisible({ timeout: 10000 });

    // Switch to Closing Deeds & Notary Tab
    const closingTab = page.locator('button[aria-label="Closing & Deeds"]');
    await expect(closingTab).toBeVisible({ timeout: 10000 });
    await closingTab.click();

    // Verify Tab Header & Envelope Overview
    await expect(page.locator('h3:has-text("Closing Deeds, Statutory e-Stamp & Remote Notary (RON)")')).toBeVisible();
    await expect(page.locator('h4:has-text("Bilingual Sale & Purchase Agreement (Form F / Transfer Deed)")')).toBeVisible();
    await expect(page.locator('code:has-text("ENV-2026-DXB-9981")')).toBeVisible();

    // Verify Honesty Doctrine & Land Registry Notice
    await expect(
      page.locator('text=Teyrano records digital signatures and verification tokens as a technology platform')
    ).toBeVisible();

    // Verify Signatories List
    const main = page.getByRole('main');
    await expect(main.getByText('Buyer Test')).toBeVisible();
    await expect(main.getByText('Seller Test')).toBeVisible();
    await expect(main.getByText('Licensed Escrow Officer')).toBeVisible();

    // Perform Digital Deed Signing for current user (Buyer Test)
    const signButton = page.locator('button:has-text("Sign Deed")');
    await expect(signButton).toBeVisible();
    await signButton.click();

    // Verify Buyer is now marked Signed
    await expect(main.getByText('Signed via UAE_PASS')).toBeVisible({ timeout: 5000 });

    // Verify Statutory e-Stamp Duty Verification Modal & Flow
    const verifyEStampBtn = page.locator('button:has-text("Verify Statutory e-Stamp")');
    await expect(verifyEStampBtn).toBeVisible();
    await verifyEStampBtn.click();

    await expect(page.locator('h3:has-text("Verify Statutory e-Stamp Duty")')).toBeVisible();
    await page.fill('input[placeholder*="IN-DL94820482018402U"]', 'IN-DL94820482018402U');
    await page.fill('input[placeholder*="CHN-2026-992144"]', 'CHN-2026-992144');
    await page.click('button:has-text("Record & Verify e-Stamp")');

    // Verify e-Stamp card displays verified status and certificate number
    await expect(main.getByText('IN-DL94820482018402U')).toBeVisible({ timeout: 5000 });
    await expect(main.getByText('CHN-2026-992144')).toBeVisible();

    // Verify Remote Online Notary (RON) Modal & Flow
    const recordNotaryBtn = page.locator('button:has-text("Record Notary Attestation")');
    await expect(recordNotaryBtn).toBeVisible();
    await recordNotaryBtn.click();

    await expect(page.locator('h3:has-text("Record Notary Attestation (RON)")')).toBeVisible();
    await page.fill('input[placeholder*="RON-2026-DXB-9841"]', 'RON-2026-DXB-9841');
    await page.fill('input[placeholder*="Advocate Tariq Al Mansoori"]', 'Advocate Tariq Al Mansoori');
    await page.fill('input[placeholder*="MOJ-NOTARY-8829"]', 'MOJ-NOTARY-8829');
    await page.click('button:has-text("Record Attestation")');

    // Verify Notary card displays attested status and notary details
    await expect(main.getByText('Advocate Tariq Al Mansoori')).toBeVisible({ timeout: 5000 });
    await expect(main.getByText('MOJ-NOTARY-8829')).toBeVisible();

    // Zero page errors
    expect(pageErrors).toEqual([]);
  });
});
