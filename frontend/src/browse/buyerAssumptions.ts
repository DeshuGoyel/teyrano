import { calculateBuyerCostEstimate, type BuyerCostEstimate } from './costEstimator';
import { getCataloguePricePresentation } from './listingPrice';
import type { PublicCatalogueCard } from './publicCatalogue';

export type RentComparisonPeriod = 'as-listed' | 'month' | 'year';

export interface BuyerAssumptions {
  currency: string;
  oneOffCosts: string;
  downPaymentPercent: string;
  annualInterestPercent: string;
  loanTermYears: string;
  otherMonthlyCosts: string;
  monthlyBudget: string;
  rentComparisonPeriod: RentComparisonPeriod;
}

export const DEFAULT_BUYER_ASSUMPTIONS: BuyerAssumptions = {
  currency: '',
  oneOffCosts: '',
  downPaymentPercent: '',
  annualInterestPercent: '',
  loanTermYears: '',
  otherMonthlyCosts: '',
  monthlyBudget: '',
  rentComparisonPeriod: 'as-listed',
};

const MAX_AMOUNT = 1_000_000_000_000;

function parseNonNegative(value: string, blankAsZero = false): number | null {
  if (value.trim() === '') return blankAsZero ? 0 : null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= MAX_AMOUNT ? parsed : null;
}

export type SharedEstimateResult =
  | { status: 'not-sale' }
  | { status: 'currency-missing' }
  | { status: 'currency-mismatch'; assumptionsCurrency: string; listingCurrency: string }
  | { status: 'incomplete' }
  | { status: 'ready'; estimate: BuyerCostEstimate };

/** Apply the exact shared financing and entered-cost assumptions only when the currencies agree. */
export function estimateListingWithSharedAssumptions(
  listing: PublicCatalogueCard,
  assumptions: BuyerAssumptions,
): SharedEstimateResult {
  if (getCataloguePricePresentation(listing).kind !== 'sale') return { status: 'not-sale' };
  const assumptionsCurrency = assumptions.currency.trim().toUpperCase();
  const listingCurrency = listing.currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(assumptionsCurrency)) return { status: 'currency-missing' };
  if (assumptionsCurrency !== listingCurrency) {
    return { status: 'currency-mismatch', assumptionsCurrency, listingCurrency };
  }

  const oneOffCosts = parseNonNegative(assumptions.oneOffCosts, true);
  const downPaymentPercent = parseNonNegative(assumptions.downPaymentPercent);
  const annualInterestPercent = parseNonNegative(assumptions.annualInterestPercent);
  const loanTermYears = parseNonNegative(assumptions.loanTermYears);
  const otherMonthlyCosts = parseNonNegative(assumptions.otherMonthlyCosts, true);
  const monthlyBudget = parseNonNegative(assumptions.monthlyBudget);
  if (oneOffCosts === null || downPaymentPercent === null || annualInterestPercent === null
    || loanTermYears === null || otherMonthlyCosts === null
    || (assumptions.monthlyBudget.trim() !== '' && monthlyBudget === null)) {
    return { status: 'incomplete' };
  }
  const estimate = calculateBuyerCostEstimate({
    currency: listingCurrency,
    purchasePrice: listing.price,
    oneOffCosts,
    downPaymentPercent,
    annualInterestPercent,
    loanTermYears,
    otherMonthlyCosts,
    monthlyBudget,
  });
  return estimate ? { status: 'ready', estimate } : { status: 'incomplete' };
}

export type KnownRentUnit = 'day' | 'week' | 'month' | 'quarter' | 'year';
const RENT_UNIT_ALIASES: Record<string, KnownRentUnit> = {
  day: 'day', daily: 'day',
  week: 'week', weekly: 'week',
  month: 'month', monthly: 'month',
  quarter: 'quarter', quarterly: 'quarter',
  year: 'year', yearly: 'year', annual: 'year', annually: 'year',
};
const UNITS_PER_YEAR: Record<KnownRentUnit, number> = {
  day: 365,
  week: 52,
  month: 12,
  quarter: 4,
  year: 1,
};

export function normalizeRentUnit(value: string | null | undefined): KnownRentUnit | null {
  if (!value) return null;
  return RENT_UNIT_ALIASES[value.trim().toLowerCase()] ?? null;
}

export interface RentComparisonAmount {
  amount: number;
  period: 'as-listed' | 'month' | 'year';
  annualized: boolean;
}

/** Normalize only known periods and only after the buyer chooses a target period. */
export function compareRentAmount(
  amount: number,
  frequency: string | null | undefined,
  target: RentComparisonPeriod,
): RentComparisonAmount | null {
  if (!Number.isFinite(amount) || amount < 0) return null;
  if (target === 'as-listed') return { amount, period: 'as-listed', annualized: false };
  const unit = normalizeRentUnit(frequency);
  if (!unit) return null;
  const perYear = amount * UNITS_PER_YEAR[unit];
  return {
    amount: target === 'month' ? perYear / 12 : perYear,
    period: target,
    annualized: true,
  };
}

export type RentalBudgetComparison =
  | { status: 'not-rental' }
  | { status: 'period-mismatch' }
  | { status: 'currency-missing' }
  | { status: 'currency-mismatch'; assumptionsCurrency: string; listingCurrency: string }
  | { status: 'budget-missing' }
  | { status: 'incomplete' }
  | { status: 'frequency-unknown' }
  | { status: 'compared'; difference: number; currency: string };

/** Compare rent with a monthly budget only when the buyer explicitly chose monthly rent. */
export function compareRentalWithMonthlyBudget(
  listing: PublicCatalogueCard,
  assumptions: BuyerAssumptions,
): RentalBudgetComparison {
  if (getCataloguePricePresentation(listing).kind !== 'rental') return { status: 'not-rental' };
  if (assumptions.rentComparisonPeriod !== 'month') return { status: 'period-mismatch' };
  const assumptionsCurrency = assumptions.currency.trim().toUpperCase();
  const listingCurrency = listing.currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(assumptionsCurrency)) return { status: 'currency-missing' };
  if (assumptionsCurrency !== listingCurrency) {
    return { status: 'currency-mismatch', assumptionsCurrency, listingCurrency };
  }
  if (assumptions.monthlyBudget.trim() === '') return { status: 'budget-missing' };
  const monthlyBudget = parseNonNegative(assumptions.monthlyBudget);
  if (monthlyBudget === null) return { status: 'incomplete' };
  const monthlyRent = compareRentAmount(listing.price, listing.rent_frequency, 'month');
  if (!monthlyRent) return { status: 'frequency-unknown' };
  return {
    status: 'compared',
    difference: Math.round((monthlyBudget - monthlyRent.amount + Number.EPSILON) * 100) / 100,
    currency: listingCurrency,
  };
}

export function rentPeriodLabel(period: RentComparisonPeriod): string {
  if (period === 'month') return 'month';
  if (period === 'year') return 'year';
  return 'listed period';
}
