import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/apiClient';
import type { AllInCostResponse } from '../types/apiResponses';
import type { PaymentPlanRecord, RegistryObservationRecord } from '../types/api';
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

function SavedPlanStepper() {
const [state, setState] = useState<LoadState>('loading');
const [plans, setPlans] = useState<PaymentPlanRecord[] | null>(null);
const [error, setError] = useState<string | null>(null);
const [reloadToken, setReloadToken] = useState(0);

useEffect(() => {
  let cancelled = false;
  setState('loading');
  setError(null);
  api.listPaymentPlans()
    .then((rows) => { if (!cancelled) { setPlans(rows); setState('ready'); } })
    .catch(() => { if (!cancelled) { setPlans(null); setState('error'); setError('Saved plans could not be loaded — no sample data is shown instead.'); } });
  return () => { cancelled = true; };
}, [reloadToken]);

if (state === 'loading') return <p className="tc-note" role="status">Loading your saved plans…</p>;
if (state === 'error') return <div role="alert" className="tc-note">{error} <button className="tc-button" type="button" onClick={() => setReloadToken((t) => t + 1)}>Retry</button></div>;
if (!plans || plans.length === 0) return <p className="tc-note">No saved payment plan yet — create one in the Deal Room and it will appear here with its milestones.</p>;

const toggle = async (plan: PaymentPlanRecord, milestoneId: string, paid: boolean, guard: number) => {
  const updated = await api.markPlanMilestonePaid(plan.id, milestoneId, paid, guard);
  setPlans((rows) => rows?.map((r) => (r.id === updated.id ? updated : r)) ?? rows);
};

return <ul className="tc-plan-list">
  {plans.map((plan) => {
    const paidCount = plan.milestones.filter((m) => m.paid).length;
    return <li key={plan.id} className="tc-plan">
      <p className="tc-plan-meta">Plan for listing {plan.listing_id.slice(0, 8)} · {plan.status} · {paidCount}/{plan.milestones.length} milestones done · record kept by you, not by us</p>
      <ol className="tc-milestones">
        {plan.milestones.map((m) => <li key={m.id} className={m.paid ? 'tc-step-paid' : undefined}>
          <span className="tc-step-label">{m.sequence} · {m.label}</span>
          <span className="tc-step-value">{m.percentage}% · {formatInr(Number(plan.total_price) * (Number(m.percentage) / 100), plan.currency)}</span>
          <span className="tc-step-note">
            {m.paid
              ? `Recorded paid${m.paid_at ? ` on ${new Date(m.paid_at).toLocaleDateString()}` : ''}`
              : `Due ${m.due_date ? new Date(m.due_date).toLocaleDateString() : '— no date set'}`}
            <button className="tc-button tc-ghost" type="button"
              onClick={() => { void toggle(plan, m.id, !m.paid, paidCount); }}>
              {m.paid ? 'Mark unpaid' : 'Mark paid'}
            </button>
          </span>
        </li>)}
      </ol>
      <p className="tc-caveat">A milestone here records what you plan — it is not a payment instruction and Teyrano never holds customer funds.</p>
    </li>;
  })}
</ul>;
}

function RegistrySparkline({ values, label }: { values: number[]; label: string }) {
  const W = 120;
  const H = 32;
  const pad = 3;
  if (values.length < 2) {
    return <svg className="tc-spark" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
      <circle cx={W / 2} cy={H / 2} r={3} className="tc-spark-dot" />
    </svg>;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = pad + (i * (W - pad * 2)) / (values.length - 1);
    const y = H - pad - ((v - min) / span) * (H - pad * 2);
    return { x, y };
  });
  const last = pts[pts.length - 1];
  if (!last) return null;
  return <svg className="tc-spark" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
    <polyline points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} fill="none" strokeWidth={2}
      className="tc-spark-line" strokeLinejoin="round" strokeLinecap="round" />
    <circle cx={last.x.toFixed(1)} cy={last.y.toFixed(1)} r={3} className="tc-spark-dot" />
  </svg>;
}

