import { describe, expect, it } from 'vitest';
import { calculateBuyerCostEstimate, calculateRentVsBuyComparison, formatEstimateAmount } from './costEstimator';

const base = {
  currency: 'USD',
  purchasePrice: 100_000,
  oneOffCosts: 5_000,
  downPaymentPercent: 20,
  annualInterestPercent: 0,
  loanTermYears: 10,
  otherMonthlyCosts: 100,
};

describe('buyer-entered global cost estimate', () => {
  it('calculates upfront cash, a zero-interest payment, total cost, and the entered budget gap', () => {
    const estimate = calculateBuyerCostEstimate({ ...base, monthlyBudget: 800 });
    expect(estimate).not.toBeNull();
    expect(estimate).toMatchObject({
      currency: 'USD',
      downPayment: 20_000,
      loanPrincipal: 80_000,
      monthlyLoanPayment: 666.67,
      monthlyHousingOutflow: 766.67,
      totalLoanInterest: 0,
      estimatedPurchaseOutlay: 105_000,
      monthlyBudget: 800,
      budgetDifference: 33.33,
      paymentCount: 120,
    });
  });

  it('uses the fixed-rate monthly amortization formula for a non-zero rate', () => {
    const estimate = calculateBuyerCostEstimate({
      ...base,
      purchasePrice: 500_000,
      oneOffCosts: 10_000,
      downPaymentPercent: 20,
      annualInterestPercent: 6,
      loanTermYears: 30,
      otherMonthlyCosts: 0,
    });
    expect(estimate).not.toBeNull();
    expect(estimate!.monthlyLoanPayment).toBeCloseTo(2_398.20, 2);
    expect(estimate!.totalLoanInterest).toBeGreaterThan(0);
    expect(estimate!.estimatedPurchaseOutlay).toBe(510_000 + estimate!.totalLoanInterest);
  });

  it('accepts the 0.5-year minimum and uses exactly six monthly payments', () => {
    const estimate = calculateBuyerCostEstimate({ ...base, loanTermYears: 0.5 });
    expect(estimate).not.toBeNull();
    expect(estimate).toMatchObject({ paymentCount: 6, monthlyLoanPayment: 13_333.33 });
  });

  it('keeps all outputs in the supplied currency and does not require a budget', () => {
    const estimate = calculateBuyerCostEstimate({ ...base, currency: 'cad', monthlyBudget: null });
    expect(estimate?.currency).toBe('CAD');
    expect(estimate?.budgetDifference).toBeNull();
    expect(formatEstimateAmount(100_000, 'CAD')).toBe('CAD 100,000');
  });

  it('compares entered rent with modeled non-recoverable buying costs over the chosen period', () => {
    const comparison = calculateRentVsBuyComparison({
      ...base,
      monthlyRent: 900,
      renterMonthlyCosts: 50,
      comparisonYears: 10,
    });
    expect(comparison).toEqual({
      currency: 'USD',
      comparisonYears: 10,
      comparisonMonths: 120,
      estimatedRentCost: 114_000,
      estimatedBuyingCost: 17_000,
      loanInterestPaid: 0,
      rentCostDifference: 97_000,
    });
  });

  it('counts only interest paid during the comparison period, not principal or home value', () => {
    const comparison = calculateRentVsBuyComparison({
      ...base,
      annualInterestPercent: 6,
      loanTermYears: 30,
      monthlyRent: 1_500,
      renterMonthlyCosts: 0,
      comparisonYears: 5,
    });
    const fullTerm = calculateBuyerCostEstimate({ ...base, annualInterestPercent: 6, loanTermYears: 30 });
    expect(comparison).not.toBeNull();
    expect(comparison!.loanInterestPaid).toBeGreaterThan(0);
    expect(comparison!.loanInterestPaid).toBeLessThan(fullTerm!.totalLoanInterest);
    expect(comparison!.estimatedBuyingCost).toBe(5_000 + 100 * 60 + comparison!.loanInterestPaid);
    expect(comparison!.rentCostDifference).toBe(comparison!.estimatedRentCost - comparison!.estimatedBuyingCost);
  });

  it.each([
    { ...base, monthlyRent: -1, renterMonthlyCosts: 0, comparisonYears: 5 },
    { ...base, monthlyRent: 100, renterMonthlyCosts: 1e13, comparisonYears: 5 },
    { ...base, monthlyRent: 100, renterMonthlyCosts: 0, comparisonYears: 0.25 },
    { ...base, monthlyRent: 100, renterMonthlyCosts: 0, comparisonYears: 1.25 },
  ])('returns no rent-vs-buy result for invalid buyer assumptions', (input) => {
    expect(calculateRentVsBuyComparison(input)).toBeNull();
  });

  it('stops loan interest after the entered loan term even for a longer comparison', () => {
    const input = { ...base, annualInterestPercent: 6, loanTermYears: 1, monthlyRent: 1000, renterMonthlyCosts: 0 };
    const firstYear = calculateRentVsBuyComparison({ ...input, comparisonYears: 1 })!;
    const afterLoan = calculateRentVsBuyComparison({ ...input, comparisonYears: 2 })!;
    expect(afterLoan.loanInterestPaid).toBe(firstYear.loanInterestPaid);
    expect(afterLoan.estimatedBuyingCost - firstYear.estimatedBuyingCost).toBe(1200);
    expect(afterLoan.estimatedRentCost).toBe(24000);
  });

  it('reconciles full-term interest at the maximum supported rate and term', () => {
    const input = { ...base, annualInterestPercent: 100, loanTermYears: 100 };
    const comparison = calculateRentVsBuyComparison({ ...input, monthlyRent: 1000,
      renterMonthlyCosts: 0, comparisonYears: 100 })!;
    expect(comparison.loanInterestPaid).toBe(calculateBuyerCostEstimate(input)!.totalLoanInterest);
  });

  it.each([1e-20, 1e-12, 1e-8, Number.MIN_VALUE])('keeps tiny-rate comparison interest nonnegative and finite: %s', (annualInterestPercent) => {
    const result = calculateRentVsBuyComparison({ ...base, annualInterestPercent,
      monthlyRent: 1000, renterMonthlyCosts: 0, comparisonYears: 5 })!;
    expect(result.loanInterestPaid).toBe(0);
    expect(result.estimatedBuyingCost).toBe(11000);
  });

  it('does not count an all-cash purchase as interest or a recoverable cost', () => {
    const result = calculateRentVsBuyComparison({ ...base, downPaymentPercent: 100,
      annualInterestPercent: 12, monthlyRent: 1000, renterMonthlyCosts: 0, comparisonYears: 1 });
    expect(result).toMatchObject({ loanInterestPaid: 0, estimatedBuyingCost: 6200,
      estimatedRentCost: 12000, rentCostDifference: 5800 });
  });

  it.each([
    { monthlyRent: Number.NaN }, { monthlyRent: Infinity }, { renterMonthlyCosts: -1 },
    { renterMonthlyCosts: Number.NaN }, { comparisonYears: 100.5 }, { comparisonYears: Infinity },
  ])('rejects non-finite or out-of-range rent inputs: %o', (patch) => {
    expect(calculateRentVsBuyComparison({ ...base, monthlyRent: 1000, renterMonthlyCosts: 0,
      comparisonYears: 5, ...patch })).toBeNull();
  });

  it.each([1e-20, 1e-12, 1e-8, Number.MIN_VALUE])('keeps a negligible positive rate finite: %s', (annualInterestPercent) => {
    const estimate = calculateBuyerCostEstimate({ ...base, annualInterestPercent });
    const zeroRate = calculateBuyerCostEstimate(base);
    expect(estimate).not.toBeNull();
    expect(estimate!.monthlyLoanPayment).toBe(zeroRate!.monthlyLoanPayment);
    for (const value of Object.values(estimate!)) {
      if (typeof value === 'number') expect(Number.isFinite(value)).toBe(true);
    }
  });

  it.each([
    { ...base, currency: 'US' },
    { ...base, purchasePrice: 0 },
    { ...base, oneOffCosts: -1 },
    { ...base, downPaymentPercent: 100.01 },
    { ...base, annualInterestPercent: -0.1 },
    { ...base, loanTermYears: 0 },
    { ...base, loanTermYears: 0.49 },
    { ...base, loanTermYears: 0.25 },
    { ...base, loanTermYears: 1.25 },
    { ...base, loanTermYears: 1.1 },
    { ...base, monthlyBudget: -1 },
  ])('returns no estimate for invalid assumptions: $currency / $purchasePrice', (input) => {
    expect(calculateBuyerCostEstimate(input)).toBeNull();
  });
});
