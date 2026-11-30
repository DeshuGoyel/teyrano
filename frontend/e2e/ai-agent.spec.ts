import { expect, Page, Route, test } from '@playwright/test';

/**
 * The assistant console's provenance label, in a real browser.
 *
 * The bug this covers is not a crash: `/ai/chat` is a keyword-matched template, and
 * the console presented it as an "AI Real Estate Advisor" whose answers came "from
 * active listings". A reply that said it matched a query it never filtered by would
 * have looked verified. So what is worth proving on screen is that the label comes
 * from the API, survives a reload, and never upgrades a template to a model answer.
 *
 * The template logic itself is backend concern (backend/tests/test_ai_chat_provenance.py);
 * these specs stub `/api/*` and assert what the console does with the answer.
 */
const MEMBER = {
  id: 'user-e2e-1',
  email: 'member@example.test',
  name: 'E2E Member',
  is_admin: false,
  created_at: '2026-01-04T09:00:00Z',
};

const WORKSPACE = {
  id: 'ws-e2e-1',
  name: 'E2E Workspace',
  owner_id: MEMBER.id,
  plan: 'pro',
  role: 'owner',
  created_at: '2026-01-04T09:00:00Z',
};

const STATS = {
  workspace_id: WORKSPACE.id,
  plan: 'pro',
  member_count: 1,
  document_count: 0,
  indexed_document_count: 0,
  chunk_count: 0,
  transcript_count: 0,
  chat_session_count: 0,
  message_count: 0,
  task_count: 0,
  open_task_count: 0,
  report_count: 0,
  memory_count: 0,
  consented_memory_count: 0,
  integration_count: 0,
};

const LISTING = {
  id: 'listing-e2e-1',
  asking_price: 18_500_000,
  currency: 'INR',
  property: {
    id: 'prop-e2e-1',
    title: 'Lakeview Residences 3BHK',
    city: 'Gurugram',
    state_province: 'Haryana',
    bedrooms: 3,
    carpet_area_sqft: 1650,
    is_verified: false,
    verification_level: 'self_declared',
    trust_score: 40,
  },
};

/** Exactly the AIAgentResponse shape: provenance comes from the server, never the UI. */
const REPLY = {
  response:
    '[rule-based reply - koi language model call nahi hua] Aapke shabdon se filter nahi hua: ye 1 ACTIVE listings mein se sabse healthy hain.',
  conversation_id: 'conv-e2e-1',
  mode: 'general',
  properties_suggested: [],
  listings_suggested: [LISTING],
  intent_detected: 'property_search',
  actions_taken: [],
  follow_up_questions: ['Kya aap loan pre-approval status share karna chahenge?'],
  ai_generated: false,
  generated_by: 'template',
  model_used: null,
  listings_filtered_by_query: false,
};

const storedMessage = (over: Record<string, unknown>) => ({
  id: 'msg-e2e-1',
  conversation_id: 'conv-e2e-1',
  role: 'assistant',
  content: 'Stored answer from an earlier session.',
  tool_name: 'general_inquiry',
  tokens_used: null,
  model_used: null,
  ai_generated: false,
  created_at: '2026-10-30T09:00:00Z',
  ...over,
});

type Stub = { status: number; body: unknown };

