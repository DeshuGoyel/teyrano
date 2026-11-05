#!/usr/bin/env node
/**
 * Design evidence capture, referenced by the slice notes in docs/slices/.
 *
 * Why this is a script and not a Playwright spec: the e2e suite proves behaviour and
 * must stay fast, while this produces artifacts for a human to read. It drives the
 * same built bundle through Playwright's library API, so `npm run e2e` never pays for
 * it, and it can be re-run whenever the token set moves again.
 *
 * Output goes to frontend/design-evidence/, not docs/slices/assets/, because CI step
 * 30 fails on any tracked image outside frontend/ and names that directory as the
 * place a committed picture may live. Nothing in `public/` is touched, so the frames
 * are never served to a browser.
 *
 * Usage (from `frontend/`):
 *   npm run build
 *   node scripts/capture_design_shots.mjs
 *
 * Data provenance, deliberately stated because a screenshot looks like a product:
 * the bundle is built WITHOUT VITE_USE_MOCK, and every /api/v1 call is answered here
 * from the contract-shaped fixtures below. The listings, markets and FX numbers in
 * these frames are invented for the capture; they exist to make the design surfaces
 * render populated, not to make any claim about inventory.
 *
 * The font check is not decoration: if Plus Jakarta Sans did not load, the picture
 * would be a fallback stack and every typographic conclusion drawn from it would be
 * wrong, so the run aborts instead of writing such a file.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(HERE, '../design-evidence');
const BASE_URL = process.env.SHOT_BASE_URL || 'http://127.0.0.1:4173';
const DIST_APP = resolve(HERE, '../dist/app.html');

if (!existsSync(DIST_APP)) {
  console.error('dist/app.html is missing - run `npm run build` first.');
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Fixtures: field names follow the API contract (src/components/views/*.tsx
// interfaces), values are invented.
// ---------------------------------------------------------------------------

const MEMBER = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'buyer@teyrano.test',
  full_name: 'Teyrano Buyer',
  name: 'Teyrano Buyer',
  role: 'owner',
  plan: 'pro',
  created_at: '2026-01-04T09:00:00Z',
};

const WORKSPACE = {
  id: '00000000-0000-4000-8000-000000000010',
  name: 'Teyrano Buyer Workspace',
  plan: 'pro',
  owner_id: MEMBER.id,
  role: 'owner',
};

const STATS = {
  workspace_id: WORKSPACE.id,
  plan: 'pro',
  member_count: 1,
  document_count: 4,
  indexed_document_count: 4,
  chunk_count: 118,
  transcript_count: 0,
  chat_session_count: 2,
  message_count: 14,
  task_count: 3,
  open_task_count: 2,
  report_count: 1,
  memory_count: 5,
  consented_memory_count: 5,
  integration_count: 0,
};

/** One home per market the shell's hub switcher knows, so each view groups visibly. */
const LISTINGS = [
  {
    id: 'lst-1001',
    property_id: 'prop-2001',
    asking_price: 18500000,
    currency: 'INR',
    price_per_sqft: 9250,
    listing_health_score: 86,
    is_promoted: true,
    featured: true,
    view_count: 412,
    inquiry_count: 9,
    status: 'active',
    property: {
      id: 'prop-2001',
      title: '3BHK apartment, Worli Sea Face',
      city: 'Mumbai',
      state_province: 'Maharashtra',
      country_code: 'IN',
      property_type: 'apartment',
      bedrooms: 3,
      bathrooms: 3,
      carpet_area_sqft: 1420,
      built_up_area_sqft: 1980,
      facing: 'west',
      furnishing: 'semi_furnished',
      society_name: 'Sea Face Towers',
      rera_id: 'MHAARERA20260001234',
      oc_cc_status: 'cc_received',
      is_verified: true,
      verification_level: 'level4_professional_reviewed',
      trust_score: 91,
      description: 'Corner unit on the 14th floor, two elevators, covered parking.',
      listed_at: '2026-10-21T09:00:00Z',
      updated_at: '2026-10-28T09:00:00Z',
    },
  },
  {
    id: 'lst-1002',
    property_id: 'prop-2002',
    asking_price: 9400000,
    currency: 'INR',
    price_per_sqft: 6810,
    listing_health_score: 74,
    is_promoted: false,
    featured: false,
    view_count: 188,
    inquiry_count: 4,
    status: 'active',
    property: {
      id: 'prop-2002',
      title: '2BHK apartment, Banet Insignia Park',
      city: 'Pune',
      state_province: 'Maharashtra',
      country_code: 'IN',
      property_type: 'apartment',
      bedrooms: 2,
      bathrooms: 2,
      carpet_area_sqft: 852,
      built_up_area_sqft: 1090,
      facing: 'east',
      furnishing: 'unfurnished',
      society_name: 'Banet Insignia Park',
      rera_id: 'MHAARERA20250009876',
      oc_cc_status: 'oc_received',
      is_verified: true,
      verification_level: 'level3_source_checked',
      trust_score: 78,
      description: 'Gated society, society water tank and power backup.',
      listed_at: '2026-10-18T09:00:00Z',
      updated_at: '2026-10-26T09:00:00Z',
    },
  },
  {
    id: 'lst-1003',
    property_id: 'prop-2003',
    asking_price: 2650000,
    currency: 'AED',
    price_per_sqft: 1490,
    listing_health_score: 81,
    is_promoted: false,
    featured: true,
    view_count: 301,
    inquiry_count: 7,
    status: 'active',
    property: {
      id: 'prop-2003',
      title: '2BHK with study, Downtown Vista',
      city: 'Dubai',
      state_province: 'Dubai',
      country_code: 'AE',
      property_type: 'apartment',
      bedrooms: 2,
      bathrooms: 3,
      carpet_area_sqft: 1180,
      built_up_area_sqft: 1310,
      facing: 'north',
      furnishing: 'furnished',
      society_name: 'Downtown Vista',
      rera_id: null,
      oc_cc_status: null,
      is_verified: true,
      verification_level: 'level3_source_checked',
      trust_score: 84,
      description: 'Freehold, Burj Khalifa district, one dedicated parking bay.',
      listed_at: '2026-10-12T09:00:00Z',
      updated_at: '2026-10-24T09:00:00Z',
    },
  },
  {
    id: 'lst-1004',
    property_id: 'prop-2004',
    asking_price: 625000,
    currency: 'GBP',
    price_per_sqft: 585,
    listing_health_score: 69,
    is_promoted: false,
    featured: false,
    view_count: 96,
    inquiry_count: 2,
    status: 'active',
    property: {
      id: 'prop-2004',
      title: '3-bed terrace house, Leeds Headingley',
      city: 'Leeds',
      state_province: 'West Yorkshire',
      country_code: 'GB',
      property_type: 'house',
      bedrooms: 3,
      bathrooms: 2,
      carpet_area_sqft: 1070,
      built_up_area_sqft: 1290,
      facing: 'south',
      furnishing: 'unfurnished',
      society_name: null,
      rera_id: null,
      oc_cc_status: null,
      is_verified: false,
      verification_level: 'level1_self_declared',
      trust_score: 52,
      description: 'Victorian terrace, rear courtyard, tenant in situ until 2027.',
      listed_at: '2026-10-09T09:00:00Z',
      updated_at: '2026-10-20T09:00:00Z',
    },
  },
  {
    id: 'lst-1005',
    property_id: 'prop-2005',
    asking_price: 1275000,
    currency: 'SGD',
    price_per_sqft: 1620,
    listing_health_score: 77,
    is_promoted: false,
    featured: false,
    view_count: 143,
    inquiry_count: 3,
    status: 'active',
    property: {
      id: 'prop-2005',
      title: '2-bedroom condo, Bukit Timah',
      city: 'Singapore',
      state_province: 'Singapore',
      country_code: 'SG',
      property_type: 'condo',
      bedrooms: 2,
      bathrooms: 2,
      carpet_area_sqft: 786,
      built_up_area_sqft: 900,
      facing: 'east',
      furnishing: 'partially_furnished',
      society_name: 'Bukit Timah Residence',
      rera_id: null,
      oc_cc_status: null,
      is_verified: true,
      verification_level: 'level2_doc_uploaded',
      trust_score: 66,
      description: '99-year lease from 2011, facilities deck on level 4.',
      listed_at: '2026-10-05T09:00:00Z',
      updated_at: '2026-10-19T09:00:00Z',
    },
  },
  {
    id: 'lst-1006',
    property_id: 'prop-2006',
    asking_price: 4300000,
    currency: 'INR',
    price_per_sqft: 5240,
    listing_health_score: 58,
    is_promoted: false,
    featured: false,
    view_count: 61,
    inquiry_count: 1,
    status: 'active',
    property: {
      id: 'prop-2006',
      title: 'Plot, Devanahalli close-in',
      city: 'Bengaluru',
      state_province: 'Karnataka',
      country_code: 'IN',
      property_type: 'plot',
      bedrooms: null,
      bathrooms: null,
      carpet_area_sqft: 820,
      built_up_area_sqft: null,
      facing: 'north-east',
      furnishing: null,
      society_name: null,
      rera_id: 'KARNRERA20260004567',
      oc_cc_status: null,
      is_verified: true,
      verification_level: 'level2_doc_uploaded',
      trust_score: 61,
      description: 'Ghatta-revenue layout plot, BBSP access road, no structure.',
      listed_at: '2026-09-30T09:00:00Z',
      updated_at: '2026-10-15T09:00:00Z',
    },
  },
];

