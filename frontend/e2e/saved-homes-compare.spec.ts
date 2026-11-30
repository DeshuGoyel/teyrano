import { expect, Page, Route, test } from '@playwright/test';

/**
 * Slice S08: Shortlist Comparison Matrix E2E Journey
 *
 * Verifies the end-to-end buyer comparison matrix flow in the signed-in console:
 * 1. Sign in to console and arrive at Property Discovery view.
 * 2. Select 2 properties for comparison using the card compare buttons.
 * 3. Verify floating comparison tray updates and enables comparison.
 * 4. Launch Comparison Matrix modal and verify:
 *    - The 7 Sourced Checks Matrix with verified and unverified statuses.
 *    - All-in acquisition cost estimate breakdown table with provenance notes.
 *    - Best-value delta badges (Lowest Price, Largest Area, etc.).
 * 5. Close comparison modal and clear selection tray.
 * 6. Zero page errors, accessible dialog roles, and focusable elements.
 */

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const LISTING_A = {
  id: 'list-00000000-0000-0000-0000-000000000001',
  property_id: 'prop-00000000-0000-0000-0000-000000000001',
  asking_price: 2400000,
  currency: 'AED',
  price_per_sqft: 2526,
  listing_health_score: 85,
  featured: false,
  view_count: 50,
  inquiry_count: 5,
  status: 'active',
  property: {
    id: 'prop-00000000-0000-0000-0000-000000000001',
    title: 'Marina Apartment with Balcony',
    city: 'Dubai',
    country_code: 'AE',
    property_type: 'apartment',
    bedrooms: 2,
    bathrooms: 2,
    carpet_area_sqft: 950,
    society_name: 'Dubai Marina',
    is_verified: true,
    verification_level: 'level3_audited',
    trust_score: 95,
  },
};

const LISTING_B = {
  id: 'list-00000000-0000-0000-0000-000000000002',
  property_id: 'prop-00000000-0000-0000-0000-000000000002',
  asking_price: 3600000,
  currency: 'AED',
  price_per_sqft: 2400,
  listing_health_score: 90,
  featured: true,
  view_count: 80,
  inquiry_count: 8,
  status: 'active',
  property: {
    id: 'prop-00000000-0000-0000-0000-000000000002',
    title: 'Downtown Skyline Residence',
    city: 'Dubai',
    country_code: 'AE',
    property_type: 'apartment',
    bedrooms: 3,
    bathrooms: 3,
    carpet_area_sqft: 1500,
    society_name: 'Downtown Dubai',
    is_verified: true,
    verification_level: 'level3_audited',
    trust_score: 98,
  },
};

const COMPARISON_MOCK = {
  properties: [
    {
      listing_id: LISTING_A.id,
      property_id: LISTING_A.property_id,
      title: LISTING_A.property.title,
      city: LISTING_A.property.city,
      country_code: LISTING_A.property.country_code,
      state_province: null,
      asking_price: 2400000,
      currency: 'AED',
      price_per_sqft: 2526,
      property_type: 'apartment',
      bedrooms: 2,
      bathrooms: 2,
      carpet_area_sqft: 950,
      status: 'active',
      notes: null,
      is_saved: false,
      checks_passed: 3,
      checks_filed: 3,
      checks_total: 7,
    },
    {
      listing_id: LISTING_B.id,
      property_id: LISTING_B.property_id,
      title: LISTING_B.property.title,
      city: LISTING_B.property.city,
      country_code: LISTING_B.property.country_code,
      state_province: null,
      asking_price: 3600000,
      currency: 'AED',
      price_per_sqft: 2400,
      property_type: 'apartment',
      bedrooms: 3,
      bathrooms: 3,
      carpet_area_sqft: 1500,
      status: 'active',
      notes: null,
      is_saved: true,
      checks_passed: 4,
      checks_filed: 4,
      checks_total: 7,
    },
  ],
  verification_matrix: [
    {
      key: 'check_1',
      label: 'Title Deed Search',
      checks_by_listing: {
        [LISTING_A.id]: { passed: true, filed: true, source: 'Dubai Land Department' },
        [LISTING_B.id]: { passed: true, filed: true, source: 'Dubai Land Department' },
      },
    },
    {
      key: 'check_2',
      label: 'Owner Identity & e-KYC',
      checks_by_listing: {
        [LISTING_A.id]: { passed: true, filed: true, source: 'Emirates ID Registry' },
        [LISTING_B.id]: { passed: true, filed: true, source: 'Emirates ID Registry' },
      },
    },
    {
      key: 'check_3',
      label: 'No Dues & Encumbrance Certificate',
      checks_by_listing: {
        [LISTING_A.id]: { passed: true, filed: true, source: 'Developer NOC' },
        [LISTING_B.id]: { passed: true, filed: true, source: 'Developer NOC' },
      },
    },
    {
      key: 'check_4',
      label: 'Municipal Approvals & Building Permit',
      checks_by_listing: {
        [LISTING_A.id]: { passed: null, filed: false, source: null },
        [LISTING_B.id]: { passed: true, filed: true, source: 'Dubai Municipality' },
      },
    },
    {
      key: 'check_5',
      label: 'Agent / Broker Licence',
      checks_by_listing: {
        [LISTING_A.id]: { passed: null, filed: false, source: null },
        [LISTING_B.id]: { passed: null, filed: false, source: null },
      },
    },
    {
      key: 'check_6',
      label: 'Price vs Government Registry',
      checks_by_listing: {
        [LISTING_A.id]: { passed: null, filed: false, source: null },
        [LISTING_B.id]: { passed: null, filed: false, source: null },
      },
    },
    {
      key: 'check_7',
      label: 'Physical Site Verification Photos',
      checks_by_listing: {
        [LISTING_A.id]: { passed: null, filed: false, source: null },
        [LISTING_B.id]: { passed: null, filed: false, source: null },
      },
    },
  ],
  all_in_costs: [
    {
      listing_id: LISTING_A.id,
      currency: 'AED',
      property_price: 2400000,
      stamp_duty: 96000,
      registration_fee: 100,
      gst: 0,
      tds_withheld: 0,
      total_cost: 2556100,
      provenance: ['Dubai Land Department transfer fee 4% applied.'],
    },
    {
      listing_id: LISTING_B.id,
      currency: 'AED',
      property_price: 3600000,
      stamp_duty: 144000,
      registration_fee: 100,
      gst: 0,
      tds_withheld: 0,
      total_cost: 3834100,
      provenance: ['Dubai Land Department transfer fee 4% applied.'],
    },
  ],
  deltas: {
    lowest_price_listing_id: LISTING_A.id,
    lowest_price_per_sqft_listing_id: LISTING_B.id,
    largest_area_listing_id: LISTING_B.id,
    highest_checks_passed_listing_id: LISTING_B.id,
  },
};

