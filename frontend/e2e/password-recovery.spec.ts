import { expect, test } from '@playwright/test';

test('forgot-password uses an account-neutral response and retries real API failures', async ({ page }) => {
  let fail = true;
  const bodies: unknown[] = [];
  await page.route('**/api/v1/auth/providers', (route) => route.fulfill({ contentType: 'application/json', body: '{"google_enabled":false}' }));
  await page.route('**/api/v1/auth/forgot-password', (route) => {
    bodies.push(route.request().postDataJSON());
    return route.fulfill({ status: fail ? 503 : 200, contentType: 'application/json', body: JSON.stringify(fail
      ? { detail: 'Recovery unavailable' } : { message: 'If this address has an account and recovery email is configured, check its inbox for reset instructions.' }) });
  });
  await page.goto('/app.html');
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await page.getByLabel('Account email').fill('buyer@example.com');
  await page.getByRole('button', { name: 'Request reset instructions' }).click();
  await expect(page.getByRole('alert')).toContainText('Recovery unavailable');
  fail = false;
  await page.getByRole('button', { name: 'Request reset instructions' }).click();
  await expect(page.getByRole('status')).toContainText('If this address has an account');
  expect(bodies.at(-1)).toEqual({ email: 'buyer@example.com' });
});

test('reset link token is removed from URL and storage, and is sent only with the reset POST', async ({ page }) => {
  let payload: Record<string, unknown> | null = null;
  await page.route('**/api/v1/auth/reset-password', (route) => {
    payload = route.request().postDataJSON();
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ message: 'Password reset. Please sign in with your new password.' }) });
  });
  await page.goto('/app.html#/reset-password?token=PRIVATE-TOKEN-FOR-RESET-ONLY');
  await expect(page.getByRole('heading', { name: 'Set a new password' })).toBeVisible();
  await expect(page).not.toHaveURL(/PRIVATE-TOKEN/);
  await page.getByLabel('New password', { exact: true }).fill('FreshSecret987!');
  await page.getByLabel('Confirm new password').fill('Mismatch987!');
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByRole('alert')).toHaveText('Passwords do not match.');
  expect(payload).toBeNull();
  await page.getByLabel('Confirm new password').fill('FreshSecret987!');
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByRole('status')).toContainText('Password reset.');
  expect(payload).toEqual({ token: 'PRIVATE-TOKEN-FOR-RESET-ONLY', new_password: 'FreshSecret987!' });
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toContain('PRIVATE-TOKEN');
  await page.getByRole('button', { name: 'Back to sign in' }).click();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
});

test('expired reset tokens show the server error and do not claim success', async ({ page }) => {
  await page.route('**/api/v1/auth/reset-password', (route) => route.fulfill({ status: 400, contentType: 'application/json',
    body: JSON.stringify({ detail: 'Invalid or expired password reset token' }) }));
  await page.goto('/app.html#/reset-password?token=expired-token-123456789');
  await page.getByLabel('New password', { exact: true }).fill('FreshSecret987!');
  await page.getByLabel('Confirm new password').fill('FreshSecret987!');
  await page.getByRole('button', { name: 'Change password' }).click();
  await expect(page.getByRole('alert')).toContainText('Invalid or expired');
  await expect(page.getByRole('status')).toHaveCount(0);
});
