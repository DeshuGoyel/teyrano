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

/** Format a value with its own currency code; this function never converts currencies. */
export function formatEstimateAmount(value: number, currency: string): string {
  const code = currency.trim().toUpperCase();
  const amount = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value);
  return `${code} ${amount}`;
}
