import { describe, expect, it } from 'vitest';
import { calculateBuyerCostEstimate, formatEstimateAmount } from './costEstimator';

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
