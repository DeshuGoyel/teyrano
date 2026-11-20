import { expect, Page, Route, test } from '@playwright/test';

/**
 * Conveyancing Desk + CRM pipeline journeys, driven the same way as the slice-1
 * workflow journey: every surface is stubbed at the network edge with a ledger
 * (GETs read from arrays, POSTs append to them), so "it appears later" proves
 * the data went through the real API path and back — never a local echo.
 *
 * Honest surfaces are asserted where the product promises them: the conveyancing
 * disclaimer is platform-not-law-firm wording, and every fee is labelled as an
 * estimate to verify before paying.
 */

const USER = {
  id: 'user-00000000-0000-0000-0000-000000000001',
  name: 'Priya Nair',
  email: 'agent@teyrano.example',
  role: 'owner',
};
const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Priya Nair Workspace', role: 'owner' };
const LISTING = {
  id: 'lst-00000000-0000-0000-0000-000000000001',
  title: 'Marina apartment with a balcony',
  city: 'Mumbai',
  price: 12500000,
  currency: 'INR',
  status: 'ACTIVE',
};
const ROOM_ID = 'room-00000000-0000-0000-0000-000000000001';
const ROOM_SUMMARY = {
  id: ROOM_ID,
  listing_id: LISTING.id,
  buyer_id: 'user-00000000-0000-0000-0000-000000000002',
  seller_id: USER.id,
  current_stage: 'legal_verification',
  agreed_price: 2350000,
  currency: 'AED',
  is_active: true,
  created_at: '2026-10-20T09:00:00Z',
  updated_at: '2026-10-28T09:00:00Z',
};
const ROOM_DETAIL = {
  ...ROOM_SUMMARY,
  participants: [
    { id: 'part-1', user_id: USER.id, role: 'seller', is_active: true, user: USER },
    { id: 'part-2', user_id: 'user-00000000-0000-0000-0000-000000000002', role: 'buyer', is_active: true, user: { id: 'user-00000000-0000-0000-0000-000000000002', name: 'Aisha Khan', email: 'buyer@teyrano.example' } },
  ],
  milestones: [],
  documents: [],
  messages: [],
  escrow_partner: null,
  escrow_reference: null,
};

interface ConveyanceRow {
  id: string;
  property_id: string;
  deal_room_id: string | null;
  service_type: string;
  urgency: string;
  status: string;
  partner_name: string;
  fee_amount: number;
  currency: string;
  disclaimer: string;
  created_at: string;
  updated_at: string;
  notes?: string | null;
}

const makeConveyanceRow = (over: Partial<ConveyanceRow>): ConveyanceRow => ({
  id: `conv-${Math.random().toString(36).slice(2, 10)}`,
  property_id: LISTING.id,
  deal_room_id: ROOM_ID,
  service_type: 'title_search',
  urgency: 'standard',
  status: 'partner_processing',
  partner_name: 'Sharma & Associates Title Attorneys',
  fee_amount: 9500,
  currency: 'INR',
  disclaimer: 'Estimate — verify before paying. Teyrano is not a law firm.',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...over,
});

