import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, readdirSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { inventoryPages } from './scripts/prerender-pages.mjs';

// The public origin lives here, once. The canonical tags in the HTML files carry the
// same host; if the domain ever changes, both have to move together.
const SITE_URL = (process.env.VITE_SITE_URL || 'https://teyrano.com').replace(/\/+$/, '');

// Pages that exist but are not content: the console needs a session, and 404.html is
// what the host serves for everything else.
const NOT_CONTENT = new Set(['app.html', 'browse.html', '404.html']);

// The inventory snapshot `backend/dump_inventory.py` writes. It is a build input, not
// a source file: it is generated from whichever database the deployment's API serves,
// and it is deliberately not committed, so a clean checkout builds the static pages it
// has rather than publishing somebody's dev database as a market report.
const INVENTORY_FILE = process.env.INVENTORY_SNAPSHOT || resolve(__dirname, 'prerender/inventory.json');

function loadInventory(): null | {
  demo?: boolean;
  cities: { city: string; slug: string; homes: number; listings: { path: string; title: string }[] }[];
} {
  if (!existsSync(INVENTORY_FILE)) return null;
  return JSON.parse(readFileSync(INVENTORY_FILE, 'utf8'));
}

/** Indexable inventory pages - `noindex` ones (a demo build) are never listed. */
function inventoryUrls(): string[] {
  const inventory = loadInventory();
  if (!inventory) return [];
  return inventoryPages(inventory, SITE_URL)
    .filter((page) => !page.noindex)
    .map((page) => page.url);
}

/** Every real public page, as a URL path, discovered so a new page cannot be forgotten. */
function publicPages(dir: string, base = ''): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return publicPages(resolve(dir, entry.name), `${base}/${entry.name}`);
    if (!entry.name.endsWith('.html') || NOT_CONTENT.has(entry.name)) return [];
    return [`${base}/${entry.name}`];
  });
}

/**
 * One real HTML file per city with ACTIVE inventory, and one per home, from the
 * inventory snapshot. With no snapshot the build emits nothing extra: the sitemap then
 * lists only the static pages, because an empty database has no market to publish.
 * The copy is assembled from the snapshot's own numbers - a city with no recorded
 * check says "no registry check has been recorded", and no page states a valuation,
 * a yield or an ROI that nothing computed.
 */
function prerenderInventory(): Plugin {
  return {
    name: 'teyrano-prerender-inventory',
    apply: 'build',
    generateBundle() {
      const inventory = loadInventory();
      if (!inventory) {
        this.info(`[seo] no inventory snapshot at ${INVENTORY_FILE} - building static pages only`);
        return;
      }
      const pages = inventoryPages(inventory, SITE_URL);
      for (const page of pages) {
        this.emitFile({ type: 'asset', fileName: page.fileName, source: page.html });
      }
      this.info(
        `[seo] prerendered ${pages.length} page(s) from ${inventory.cities.length} market(s)` +
          (inventory.demo ? ' [DEMO - every page noindex]' : '')
      );
    },
  };
}

/**
 * robots.txt and sitemap.xml, generated at build from the pages that actually ship.
 * Written by hand they rot silently: a deleted page keeps its entry, a new page is
 * never listed. `lastmod` is deliberately absent - git does not preserve per-file
 * mtimes, so any value would be the build time, which trains crawlers to ignore it.
 */
function seoAssets(): Plugin {
  return {
    name: 'teyrano-seo-assets',
    apply: 'build',
    generateBundle() {
      const urls = ['/', ...publicPages(resolve(__dirname, 'public')).sort(), ...inventoryUrls().sort()];

      const sitemap = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls.map((url) => `  <url><loc>${SITE_URL}${url}</loc></url>`),
        '</urlset>',
        '',
      ].join('\n');

      const robots = [
        '# The console must be crawlable so search engines can read its noindex directive.',
        'User-agent: *',
        'Disallow: /api/',
        'Allow: /',
        '',
        `Sitemap: ${SITE_URL}/sitemap.xml`,
        '',
      ].join('\n');

      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots });
    },
  };
}

export default defineConfig({
  // Multi-page, not SPA: the pages are real files and in-page routing is #/hash, which
  // never reaches the server. The SPA default would answer every mistyped path with
  // index.html and a 200, which is a soft 404 and gets indexed as the homepage.
  appType: 'mpa',
  plugins: [react(), prerenderInventory(), seoAssets()],
  server: {
    port: 3000,
    host: true,
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      // Three entries, deliberately: index.html is the public Teyrano marketing/preview
      // site, app.html is the signed-in console, and browse.html is the public buyer app
      // built from sample data. All are static files, so any URL works on a static host.
      input: {
        main: resolve(__dirname, 'index.html'),
        app: resolve(__dirname, 'app.html'),
        browse: resolve(__dirname, 'browse.html'),
      },
    },
  },
});
