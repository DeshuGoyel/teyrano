import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/apiClient';
import type { AllInCostResponse } from '../types/apiResponses';
import { useBuyerAssumptions } from './BuyerAssumptionsContext';

/** Transparency Console — every rupee, every check, one screen.
 *
 * The cost matrix is computed by the server's jurisdiction pack (verified
 * reference rules, fail-closed). Milestones come only from the buyer's own
 * inputs plus those rules; sections without a live data source say so
 * instead of showing invented data. No phone-number lock on any action. */

const IN_STATE_OPTIONS: Array<[string, string]> = [
  ['', 'Choose state'],
  ['MH', 'Maharashtra'],
  ['DL', 'Delhi'],
  ['KA', 'Karnataka'],
  ['TG', 'Telangana'],
  ['TN', 'Tamil Nadu'],
  ['GJ', 'Gujarat'],
  ['UP', 'Uttar Pradesh'],
  ['WB', 'West Bengal'],
  ['RJ', 'Rajasthan'],
  ['HR', 'Haryana'],
];

type ConstructionStage = 'ready' | 'under_construction';
type LoadState = 'idle' | 'loading' | 'ready' | 'error';

function formatInr(amount: number | null | undefined, currency: string): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return '—';
  return `${currency} ${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function TransparencyConsole() {
  const { assumptions } = useBuyerAssumptions();
  const [priceInput, setPriceInput] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [stage, setStage] = useState<ConstructionStage>('ready');
  const [cost, setCost] = useState<AllInCostResponse | null>(null);
  const [state, setState] = useState<LoadState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const price = Number(priceInput);
  const hasPrice = priceInput.trim() !== '' && Number.isFinite(price) && price > 0;

  useEffect(() => {
    if (!hasPrice) return;
    let cancelled = false;
    setState('loading');
    setErrorMessage(null);
    api.getAllInCost(price, 'IN', undefined, stateCode || undefined, stage)
      .then((result) => { if (!cancelled) { setCost(result); setState('ready'); } })
      .catch(() => {
        if (cancelled) return;
        setCost(null);
        setState('error');
        setErrorMessage('The cost service did not respond. No sample figures are shown — check the price and try again.');
      });
    return () => { cancelled = true; };
  }, [hasPrice, price, stateCode, stage, reloadToken]);

  // Financing milestones come only from the buyer's own assumptions and the
  // matrix totals; nothing here is an invented developer schedule.
  const financing = useMemo(() => {
    if (!cost || !hasPrice) return null;
    const downPaymentPercent = Number(assumptions.downPaymentPercent);
    const interest = Number(assumptions.annualInterestPercent);
    const term = Number(assumptions.loanTermYears);
    if (!Number.isFinite(downPaymentPercent) || downPaymentPercent <= 0 || downPaymentPercent >= 100) return null;
    const upFront = Math.round(cost.total_cost * (downPaymentPercent / 100));
    const loan = cost.total_cost - upFront;
    if (!Number.isFinite(interest) || interest < 0 || !Number.isFinite(term) || term <= 0) return { upFront, loan, emi: null };
    const months = Math.round(term * 12);
    const r = interest / 100 / 12;
    const emi = r === 0 ? loan / months : loan * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1);
    return { upFront, loan, emi: Math.round(emi) };
  }, [cost, hasPrice, assumptions.downPaymentPercent, assumptions.annualInterestPercent, assumptions.loanTermYears]);

  const matrixRows: Array<{ label: string; amount: number | null | undefined; note?: string; strong?: boolean }> = cost ? [
    { label: 'Purchase price (as entered)', amount: cost.property_price },
    { label: 'Stamp duty', amount: cost.stamp_duty, note: 'Set by the state, not by us' },
    { label: 'Registration fee', amount: cost.registration_fee },
    ...(cost.gst ? [{ label: 'GST (under-construction only)', amount: cost.gst }] : []),
    { label: 'Legal & diligence (reference)', amount: cost.legal_fees },
    { label: 'Agent commission (reference)', amount: cost.agent_commission },
    { label: 'Other charges (reference)', amount: cost.other_charges },
    { label: 'All-in total', amount: cost.total_cost, strong: true },
  ] : [];

  const tds = cost?.tds ?? null;

  return <main className="tc-root" aria-labelledby="tc-heading">
    <p className="tc-eyebrow">Verified Property Ledger</p>
    <h1 id="tc-heading">Every rupee, every check, one screen</h1>
    <p className="tc-lede">Asking price, stamp duty, GST, registration and TDS computed from approved tax rules. Nothing hidden behind a phone number.</p>

    <section className="tc-panel tc-inputs" aria-labelledby="tc-inputs-heading">
      <h2 id="tc-inputs-heading">Purchase inputs</h2>
      <div className="tc-input-grid">
        <label htmlFor="tc-price">Agreed price (INR)</label>
        <input id="tc-price" inputMode="numeric" autoComplete="off" placeholder="Example: 8500000"
          value={priceInput} onChange={(event) => setPriceInput(event.target.value.replace(/[^0-9]/g, ''))} />
        <label htmlFor="tc-state">State</label>
        <select id="tc-state" value={stateCode} onChange={(event) => setStateCode(event.target.value)}>
          {IN_STATE_OPTIONS.map(([code, label]) => <option key={code || 'default'} value={code}>{label}</option>)}
        </select>
        <label htmlFor="tc-stage">Construction stage</label>
        <select id="tc-stage" value={stage} onChange={(event) => setStage(event.target.value as ConstructionStage)}>
          <option value="ready">Ready to move (OC received)</option>
          <option value="under_construction">Under construction</option>
        </select>
        <button className="tc-button" type="button" onClick={() => setReloadToken((token) => token + 1)} disabled={!hasPrice || state === 'loading'}>
          {state === 'loading' ? 'Computing…' : 'Show every rupee'}
        </button>
      </div>
      <p className="tc-note">Figures use the state pack you choose. If no verified rule exists for a jurisdiction, we say so — we never guess.</p>
    </section>

    {state === 'error' && <div className="tc-panel tc-error" role="alert">
      <h2>Cost service unavailable</h2>
      <p>{errorMessage}</p>
      <button className="tc-button" type="button" onClick={() => setReloadToken((token) => token + 1)}>Retry</button>
    </div>}

    {state === 'idle' && !hasPrice && <div className="tc-panel tc-empty">
      <h2>Nothing computed yet</h2>
      <p>Enter an agreed price above. No example numbers are pre-filled, so nothing here can be mistaken for a real quote.</p>
    </div>}

    {cost && state === 'ready' && <section className="tc-panel tc-matrix" aria-labelledby="tc-matrix-heading">
      <h2 id="tc-matrix-heading">All-In Cost Matrix</h2>
      <p className="tc-provenance">Computed from the {cost.state_code ? `${cost.state_code} ` : ''}jurisdiction pack · construction stage: {cost.construction_stage === 'under_construction' ? 'under construction' : 'ready'}</p>
      <table className="tc-table">
        <caption className="tc-visually-hidden">All-in acquisition cost breakdown, each line an estimate to verify before paying</caption>
        <thead><tr><th scope="col">Cost line</th><th scope="col" className="tc-num">Amount</th></tr></thead>
        <tbody>
          {matrixRows.map((row) => <tr key={row.label} className={row.strong ? 'tc-strong-row' : undefined}>
            <th scope="row">{row.label}{row.note && <span className="tc-row-note"> · {row.note}</span>}</th>
            <td className="tc-num">{formatInr(row.amount, cost.currency)}</td>
          </tr>)}
        </tbody>
      </table>
      {tds !== null && tds > 0 && <p className="tc-tds">TDS u/s 194-IA: {formatInr(tds, cost.currency)} is withheld from the consideration and credited to the seller — it is not added on top of the total.</p>}
      {cost.breakdown_notes.length > 0 && <ul className="tc-notes">{cost.breakdown_notes.map((note) => <li key={note}>{note}</li>)}</ul>}
      <p className="tc-caveat">Estimate — verify before paying. Rates change with each state budget; confirm with the local registrar.</p>

      {financing && <div className="tc-stepper" aria-labelledby="tc-stepper-heading">        <h3 id="tc-stepper-heading">Payment milestones (from your inputs)</h3>
        <ol className="tc-milestones">
          <li><span className="tc-step-label">1 · Booking & up-front</span><span className="tc-step-value">{formatInr(financing.upFront, cost.currency)}</span><span className="tc-step-note">{assumptions.downPaymentPercent}% of the all-in total, per your assumption</span></li>
          <li><span className="tc-step-label">2 · Home loan</span><span className="tc-step-value">{formatInr(financing.loan, cost.currency)}</span><span className="tc-step-note">Remainder financed, subject to lender approval</span></li>
          <li><span className="tc-step-label">3 · Monthly EMI</span><span className="tc-step-value">{financing.emi === null ? 'Enter interest and term in the cost calculator' : `${formatInr(financing.emi, cost.currency)} / month`}</span><span className="tc-step-note">{financing.emi === null ? 'Lender terms are your inputs, not ours' : `Over ${assumptions.loanTermYears} years at ${assumptions.annualInterestPercent}% (your assumption)`}</span></li>
        </ol>
        <p className="tc-caveat">Estimate — verify before paying. Lender terms, not this screen, decide the final EMI.</p>
      </div>}
      {!financing && <p className="tc-note">Payment milestones appear once you set your down-payment, interest and loan-term assumptions in the <a href="#/costs">Cost Calculator</a> — we don't invent a schedule for you.</p>}
    </section>}

    <section className="tc-panel tc-absent" aria-labelledby="tc-absent-heading">
      <h2 id="tc-absent-heading">Checks we don't have data for yet</h2>
      <ul>
        <li><strong>Registry price trend:</strong> designed to plot asking vs registry-verified prices over 1, 3 and 5 years — we don't have verified registry records for this market yet.</li>
        <li><strong>Locality radar:</strong> designed to show drive-times and infrastructure scores — we don't have verified locality data yet.</li>
      </ul>
      <p className="tc-caveat">These sections stay empty by design until a real, sourced record exists. Nothing on this screen is gated behind a phone number.</p>
    </section>

    <section className="tc-cta-row" aria-label="Next steps">
      <a className="tc-button tc-cta" href="/app.html">Open Deal Room</a>
      <a className="tc-button tc-ghost" href="/map.html">Market map</a>
    </section>
  </main>;
}