const FX = {
  base: 'USD',
  usd_per_unit: { INR: 0.0114, AED: 0.2722, GBP: 1.268, SGD: 0.7415, USD: 1 },
  source: 'static',
  as_of: '2026-11-04T00:00:00Z',
  note: 'Static reference table bundled with the API for this capture.',
};

function routeApi(page) {
  return page.route('**/api/v1/**', (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api\/v1/, '');
    const key = `${route.request().method()} ${path}`;

    const table = {
      'GET /auth/me': MEMBER,
      'GET /workspaces': [WORKSPACE],
      [`GET /workspaces/${WORKSPACE.id}/stats`]: STATS,
      'GET /listings/': { items: LISTINGS, results: LISTINGS, total: LISTINGS.length, page: 1, page_size: 100 },
      'GET /fx/latest': FX,
      'GET /verifications/queue': { queue_length: 0, items: [] },
    };

    let body = table[key];
    if (body === undefined) {
      if (path.startsWith('/listings') && path !== '/listings/') body = LISTINGS.find((l) => l.id === path.split('/')[2]) ?? LISTINGS[0];
      else if (path.startsWith('/properties/')) body = LISTINGS.find((l) => l.property_id === path.split('/')[2])?.property ?? LISTINGS[0].property;
      else body = [];
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
}

/** label -> the nav button's accessible name prefix, and the heading it must reach. */
const VIEWS = [
  { slug: 'property-catalogue', nav: /^Property Catalogue/i, heading: /Property|i3b|Catalogue/i },
  { slug: 'cross-border-desk', nav: /^Cross-Border Desk/i, heading: /Cross-Border/i },
  { slug: 'family-decision-room', nav: /^Family Decision Room/i, heading: /Family Decision/i },
];

const SIZES = [
  { width: 1280, height: 900, tag: '1280' },
  { width: 360, height: 740, tag: '360' },
];

async function openConsole(page) {
  await page.addInitScript(() => localStorage.setItem('nexus_token', 'capture-session-token'));
  await routeApi(page);
  await page.goto(`${BASE_URL}/app.html`, { waitUntil: 'networkidle' });

  // The type must be the real family, or the evidence is a picture of Arial.
  const loaded = await page.evaluate(() => document.fonts.check('800 32px "Plus Jakarta Sans"'));
  if (!loaded) {
    throw new Error('Plus Jakarta Sans did not load - refusing to write fallback-font screenshots.');
  }
}

async function goToView(page, view, mobile) {
  if (mobile) {
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.getByRole('dialog', { name: 'Console navigation' })
      .getByRole('button', { name: view.nav })
      .first()
      .click();
    await page.mouse.click(2, 400); // tap-through backdrop closes the drawer
  } else {
    await page.getByRole('button', { name: view.nav }).first().click();
  }
  await page.waitForFunction(
    (re) => new RegExp(re).test(document.querySelector('main')?.innerText ?? ''),
    view.heading.source,
  );
  await page.waitForTimeout(250); // let entrance transitions settle
}

mkdirSync(OUT_DIR, { recursive: true });
const browser = await chromium.launch();
const written = [];

try {
  for (const size of SIZES) {
    for (const view of VIEWS) {
      const context = await browser.newContext({ viewport: { width: size.width, height: size.height } });
      const page = await context.newPage();
      await openConsole(page);
      await goToView(page, view, size.width < 768);

      const file = `r2-${view.slug}-${size.tag}.png`;
      await page.screenshot({ path: resolve(OUT_DIR, file), fullPage: true });
      written.push(file);
      await context.close();
    }
  }
} finally {
  await browser.close();
}

console.log(`wrote ${written.length} screenshot(s) to ${OUT_DIR}`);
for (const f of written) console.log(`  ${f}`);
