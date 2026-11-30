import { expect, Page, Route, test } from '@playwright/test';

/**
 * Slice 1 workflow journey: the console's buyer->broker->deal chain driven through
 * the real UI against stubbed endpoints that answer with the exact shapes the
 * server returns (verified by backend/tests/test_workflow_journey.py, which proves
 * those shapes against the real routes).
 *
 * The assertions follow the state, not the vibes: a lead only counts as filed when
 * the POST body carries it, a visit only counts when it lands in the server-side
 * visit list, and a deal-room message must arrive back through the GET /deals/rooms
 * detail - the view reloads the room after sending, so a message that never reached
 * the ledger could not appear. The co-broke-accept and agent-storefront-review legs
 * of the plan have no console UI, so they are covered by the backend journey test
 * (test_workflow_journey.py) rather than faked here with direct fetches.
 */

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Priya Nair Workspace', role: 'owner' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'agent@teyrano.example', name: 'Priya Nair', role: 'owner' };

const LISTING = {
  id: 'list-00000000-0000-0000-0000-000000000001',
  property_id: 'prop-00000000-0000-0000-0000-000000000001',
  asking_price: 2400000,
  currency: 'AED',
  price_per_sqft: 2526,
  listing_health_score: 82,
  featured: false,
  view_count: 41,
  inquiry_count: 3,
  status: 'active',
  property: {
    id: 'prop-00000000-0000-0000-0000-000000000001',
    title: 'Marina apartment with a balcony',
    city: 'Dubai',
    country_code: 'AE',
    property_type: 'apartment',
    bedrooms: 2,
    bathrooms: 2,
    carpet_area_sqft: 950,
    society_name: 'Dubai Marina',
    is_verified: false,
    verification_level: 'level1_self_declared',
    trust_score: 0,
  },
};

const COST = {
  property_price: 2400000,
  stamp_duty: 96000,
  registration_fee: 100,
  legal_fees: 0,
  agent_commission: 60000,
  other_charges: 0,
  total_cost: 2556100,
  currency: 'AED',
  breakdown_notes: ['Dubai DLD transfer fee 4% applied.'],
  gst: null,
  tds: null,
  state_code: null,
  construction_stage: null,
};

const PIPELINE = { id: 'pipe-00000000-0000-0000-0000-000000000001', name: 'Sales Pipeline', pipeline_type: 'sales', is_default: true };
const SEED_CONTACT = { id: 'cont-00000000-0000-0000-0000-000000000001', first_name: 'Rahul', last_name: 'Mehta', phone: '+971501112222', email: null };
const SEED_LEAD = {
  id: 'lead-00000000-0000-0000-0000-000000000001',
  contact_id: SEED_CONTACT.id,
  status: 'new',
  budget_min: null,
  budget_max: null,
  budget_currency: 'AED',
  ai_score: 0,
  source: 'platform',
  requirements_text: 'Sea-view 2BR in Dubai Marina',
  follow_up_date: null,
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
  earnest_money_amount: 235000,
  earnest_money_status: 'held',
  escrow_partner: null,
  escrow_reference: null,
  registration_date: null,
  possession_date: null,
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
  milestones: [
    { id: 'ms-1', title: 'Token & offer acceptance', stage: 'offer_submitted', status: 'completed', due_date: null, completed_at: '2026-10-22T09:00:00Z', notes: null },
    { id: 'ms-2', title: 'Legal verification of title deeds', stage: 'legal_verification', status: 'in_progress', due_date: '2026-11-10T00:00:00Z', completed_at: null, notes: null },
  ],
  documents: [],
  messages: [
    {
      id: 'msg-seed',
      content: 'Offer accepted; moving to legal verification.',
      message_type: 'system',
      is_ai_generated: false,
      created_at: '2026-10-20T09:05:00Z',
      sender: null as { id: string; name: string; email: string } | null,
    },
  ],
};

/** Install the ledger: GETs read from these arrays, POSTs append to them, so an
 *  assertion that something "appears later" proves it went through the API. */
