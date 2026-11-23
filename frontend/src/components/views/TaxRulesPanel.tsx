import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';
import type { TaxRuleRecord } from '../../types/api';

const inputClass = 'w-full min-h-11 rounded-xl border border-line-strong bg-white px-3 py-2 text-sm text-ink focus-visible:ring-2 focus-visible:ring-brand';
const buttonClass = 'min-h-11 rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50';

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-amber-50 text-amber-800 border-amber-200',
  active: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  retired: 'bg-slate-100 text-slate-600 border-slate-300',
};

function RuleCard({ rule, refresh }: { rule: TaxRuleRecord; refresh: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [counselChecked, setCounselChecked] = useState(rule.local_counsel_reviewed);

  const setStatus = async (status: 'active' | 'retired') => {
    setBusy(true); setError(null); setFeedback('');
    try {
      await api.setTaxRuleStatus(rule.id, { status });
      setFeedback(status === 'active'
        ? 'Rule activated. The calculator will prefer it over the reference pack.'
        : 'Rule retired. Past estimates stay traceable to this rule version.');
      await refresh();
    } catch (cause) { setError(errorMessage(cause, 'Status was not saved.')); }
    finally { setBusy(false); }
  };

  const fields = Object.entries(rule.charge_fields)
    .map(([key, value]) => `${key}: ${typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value)}`)
    .join(' · ');

  return <article className="rounded-xl border border-line bg-background-secondary p-4 space-y-2" aria-label={`Tax rule for ${rule.country_code}${rule.state_code ? ' / ' + rule.state_code : ''}`}>
    <div className="flex flex-wrap items-center gap-2">
      <h3 className="text-base font-bold text-ink">{rule.country_code}{rule.state_code ? ` · ${rule.state_code}` : ' · national'}</h3>
      <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${STATUS_STYLES[rule.status] ?? 'bg-slate-100 text-slate-600 border-slate-300'}`}>{rule.status}</span>
      {rule.local_counsel_reviewed && <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">counsel reviewed</span>}
    </div>
    <p className="text-sm text-ink-2">Effective from {rule.effective_from}</p>
    <p className="text-xs text-ink-2 break-all">{fields}</p>
    <p className="text-xs text-ink-muted">Source: {rule.source_citation}{rule.source_url ? ` — ${rule.source_url}` : ''}</p>
    <div className="flex flex-wrap items-center gap-3">
      {!rule.local_counsel_reviewed && (
        <label className="flex min-h-11 items-center gap-2 text-sm text-ink-2">
          <input type="checkbox" checked={counselChecked} disabled={busy}
            onChange={(event) => setCounselChecked(event.target.checked)} />
          Local counsel reviewed this rule
        </label>
      )}
      {rule.status !== 'active' && (
        <button className={`${buttonClass} bg-brand text-white`} type="button" disabled={busy || (!rule.local_counsel_reviewed && !counselChecked)}
          onClick={() => void setStatus('active')}>Activate rule</button>
      )}
      {rule.status !== 'retired' && (
        <button className={`${buttonClass} bg-white text-ink`} type="button" disabled={busy}
          onClick={() => void setStatus('retired')}>Retire rule</button>
      )}
    </div>
    {busy && <p role="status" className="text-sm text-ink-2">Saving rule status…</p>}
    {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
    {feedback && !busy && <p role="status" className="text-sm text-ink-2">{feedback}</p>}
  </article>;
}

export function TaxRulesPanel() {
  const [rules, setRules] = useState<TaxRuleRecord[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [country, setCountry] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [currency, setCurrency] = useState('');
  const [stampRate, setStampRate] = useState('');
  const [citation, setCitation] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [counselReviewed, setCounselReviewed] = useState(false);
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createFeedback, setCreateFeedback] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const result = await api.listTaxRules();
      if (!Array.isArray(result)) throw new Error('Tax rules response is invalid.');
      setRules(result);
    } catch (cause) { setRules(null); setError(errorMessage(cause, 'Could not load tax rules.')); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setCreateBusy(true); setCreateError(null); setCreateFeedback('');
    try {
      await api.createTaxRule({
        country_code: country.trim(),
        state_code: stateCode.trim() ? stateCode.trim() : null,
        charge_fields: { stamp_duty_rate: Number(stampRate), currency: currency.trim() || undefined },
        source_citation: citation.trim(),
        source_url: sourceUrl.trim() || null,
        effective_from: effectiveFrom,
        local_counsel_reviewed: counselReviewed,
      });
      setCreateFeedback('Rule saved as draft. Activate it after the citation checks out.');
      setCountry(''); setStateCode(''); setStampRate(''); setCitation(''); setSourceUrl(''); setEffectiveFrom(''); setCounselReviewed(false);
      await load();
    } catch (cause) { setCreateError(errorMessage(cause, 'Rule was not saved.')); }
    finally { setCreateBusy(false); }
  };

  const formValid = /^[A-Za-z]{2}$/.test(country.trim()) && stampRate !== '' && !Number.isNaN(Number(stampRate)) && citation.trim().length >= 5 && effectiveFrom !== '';

  return <section aria-labelledby="tax-rules-title" className="rounded-2xl border border-line bg-white p-4 space-y-4">
    <h2 id="tax-rules-title" className="text-lg font-bold text-ink">Jurisdiction tax rules</h2>
    <p className="text-sm text-ink-2">Versioned, sourced statutory parameters for the all-in-cost estimate. A rule without a citation cannot be saved, and only counsel-reviewed rules can go active. Retiring keeps the rule for audit — nothing is deleted.</p>
    <button className={`${buttonClass} text-ink`} type="button" disabled={loading} onClick={() => void load()}>Refresh rules</button>
    {loading && <p role="status" className="text-sm text-ink-2">Loading tax rules…</p>}
    {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
    {rules && rules.length === 0 && <p className="text-sm text-ink-2">No DB rules yet. The calculator falls back to the hardcoded reference packs (IN, AE, GB), fail-closed elsewhere.</p>}
    {rules && rules.length > 0 && <div className="space-y-3">{rules.map((rule) => <RuleCard key={rule.id} rule={rule} refresh={load} />)}</div>}

    <form className="space-y-3 rounded-xl border border-line p-4" onSubmit={create} aria-label="Create a tax rule">
      <h3 className="text-base font-bold text-ink">Add a rule (saved as draft)</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm text-ink-2">Country code (ISO, e.g. IN)<input aria-label="Country code" className={inputClass} value={country} onChange={(event) => setCountry(event.target.value)} maxLength={2} /></label>
        <label className="block text-sm text-ink-2">State / emirate (optional)<input aria-label="State or emirate" className={inputClass} value={stateCode} onChange={(event) => setStateCode(event.target.value)} maxLength={16} /></label>
        <label className="block text-sm text-ink-2">Stamp duty rate (fraction, e.g. 0.06)<input aria-label="Stamp duty rate" className={inputClass} value={stampRate} onChange={(event) => setStampRate(event.target.value)} inputMode="decimal" /></label>
        <label className="block text-sm text-ink-2">Currency (optional, e.g. INR)<input aria-label="Currency" className={inputClass} value={currency} onChange={(event) => setCurrency(event.target.value)} maxLength={3} /></label>
        <label className="block text-sm text-ink-2">Effective from<input aria-label="Effective from" className={inputClass} type="date" value={effectiveFrom} onChange={(event) => setEffectiveFrom(event.target.value)} /></label>
        <label className="block text-sm text-ink-2">Source URL (optional)<input aria-label="Source URL" className={inputClass} value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} type="url" maxLength={500} /></label>
      </div>
      <label className="block text-sm text-ink-2">Source citation (required — where does this number come from?)<textarea aria-label="Source citation" className={inputClass} value={citation} onChange={(event) => setCitation(event.target.value)} maxLength={500} /></label>
      <label className="flex min-h-11 items-center gap-2 text-sm text-ink-2">
        <input type="checkbox" checked={counselReviewed} onChange={(event) => setCounselReviewed(event.target.checked)} />
        Local counsel reviewed this rule (required before it can go active)
      </label>
      <button className={`${buttonClass} bg-brand text-white`} type="submit" disabled={createBusy || !formValid}>Save draft rule</button>
      {createBusy && <p role="status" className="text-sm text-ink-2">Saving rule…</p>}
      {createError && <p role="alert" className="text-sm text-danger-text">{createError}</p>}
      {createFeedback && !createBusy && <p role="status" className="text-sm text-ink-2">{createFeedback}</p>}
    </form>
  </section>;
}
