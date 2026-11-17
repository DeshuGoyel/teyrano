import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';

// Serve the exact pinned library bytes, preserving the page's SRI check. Browser
// tests exercise real Leaflet without depending on a third-party CDN being up.
export async function servePinnedLeaflet(page: Page) {
  await page.route('https://unpkg.com/leaflet@1.9.4/dist/*', async (route) => {
    const filename = new URL(route.request().url()).pathname.split('/').pop();
    if (filename !== 'leaflet.js' && filename !== 'leaflet.css') return route.continue();
    const body = await readFile(new URL(`../../node_modules/leaflet/dist/${filename}`, import.meta.url));
    await route.fulfill({
      body,
      contentType: filename.endsWith('.js') ? 'application/javascript' : 'text/css',
      headers: { 'access-control-allow-origin': '*' },
    });
  });
}
