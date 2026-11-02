import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';

/**
 * The market pages (S23) are prerendered: they are files in `dist/`, produced by the
 * build from the inventory snapshot `backend/dump_inventory.py` writes. That makes the
 * most important property of the feature testable against a served bundle rather than
 * against a promise in a README:
 *
 *   a page exists for exactly the markets that have ACTIVE listings, and for nothing else.
 *
 * The failure this guards is the one the honesty contract forbids - a placeholder
 * "Dubai" page shipped because the template was written, which a crawler would index as
 * a market with homes in it while the database holds none. So the expectation below is
 * computed from the same snapshot the build read, never hard-coded, and the empty case
 * is asserted explicitly: no snapshot, or a snapshot with no cities, means `/buy/` must
 * answer 404 and must not quietly serve the homepage.
 *
 * `scripts/seo_audit.py audit_dist()` compares the same pages against the sitemap on
 * disk; this file covers what a crawler actually receives over HTTP.
 */

type SnapshotListing = { path: string; title: string };
type SnapshotCity = { city: string; slug: string; homes: number; listings: SnapshotListing[] };
type Snapshot = { demo?: boolean; cities?: SnapshotCity[] };

function readSnapshot(testDir: string): { file: string; inventory: Snapshot | null } {
  // The same resolution `vite.config.ts` uses, so the test measures what was built.
  const file = process.env.INVENTORY_SNAPSHOT || resolve(testDir, '..', 'prerender', 'inventory.json');
  if (!existsSync(file)) return { file, inventory: null };
  return { file, inventory: JSON.parse(readFileSync(file, 'utf8')) as Snapshot };
}

/** Every market page the snapshot implies. Empty means the build had nothing to publish. */
function expectedPages(inventory: Snapshot | null): string[] {
  const cities = inventory?.cities ?? [];
  if (!cities.length) return [];
  return ['/buy/', ...cities.flatMap((city) => [`/buy/${city.slug}/`, ...city.listings.map((l) => l.path)])];
}

function staticWords(html: string): number {
  const body = html
    .slice(html.indexOf('<body'))
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return (body.match(/[A-Za-z][A-Za-z'-]+/g) ?? []).length;
}

test.describe('prerendered market pages', () => {
  test('a page is served for exactly the markets the inventory holds', async ({ request }, testInfo) => {
    const { inventory } = readSnapshot(testInfo.project.testDir);
    const pages = expectedPages(inventory);
    test.skip(pages.length === 0, 'no ACTIVE inventory in this build - covered by the empty-snapshot test');

    for (const url of pages) {
      const res = await request.get(url);
      expect(res.status(), `${url} should be a real file, not a rewrite`).toBe(200);
      const html = await res.text();
      const slug = url.replace(/\/$/, '').split('/').pop();
      expect(html).toContain(`<link rel="canonical" href="https://teyrano.com${url}"`);
      // The page that was served has to be the page the build meant, so the identifier
      // the URL promises appears in the body too.
      if (slug && url !== '/buy/') expect(html.toLowerCase()).toContain(slug.toLowerCase());
      expect(staticWords(html)).toBeGreaterThanOrEqual(200);
    }
  });

  test('the JSON-LD a crawler reads is the document the build wrote', async ({ request }, testInfo) => {
    const { inventory } = readSnapshot(testInfo.project.testDir);
    const pages = expectedPages(inventory);
    test.skip(pages.length === 0, 'nothing was prerendered in this build');

    for (const url of pages) {
      const html = await (await request.get(url)).text();
      const block = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
      const raw = block?.[1];
      if (typeof raw !== 'string') throw new Error(`${url} has no structured-data block`);
      const parsed = JSON.parse(raw) as { url?: string };
      // Database text is escaped, so a title containing `</script>` stays data and never
      // becomes markup that closes the element early.
      expect(parsed.url).toBe(`https://teyrano.com${url}`);
    }
  });

  test('no inventory snapshot means no market page, and /buy/ stays a real 404', async ({ request, page }, testInfo) => {
    const { file, inventory } = readSnapshot(testInfo.project.testDir);
    const pages = expectedPages(inventory);
    test.skip(pages.length > 0, `this build had inventory (${file}) - the pages are asserted to exist above`);

    // A hash route on the public site is not a URL the server knows. If the build ever
    // grows a catch-all, or prerenders a market nobody listed, these stop being 404s.
    for (const url of ['/buy/', '/buy/dubai/', '/homes/does-not-exist.html']) {
      const res = await request.get(url);
      expect(res.status(), `${url} must not be served when the inventory has no ACTIVE listing`).toBe(404);
    }

    const body = await page.goto('/buy/dubai/');
    expect(body?.status()).toBe(404);
    // The soft-404 this repo removed: a typo answered with the homepage gets indexed as
    // a second copy of the homepage.
    await expect(page.locator('body')).not.toContainText('Design preview.');

    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).not.toContain('/buy');
    expect(sitemap).not.toContain('/homes/');
  });

  test('a demo build marks every market page noindex and keeps it out of the sitemap', async ({ request }, testInfo) => {
    const { inventory } = readSnapshot(testInfo.project.testDir);
    const cities = inventory?.cities ?? [];
    test.skip(!inventory?.demo || cities.length === 0, 'this build was not made from sample inventory');

    for (const url of expectedPages(inventory)) {
      const html = await (await request.get(url)).text();
      expect(html).toContain('content="noindex, follow"');
      expect(html).toContain('Sample inventory');
    }
    // Sample homes must never be offered to a crawler, even though the files exist.
    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).not.toContain('/buy/');
    for (const city of cities) expect(sitemap).not.toContain(`/buy/${city.slug}/`);
  });

  test('every sitemap URL answers, so nothing is promised that the build did not ship', async ({ request }, testInfo) => {
    const { inventory } = readSnapshot(testInfo.project.testDir);
    test.skip(Boolean(inventory?.demo), 'a demo build intentionally lists no market pages');

    const sitemap = await (await request.get('/sitemap.xml')).text();
    const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)]
      .map((m) => m[1])
      .filter((loc): loc is string => Boolean(loc));
    expect(locs.length).toBeGreaterThan(0);

    for (const loc of locs) {
      const path = loc.replace('https://teyrano.com', '') || '/';
      const res = await request.get(path);
      expect(res.status(), `${path} is listed for crawling but was not served`).toBe(200);
      const html = await res.text();
      expect(html, `${path} is indexable but says noindex`).not.toContain('content="noindex');
    }
  });
});
