export interface BuyerCostEstimateInput {
  currency: string;
  purchasePrice: number;
  oneOffCosts: number;
  downPaymentPercent: number;
  annualInterestPercent: number;
  loanTermYears: number;
  otherMonthlyCosts: number;
  monthlyBudget?: number | null;
}

export interface BuyerCostEstimate {
  currency: string;
  purchasePrice: number;
  oneOffCosts: number;
  downPayment: number;
  loanPrincipal: number;
  monthlyLoanPayment: number;
  otherMonthlyCosts: number;
  monthlyHousingOutflow: number;
  totalLoanInterest: number;
  estimatedPurchaseOutlay: number;
  monthlyBudget: number | null;
  budgetDifference: number | null;
  paymentCount: number;
}

export interface RentVsBuyInput extends BuyerCostEstimateInput {
  monthlyRent: number;
  renterMonthlyCosts: number;
  comparisonYears: number;
}

export interface RentVsBuyComparison {
  currency: string;
  comparisonYears: number;
  comparisonMonths: number;
  estimatedRentCost: number;
  estimatedBuyingCost: number;
  loanInterestPaid: number;
  /** Positive means estimated rent costs exceed modeled non-recoverable ownership costs. */
  rentCostDifference: number;
}

const MAX_AMOUNT = 1_000_000_000_000;
const MAX_PERCENT = 100;
const MAX_TERM_YEARS = 100;

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Calculate an estimate only from the assumptions supplied by the buyer.
 * There are no country packs, FX rates, tax rules, or eligibility rules here.
 * Invalid or incomplete values return null rather than being silently guessed.
 */
export function calculateBuyerCostEstimate(input: BuyerCostEstimateInput): BuyerCostEstimate | null {
  const currency = input.currency.trim().toUpperCase();
  const amounts = [input.purchasePrice, input.oneOffCosts, input.otherMonthlyCosts];
  if (!/^[A-Z]{3}$/.test(currency)
    || amounts.some((value) => !Number.isFinite(value) || value < 0 || value > MAX_AMOUNT)
    || input.purchasePrice <= 0
    || !Number.isFinite(input.downPaymentPercent)
    || input.downPaymentPercent < 0
    || input.downPaymentPercent > MAX_PERCENT
    || !Number.isFinite(input.annualInterestPercent)
    || input.annualInterestPercent < 0
    || input.annualInterestPercent > MAX_PERCENT
    || !Number.isFinite(input.loanTermYears)
    || input.loanTermYears < 0.5
    || !Number.isInteger(input.loanTermYears * 2)
    || input.loanTermYears > MAX_TERM_YEARS
    || (input.monthlyBudget != null
      && (!Number.isFinite(input.monthlyBudget) || input.monthlyBudget < 0 || input.monthlyBudget > MAX_AMOUNT))) {
    return null;
  }

  const paymentCount = input.loanTermYears * 12;
  if (!Number.isInteger(paymentCount) || paymentCount < 1) return null;

  const downPayment = roundMoney(input.purchasePrice * input.downPaymentPercent / 100);
  const loanPrincipal = roundMoney(input.purchasePrice - downPayment);
  const monthlyRate = input.annualInterestPercent / 100 / 12;
  const rawMonthlyLoanPayment = loanPrincipal === 0
    ? 0
    : monthlyRate === 0
      ? loanPrincipal / paymentCount
      // log1p/expm1 preserve precision when a positive rate is too small for 1 + r.
      : loanPrincipal * monthlyRate / -Math.expm1(-paymentCount * Math.log1p(monthlyRate));
  const monthlyLoanPayment = roundMoney(rawMonthlyLoanPayment);
  const rawInterest = loanPrincipal === 0 || monthlyRate === 0
    ? 0
    : rawMonthlyLoanPayment * paymentCount - loanPrincipal;
  const totalLoanInterest = roundMoney(Math.max(0, rawInterest));
  const monthlyHousingOutflow = roundMoney(monthlyLoanPayment + input.otherMonthlyCosts);
  const monthlyBudget = input.monthlyBudget ?? null;

  return {
    currency,
    purchasePrice: roundMoney(input.purchasePrice),
    oneOffCosts: roundMoney(input.oneOffCosts),
    downPayment,
    loanPrincipal,
    monthlyLoanPayment,
    otherMonthlyCosts: roundMoney(input.otherMonthlyCosts),
    monthlyHousingOutflow,
    totalLoanInterest,
    estimatedPurchaseOutlay: roundMoney(input.purchasePrice + input.oneOffCosts + totalLoanInterest),
    monthlyBudget,
    budgetDifference: monthlyBudget === null ? null : roundMoney(monthlyBudget - monthlyHousingOutflow),
    paymentCount,
  };
}

