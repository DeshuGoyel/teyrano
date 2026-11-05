// P1 public-home evidence capture.
//
// Runs the BUILT page (`vite preview` on :4173) with the three public feeds served
// straight from the live backend (`:8000`), so the screenshot is the real snapshot
// (a `demo:false` feed renders without a sample banner), not a fixture. Full-page at
// 1280 (desktop) and 360 (mobile) so every section lands on one tall image.
//
// Prereqs: backend on :8000, `npm run build`, `npm run preview -- --port 4173`.
// Usage: node scripts/p1-screenshots.mjs
import { chromium } from '@playwright/test';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');   // frontend/

const API = 'http://127.0.0.1:8000/api/v1';
const BASE = 'http://127.0.0.1:4173';

async function pull(path) {
  const res = await fetch(`${API}${path}`);
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.text();
}

const catalogue = await pull('/markets/catalogue');
const map = await pull('/markets/map');
const fx = await pull('/fx/latest');

async function shoot(page, width, height, name) {
  await page.setViewportSize({ width, height });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  // Wait until the grid actually rendered real cards (the feeds resolved).
  await page.waitForFunction(
    () => document.querySelectorAll('#grid .card').length > 0,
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
await context.route('**/api/v1/markets/catalogue', (r) =>
  r.fulfill({ status: 200, contentType: 'application/json', body: catalogue }));
await context.route('**/api/v1/markets/map', (r) =>
  r.fulfill({ status: 200, contentType: 'application/json', body: map }));
await context.route('**/api/v1/fx/latest', (r) =>
  r.fulfill({ status: 200, contentType: 'application/json', body: fx }));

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
