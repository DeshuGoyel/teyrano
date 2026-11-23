import { defineConfig, devices } from '@playwright/test';

/**
 * E2E runs against the *built* bundle, not the dev server: the console ships as
 * static files and the things worth proving (the sign-in gate, the absence of a
 * fabricated session) must hold in the artifact that is actually deployed.
 *
 * The API is intercepted per-test (see e2e/console.spec.ts); the backend does not
 * need to be running.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: process.platform === 'win32'
      ? 'npm.cmd run preview -- --port 4173 --strictPort'
      : 'npm run preview -- --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
