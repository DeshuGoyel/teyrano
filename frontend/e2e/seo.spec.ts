import { expect, test } from '@playwright/test';

/**
 * The crawl contract is generated at build time (see `seoAssets` in vite.config.ts),
 * so these assertions are about the artifact that ships, not about source files:
 * does the bundle actually carry a robots.txt, a sitemap of the pages that exist,
 * and a head a crawler can read without running the page's script?
 *
 * `scripts/seo_audit.py` covers the same head rules in the source tree. This file
 * covers the other half - that the generated files are served and say the right thing.
 */
test.describe('crawl contract', () => {
  test('robots.txt allows the noindex console to be crawled, keeps the API out and points at the sitemap', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(res.status()).toBe(200);

    const body = await res.text();
    expect(body).not.toContain('Disallow: /app.html');
    expect(body).toContain('Disallow: /api/');
    expect(body).toContain('Allow: /');
    expect(body).toContain('Sitemap: https://teyrano.com/sitemap.xml');
  });

  test('sitemap lists every public page and nothing else', async ({ request }) => {
    const res = await request.get('/sitemap.xml');
    expect(res.status()).toBe(200);

    const body = await res.text();
    expect(body).toContain('<loc>https://teyrano.com/</loc>');
    expect(body).toContain('<loc>https://teyrano.com/labs.html</loc>');
    expect(body).toContain('<loc>https://teyrano.com/founding50.html</loc>');

    // The console needs a session and 404.html is served for everything else, so
    // neither is a page anyone should be sent to from a search result.
    expect(body).not.toContain('app.html');
    expect(body).not.toContain('404.html');
  });

  test('the console is noindex and the public page carries a canonical', async ({ page }) => {
    await page.goto('/app.html');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

    await page.goto('/');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://teyrano.com/');
    // The description is in the static HTML, so a crawler gets it before any script runs.
    await expect(page.locator('meta[name="description"]')).not.toHaveAttribute('content', '');
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://teyrano.com/');
  });

  test('Labs copy and Map social metadata are present in the initial HTML', async ({ request }) => {
    const labs = await request.get('/labs.html');
    expect(labs.status()).toBe(200);
    const labsHtml = await labs.text();
    expect(labsHtml).toContain('Teyrano Labs is a design preview of product ideas before they ship.');

    const marketMap = await request.get('/map.html');
    expect(marketMap.status()).toBe(200);
    const mapHtml = await marketMap.text();
    expect(mapHtml).toContain('<meta name="twitter:title" content="Teyrano Live Market Map">');
    expect(mapHtml).toContain('<meta name="twitter:description" content="A world map of the markets where Teyrano holds live listing inventory, read straight from the ledger and refreshed as it changes.">');
  });

  test('a mistyped path is not answered with the homepage', async ({ page, request }) => {
    // A catch-all that returns index.html with a 200 turns every typo into a second copy
    // of the homepage; search engines index it as one. `vite preview` answers 404 with its
    // own plain text, and Netlify/Cloudflare Pages serve the 404.html below instead - so
    // what is asserted here is the status and that the homepage is not what came back.
    const res = await page.goto('/this-path-does-not-exist');
    expect(res?.status()).toBe(404);
    await expect(page.locator('body')).not.toContainText('Design preview.');

    const notFound = await request.get('/404.html');
    expect(notFound.status()).toBe(200);
    const body = await notFound.text();
    expect(body).toContain('noindex');
    expect(body).toContain('This page took a wrong turn.');
  });
});
