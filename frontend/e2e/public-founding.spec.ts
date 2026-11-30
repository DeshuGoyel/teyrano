import { expect, test } from '@playwright/test';

/**
 * The public Founding 50 application form (Slice 2), driven in a real browser.
 *
 * `/founding50.html` used to only open a mail draft and claim an application was
 * "sent". It now POSTs to the real `POST /agents/founding-apply`. These journeys stub
 * that one route and assert what the page does with the answer - the honesty properties
 * that matter: a success replaces the form with the actual follow-up window the server
 * returned, a 409 is reported as a duplicate rather than a fresh receipt, a failed
 * submission says nothing was sent and offers the email fallback, and a normal human
 * submission posts the honeypot empty. The server-side guarantees (nothing stored for a
 * filled honeypot, one row per address per 24h) are pinned by
 * backend/tests/test_agent_applications.py; this file pins the client contract.
 */
const APPLY = '**/api/v1/agents/founding-apply';

function received(id = 'app-1') {
  return JSON.stringify({ id, status: 'received', next_step: 'We call within 2 working days' });
}

async function fillHumanForm(page: import('@playwright/test').Page) {
  await page.getByLabel('Full name').fill('Priya Nair');
  await page.getByLabel('Agency', { exact: true }).fill('Nair Realty');
  await page.getByLabel('City').selectOption('Mumbai');
  await page.getByLabel('Country').selectOption('IN');
  await page.getByLabel('WhatsApp number').fill('+919876543210');
  await page.getByLabel('Email').fill('priya@nairrealty.example');
  await page.getByLabel(/Licence number/).fill('A5170067');
}

test.describe('public founding-seat form', () => {
  test('a completed application is received and the form shows the real next step', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    let sentBody: Record<string, unknown> | null = null;
    await page.route(APPLY, async (route) => {
      sentBody = JSON.parse(route.request().postData() || '{}');
      await route.fulfill({ status: 201, contentType: 'application/json', body: received('app-42') });
    });

    await page.goto('/founding50.html#apply');
    await fillHumanForm(page);
    await page.getByRole('button', { name: 'Send application' }).click();

    await expect(page.locator('#done')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Application received.' })).toBeVisible();
    await expect(page.locator('#done p')).toHaveText('We call within 2 working days.');
    await expect(page.locator('#f')).toBeHidden();

    // The request the browser actually made - mapped to the API contract, with the
    // honeypot empty (a human never fills it) and the lower-cased country normalised.
    expect(sentBody).toMatchObject({
      full_name: 'Priya Nair',
      agency: 'Nair Realty',
      email: 'priya@nairrealty.example',
      phone: '+919876543210',
      city: 'Mumbai',
      country_code: 'IN',
      plan: 'seat',
      rera_id: 'A5170067',
      website: '',
    });
    expect(errors).toEqual([]);
  });

  test('a duplicate submission within 24h is reported as a duplicate, not a receipt', async ({ page }) => {
    await page.route(APPLY, (route) =>
      route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'received in the last 24 hours' }),
      })
    );

    await page.goto('/founding50.html#apply');
    await fillHumanForm(page);
    await page.getByRole('button', { name: 'Send application' }).click();

    await expect(page.locator('#formerr')).toContainText('already received an application');
    await expect(page.locator('#done')).toBeHidden();
    await expect(page.locator('#f')).toBeVisible();
  });

  test('a failed submission says nothing was sent and offers the email fallback', async ({ page }) => {
    await page.route(APPLY, (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ detail: 'boom' }) })
    );

    await page.goto('/founding50.html#apply');
    await fillHumanForm(page);
    await page.getByRole('button', { name: 'Send application' }).click();

    await expect(page.locator('#formerr')).toContainText('nothing was sent');
    // The mailto fallback is demoted to a secondary escape hatch, revealed only on failure.
    await expect(page.locator('#fallback')).toBeVisible();
    // The button is re-enabled so the applicant can retry.
    await expect(page.getByRole('button', { name: 'Send application' })).toBeEnabled();
    await expect(page.locator('#done')).toBeHidden();
  });

  test('a bot that fills the honeypot still gets the success envelope', async ({ page }) => {
    await page.route(APPLY, (route) =>
      route.fulfill({ status: 201, contentType: 'application/json', body: received('refused') })
    );

    await page.goto('/founding50.html#apply');
    await fillHumanForm(page);
    // Simulate a bot filling the offscreen field; the page cannot know, so it behaves
    // exactly as for a human. (Whether the server stores it is tested on the backend.)
    await page.locator('input[name="website"]').fill('http://spam.example', { force: true });
    await page.getByRole('button', { name: 'Send application' }).click();

    await expect(page.locator('#done')).toBeVisible();
  });

  test('the marketing home CTA routes to the form, not a bare mail draft', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.getByRole('link', { name: 'Apply for a Founding seat' })).toHaveAttribute(
      'href',
      /^\/?founding50\.html#apply$/
    );
  });
});
