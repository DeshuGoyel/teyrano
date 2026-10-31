import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readdirSync } from 'fs';
import { resolve } from 'path';

// The public origin lives here, once. The canonical tags in the HTML files carry the
// same host; if the domain ever changes, both have to move together.
const SITE_URL = (process.env.VITE_SITE_URL || 'https://teyrano.com').replace(/\/+$/, '');

// Pages that exist but are not content: the console needs a session, and 404.html is
// what the host serves for everything else.
const NOT_CONTENT = new Set(['app.html', '404.html']);

/** Every real public page, as a URL path, discovered so a new page cannot be forgotten. */
function publicPages(dir: string, base = ''): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return publicPages(resolve(dir, entry.name), `${base}/${entry.name}`);
    if (!entry.name.endsWith('.html') || NOT_CONTENT.has(entry.name)) return [];
    return [`${base}/${entry.name}`];
  });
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
      const urls = ['/', ...publicPages(resolve(__dirname, 'public')).sort()];

      const sitemap = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls.map((url) => `  <url><loc>${SITE_URL}${url}</loc></url>`),
        '</urlset>',
        '',
      ].join('\n');

      const robots = [
        '# Public pages are content; the console and the API are not.',
        'User-agent: *',
        'Disallow: /app.html',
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
  plugins: [react(), seoAssets()],
  server: {
    port: 3000,
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      // Two entries, deliberately: index.html is the public Teyrano site,
      // app.html is the signed-in console. Both are static files, so either
      // URL works on any static host without a rewrite rule.
      input: {
        main: resolve(__dirname, 'index.html'),
        app: resolve(__dirname, 'app.html'),
      },
    },
  },
});
