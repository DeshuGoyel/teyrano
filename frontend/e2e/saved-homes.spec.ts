import { expect, Page, Route, test } from '@playwright/test';

/**
 * Slice S07: Saved Homes / Buyer Wishlist E2E Journey
 *
 * Verifies the end-to-end buyer saved homes flow in the signed-in console:
 * 1. Sign-in gate resolves identity and boots console at Property Discovery view.
 * 2. Save property to wishlist: click bookmark button, optimistic / live state updates to saved.
 * 3. Private buyer notes: open note modal, save private note, verify note displays on card.
 * 4. Filter by wishlist: toggle "Saved (1)" filter to isolate saved properties.
 * 5. Unsave property: click bookmark toggle, verify removal and empty state when filter active.
 * 6. Zero pageerror, strict accessible roles and aria labels.
 */

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const LISTING = {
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
    title: 'Marina apartment with a balcony',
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

interface SavedState {
  id: string;
  listing_id: string;
  property_id: string;
  title: string;
  city: string;
  country_code: string;
  asking_price: number;
  currency: string;
  property_type: string;
  bedrooms: number;
  bathrooms: number;
  carpet_area_sqft: number;
  status: string;
  notes: string | null;
  checks_passed: number;
  checks_filed: number;
  checks_total: number;
  created_at: string;
}

async function stubSavedHomesApi(page: Page) {
  const json = (route: Route, body: unknown, status = 200) =>
    route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

  let savedItems: SavedState[] = [];

  await page.route('**/api/v1/auth/login', (r) =>
    json(r, { access_token: 'e2e-saved-homes-token', token_type: 'bearer' }));
  await page.route('**/api/v1/auth/me', (r) => json(r, USER));
  await page.route('**/api/v1/workspaces', (r) => json(r, [WS]));

  await page.route('**/api/v1/listings/**', (r) =>
    json(r, { results: [LISTING], total: 1, page: 1, page_size: 20, has_more: false }));

  // Saved homes routes
  await page.route('**/api/v1/saved-homes', (route) => {
    if (route.request().method() === 'GET') {
      return json(route, savedItems);
    }
    return route.continue();
  });

  await page.route(`**/api/v1/saved-homes/${LISTING.id}`, (route) => {
    if (route.request().method() === 'POST') {
      const body = JSON.parse(route.request().postData() || '{}');
      const item: SavedState = {
        id: 'saved-00000000-0000-0000-0000-000000000001',
        listing_id: LISTING.id,
        property_id: LISTING.property_id,
        title: LISTING.property.title,
        city: LISTING.property.city,
        country_code: LISTING.property.country_code,
        asking_price: LISTING.asking_price,
        currency: LISTING.currency,
        property_type: LISTING.property.property_type,
        bedrooms: LISTING.property.bedrooms,
        bathrooms: LISTING.property.bathrooms,
        carpet_area_sqft: LISTING.property.carpet_area_sqft,
        status: LISTING.status,
        notes: body.notes ?? null,
        checks_passed: 3,
        checks_filed: 3,
        checks_total: 7,
        created_at: new Date().toISOString(),
      };
      savedItems.push(item);
      return json(route, item, 201);
    }
    if (route.request().method() === 'DELETE') {
      savedItems = savedItems.filter((i) => i.listing_id !== LISTING.id);
      return route.fulfill({ status: 204 });
    }
    return route.continue();
  });

  await page.route(`**/api/v1/saved-homes/${LISTING.id}/notes`, (route) => {
    if (route.request().method() === 'PATCH') {
      const body = JSON.parse(route.request().postData() || '{}');
      const existing = savedItems.find((i) => i.listing_id === LISTING.id);
      if (existing) {
        existing.notes = body.notes ?? null;
        return json(route, existing);
      }
      return route.fulfill({ status: 404 });
    }
    return route.continue();
  });

  await page.route(`**/api/v1/saved-homes/${LISTING.id}/status`, (route) => {
    const existing = savedItems.find((i) => i.listing_id === LISTING.id);
    return json(route, {
      listing_id: LISTING.id,
      is_saved: !!existing,
      saved_at: existing ? existing.created_at : null,
      notes: existing ? existing.notes : null,
    });
  });

  return {
    getSavedCount: () => savedItems.length,
    getLastNote: () => (savedItems[0] ? savedItems[0].notes : null),
  };
}

test.describe('Slice S07: Saved Homes / Buyer Wishlist', () => {
  test('save listing, add private buyer note, filter saved, and unsave', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    const ledger = await stubSavedHomesApi(page);

    // 1. Sign in to console
    await page.goto('/app.html');
    await page.getByLabel('Email').fill('buyer@teyrano.example');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: 'Sign in' }).click();

    // 2. Arrive at Property Discovery
    await expect(page.getByRole('heading', { name: 'Property Catalogue & Passport' })).toBeVisible();
    await expect(page.getByText('Marina apartment with a balcony')).toBeVisible();

    // 3. Initial state: bookmark button is unpressed
    const bookmarkBtn = page.getByRole('button', { name: /Save Marina apartment with a balcony to wishlist/ });
    await expect(bookmarkBtn).toBeVisible();
    await expect(bookmarkBtn).toHaveAttribute('aria-pressed', 'false');

    // 4. Click bookmark button to save
    await bookmarkBtn.click();
    expect(ledger.getSavedCount()).toBe(1);

    // Button updates to pressed state
    const savedBtn = page.getByRole('button', { name: /Remove Marina apartment with a balcony from saved homes/ });
    await expect(savedBtn).toBeVisible();
    await expect(savedBtn).toHaveAttribute('aria-pressed', 'true');

    // 5. Add a private note
    const addNoteBtn = page.getByRole('button', { name: /Add note for Marina apartment with a balcony/ });
    await expect(addNoteBtn).toBeVisible();
    await addNoteBtn.click();

    // Note modal opens
    await expect(page.getByRole('heading', { name: 'Private Wishlist Note' })).toBeVisible();
    const noteInput = page.getByPlaceholder('Write your private notes here...');
    await noteInput.fill('Shortlisted for Dubai Marina visit next month');
    await page.getByRole('button', { name: 'Save Note' }).click();

    // Note modal closes and note is displayed on card
    await expect(page.getByRole('heading', { name: 'Private Wishlist Note' })).not.toBeVisible();
    await expect(page.getByText('Shortlisted for Dubai Marina visit next month')).toBeVisible();
    expect(ledger.getLastNote()).toBe('Shortlisted for Dubai Marina visit next month');

    // 6. Wishlist filter toggle
    const filterBtn = page.getByRole('button', { name: /Saved \(1\)/ });
    await expect(filterBtn).toBeVisible();
    await filterBtn.click();
    await expect(filterBtn).toHaveAttribute('aria-pressed', 'true');

    // Listing card remains visible in wishlist view
    await expect(page.getByText('Marina apartment with a balcony')).toBeVisible();

    // 7. Unsave property
    await savedBtn.click();
    expect(ledger.getSavedCount()).toBe(0);

    // Empty state displays in wishlist view
    await expect(page.getByText('No saved homes yet')).toBeVisible();

    expect(errors).toEqual([]);
  });
});
