import { useEffect, useRef, useState } from 'react';
import { calculateBuyerCostEstimate, formatEstimateAmount } from './costEstimator';
import { useBuyerAssumptions } from './BuyerAssumptionsContext';
import type { RentComparisonPeriod } from './buyerAssumptions';
interface CostEstimatorProps {
  initialPrice?: string | null;
  initialCurrency?: string | null;
}
const MAX_AMOUNT = 1_000_000_000_000;
function safeInitialPrice(value?: string | null): string {
  if (!value || !/^\d+(?:\.\d+)?$/.test(value)) return '';
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 && amount <= MAX_AMOUNT ? String(amount) : '';
}
function safeInitialCurrency(value?: string | null): string {
  return value && /^[A-Za-z]{3}$/.test(value) ? value.toUpperCase() : '';
}
function readNumber(value: string): number | null {
  if (value.trim() === '') return null;
  const result = Number(value);
  return Number.isFinite(result) && result >= 0 ? result : null;
}
function readOptionalCost(value: string): number | null {
  return value.trim() === '' ? 0 : readNumber(value);
}
export function CostEstimator({ initialPrice, initialCurrency }: CostEstimatorProps) {
  const { assumptions, setAssumption, resetAssumptions } = useBuyerAssumptions();
  const [purchasePrice, setPurchasePrice] = useState(() => safeInitialPrice(initialPrice));
  const initializedCurrency = useRef(false);
  useEffect(() => {
    if (initializedCurrency.current) return;
    initializedCurrency.current = true;
    const listingCurrency = safeInitialCurrency(initialCurrency);
    if (listingCurrency && !assumptions.currency.trim()) setAssumption('currency', listingCurrency);
  }, [assumptions.currency, initialCurrency, setAssumption]);

  const currency = assumptions.currency.trim().toUpperCase();
  const prefilledCurrency = safeInitialCurrency(initialCurrency);
  const currencyMismatch = !!prefilledCurrency && !!currency && currency !== prefilledCurrency;
  const price = readNumber(purchasePrice);
  const oneOffCosts = readOptionalCost(assumptions.oneOffCosts);
  const downPaymentPercent = readNumber(assumptions.downPaymentPercent);
  const annualInterestPercent = readNumber(assumptions.annualInterestPercent);
  const loanTermYears = readNumber(assumptions.loanTermYears);
  const otherMonthlyCosts = readOptionalCost(assumptions.otherMonthlyCosts);
  const monthlyBudget = assumptions.monthlyBudget.trim() === '' ? null : readNumber(assumptions.monthlyBudget);
  const hasValidBudget = assumptions.monthlyBudget.trim() === '' || monthlyBudget !== null;
  const canEstimate = /^[A-Z]{3}$/.test(currency)
    && price !== null && price > 0 && price <= MAX_AMOUNT
    && oneOffCosts !== null && oneOffCosts <= MAX_AMOUNT
    && downPaymentPercent !== null && downPaymentPercent <= 100
    && annualInterestPercent !== null && annualInterestPercent <= 100
    && loanTermYears !== null && loanTermYears >= 0.5 && loanTermYears <= 100 && Number.isInteger(loanTermYears * 2)
    && otherMonthlyCosts !== null && otherMonthlyCosts <= MAX_AMOUNT
    && hasValidBudget && !currencyMismatch;
  const estimate = canEstimate ? calculateBuyerCostEstimate({
    currency,
    purchasePrice: price,
    oneOffCosts,
    downPaymentPercent,
    annualInterestPercent,
    loanTermYears,
    otherMonthlyCosts,
    monthlyBudget,
  }) : null;
  const clearInputs = () => {
    setPurchasePrice('');
    resetAssumptions();
  };
  const setSharedField = (key: 'currency' | 'oneOffCosts' | 'downPaymentPercent' | 'annualInterestPercent' | 'loanTermYears' | 'otherMonthlyCosts' | 'monthlyBudget', value: string) => {
    setAssumption(key, value);
  };
  return (
    <main className="live-main w live-estimator">
      <section className="live-estimator-intro">
        <p className="live-eyebrow">Buyer-entered assumptions · one currency</p>
        <h1>Estimate purchase costs and monthly budget</h1>
        <p>Enter the price, any extra costs, and your financing assumptions. No country fees, tax rules, interest rates, exchange rates, or eligibility rules are supplied or inferred.</p>
        <p className="live-shared-note" role="note">Financing, cost, budget, currency, and rent-period assumptions are shared with comparisons for this app session only. They are not saved or sent to a service.</p>
      </section>
      <form className="live-estimator-form" onSubmit={(event) => event.preventDefault()}>
        <section className="live-estimator-section" aria-labelledby="estimator-purchase-heading">
          <h2 id="estimator-purchase-heading">1. Purchase details</h2>
          <div className="live-estimator-fields">
            <label htmlFor="estimator-currency">Shared currency code
              <input id="estimator-currency" type="text" value={assumptions.currency} maxLength={3} pattern="[A-Za-z]{3}" placeholder="e.g. USD" autoCapitalize="characters" autoComplete="off" required
                onChange={(event) => setSharedField('currency', event.target.value.toUpperCase())} />
              <span>Three-letter code used for entered costs and budget. It does not convert any amount.</span>
            </label>
            <label htmlFor="estimator-price">Purchase price
              <input id="estimator-price" type="number" min="0.01" max={MAX_AMOUNT} step="any" inputMode="decimal" value={purchasePrice} required
                onChange={(event) => setPurchasePrice(event.target.value)} />
              <span>Enter the price in the shared currency above.</span>
            </label>
            <label htmlFor="estimator-one-off">Other one-off costs
              <input id="estimator-one-off" type="number" min="0" max={MAX_AMOUNT} step="any" inputMode="decimal" value={assumptions.oneOffCosts}
                onChange={(event) => setSharedField('oneOffCosts', event.target.value)} />
              <span>Enter your own combined amount; blank is treated as 0. No fees are prefilled.</span>
            </label>
          </div>
          {currencyMismatch && <p className="live-estimator-warning" role="alert">The prefilled price is from a listing in {prefilledCurrency}, but your shared assumptions use {currency}. No estimate is shown until the currencies match. No conversion is applied.</p>}
        </section>
        <section className="live-estimator-section" aria-labelledby="estimator-finance-heading">
          <h2 id="estimator-finance-heading">2. Financing assumptions</h2>
          <div className="live-estimator-fields">
            <label htmlFor="estimator-down-payment">Down payment (%)
              <input id="estimator-down-payment" type="number" min="0" max="100" step="any" inputMode="decimal" value={assumptions.downPaymentPercent} required
                onChange={(event) => setSharedField('downPaymentPercent', event.target.value)} />
              <span>Your chosen share of the purchase price, from 0 to 100.</span>
            </label>
            <label htmlFor="estimator-interest">Annual interest rate (%)
              <input id="estimator-interest" type="number" min="0" max="100" step="any" inputMode="decimal" value={assumptions.annualInterestPercent} required
                onChange={(event) => setSharedField('annualInterestPercent', event.target.value)} />
              <span>Enter a rate you want to test; none is assumed.</span>
            </label>
            <label htmlFor="estimator-term">Loan term (years)
              <input id="estimator-term" type="number" min="0.5" max="100" step="0.5" inputMode="decimal" value={assumptions.loanTermYears} required
                onChange={(event) => setSharedField('loanTermYears', event.target.value)} />
              <span>Minimum 0.5 years; use half-year increments to set a whole number of monthly payments.</span>
            </label>
          </div>
        </section>
        <section className="live-estimator-section" aria-labelledby="estimator-monthly-heading">
          <h2 id="estimator-monthly-heading">3. Monthly costs and budget</h2>
          <div className="live-estimator-fields">
            <label htmlFor="estimator-monthly-costs">Other monthly housing costs
              <input id="estimator-monthly-costs" type="number" min="0" max={MAX_AMOUNT} step="any" inputMode="decimal" value={assumptions.otherMonthlyCosts}
                onChange={(event) => setSharedField('otherMonthlyCosts', event.target.value)} />
              <span>Enter an amount in the shared currency; blank is treated as 0.</span>
            </label>
            <label htmlFor="estimator-budget">Your monthly housing budget
              <input id="estimator-budget" type="number" min="0" max={MAX_AMOUNT} step="any" inputMode="decimal" value={assumptions.monthlyBudget}
                onChange={(event) => setSharedField('monthlyBudget', event.target.value)} />
              <span>Optional. Compared only with estimates in the same currency.</span>
            </label>
          </div>
        </section>
        <section className="live-estimator-section" aria-labelledby="estimator-rent-heading">
          <h2 id="estimator-rent-heading">4. Rental comparison period</h2>
          <div className="live-estimator-fields">
            <label htmlFor="estimator-rent-period">Compare rent as
              <select id="estimator-rent-period" value={assumptions.rentComparisonPeriod}
                onChange={(event) => setAssumption('rentComparisonPeriod', event.target.value as RentComparisonPeriod)}>
                <option value="as-listed">As listed</option>
                <option value="month">Monthly equivalent</option>
                <option value="year">Yearly equivalent</option>
              </select>
              <span>Unknown or missing rent periods stay unnormalized. Monthly/yearly equivalents use day ×365, week ×52, month ×12, quarter ×4, year ×1; this does not infer occupancy or lease terms.</span>
            </label>
          </div>
        </section>
        <button className="live-secondary live-estimator-clear" type="button" onClick={clearInputs}>Clear price and shared assumptions</button>
      </form>
      <section className="live-estimator-results" aria-labelledby="estimator-results-heading" aria-live="polite">
        <h2 id="estimator-results-heading">Your estimate</h2>
        {!estimate ? (
          <p className="live-estimator-prompt" role="status">Enter a currency, purchase price, down payment, interest rate, and loan term to see the estimate. Optional blank cost fields count as 0.</p>
        ) : (
          <>
            <p className="live-estimator-result-note">Estimate only · {estimate.currency} · all amounts stay in this currency and are not converted.</p>
            <dl className="live-estimator-summary">
              <div><dt>Down payment</dt><dd>{formatEstimateAmount(estimate.downPayment, estimate.currency)}</dd></div>
              <div><dt>Estimated loan principal</dt><dd>{formatEstimateAmount(estimate.loanPrincipal, estimate.currency)}</dd></div>
              <div><dt>Other one-off costs entered</dt><dd>{formatEstimateAmount(estimate.oneOffCosts, estimate.currency)}</dd></div>
              <div><dt>Estimated cash needed upfront</dt><dd>{formatEstimateAmount(estimate.downPayment + estimate.oneOffCosts, estimate.currency)}</dd></div>
              <div><dt>Estimated monthly loan payment</dt><dd>{formatEstimateAmount(estimate.monthlyLoanPayment, estimate.currency)}</dd></div>
              <div><dt>Other monthly costs entered</dt><dd>{formatEstimateAmount(estimate.otherMonthlyCosts, estimate.currency)}</dd></div>
              <div className="live-estimator-total"><dt>Estimated monthly housing outflow</dt><dd>{formatEstimateAmount(estimate.monthlyHousingOutflow, estimate.currency)}</dd></div>
              <div><dt>Estimated loan interest over term</dt><dd>{formatEstimateAmount(estimate.totalLoanInterest, estimate.currency)}</dd></div>
              <div className="live-estimator-total"><dt>Estimated purchase outlay including loan interest</dt><dd>{formatEstimateAmount(estimate.estimatedPurchaseOutlay, estimate.currency)}</dd></div>
            </dl>
            {estimate.budgetDifference === null ? (
              <p className="live-estimator-budget">Add a monthly budget to compare; this estimate does not make an affordability decision.</p>
            ) : (
              <p className="live-estimator-budget" data-testid="monthly-budget-result">
                {estimate.budgetDifference >= 0 ? 'Within' : 'Above'} your entered monthly budget by {formatEstimateAmount(Math.abs(estimate.budgetDifference), estimate.currency)}.
              </p>
            )}
            <details className="live-estimator-formulas">
              <summary>Show formulas and what is not included</summary>
              <ul>
                <li>Down payment = purchase price × down-payment percentage ÷ 100.</li>
                <li>Loan principal = purchase price − down payment.</li>
                <li>Monthly loan payment uses fixed monthly amortization: P × r ÷ (1 − (1 + r)<sup>−n</sup>); for a 0% rate it is P ÷ n. P is the loan principal, r is the annual rate ÷ 12, and n is the number of monthly payments.</li>
                <li>Cash needed upfront = down payment + the one-off costs you entered.</li>
                <li>Monthly housing outflow = estimated loan payment + the other monthly costs you entered.</li>
                <li>Purchase outlay = purchase price + entered one-off costs + estimated loan interest. It excludes other monthly costs.</li>
                <li>Blank optional cost fields count as 0. No taxes, legal or lender fees, insurance, FX, or market rules are added unless you include an amount yourself.</li>
              </ul>
            </details>
          </>
        )}
        <p className="live-estimator-disclaimer">This is a mathematical estimate, not a quote, lending decision, legal or tax advice, or a statement that you qualify to buy. Your entered cost, financing, and budget assumptions stay in this page session; shared settings are not sent to a service or saved. When opened from a listing, only its public price and currency are prefilled in the app URL.</p>
      </section>
    </main>
  );
}