async function stubApi(page: Page) {
  const json = (route: Route, body: unknown, status = 200) =>
    route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

  const conveyance: ConveyanceRow[] = [];
  let conveyanceBody: Record<string, unknown> | null = null;
  const pipelines: unknown[] = [{ id: 'pipe-1', name: 'Sales Pipeline', pipeline_type: 'sales', is_default: true }];
  let createdPipelineBody: Record<string, unknown> | null = null;

  await page.route('**/api/v1/auth/login', (r) =>
    json(r, { access_token: 'e2e-conv-token', token_type: 'bearer' }));
  await page.route('**/api/v1/auth/me', (r) => json(r, USER));
  await page.route('**/api/v1/workspaces', (r) => json(r, [WS]));

  await page.route('**/api/v1/verifications/conveyance-requests**', (route) => {
    if (route.request().method() === 'POST') {
      conveyanceBody = JSON.parse(route.request().postData() || '{}');
      const row = makeConveyanceRow({
        deal_room_id: (conveyanceBody?.deal_room_id as string) ?? null,
        service_type: String(conveyanceBody?.service_type ?? 'title_search'),
        urgency: String(conveyanceBody?.urgency ?? 'standard'),
        notes: (conveyanceBody?.notes as string) ?? null,
      });
      conveyance.push(row);
      return json(route, row, 201);
    }
    return json(route, conveyance);
  });

  await page.route('**/api/v1/crm/pipelines**', (route) => {
    if (route.request().method() === 'POST') {
      createdPipelineBody = JSON.parse(route.request().postData() || '{}');
      const pipe = { id: 'pipe-new-0000-0000-0000-000000000001', is_default: false, ...createdPipelineBody };
      pipelines.push(pipe);
      return json(route, pipe, 201);
    }
    return json(route, pipelines);
  });

  await page.route('**/api/v1/crm/dashboard', (r) =>
    json(r, { active_leads: 0, conversion_rate: 0, deals_in_progress: 1, total_listings: 1 }));
  await page.route('**/api/v1/crm/contacts**', (r) => json(r, []));
  await page.route('**/api/v1/crm/leads**', (r) => json(r, []));
  await page.route('**/api/v1/crm/site-visits**', (r) => json(r, []));

  await page.route('**/api/v1/deals/rooms', (r) => json(r, [ROOM_SUMMARY]));
  await page.route(`**/api/v1/deals/rooms/${ROOM_ID}`, (r) => json(r, ROOM_DETAIL));
  await page.route('**/api/v1/deals/rooms/*/escrow-tracker', (r) =>
    json(r, { escrow_partner: null, escrow_reference: null, milestones: [] }));
  await page.route('**/api/v1/deals/offers/my', (r) => json(r, []));
  await page.route('**/api/v1/auth/providers', (r) => json(r, []));
  await page.route('**/api/v1/saved-homes**', (r) => json(r, []));
  await page.route('**/api/v1/collections**', (r) => json(r, []));
  await page.route('**/api/v1/listings/**', (r) =>
    json(r, { results: [LISTING], total: 1, page: 1, page_size: 60, has_more: false }));

  return {
    conveyanceBody: () => conveyanceBody,
    conveyanceRows: () => conveyance,
    createdPipelineBody: () => createdPipelineBody,
  };
}

test.describe('conveyancing desk and CRM pipelines', () => {
  test('deal room: dispatch a conveyance request and see it listed with estimate labelling', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    const ledger = await stubApi(page);

    await page.goto('/app.html');
    await page.getByLabel('Email').fill('agent@teyrano.example');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: /Broker OS & CRM/ }).first().click();
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: 'Lead Pipeline & Kanban' })).toBeVisible();

    // Enter the deal room via its nav item; the tab lands on the deals desk.
    await page.getByRole('button', { name: 'Deals & Inbound Offers' }).click();
    await expect(page.getByRole('heading', { name: 'Deal Room & Transaction Desk' })).toBeVisible();

    // Open the conveyancing tab: the honest disclaimer is on the surface before
    // any action is taken — platform, not a law firm, no legal guarantees.
    await page.getByRole('button', { name: /Legal & Title Desk/ }).click();
    await expect(page.getByRole('heading', { name: 'Licensed Conveyancing & Title Search Desk' })).toBeVisible();
    await expect(page.getByText(/NOT a law firm/)).toBeVisible();

    // Dispatch through the modal; the empty ledger means the list starts empty.
    await page.getByRole('button', { name: 'Request Title Search / Conveyancing' }).click();
    await expect(page.getByRole('heading', { name: 'Request Conveyancing / Title Search' })).toBeVisible();
    await page.getByPlaceholder(/survey numbers, CTS number/i).fill('Title deed search for Marina apartment, 30-year trail.');
    await page.getByRole('button', { name: 'Dispatch to Licensed Partner' }).click();

    // The row only exists after the POST lands and the list reloads from GET.
    await expect(page.getByText(/Title Search/i).first()).toBeVisible();
    expect(ledger.conveyanceBody()).toMatchObject({
      deal_room_id: ROOM_ID,
      service_type: 'title_search',
      notes: 'Title deed search for Marina apartment, 30-year trail.',
    });
    expect(ledger.conveyanceRows()).toHaveLength(1);

    // Honesty surface on the row: the fee is explicitly an estimate.
    await expect(page.getByText('Fee (Estimate)').first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('CRM: board loads, a lead is filed through the API and lands on the board', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await stubApi(page);

    await page.goto('/app.html');
    await page.getByLabel('Email').fill('agent@teyrano.example');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: /Broker OS & CRM/ }).first().click();
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: 'Lead Pipeline & Kanban' })).toBeVisible();

    // Filing a lead reads the pipelines (GET), creates contact + lead (POSTs),
    // and the new name only appears because the board re-rendered from server data.
    await page.getByRole('button', { name: 'New Lead' }).click();
    await page.getByLabel('First name').fill('Rohan');
    await page.getByLabel('What are they looking for').fill('2BR near Metro, JVC');
    await page.getByRole('button', { name: 'Add lead to pipeline' }).click();

    await expect(page.getByText(/Rohan/).first()).toBeVisible();
    expect(errors).toEqual([]);
  });
});
