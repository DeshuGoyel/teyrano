import { expect, test } from '@playwright/test';

test('Google sign-in is visibly disabled when OAuth is not configured', async ({ page }) => {
  await page.route('**/api/v1/auth/providers', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ google_enabled: false }),
  }));
  await page.goto('/app.html');

  await expect(page.getByRole('heading', { name: 'Sign in', level: 2 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Google sign-in unavailable' })).toBeDisabled();
  await expect(page.getByText('Unavailable until the server is configured with Google OAuth credentials.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeEnabled();
});