async function stubApi(page: Page) {
  const json = (route: Route, body: unknown, status = 200) =>
    route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

  const visits: unknown[] = [];
  const contacts: unknown[] = [SEED_CONTACT];
  const leads: unknown[] = [SEED_LEAD];
  let createdContactBody: Record<string, unknown> | null = null;
  let createdVisitBody: Record<string, unknown> | null = null;
  let sentMessageBody: Record<string, unknown> | null = null;

  await page.route('**/api/v1/auth/login', (r) =>
    json(r, { access_token: 'e2e-journey-token', token_type: 'bearer' }));
  await page.route('**/api/v1/auth/me', (r) => json(r, USER));
  await page.route('**/api/v1/workspaces', (r) => json(r, [WS]));

  await page.route('**/api/v1/listings/**', (r) =>
    json(r, { results: [LISTING], total: 1, page: 1, page_size: 60, has_more: false }));
  await page.route('**/api/v1/ai/all-in-cost**', (r) => json(r, COST));

  await page.route('**/api/v1/crm/dashboard', (r) =>
    json(r, { active_leads: leads.length, conversion_rate: 0, deals_in_progress: 0, total_listings: 1 }));
  await page.route('**/api/v1/crm/contacts', (route) => {
    if (route.request().method() === 'POST') {
      createdContactBody = JSON.parse(route.request().postData() || '{}');
      const contact = { id: 'cont-new-0000-0000-0000-000000000001', ...createdContactBody };
      contacts.push(contact);
      return json(route, contact, 201);
    }
    return json(route, contacts);
  });
  await page.route('**/api/v1/crm/leads', (route) => {
    if (route.request().method() === 'POST') {
      const body = JSON.parse(route.request().postData() || '{}');
      const lead = { id: 'lead-new-0000-0000-0000-000000000001', status: 'new', ai_score: 0, ...body };
      leads.push(lead);
      return json(route, lead, 201);
    }
    return json(route, leads);
  });
  await page.route('**/api/v1/crm/pipelines', (r) => json(r, [PIPELINE]));
  await page.route('**/api/v1/crm/site-visits', (route) => {
    if (route.request().method() === 'POST') {
      createdVisitBody = JSON.parse(route.request().postData() || '{}');
      visits.push({ id: 'visit-new-0000-0000-0000-00000000001', ...createdVisitBody });
      return json(route, { id: 'visit-new-0000-0000-0000-00000000001', ...createdVisitBody }, 201);
    }
    return json(route, visits);
  });

  await page.route('**/api/v1/deals/rooms', (r) => json(r, [ROOM_SUMMARY]));
  await page.route(`**/api/v1/deals/rooms/${ROOM_ID}`, (r) => json(r, ROOM_DETAIL));
  await page.route(`**/api/v1/deals/rooms/${ROOM_ID}/messages`, (route) => {
    const body = JSON.parse(route.request().postData() || '{}');
    sentMessageBody = body;
    ROOM_DETAIL.messages.push({
      id: `msg-${ROOM_DETAIL.messages.length}`,
      content: String(body.content ?? ''),
      message_type: String(body.message_type ?? 'text'),
      is_ai_generated: false,
      created_at: new Date().toISOString(),
      sender: USER,
    });
    return json(route, ROOM_DETAIL.messages[ROOM_DETAIL.messages.length - 1], 201);
  });

  return {
    createdContactBody: () => createdContactBody,
    createdVisitBody: () => createdVisitBody,
    sentMessageBody: () => sentMessageBody,
    visitCount: () => visits.length,
  };
}