/**
 * Compare only buyer-entered rent and ownership costs over a chosen holding period.
 * Buying cost excludes down payment/principal because they build equity; property
 * value, resale proceeds, rent growth, FX, taxes, and inferred fees are not modeled.
 */
export function calculateRentVsBuyComparison(input: RentVsBuyInput): RentVsBuyComparison | null {
  const { monthlyRent, renterMonthlyCosts, comparisonYears, ...purchaseInput } = input;
  const estimate = calculateBuyerCostEstimate(purchaseInput);
  if (!estimate
    || !Number.isFinite(monthlyRent) || monthlyRent < 0 || monthlyRent > MAX_AMOUNT
    || !Number.isFinite(renterMonthlyCosts) || renterMonthlyCosts < 0 || renterMonthlyCosts > MAX_AMOUNT
    || !Number.isFinite(comparisonYears) || comparisonYears < 0.5 || comparisonYears > MAX_TERM_YEARS
    || !Number.isInteger(comparisonYears * 2)) {
    return null;
  }

  const comparisonMonths = comparisonYears * 12;
  const monthlyRate = purchaseInput.annualInterestPercent / 100 / 12;
  const principal = estimate.loanPrincipal;
  const paymentCount = estimate.paymentCount;
  const monthlyPayment = principal === 0
    ? 0
    : monthlyRate === 0
      ? principal / paymentCount
      : principal * monthlyRate / -Math.expm1(-paymentCount * Math.log1p(monthlyRate));
  const loanMonths = Math.min(comparisonMonths, paymentCount);
  let loanInterestPaid = 0;
  if (principal > 0 && monthlyRate > 0) {
    // Discounted remaining-balance formula avoids both exponential overflow and
    // repeated payment-minus-interest cancellation for long/high-rate loans.
    const logRate = Math.log1p(monthlyRate);
    const remainingPrincipal = loanMonths === paymentCount ? 0
      : principal * -Math.expm1(-(paymentCount - loanMonths) * logRate)
        / -Math.expm1(-paymentCount * logRate);
    const principalRepaid = Math.max(0, principal - remainingPrincipal);
    loanInterestPaid = Math.max(0, monthlyPayment * loanMonths - principalRepaid);
  }

  const estimatedRentCost = (monthlyRent + renterMonthlyCosts) * comparisonMonths;
  const estimatedBuyingCost = estimate.oneOffCosts
    + loanInterestPaid
    + estimate.otherMonthlyCosts * comparisonMonths;
  if (![estimatedRentCost, estimatedBuyingCost, loanInterestPaid].every(Number.isFinite)) return null;
  return {
    currency: estimate.currency,
    comparisonYears,
    comparisonMonths,
    estimatedRentCost: roundMoney(estimatedRentCost),
    estimatedBuyingCost: roundMoney(estimatedBuyingCost),
    loanInterestPaid: roundMoney(loanInterestPaid),
    rentCostDifference: roundMoney(estimatedRentCost - estimatedBuyingCost),
  };
}

/** Format a value with its own currency code; this function never converts currencies. */
export function formatEstimateAmount(value: number, currency: string): string {
  const code = currency.trim().toUpperCase();
  const amount = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value);
  return `${code} ${amount}`;
}