function RegistryTrend() {
const [state, setState] = useState<LoadState>('loading');
const [rows, setRows] = useState<RegistryObservationRecord[] | null>(null);
const [error, setError] = useState<string | null>(null);
const [reloadToken, setReloadToken] = useState(0);

useEffect(() => {
  let cancelled = false;
  setState('loading');
  setError(null);
  api.listRegistryObservations()
    .then((data) => { if (!cancelled) { setRows(data); setState('ready'); } })
    .catch(() => { if (!cancelled) { setRows(null); setState('error'); setError('Registry records could not be loaded — nothing estimated in their place.'); } });
  return () => { cancelled = true; };
}, [reloadToken]);

if (state === 'loading') return <p className="tc-note" role="status">Loading registry records…</p>;
if (state === 'error') return <div role="alert" className="tc-note">{error} <button className="tc-button" type="button" onClick={() => setReloadToken((t) => t + 1)}>Retry</button></div>;
if (!rows || rows.length === 0) return <p className="tc-note">No verified registry records for your workspace yet — when one is recorded with its source, it will plot here. We don't estimate registry prices.</p>;

const byCurrency = new Map<string, RegistryObservationRecord[]>();
for (const row of rows) {
  const list = byCurrency.get(row.currency) ?? [];
  list.push(row);
  byCurrency.set(row.currency, list);
}

return <div className="tc-registry">
  {[...byCurrency.entries()].map(([currency, obs]) => {
    const sorted = [...obs].sort((a, b) => a.observed_on.localeCompare(b.observed_on));
    const earliest = sorted.at(0);
    const latest = sorted.at(-1);
    if (!earliest || !latest) return null;
    const first = Number(earliest.observed_price);
    const last = Number(latest.observed_price);
    const change = first > 0 ? ((last - first) / first) * 100 : 0;
    return <div key={currency} className="tc-registry-series">
      <p className="tc-plan-meta">{sorted.length} record{sorted.length === 1 ? '' : 's'} · {currency} · first {new Date(earliest.observed_on).toLocaleDateString()} → latest {new Date(latest.observed_on).toLocaleDateString()} · change {change >= 0 ? '+' : ''}{change.toFixed(1)}% (recorded, not forecast)</p>
      <RegistrySparkline
        values={sorted.map((o) => Number(o.observed_price))}
        label={`${currency} registry prices your workspace recorded, ${earliest.observed_on} to ${latest.observed_on}: ${sorted.length} point${sorted.length === 1 ? '' : 's'}, change ${change >= 0 ? '+' : ''}${change.toFixed(1)}%. Recorded values only, not a forecast.`}
      />
      <ol className="tc-milestones">
        {sorted.map((o) => <li key={o.id}>
          <span className="tc-step-label">{new Date(o.observed_on).toLocaleDateString()}</span>
          <span className="tc-step-value">{formatInr(Number(o.observed_price), o.currency)}</span>
          <span className="tc-step-note">Source: {o.source}</span>
        </li>)}
      </ol>
    </div>;
  })}
  <p className="tc-caveat">These are prices your workspace recorded seeing at the named source — not a market forecast. One observation per registry visit; the trend is only as complete as your records.</p>
</div>;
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

  const tds = cost?.tds ?? null;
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

      {financing && <div className="tc-stepper" aria-labelledby="tc-stepper-heading">        <h3 id="tc-stepper-heading">Payment milestones (from your inputs)</h3>        <ol className="tc-milestones">
          <li><span className="tc-step-label">1 · Booking & up-front</span><span className="tc-step-value">{formatInr(financing.upFront, cost.currency)}</span><span className="tc-step-note">{assumptions.downPaymentPercent}% of the all-in total, per your assumption</span></li>
          <li><span className="tc-step-label">2 · Home loan</span><span className="tc-step-value">{formatInr(financing.loan, cost.currency)}</span><span className="tc-step-note">Remainder financed, subject to lender approval</span></li>
          <li><span className="tc-step-label">3 · Monthly EMI</span><span className="tc-step-value">{financing.emi === null ? 'Enter interest and term in the cost calculator' : `${formatInr(financing.emi, cost.currency)} / month`}</span><span className="tc-step-note">{financing.emi === null ? 'Lender terms are your inputs, not ours' : `Over ${assumptions.loanTermYears} years at ${assumptions.annualInterestPercent}% (your assumption)`}</span></li>
        </ol>
        <p className="tc-caveat">Estimate — verify before paying. Lender terms, not this screen, decide the final EMI.</p>
      </div>}
      {!financing && <p className="tc-note">Payment milestones appear once you set your down-payment, interest and loan-term assumptions in the <a href="#/costs">Cost Calculator</a> — we don't invent a schedule for you.</p>}
    </section>}

    <section className="tc-panel tc-plans" aria-labelledby="tc-plans-heading">
      <h2 id="tc-plans-heading">Your saved payment plans</h2>
      <SavedPlanStepper />
    </section>

    <section className="tc-panel tc-registry-panel" aria-labelledby="tc-registry-heading">
      <h2 id="tc-registry-heading">Registry price records</h2>
      <RegistryTrend />
    </section>

    <section className="tc-panel tc-absent" aria-labelledby="tc-absent-heading">
      <h2 id="tc-absent-heading">Checks we don't have data for yet</h2>
      <ul>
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
