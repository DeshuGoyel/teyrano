// P1 public-home evidence capture.
//
// Runs the BUILT page (`vite preview` on :4173) with every /api/v1 call passed
// straight through to the live backend (`:8000`), so the screenshot is the real
// snapshot (a `demo:false` feed renders without a sample banner) and the cost
// calculator shows the server's own jurisdiction breakdown, not a fixture. Full-page
// at 1280 (desktop) and 360 (mobile) so every section lands on one tall image.
//
// Prereqs: backend on :8000, `npm run build`, `npm run preview -- --port 4173`.
// Usage: node scripts/p1-screenshots.mjs
import { chromium } from '@playwright/test';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');   // frontend/
const BASE = 'http://127.0.0.1:4173';
const UPSTREAM = 'http://127.0.0.1:8000';

async function shoot(page, width, height, name) {
  await page.setViewportSize({ width, height });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  // Wait until the grid rendered real cards AND the calculator produced a total line.
  await page.waitForFunction(
    () => document.querySelectorAll('#grid .card').length > 0
      && document.querySelector('#calcOut .crow2.total'),
    { timeout: 15000 },
  );
  // Give fonts + leaflet tiles a beat to settle.
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(root, 'design-evidence', name), fullPage: true });
  const cards = await page.locator('#grid .card').count();
  console.log(`${name}: ${width}x${height}, ${cards} cards`);
}

const browser = await chromium.launch();
const context = await browser.newContext({ deviceScaleFactor: 1 });
// Pass every API call through to the live backend, preserving method + query string.
await context.route('**/api/v1/**', async (route) => {
  const url = route.request().url().replace(BASE, UPSTREAM);
  const res = await fetch(url, { method: route.request().method() });
  const body = await res.text();
  await route.fulfill({
    status: res.status,
    contentType: res.headers.get('content-type') || 'application/json',
    body,
  });
});

const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));

await shoot(page, 1280, 900, 'p1-home-1280.png');
await shoot(page, 360, 740, 'p1-home-360.png');

await browser.close();
if (errors.length) {
  console.error('PAGEERRORS:', errors.join('\n'));
  process.exit(1);
}
console.log('OK — no pageerror');
