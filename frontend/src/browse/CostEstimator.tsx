import { useState } from 'react';
import { calculateBuyerCostEstimate, formatEstimateAmount } from './costEstimator';

interface CostEstimatorProps {
  initialPrice?: string | null;
  initialCurrency?: string | null;
}

interface EstimatorFields {
  currency: string;
  purchasePrice: string;
  oneOffCosts: string;
  downPaymentPercent: string;
  annualInterestPercent: string;
  loanTermYears: string;
  otherMonthlyCosts: string;
  monthlyBudget: string;
}

const MAX_AMOUNT = 1_000_000_000_000;
const EMPTY_FIELDS: EstimatorFields = {
  currency: '',
  purchasePrice: '',
  oneOffCosts: '',
  downPaymentPercent: '',
  annualInterestPercent: '',
  loanTermYears: '',
  otherMonthlyCosts: '',
  monthlyBudget: '',
};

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
  const [fields, setFields] = useState<EstimatorFields>(() => ({
    ...EMPTY_FIELDS,
    purchasePrice: safeInitialPrice(initialPrice),
    currency: safeInitialCurrency(initialCurrency),
  }));
  const setField = <K extends keyof EstimatorFields>(key: K, value: EstimatorFields[K]) => {
    setFields((current) => ({ ...current, [key]: value }));
  };

  const currency = fields.currency.trim().toUpperCase();
  const purchasePrice = readNumber(fields.purchasePrice);
  const oneOffCosts = readOptionalCost(fields.oneOffCosts);
  const downPaymentPercent = readNumber(fields.downPaymentPercent);
  const annualInterestPercent = readNumber(fields.annualInterestPercent);
  const loanTermYears = readNumber(fields.loanTermYears);
  const otherMonthlyCosts = readOptionalCost(fields.otherMonthlyCosts);
  const monthlyBudget = fields.monthlyBudget.trim() === '' ? null : readNumber(fields.monthlyBudget);
  const hasValidBudget = fields.monthlyBudget.trim() === '' || monthlyBudget !== null;
  const canEstimate = /^[A-Z]{3}$/.test(currency)
    && purchasePrice !== null && purchasePrice > 0 && purchasePrice <= MAX_AMOUNT
    && oneOffCosts !== null && oneOffCosts <= MAX_AMOUNT
    && downPaymentPercent !== null && downPaymentPercent <= 100
    && annualInterestPercent !== null && annualInterestPercent <= 100
    && loanTermYears !== null && loanTermYears >= 0.5 && loanTermYears <= 100 && Number.isInteger(loanTermYears * 2)
    && otherMonthlyCosts !== null && otherMonthlyCosts <= MAX_AMOUNT
    && hasValidBudget;
  const estimate = canEstimate ? calculateBuyerCostEstimate({
    currency,
    purchasePrice,
    oneOffCosts,
    downPaymentPercent,
    annualInterestPercent,
    loanTermYears,
    otherMonthlyCosts,
    monthlyBudget,
  }) : null;

  const clearInputs = () => setFields(EMPTY_FIELDS);

  return (
    <main className="live-main w live-estimator">
      <section className="live-estimator-intro">
        <p className="live-eyebrow">Buyer-entered assumptions · one currency</p>
        <h1>Estimate purchase costs and monthly budget</h1>
        <p>Enter the price, any extra costs, and your financing assumptions. No country fees, tax rules, interest rates, exchange rates, or eligibility rules are supplied or inferred.</p>
      </section>

      <form className="live-estimator-form" onSubmit={(event) => event.preventDefault()}>
        <section className="live-estimator-section" aria-labelledby="estimator-purchase-heading">
          <h2 id="estimator-purchase-heading">1. Purchase details</h2>
          <div className="live-estimator-fields">
            <label htmlFor="estimator-currency">Currency code
              <input id="estimator-currency" type="text" value={fields.currency} maxLength={3} pattern="[A-Za-z]{3}" placeholder="e.g. USD" autoCapitalize="characters" autoComplete="off" required
                onChange={(event) => setField('currency', event.target.value.toUpperCase())} />
              <span>Three-letter code. No currency conversion is used.</span>
            </label>
            <label htmlFor="estimator-price">Purchase price
              <input id="estimator-price" type="number" min="0.01" max={MAX_AMOUNT} step="any" inputMode="decimal" value={fields.purchasePrice} required
                onChange={(event) => setField('purchasePrice', event.target.value)} />
              <span>Enter the price in the currency above.</span>
            </label>
            <label htmlFor="estimator-one-off">Other one-off costs
              <input id="estimator-one-off" type="number" min="0" max={MAX_AMOUNT} step="any" inputMode="decimal" value={fields.oneOffCosts}
                onChange={(event) => setField('oneOffCosts', event.target.value)} />
              <span>Enter your own combined amount; blank is treated as 0. No fees are prefilled.</span>
            </label>
          </div>
        </section>

        <section className="live-estimator-section" aria-labelledby="estimator-finance-heading">
          <h2 id="estimator-finance-heading">2. Financing assumptions</h2>
          <div className="live-estimator-fields">
            <label htmlFor="estimator-down-payment">Down payment (%)
              <input id="estimator-down-payment" type="number" min="0" max="100" step="any" inputMode="decimal" value={fields.downPaymentPercent} required
                onChange={(event) => setField('downPaymentPercent', event.target.value)} />
              <span>Your chosen share of the purchase price, from 0 to 100.</span>
            </label>
            <label htmlFor="estimator-interest">Annual interest rate (%)
              <input id="estimator-interest" type="number" min="0" max="100" step="any" inputMode="decimal" value={fields.annualInterestPercent} required
                onChange={(event) => setField('annualInterestPercent', event.target.value)} />
              <span>Enter a rate you want to test; none is assumed.</span>
            </label>
            <label htmlFor="estimator-term">Loan term (years)
              <input id="estimator-term" type="number" min="0.5" max="100" step="0.5" inputMode="decimal" value={fields.loanTermYears} required
                onChange={(event) => setField('loanTermYears', event.target.value)} />
              <span>Minimum 0.5 years; use half-year increments to set a whole number of monthly payments.</span>
            </label>
          </div>
        </section>

        <section className="live-estimator-section" aria-labelledby="estimator-monthly-heading">
          <h2 id="estimator-monthly-heading">3. Monthly costs and budget</h2>
          <div className="live-estimator-fields">
            <label htmlFor="estimator-monthly-costs">Other monthly housing costs
              <input id="estimator-monthly-costs" type="number" min="0" max={MAX_AMOUNT} step="any" inputMode="decimal" value={fields.otherMonthlyCosts}
                onChange={(event) => setField('otherMonthlyCosts', event.target.value)} />
              <span>Enter any amount you want to include; blank is treated as 0.</span>
            </label>
            <label htmlFor="estimator-budget">Your monthly housing budget
              <input id="estimator-budget" type="number" min="0" max={MAX_AMOUNT} step="any" inputMode="decimal" value={fields.monthlyBudget}
                onChange={(event) => setField('monthlyBudget', event.target.value)} />
              <span>Optional. Leave blank to skip the comparison.</span>
            </label>
          </div>
        </section>

        <button className="live-secondary live-estimator-clear" type="button" onClick={clearInputs}>Clear inputs</button>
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
        <p className="live-estimator-disclaimer">This is a mathematical estimate, not a quote, lending decision, legal or tax advice, or a statement that you qualify to buy. Your entered cost, financing, and budget assumptions stay in this page session; they are not sent to a service or saved. When opened from a listing, only its public price and currency are prefilled in the app URL.</p>
      </section>
    </main>
  );
}
