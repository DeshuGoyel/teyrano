import { expect, Page, Route, test } from '@playwright/test';
import type { PropertyPassportRecord } from '../src/types/api';

/**
 * Slice S50: Cross-Border Digital Property Passport & Master Transaction Dossier E2E Journey
 *
 * Verifies consolidated immutable transaction ledger, 6 lifecycle dossier items,
 * SHA-256 tamper-evident checksum seal, re-sealing action, and statutory honesty disclaimer.
 */

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'completed',
  agreed_price: 25000000,
  currency: 'AED',
  earnest_money_amount: 2500000,
  earnest_money_status: 'completed',
  escrow_partner: 'Emirates NBD Escrow Trust',
  escrow_reference: 'ESC-2026-AE-7721',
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
    { id: 'm-1', title: 'Digital Property Passport Sealed', stage: 'completed', status: 'completed' },
  ],
  documents: [],
  messages: [],
};

const passportRecordState: PropertyPassportRecord = {
  id: 'pass-00000000-0000-0000-0000-000000000001',
  deal_room_id: DEAL_ROOM.id,
  property_id: 'prop-00000000-0000-0000-0000-000000000001',
  passport_number: 'TEY-PASSPORT-ROOM0000',
  status: 'sealed',
  jurisdiction: 'AE_DIFC',
  sha256_checksum: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  generated_at: '2026-11-22T10:00:00Z',
  issued_to_name: 'Buyer Test',
  issued_to_id: USER.id,
  title_deed_ref: 'TITLE-PROP0000-VERIFIED',
  verification_score: 100,
  closing_deed_ref: 'EXECUTED-DIGITAL-DEED-2026',
  estamp_certificate_no: 'ESTAMP-MUM-2026-8812',
  possession_certificate_no: 'POSSESSION-CERT-2026',
  rental_lease_ref: 'ACTIVE-MANAGEMENT-DESK',
  tax_repatriation_ref: '15CB-CERT-2026',
  will_registration_ref: 'DIFC-WILL-REGISTERED',
  audit_events_count: 14,
  custody_hash: 'CUSTODY-E3B0C44298FC',
  statutory_seal: 'TEYRANO-IMMUTABLE-LEDGER-V1',
  notes: 'All 6 lifecycle transaction milestones executed and sealed.',
  created_at: '2026-11-22T10:00:00Z',
  updated_at: '2026-11-22T10:00:00Z',
  statutory_disclaimer:
    'Teyrano Property Passport is an immutable cryptographic transaction ledger record. It consolidates recorded deal room artifacts, digital signatures, and audit trails. Official statutory property registration remains vested with the government land department or sub-registrar in the governing jurisdiction.',
  dossier_items: [
    {
      category: 'Title & Registry Verification',
      item_title: '7-Check Sourced Title & Registry Verification Dossier',
      reference_id: 'TITLE-PROP0000-VERIFIED',
      status: 'Verified (Trust Score: 100/100)',
      verification_source: 'Teyrano Sourced Provenance Ledger',
      timestamp: '2026-11-22T10:00:00Z',
    },
    {
      category: 'Closing & Statutory e-Stamp',
      item_title: 'Executed Digital Closing Deed & Notarized e-Stamp Certificate',
      reference_id: 'ESTAMP-MUM-2026-8812',
      status: 'Legally Executed & Notarized',
      verification_source: 'Government e-Stamp & Remote Notary Desk',
      timestamp: '2026-11-22T10:00:00Z',
    },
    {
      category: 'Possession Handover',
      item_title: 'Physical Possession Handover & Utility Transition Signoff',
      reference_id: 'POSSESSION-CERT-2026',
      status: 'Completed & Handed Over',
      verification_source: 'Physical Inspection Protocol & Utility Signoff',
      timestamp: '2026-11-22T10:00:00Z',
    },
    {
      category: 'Post-Closing Asset Management',
      item_title: 'Rental Asset Management Desk & Tenancy Registration',
      reference_id: 'ACTIVE-MANAGEMENT-DESK',
      status: 'Active Yield Desk',
      verification_source: 'Tenancy Contract Registry / Ejari Portal',
      timestamp: '2026-11-22T10:00:00Z',
    },
    {
      category: 'Tax Compliance & Repatriation',
      item_title: 'Capital Gains Tax (LTCG) & Form 15CA/CB Repatriation Certificate',
      reference_id: '15CB-CERT-2026',
      status: 'CA Certified & AD Bank Routed',
      verification_source: 'Statutory Section 195 & Form 15CA/CB Filing',
      timestamp: '2026-11-22T10:00:00Z',
    },
    {
      category: 'Cross-Border Estate Succession',
      item_title: 'Cross-Border Will Registration & Custodial Succession Vault',
      reference_id: 'DIFC-WILL-REGISTERED',
      status: 'Registered & Sealed in Vault',
      verification_source: 'DIFC Wills Service Centre / Governing Sub-Registrar',
      timestamp: '2026-11-22T10:00:00Z',
    },
  ],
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
          usd_per_unit: { USD: 1.0, AED: 0.272, INR: 0.0116, GBP: 1.25 },
        }),
      });
    }

    if (url.includes('/passport')) {
      if (method === 'POST') {
        const updated = {
          ...passportRecordState,
          sha256_checksum: 'f4b1d55309fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852c966',
          status: 'sealed',
          notes: 'Re-sealed master dossier with latest cryptographic audit trail.',
          updated_at: new Date().toISOString(),
        };
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(updated),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(passportRecordState),
      });
    }

    // Default Deal Room endpoints
    if (url.includes(`/deals/rooms/${DEAL_ROOM.id}`)) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(DEAL_ROOM_DETAIL) });
    }
    if (url.includes('/deals/rooms')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([DEAL_ROOM]) });
    }

    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
  });
}