async function openAssistant(page: Page, overrides: Record<string, Stub> = {}) {
  const calls: string[] = [];
  const table: Record<string, Stub> = {
    'GET /auth/me': { status: 200, body: MEMBER },
    'GET /workspaces': { status: 200, body: [WORKSPACE] },
    [`GET /workspaces/${WORKSPACE.id}/stats`]: { status: 200, body: STATS },
    'GET /verifications/queue': { status: 200, body: { queue_length: 0, items: [] } },
    'GET /ai/actions': { status: 200, body: [] },
    // No stored conversation yet: the view starts on an empty transcript.
    'GET /ai/conversations': { status: 200, body: [] },
    'POST /ai/chat': { status: 200, body: REPLY },
    ...overrides,
  };

  await page.addInitScript(() => localStorage.setItem('teyrano_token', 'e2e-session-token'));
  await page.route('**/api/v1/**', (route: Route) => {
    const url = new URL(route.request().url());
    const key = `${route.request().method()} ${url.pathname.replace(/^\/api\/v1/, '')}`;
    calls.push(key);
    const stub = table[key] ?? {
      status: 500,
      body: { detail: `No stub for ${key} - the console called something unexpected` },
    };
    return route.fulfill({
      status: stub.status,
      contentType: 'application/json',
      body: JSON.stringify(stub.body),
    });
  });

  await page.goto('/app.html');
  const advancedToggle = page.locator('nav').getByRole('button', { name: /Advanced & Workspace Tools/ });
  if (await advancedToggle.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await advancedToggle.click();
  }
  const assistant = page.locator('nav').getByRole('button', { name: /Agent Console/ });
  await expect(assistant).toBeVisible({ timeout: 15_000 });
  await assistant.click();
  return { calls };
}

const ask = async (page: Page, question: string) => {
  await page.getByPlaceholder(/Gurgaon 3BHK/).fill(question);
  await page.getByRole('button', { name: 'Send message' }).click();
};

test.describe('assistant provenance', () => {
  test('the surface labels each reply with what produced it', async ({ page }) => {
    await openAssistant(page);

    await expect(page.getByRole('heading', { name: 'Property assistant' })).toBeVisible();
    await expect(page.getByText('Each reply is labelled - rule-based template or model')).toBeVisible();
    await expect(page.getByText('fixed examples; they do not filter by city or BHK')).toBeVisible();
  });

  test('a template reply is labelled as a template, not as an AI answer', async ({ page }) => {
    const { calls } = await openAssistant(page);
    await ask(page, 'Show me 3BHK apartments in Gurugram');

    await expect(page.getByText(REPLY.response.slice(0, 40))).toBeVisible();
    await expect(page.getByText('Rule-based reply · no model called')).toBeVisible();
    await expect(page.getByText('Model answer')).toHaveCount(0);
    expect(calls).toContain('POST /ai/chat');
  });

  test('suggested listings admit they were not filtered by the question', async ({ page }) => {
    await openAssistant(page);
    await ask(page, 'Show me 3BHK apartments in Gurugram');

    await expect(page.getByText('Not filtered by your words')).toBeVisible();
    // The card itself is a real listing row, price and all - honest about the
    // selection, still showing the record.
    await expect(page.getByText('Lakeview Residences 3BHK')).toBeVisible();
    await expect(page.getByText(/Level: self_declared/)).toBeVisible();
  });

  test('a restored transcript keeps the provenance the server stored', async ({ page }) => {
    const conversation = { id: 'conv-e2e-1', user_id: MEMBER.id, mode: 'general', language: 'en' };
    await openAssistant(page, {
      'GET /ai/conversations': { status: 200, body: [conversation] },
      'GET /ai/conversations/conv-e2e-1/messages': {
        status: 200,
        body: [
          storedMessage({ id: 'msg-e2e-q', role: 'user', content: 'What is my budget option?', ai_generated: null }),
          storedMessage({ id: 'msg-e2e-a' }),
          // A row written before revision 015: unknown, and never shown as an AI answer.
          storedMessage({ id: 'msg-e2e-old', content: 'Older answer.', ai_generated: null }),
        ],
      },
    });

    await expect(page.getByText('Restored 3 message(s) from the last conversation')).toBeVisible();
    await expect(page.getByText('Rule-based reply · no model called')).toBeVisible();
    await expect(page.getByText('Provenance unknown · stored before tracking')).toBeVisible();
    await expect(page.getByText('Model answer')).toHaveCount(0);
  });

  test('a refused reply is shown as the API returned it, with no answer attached', async ({ page }) => {
    await openAssistant(page, {
      'POST /ai/chat': { status: 500, body: { detail: 'The assistant backend is unavailable' } },
    });
    await ask(page, 'Any 2BHK in Pune?');

    await expect(page.getByText('The assistant backend is unavailable')).toBeVisible();
    await expect(page.getByText(REPLY.response.slice(0, 40))).toHaveCount(0);
  });
});
