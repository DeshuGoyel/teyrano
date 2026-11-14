import { describe, expect, it } from 'vitest';
import { escapeHtml, inventoryPages, renderCityPage } from './prerender-pages.mjs';

// A sample snapshot, not a fixture of the product: the shapes match what
// `backend/dump_inventory.py` writes, filled with the values a test asserts on.
const SITE = 'https://teyrano.com';

const badge = (key, over = {}) => ({
  key,
  label: `Registry check ${key.split('_')[1]}`,
  // A badge counts as filed when the ledger holds an entry for it, which is what a
  // recorded verdict or a named source means - "run and failed" included.
  filed: over.filed ?? Boolean(over.passed || over.source),
  passed: false,
  source: null,
  reference: null,
  auditor: null,
  verified_on: null,
  ...over,
});

const listing = (over = {}) => ({
  id: 'home-1',
  path: '/homes/home-1.html',
  title: 'Two bedroom near the park',
  listing_type: 'SALE',
  price: 2400000,
  currency: 'AED',
  price_per_sqft: 1600,
  is_negotiable: true,
  property_type: 'APARTMENT',
  bedrooms: 2,
  bathrooms: 2,
  carpet_area_sqft: 1100,
  rera_id: 'ORN-7788',
  oc_cc_status: null,
  listed_on: '2026-09-12',
  checks: ['check_1', 'check_2', 'check_3', 'check_4', 'check_5', 'check_6', 'check_7'].map((key) => badge(key)),
  checks_filed: 0,
  checks_passed: 0,
  checks_total: 7,
  ...over,
});

const city = (over = {}) => ({
  city: 'Dubai',
  country_code: 'AE',
  slug: 'dubai',
  homes: 1,
  with_evidence: 0,
  with_result: 0,
  fully_verified: 0,
  checks_possible: 7,
  checks_filed: 0,
  checks_passed: 0,
  passed_per_badge: {},
  sources: [],
  earliest_verified_on: null,
  latest_verified_on: null,
  price_range: [{ currency: 'AED', min: 2400000, max: 2400000 }],
  bedrooms: { 2: 1 },
  listings: [listing()],
  ...over,
});

const snapshot = (cities, demo = false) => ({
  schema_version: 1,
  generated_at: '2026-11-01T08:00:00+00:00',
  database: 'sqlite+aiosqlite:///./teyrano_dev.db',
  demo,
  totals: { active_listings: cities.reduce((n, c) => n + c.homes, 0), cities: cities.length, uncitied_listings: 0 },
  cities,
});

// Counts what a crawler sees before running any script, exactly the way
// `seo_audit.py static_words` does - head metadata is not body content.
const words = (html) => plain(html).split(/\s+/).filter(Boolean).length;