test.describe('Slice S50: Cross-Border Digital Property Passport & Master Transaction Dossier', () => {
  test('navigates to deal room, reviews property passport, verifies 6 dossier milestones and re-seals cryptographic seal', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await installApiMocks(page);

    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-s50-mock-jwt-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    // 1. Verify Deal Room header renders
    await expect(page.getByRole('heading', { level: 2, name: /Deal Room/i })).toBeVisible();

    // 2. Click the Property Passport tab
    const passportTab = page.getByRole('button', { name: /Digital Property Passport/i });
    await expect(passportTab).toBeVisible();
    await passportTab.click();

    // 3. Verify Master Passport Card details
    await expect(page.getByText('TEY-PASSPORT-ROOM0000')).toBeVisible();
    await expect(page.getByText(/Cryptographically Sealed/i)).toBeVisible();
    await expect(page.getByText(/SHA-256 Checksum Seal:/i)).toBeVisible();
    await expect(page.getByText('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')).toBeVisible();
    await expect(page.getByText('Tamper-Evident Verified')).toBeVisible();

    // 4. Verify Statutory Non-Brokerage & Registration Notice
    await expect(page.getByText(/Statutory Non-Brokerage & Registration Notice/i)).toBeVisible();
    await expect(
      page.getByText(/Official statutory property registration remains vested with the government land department/i),
    ).toBeVisible();

    // 5. Verify the 6 bundled lifecycle dossier items
    await expect(page.getByText(/7-Check Sourced Title & Registry Verification Dossier/i)).toBeVisible();
    await expect(page.getByText(/Executed Digital Closing Deed & Notarized e-Stamp Certificate/i)).toBeVisible();
    await expect(page.getByText(/Physical Possession Handover & Utility Transition Signoff/i)).toBeVisible();
    await expect(page.getByText(/Rental Asset Management Desk & Tenancy Registration/i)).toBeVisible();
    await expect(page.getByText(/Capital Gains Tax \(LTCG\) & Form 15CA\/CB Repatriation Certificate/i)).toBeVisible();
    await expect(page.getByText(/Cross-Border Will Registration & Custodial Succession Vault/i)).toBeVisible();

    // 6. Click "Re-Seal Digital Passport"
    const sealBtn = page.getByRole('button', { name: 'Re-Seal Digital Passport' });
    await expect(sealBtn).toBeVisible();
    await sealBtn.click();

    // 7. Verify new checksum is rendered
    await expect(page.getByText('f4b1d55309fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852c966')).toBeVisible();

    // Assert zero page errors
    expect(pageErrors).toEqual([]);
  });
});
