import { describe, expect, it } from 'vitest';
import { getCataloguePricePresentation } from './listingPrice';
import { formatCatalogueAmount } from './publicCatalogue';

const rental = (overrides: Partial<Parameters<typeof getCataloguePricePresentation>[0]> = {}) =>
  getCataloguePricePresentation({ listing_type: 'rent', price: 13_000, currency: 'INR', ...overrides });

describe('buyer catalogue price presentation', () => {
  it('does not show a zero estimate when jurisdiction rules are unavailable', () => {
    const price = getCataloguePricePresentation({ listing_type: 'sale', price: 1000000, currency: 'AED',
      all_in: { list_price: 1000000, total: null, currency: 'AED', listing_currency: 'AED',
        currency_mismatch: false, tds_withheld: null, state_code: null, construction_stage: null,
        lines: [], provenance: ['Rules unavailable'] } });
    expect(price.kind).toBe('sale');
    expect(price.showAllInEstimate).toBe(false);
    expect(formatCatalogueAmount(null, 'AED')).toBe('Estimate unavailable');
  });
  it('keeps the existing estimate behavior for a sale listing', () => {
    expect(getCataloguePricePresentation({ listing_type: 'sale', price: 2_400_000, currency: 'AED' })).toEqual({
      kind: 'sale',
      label: 'List price',
      amount: 'AED 2,400,000',
      showAllInEstimate: true,
    });
  });

  it('labels only an explicit monthly rent frequency as monthly', () => {
    expect(rental({ rent_frequency: 'monthly' })).toEqual({
      kind: 'rental',
      label: 'Rent',
      amount: '₹13,000/month',
      showAllInEstimate: false,
    });
  });

  it('shows the listed amount without inventing a period when frequency is missing', () => {
    expect(rental()).toEqual({
      kind: 'rental',
      label: 'Rent · period not stated',
      amount: '₹13,000',
      showAllInEstimate: false,
    });
  });

  it('treats an unrecognized frequency as not stated, not as a guessed cadence', () => {
    expect(rental({ rent_frequency: 'monthly-ish' })).toEqual({
      kind: 'rental',
      label: 'Rent · period not stated',
      amount: '₹13,000',
      showAllInEstimate: false,
    });
  });

  it('preserves non-integer rent amounts and only appends an explicitly supported unit', () => {
    expect(getCataloguePricePresentation({
      listing_type: 'rent', rent_frequency: 'weekly', price: 13_000.5, currency: 'INR',
    }).amount).toBe('₹13,000.5/week');
  });

  it('does not apply a sale estimate when listing type is absent or unknown', () => {
    expect(getCataloguePricePresentation({ listing_type: null, price: 13_000, currency: 'INR' }).showAllInEstimate).toBe(false);
    const unknown = getCataloguePricePresentation({ listing_type: 'unknown', price: 13_000, currency: 'INR' });
    expect(unknown.showAllInEstimate).toBe(false);
    expect(unknown.label).toBe('Price as listed');
  });
});