/** The body as a reader sees it, so a sentence can be asserted across <b> tags. */
const plain = (html) =>
  html
    .slice(html.indexOf('<body'))
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style>[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

describe('prerender inventory pages', () => {
  it('generates no page at all for an empty catalogue', () => {
    // The whole point: no inventory must not become a placeholder page, or a crawler
    // would index a market with nothing in it.
    expect(inventoryPages(snapshot([]), SITE)).toEqual([]);
    expect(inventoryPages(null, SITE)).toEqual([]);
  });

  it('emits a hub, one page per city and one per home', () => {
    const pages = inventoryPages(snapshot([city()]), SITE);
    expect(pages.map((page) => page.fileName)).toEqual(['buy/index.html', 'buy/dubai/index.html', 'homes/home-1.html']);
    expect(pages.map((page) => page.url)).toEqual(['/buy/', '/buy/dubai/', '/homes/home-1.html']);
    expect(pages.every((page) => page.html.includes('<h1>'))).toBe(true);
  });

  it('fails instead of overwriting city pages when two markets share a slug', () => {
    const india = city({ city: 'Springfield', country_code: 'IN', slug: 'springfield', listings: [] });
    const uae = city({ city: 'Springfield', country_code: 'AE', slug: 'springfield', listings: [] });
    expect(() => inventoryPages(snapshot([india, uae]), SITE)).toThrow('Duplicate inventory URL: /buy/springfield/');
  });

  it('says nothing is checked when nothing is checked, and never claims a verification', () => {
    const html = renderCityPage(city(), snapshot([city()]), SITE);
    expect(plain(html)).toContain('No registry check has been recorded');
    expect(plain(html)).toContain('not checked yet');
    expect(plain(html)).toContain('no source recorded');
    expect(plain(html)).not.toContain('fully verified');
    // Word count is what `seo_audit.py` refuses to wave through as content.
    expect(words(html)).toBeGreaterThanOrEqual(200);
  });

  it('names the source and the date when a check was recorded', () => {
    const checked = city({
      with_evidence: 1,
      with_result: 1,
      fully_verified: 0,
      checks_filed: 1,
      checks_passed: 1,
      passed_per_badge: { check_1: 1 },
      sources: ['Dubai Land Department'],
      latest_verified_on: '2026-10-04',
      earliest_verified_on: '2026-10-04',
      listings: [
        listing({
          checks_filed: 1,
          checks_passed: 1,
          checks: ['check_1', 'check_2', 'check_3', 'check_4', 'check_5', 'check_6', 'check_7'].map((key) =>
            key === 'check_1'
              ? badge(key, { passed: true, source: 'Dubai Land Department', reference: 'DLD-44', auditor: 'A. Rao', verified_on: '2026-10-04' })
              : badge(key)
          ),
        }),
      ],
    });
    const html = renderCityPage(checked, snapshot([checked]), SITE);
    expect(html).toContain('1 home of 1');
    expect(html).toContain('Dubai Land Department');
    expect(html).toContain('2026-10-04');
    expect(html).toContain('1 of 7 possible check results filed, 1 passed');
  });

  it('shows a check that was run and failed as a result, not as an absence', () => {
    // The API takes `passed` as a boolean next to a required source, so a negative
    // finding is a filed fact. Rendering it as "not checked yet" would hide bad news.
    const rejected = city({
      with_evidence: 0,
      with_result: 1,
      checks_filed: 1,
      checks_passed: 0,
      sources: ['Sub-Registrar office'],
      latest_verified_on: '2026-10-06',
      listings: [
        listing({
          checks_filed: 1,
          checks_passed: 0,
          checks: ['check_1', 'check_2', 'check_3', 'check_4', 'check_5', 'check_6', 'check_7'].map((key) =>
            key === 'check_2'
              ? badge(key, { passed: false, source: 'Sub-Registrar office', reference: 'IGR-1452', auditor: 'S. Iyer', verified_on: '2026-10-06' })
              : badge(key)
          ),
        }),
      ],
    });
    const pages = inventoryPages(snapshot([rejected]), SITE);
    const home = pages[2].html;
    expect(home).toContain('Recorded - did not pass');
    expect(home).toContain('Sub-Registrar office');
    expect(home).toContain('IGR-1452');
    expect(plain(home)).toContain('1 check was run and did not pass');
    expect(plain(home)).toContain('6 checks have not been run');
    expect(plain(home)).not.toContain('A reviewer filed');
    const market = pages[1].html;
    expect(market).toContain('1 of 7 possible check results filed, 0 passed');
    expect(plain(market)).toContain('No home in this city has all seven passed');
    expect(plain(market)).not.toContain('No registry check has been recorded');
    // And the two states must not look the same: a neutral row is "nobody ran this",
    // a flagged row is "it was run and came back negative".
    expect(home).toContain('<td class="no">Registry check 2');
    expect(home).toContain('<td class="mute">Registry check 3');
    expect(home).not.toContain('<td class="no">Registry check 7');
  });

  it('gives every page enough static text to be content', () => {
    // `seo_audit.py` fails the build on a prerendered page under 200 static words, so
    // every page the generator emits is measured here, hub included - a hub that is only
    // a table of links is a directory, not a page.
    for (const page of inventoryPages(snapshot([city()], false), SITE)) {
      expect(words(page.html), `${page.fileName} static words`).toBeGreaterThanOrEqual(200);
    }
  });

  it('keeps a demo build out of the index and says so on the page', () => {
    const pages = inventoryPages(snapshot([city()], true), SITE);
    expect(pages).toHaveLength(3);
    for (const page of pages) {
      expect(page.noindex).toBe(true);
      expect(page.html).toContain('<meta name="robots" content="noindex, follow" />');
      expect(page.html).toContain('Sample inventory');
    }
  });

  it('gives every page a head a crawler can use', () => {
    for (const page of inventoryPages(snapshot([city()], false), SITE)) {
      const canonical = `${SITE}${page.url}`;
      expect(page.html).toContain(`<link rel="canonical" href="${canonical}" />`);
      expect(page.html).toContain('<meta property="og:url" content="' + canonical + '" />');
      expect(page.html).toContain('<meta property="og:type" content="website" />');
      expect(page.html).toContain('<meta property="og:site_name" content="Teyrano" />');
      expect(page.html).not.toMatch(/<meta name="og:/);
      expect(page.html).toContain('<meta name="twitter:card" content="summary" />');
      expect(page.html).toContain('application/ld+json');
      const title = page.html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '';
      // `seo_audit.py` holds the static pages to 15-75 characters of title, so the
      // generator clamps to the same window instead of shipping a 500-character column.
      expect(title.length, `${page.fileName} title length`).toBeLessThanOrEqual(75);
      expect(title.length, `${page.fileName} title length`).toBeGreaterThanOrEqual(15);
      const description = page.html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
      expect(description.length).toBeGreaterThanOrEqual(50);
      expect(description.length).toBeLessThanOrEqual(200);
    }
  });

  it('does not claim a listing is in stock without an availability source', () => {
    const page = inventoryPages(snapshot([city()]), SITE).find((item) => item.fileName === 'homes/home-1.html');
    const jsonLd = page.html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
    expect(jsonLd).toBeTruthy();
    expect(JSON.parse(jsonLd).availability).toBeUndefined();
  });

  it('clamps a database-long title rather than overflowing the tag', () => {
    const long = listing({ title: 'A'.repeat(300), id: 'home-long', path: '/homes/home-long.html' });
    const c = city({ listings: [long] });
    const page = inventoryPages(snapshot([c]), SITE).find((p) => p.fileName === 'homes/home-long.html');
    const title = page.html.match(/<title>([\s\S]*?)<\/title>/)[1];
    expect(title.length).toBeLessThanOrEqual(75);
    expect(title).toContain('…');
    // The body still says what the home is called - the clamp is on the tag, not the fact.
    expect(page.html).toContain(`<h1>${'A'.repeat(300)}</h1>`);
  });

  it('does not put a location or a party identity on a public page', () => {
    const html = inventoryPages(snapshot([city(listing({ ...listing(), title: 'X' }))]), SITE)
      .map((page) => page.html)
      .join('\n');
    for (const leaked of ['address_line1', 'geo_lat', 'geo_lng', 'owner_id', 'seller_id', 'society_name', 'postal_code']) {
      expect(html).not.toContain(leaked);
    }
  });

  it('escapes what comes out of the database', () => {
    expect(escapeHtml('<img src=x onerror=alert(1)>')).toBe('&lt;img src=x onerror=alert(1)&gt;');
    const nasty = city({
      city: 'Q<"&',
      slug: 'q',
      listings: [listing({ title: '</script><script>alert(1)</script>', rera_id: '<b>' })],
    });
    const html = inventoryPages(snapshot([nasty]), SITE)[1].html;
    expect(html).not.toContain('</script><script>alert(1)');
    expect(html).toContain('&lt;/script&gt;&lt;script&gt;alert(1)');
  });
});