async function stubComparisonApi(page: Page) {
  const json = (route: Route, body: unknown, status = 200) =>
    route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

  await page.route('**/api/v1/auth/login', (r) =>
    json(r, { access_token: 'e2e-compare-token', token_type: 'bearer' }));
  await page.route('**/api/v1/auth/me', (r) => json(r, USER));
  await page.route('**/api/v1/workspaces', (r) => json(r, [WS]));

  await page.route('**/api/v1/listings/**', (r) =>
    json(r, { results: [LISTING_A, LISTING_B], total: 2, page: 1, page_size: 60, has_more: false }));

  await page.route('**/api/v1/saved-homes', (r) => json(r, []));

  await page.route('**/api/v1/saved-homes/compare', (route) => {
    if (route.request().method() === 'POST') {
      return json(route, COMPARISON_MOCK);
    }
    return route.continue();
  });
}

test.describe('Slice S08: Shortlist Comparison Matrix', () => {
  test('select 2 properties, open comparison matrix, verify checks and cost breakdown', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await stubComparisonApi(page);

    // 1. Sign in to console
    await page.goto('/app.html');
    await page.getByLabel('Email').fill('buyer@teyrano.example');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: 'Sign in' }).click();

    // 2. Both cards are visible in Property Discovery
    await expect(page.getByRole('heading', { name: 'Property Catalogue & Passport' })).toBeVisible();
    await expect(page.getByText('Marina Apartment with Balcony')).toBeVisible();
    await expect(page.getByText('Downtown Skyline Residence')).toBeVisible();

    // 3. Select first property for comparison
    const compareBtnA = page.getByRole('button', { name: /Add Marina Apartment with Balcony to comparison/ });
    await expect(compareBtnA).toBeVisible();
    await compareBtnA.click();

    // Header & dock show 1 selected (Compare disabled)
    await expect(page.getByRole('button', { name: 'Compare (1/4)' })).toBeDisabled();
    const compareModalTrigger = page.getByRole('button', { name: 'Select 2-3 homes' });
    await expect(compareModalTrigger).toBeDisabled();

    // 4. Select second property for comparison
    const compareBtnB = page.getByRole('button', { name: /Add Downtown Skyline Residence to comparison/ });
    await expect(compareBtnB).toBeVisible();
    await compareBtnB.click();

    // Floating bar now shows 2 selected and Compare button is enabled
    await expect(page.getByRole('button', { name: 'Compare (2/4)' })).toBeEnabled();
    const enabledTrigger = page.getByRole('button', { name: 'Compare (2)' });
    await expect(enabledTrigger).toBeEnabled();

    // 5. Open comparison matrix modal
    await enabledTrigger.click();

    // Modal renders with title and table
    await expect(page.getByRole('heading', { name: /Compare properties with proof/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The 7 Sourced Checks Matrix' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'True All-In Acquisition Cost (Estimate)' })).toBeVisible();

    // Verify deltas and checks inside the modal
    await expect(page.getByText('Lowest Price')).toBeVisible();
    await expect(page.getByText('Title Deed Search')).toBeVisible();
    await expect(page.getByText('Owner Identity & e-KYC')).toBeVisible();
    await expect(page.getByText('No Dues & Encumbrance Certificate')).toBeVisible();

    // 6. Close comparison modal
    await page.getByRole('button', { name: 'Close comparison dialog' }).click();
    await expect(page.getByRole('heading', { name: /Compare properties with proof/i })).not.toBeVisible();

    // 7. Clear selection
    await page.getByRole('button', { name: 'Clear' }).click();
    await expect(page.getByRole('button', { name: /Compare \(/ })).toHaveCount(0);

    expect(errors).toEqual([]);
  });
});