test.describe('console workflow journey', () => {
  test('sign in -> browse -> all-in cost -> file a lead -> book its visit -> deal room message round-trip', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    const ledger = await stubApi(page);

    // 1. Real sign-in: token comes from the auth endpoint, never a client guess.
    await page.goto('/app.html');
    await page.getByLabel('Email').fill('agent@teyrano.example');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('heading', { name: 'Lead Pipeline & Kanban' })).toBeVisible();
    await page.getByRole('button', { name: 'Manage Listings' }).click();
    await expect(page.getByRole('heading', { name: 'Property Catalogue & Passport' })).toBeVisible();

    // 2. Browse: the catalogue card is rendered from the API row.
    const card = page.getByText('Marina apartment with a balcony');
    await expect(card).toBeVisible();

    // 3. All-in cost: the modal shows the server-computed jurisdiction figure.
    await page.getByRole('button', { name: 'All-In Cost' }).click();
    await expect(page.getByRole('heading', { name: 'All-In Acquisition Cost' })).toBeVisible();
    await expect(page.getByText('Property Price:')).toBeVisible();
    await expect(page.getByText('Stamp Duty:')).toBeVisible();
    await expect(page.getByText('Total Cost:')).toBeVisible();
    // en-IN grouping: 25,56,100 - the server's total moved into the DOM.
    await expect(page.getByText(/AED\s*25,56,100/).first()).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();

    // 4. CRM: file a new lead through the real contact+lead chain. Navigation in
    //    the console is state-driven (AppContext reads #/<tab> only at boot), so
    //    the sidebar is the honest way in - and it proves the nav wiring too.
    await page.getByRole('button', { name: /Broker OS & CRM/ }).click();
    await expect(page.getByRole('heading', { name: 'Lead Pipeline & Kanban' })).toBeVisible();
    await expect(page.getByText('Rahul Mehta')).toBeVisible(); // seeded lead from GET /crm/leads

    await page.getByRole('button', { name: 'New Lead / Contact' }).click();
    await page.getByLabel('First name').fill('Sara');
    await page.getByLabel('Last name').fill('Abdulla');
    await page.getByLabel('Phone').fill('+971509998887');
    await page.getByLabel('What are they looking for').fill('3BR with study, JVC');
    await page.getByRole('button', { name: 'Add lead to pipeline' }).click();

    // The lead card appears on the board, and the POST bodies carry what was typed.
    const newLeadCard = page.locator('div').filter({ has: page.getByText('Sara Abdulla', { exact: true }) }).filter({ hasText: '3BR with study, JVC' }).last();
    await expect(newLeadCard).toBeVisible();
    expect(ledger.createdContactBody()).toMatchObject({ first_name: 'Sara', phone: '+971509998887', contact_type: 'buyer' });

    // 5. Book the new lead's site visit: the count only moves if the POST lands,
    //    and the booking carries the new lead's id (not the seeded one).
    const visitsValue = page
      .getByText('Site Visits', { exact: true })
      .locator('xpath=following-sibling::span[1]');
    await expect(visitsValue).toHaveText('0');
    await newLeadCard.getByRole('button', { name: 'Visit' }).click();
    await page.locator('#crm-visit-at').fill('2026-11-05T10:00');
    await expect(page.getByText(/not wired yet/)).toBeVisible();
    await page.getByRole('button', { name: 'Schedule Site Visit' }).click();
    await expect(page.getByText('Site visit booked for Sara Abdulla.')).toBeVisible();
    await expect(visitsValue).toHaveText('1');
    expect(ledger.createdVisitBody()).toMatchObject({ lead_id: 'lead-new-0000-0000-0000-000000000001' });
    expect(ledger.visitCount()).toBe(1);

    // 6. Deal room, entered through a real `#/deal-room` deep link (full load):
    //    the seeded thread comes from the server; a sent message must arrive back
    //    through the reloaded room detail, never an optimistic echo.
    await page.goto('/app.html#/deal-room');
    await page.reload(); // fragment-only goto is same-document; reload re-boots on the deep link
    await expect(page.getByRole('heading', { name: 'Deal Room & Milestones' })).toBeVisible();
    // The thread renders in the audit-feed sub-view; switch to it first.
    await page.getByRole('button', { name: 'Deal Room Audit Feed' }).click();
    await expect(page.getByText('Offer accepted; moving to legal verification.')).toBeVisible();
    await page.getByLabel('Message this deal room').fill('Sharing the NOC draft now.');
    await page.getByLabel('Send message').click();
    await expect(page.getByText('Sharing the NOC draft now.')).toBeVisible();
    expect(ledger.sentMessageBody()).toMatchObject({ content: 'Sharing the NOC draft now.', message_type: 'text' });

    // The room header shows server state: stage, people, and the AI-provenance-free
    // seed message rendered with its System attribution.
    await expect(page.getByText('Stage: Legal Verification', { exact: true })).toBeVisible();
    await expect(page.getByText(/Deal Participants \(2\)/)).toBeVisible();

    // 7. Honest surfaces: the milestone board came from the detail payload.
    await page.getByRole('button', { name: 'Transaction Milestones' }).click();
    await expect(page.getByText('Legal verification of title deeds')).toBeVisible();

    expect(errors).toEqual([]);
  });
});
