import { describe, expect, it } from 'vitest';
import {
  compareRentAmount,
  compareRentalWithMonthlyBudget,
  estimateListingWithSharedAssumptions,
  normalizeRentUnit,
  type BuyerAssumptions,
} from './buyerAssumptions';
import type { PublicCatalogueCard } from './publicCatalogue';

const sale = (overrides: Partial<PublicCatalogueCard> = {}) => ({
  listing_type: 'sale',
  price: 120_000,
  currency: 'USD',
  ...overrides,
} as PublicCatalogueCard);
const assumptions: BuyerAssumptions = {
  currency: 'USD',
  oneOffCosts: '2000',
  downPaymentPercent: '20',
  annualInterestPercent: '0',
  loanTermYears: '10',
  otherMonthlyCosts: '100',
  monthlyBudget: '1000',
  rentComparisonPeriod: 'as-listed',
};

describe('shared buyer assumptions', () => {
  it('uses the same financing inputs on each sale listing while retaining that listing currency', () => {
    const first = estimateListingWithSharedAssumptions(sale(), assumptions);
    const second = estimateListingWithSharedAssumptions(sale({ price: 240_000 }), assumptions);
    expect(first.status).toBe('ready');
    expect(second.status).toBe('ready');
    if (first.status !== 'ready' || second.status !== 'ready') throw new Error('Expected estimates');
    expect(first.estimate).toMatchObject({ downPayment: 24_000, monthlyLoanPayment: 800, monthlyHousingOutflow: 900 });
    expect(second.estimate).toMatchObject({ downPayment: 48_000, monthlyLoanPayment: 1_600, monthlyHousingOutflow: 1_700 });
  });

  it('withholds estimates when listing and assumption currencies differ instead of converting', () => {
    expect(estimateListingWithSharedAssumptions(sale({ currency: 'AED' }), assumptions)).toEqual({
      status: 'currency-mismatch',
      assumptionsCurrency: 'USD',
      listingCurrency: 'AED',
    });
  });

  it('uses a budget only in the shared currency and marks incomplete inputs as incomplete', () => {
    const withoutBudget = estimateListingWithSharedAssumptions(sale(), { ...assumptions, monthlyBudget: '' });
    expect(withoutBudget.status).toBe('ready');
    if (withoutBudget.status === 'ready') expect(withoutBudget.estimate.budgetDifference).toBeNull();
    expect(estimateListingWithSharedAssumptions(sale(), { ...assumptions, loanTermYears: '0.25' })).toEqual({ status: 'incomplete' });
  });
});

describe('explicit rental comparison periods', () => {
  it.each([
    ['daily', 'day'],
    ['weekly', 'week'],
    ['monthly', 'month'],
    ['quarterly', 'quarter'],
    ['annually', 'year'],
  ])('recognizes %s as %s', (input, expected) => {
    expect(normalizeRentUnit(input)).toBe(expected);
  });

  it('does not normalize a rental with a missing or unrecognized period', () => {
    expect(compareRentAmount(100, null, 'month')).toBeNull();
    expect(compareRentAmount(100, 'fortnightly', 'year')).toBeNull();
  });

  it('keeps listed amounts unchanged until a target comparison period is chosen', () => {
    expect(compareRentAmount(2_000, 'weekly', 'as-listed')).toEqual({ amount: 2_000, period: 'as-listed', annualized: false });
  });

  it('uses the disclosed 52-weeks/12-months and 4-quarters-per-year arithmetic', () => {
    expect(compareRentAmount(500, 'weekly', 'month')).toEqual({ amount: 500 * 52 / 12, period: 'month', annualized: true });
    expect(compareRentAmount(3_000, 'quarterly', 'year')).toEqual({ amount: 12_000, period: 'year', annualized: true });
  });

  it('compares normalized monthly rent with the monthly budget only after explicit monthly selection and currency match', () => {
    const rental = sale({ listing_type: 'rent', rent_frequency: 'weekly', price: 500 });
    const monthly = { ...assumptions, monthlyBudget: '1500', rentComparisonPeriod: 'month' as const };
    expect(compareRentalWithMonthlyBudget(rental, monthly)).toEqual({ status: 'compared', difference: -666.67, currency: 'USD' });
    expect(compareRentalWithMonthlyBudget(rental, assumptions)).toEqual({ status: 'period-mismatch' });
    expect(compareRentalWithMonthlyBudget(rental, { ...monthly, currency: 'AED' })).toMatchObject({
      status: 'currency-mismatch', assumptionsCurrency: 'AED', listingCurrency: 'USD',
    });
  });
});
