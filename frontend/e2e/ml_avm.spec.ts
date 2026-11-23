import { expect, Page, Route, test } from '@playwright/test';
import type { AVMValuationResponse, AVMAnomalyDetectionResponse } from '../src/types/api';

/**
 * Machine Learning AVM Inference & 7-Check Sourced Trust Bar E2E Journey
 *
 * Verifies:
 * 1. 7-Check Sourced Trust Bar & AVM Validated badge rendered on property cards in Discovery.
 * 2. Passport modal opens with "Price vs Registry AVM" tab.
 * 3. Quantile Hedonic Valuation (median q50, 90% confidence interval q05-q95) rendered.
 * 4. Isolation Forest Anomaly Detection status badge and metrics rendered.
 * 5. Interactive price stress-test updates anomaly evaluation.
 * 6. Statutory honesty and platform independence disclaimer clearly visible.
 */

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const LISTING = {
  id: 'list-00000000-0000-0000-0000-000000000001',
  property_id: 'prop-00000000-0000-0000-0000-000000000001',
  asking_price: 650000,
  currency: 'USD',
  price_per_sqft: 684,
  listing_health_score: 92,
  featured: false,
  view_count: 85,
  inquiry_count: 7,
  status: 'active',
  property: {
    id: 'prop-00000000-0000-0000-0000-000000000001',
    title: 'Downtown Dubai High-Floor Suite',
    city: 'Dubai',
    country_code: 'AE',
    property_type: 'apartment',
    bedrooms: 2,
    bathrooms: 2,
    carpet_area_sqft: 950,
    society_name: 'Downtown Burj Crown',
    is_verified: true,
    verification_level: 'level3_audited',
    trust_score: 98,
  },
};

const mockValuation: AVMValuationResponse = {
  median_valuation_usd: 642000,
  lower_bound_usd: 585000,
  upper_bound_usd: 710000,
  confidence_interval_pct: 90,
  price_per_sqft_usd: 675.79,
  is_anomaly: false,
  anomaly_score: 0.038,
  registry_price_deviation_pct: 1.25,
  anomaly_status: 'normal',
  model_version: 'pure_python_hedonic_q50_v1',
  statutory_disclaimer:
    'Teyrano Automated Valuation Models (AVM) compute indicative price intervals from historical public land registry and recorded transaction filings.',
};

const mockAnomalyNormal: AVMAnomalyDetectionResponse = {
  is_anomaly: false,
  anomaly_score: 0.038,
  registry_price_deviation_pct: 1.25,
  anomaly_status: 'normal',
  median_benchmark_usd: 642000,
  statutory_disclaimer:
    'Teyrano Automated Valuation Models (AVM) compute indicative price intervals from historical public land registry and recorded transaction filings.',
};

const mockAnomalyHigh: AVMAnomalyDetectionResponse = {
  is_anomaly: true,
  anomaly_score: 0.725,
  registry_price_deviation_pct: 47.98,
  anomaly_status: 'over_priced_risk',
  median_benchmark_usd: 642000,
  statutory_disclaimer:
    'Teyrano Automated Valuation Models (AVM) compute indicative price intervals from historical public land registry and recorded transaction filings.',
};

async function stubAvmApi(page: Page) {
  const json = (route: Route, body: unknown, status = 200) =>
    route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

  await page.route('**/api/v1/auth/login', (r) =>
    json(r, { access_token: 'e2e-token', token_type: 'bearer' }));
  await page.route('**/api/v1/auth/me', (r) => json(r, USER));
  await page.route('**/api/v1/workspaces', (r) => json(r, [WS]));

  await page.route('**/api/v1/listings/**', (r) =>
    json(r, { results: [LISTING], total: 1, page: 1, page_size: 20, has_more: false }));

  await page.route('**/api/v1/saved-homes/**', (r) => json(r, []));
  await page.route('**/api/v1/collections/**', (r) => json(r, []));

  await page.route(`**/api/v1/properties/${LISTING.property_id}`, (r) =>
    json(r, {
      ...LISTING.property,
      media: [],
      documents: [],
      verifications: [
        {
          id: 'v-1',
          field_verified: 'title_deed',
          evidence_level: 'level3_audited',
          source_name: 'Dubai Land Department Blockchain Registry',
          verified_at: '2026-11-20T10:00:00Z',
        },
      ],
    }));

  await page.route('**/api/v1/ml/avm/predict', (r) => json(r, mockValuation));

  await page.route('**/api/v1/ml/avm/detect-anomaly', (route) => {
    const body = JSON.parse(route.request().postData() || '{}');
    if (body.asking_price_usd > 900000) {
      return json(route, mockAnomalyHigh);
    }
    return json(route, mockAnomalyNormal);
  });
}

test.describe('Real-Time ML AVM & 7-Check Sourced Trust Bar', () => {
  test('displays trust bar on card, opens AVM tab, stress tests price, and verifies disclaimers', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await stubAvmApi(page);

    // 1. Sign in to console
    await page.goto('/app.html');
    await page.getByLabel('Email').fill('buyer@teyrano.example');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: 'Sign in' }).click();

    // 2. Arrive at Property Discovery and check 7-Check Sourced Trust Bar
    await expect(page.getByRole('heading', { name: 'Property Catalogue & Passport' })).toBeVisible();
    await expect(page.getByText('Downtown Dubai High-Floor Suite')).toBeVisible();
    await expect(page.getByText('7-Check Dossier:')).toBeVisible();
    await expect(page.getByText('100% Sourced')).toBeVisible();
    await expect(page.getByText('AVM Validated')).toBeVisible();

    // 3. Open Passport modal
    const passportBtn = page.getByRole('button', { name: 'Passport' }).first();
    await passportBtn.click();
    await expect(page.getByRole('heading', { name: 'Property Passport & Inspection' })).toBeVisible();

    // 4. Click Price vs Registry AVM tab
    const avmTabBtn = page.getByRole('button', { name: 'Price vs Registry AVM' });
    await expect(avmTabBtn).toBeVisible();
    await avmTabBtn.click();

    // 5. Verify AVM Hedonic Engine cards & Anomaly Detection
    await expect(page.getByText('Median Registry Valuation (q50)')).toBeVisible();
    await expect(page.getByText('90% Confidence Interval')).toBeVisible();
    await expect(page.getByText('Registry Price Benchmark: Within Expected Distribution')).toBeVisible();
    await expect(page.getByText('Deviation vs Median:')).toBeVisible();
    await expect(page.getByText('+1.3%')).toBeVisible();

    // 6. Test Interactive Price Stress-Test
    const priceInput = page.getByPlaceholder('Enter proposed price');
    await expect(priceInput).toBeVisible();
    await priceInput.fill('950000');
    await page.getByRole('button', { name: 'Re-test Price' }).click();

    // Verify Anomaly Risk detection updates
    await expect(page.getByText('Registry Price Benchmark: Elevated Asking Premium Detected')).toBeVisible();
    await expect(page.getByText('+48.0%')).toBeVisible();

    // 7. Verify Statutory Honesty and Independence Disclaimer
    await expect(page.getByText('Statutory Valuation & Independence Disclaimer')).toBeVisible();
    await expect(page.getByText(/Teyrano is a technology platform, NOT a broker, chartered surveyor, or licensed appraiser/)).toBeVisible();

    // Ensure no uncaught page errors
    expect(errors).toHaveLength(0);
  });
});
