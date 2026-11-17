import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';
import type { PublicationDecision, PublicationReviewItem, PublicationReviewQueue } from '../../types/publicationReview';

const inputClass = 'w-full min-h-11 rounded-xl border border-line-strong bg-white px-3 py-2 text-sm text-ink focus-visible:ring-2 focus-visible:ring-brand';
const buttonClass = 'min-h-11 rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50';

function ReviewCard({ item, refresh }: { item: PublicationReviewItem; refresh: () => Promise<void> }) {
  const [source, setSource] = useState<PublicationDecision['source']>(null);
  const [evidence, setEvidence] = useState('');
  const [reason, setReason] = useState('');
  const [acknowledge, setAcknowledge] = useState(false);
  const [available, setAvailable] = useState('unknown');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const decide = async (decision: PublicationDecision['decision']) => {
    setBusy(true); setError(null); setFeedback('');
    try {
      await api.decidePublication(item.listing_id, { decision, source, evidence_reference: evidence.trim(),
        reason: reason.trim(), acknowledge_consent_review: acknowledge, is_available: available === 'available' ? true : null });
      setFeedback(decision === 'approve'
        ? 'Consent approval recorded. Only ACTIVE listings can appear in browse.'
        : 'Consent revoked. This listing is excluded from the consent-only browse feed.');
      setAcknowledge(false);
      await refresh();
    } catch (cause) { setError(errorMessage(cause, 'Consent decision was not saved.')); }
    finally { setBusy(false); }
  };
  const hasEvidence = evidence.trim().length >= 3 && reason.trim().length >= 3;
  return <article className="rounded-xl border border-line bg-background-secondary p-4 space-y-3" aria-label={`Consent review for ${item.title}`}>
    <h3 className="text-base font-bold text-ink">{item.title}</h3>
    <p className="text-sm text-ink-2">{item.city ?? 'City not stated'} · {item.country ?? 'Country not stated'} · {item.listing_status}</p>
    <p className="text-sm text-ink-2">Consent: {item.consent_verified ? 'approved' : 'not approved'} · Availability: {item.is_available === true ? 'provider reported available' : 'unknown'}</p>
    {item.reviewed_at && <p className="text-xs text-ink-muted">Last review: {item.reviewed_at}</p>}
    {item.evidence_reference && <p className="text-xs text-ink-2 break-all">Private evidence reference: {item.evidence_reference}</p>}
    {item.is_demo && <p className="text-sm text-ink-2">Demo inventory cannot be approved for this feed.</p>}
    {!item.location_supported && <p className="text-sm text-ink-2">No curated public city center is available. Approval is blocked; exact home coordinates are never used.</p>}
    <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void decide('approve'); }}>
      <label className="block text-sm text-ink-2">Provider source<select className={inputClass} value={source ?? ''}
        onChange={(event) => setSource(event.target.value as PublicationDecision['source'])}>
        <option value="">Choose a source</option><option value="owner-provided">owner-provided</option><option value="agent-provided">agent-provided</option>
      </select></label>
      <label className="block text-sm text-ink-2">Private consent evidence reference<input className={inputClass} value={evidence}
        onChange={(event) => setEvidence(event.target.value)} maxLength={500} /></label>
      <label className="block text-sm text-ink-2">Decision reason<input className={inputClass} value={reason}
        onChange={(event) => setReason(event.target.value)} maxLength={500} /></label>
      <label className="block text-sm text-ink-2">Availability reported by provider<select className={inputClass} value={available} onChange={(event) => setAvailable(event.target.value)}>
        <option value="unknown">Unknown / not confirmed</option><option value="available">Provider explicitly confirmed available</option>
      </select></label>
      <label className="flex min-h-11 items-center gap-3 text-sm text-ink-2"><input type="checkbox" checked={acknowledge}
        onChange={(event) => setAcknowledge(event.target.checked)} />I reviewed this provider's permission to publish this listing.</label>
      <div className="flex flex-wrap gap-3"><button className={`${buttonClass} bg-brand text-white`} type="submit"
        disabled={busy || !hasEvidence || !source || !acknowledge || item.is_demo || !item.location_supported}>Approve consent</button>
        <button className={`${buttonClass} bg-white text-ink`} type="button" disabled={busy || !hasEvidence || !item.consent_verified}
          onClick={() => void decide('revoke')}>Revoke consent</button></div>
    </form>
    {busy && <p role="status" className="text-sm text-ink-2">Saving consent decision…</p>}
    {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
    {feedback && !busy && <p role="status" className="text-sm text-ink-2">{feedback}</p>}
  </article>;
}

export function PublicationReviewPanel() {
  const [page, setPage] = useState(1);
  const [queue, setQueue] = useState<PublicationReviewQueue | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const result = await api.getPublicationReviews(page);
      if (!result || !Array.isArray(result.items)) throw new Error('Consent review queue response is invalid.');
      setQueue(result);
    } catch (cause) { setQueue(null); setError(errorMessage(cause, 'Could not load consent review queue.')); }
    finally { setLoading(false); }
  }, [page]);
  useEffect(() => { void load(); }, [load]);
  return <section aria-labelledby="publication-review-title" className="rounded-2xl border border-line bg-white p-4 space-y-4">
    <h2 id="publication-review-title" className="text-lg font-bold text-ink">Listing publication consent</h2>
    <p className="text-sm text-ink-2">Platform administrators record a human consent review, not an automated ownership or legal check. Keep permission evidence in the private evidence system. Consent approval does not publish a draft or create property checks.</p>
    <button className={`${buttonClass} text-ink`} type="button" disabled={loading} onClick={() => void load()}>Refresh consent queue</button>
    {loading && <p role="status" className="text-sm text-ink-2">Loading consent review queue…</p>}
    {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
    {queue && <>
      {queue.items.length === 0 && <p className="text-sm text-ink-2">No listings are waiting on this page.</p>}
      {queue.items.map((item) => <ReviewCard key={item.listing_id} item={item} refresh={load} />)}
      <nav aria-label="Consent review pages" className="flex flex-wrap items-center gap-3">
        <button className={buttonClass} type="button" disabled={loading || queue.page <= 1} onClick={() => setPage(queue.page - 1)}>Previous reviews</button>
        <span className="text-sm text-ink-2">Page {queue.page} · {queue.total} listing records</span>
        <button className={buttonClass} type="button" disabled={loading || queue.page * queue.limit >= queue.total} onClick={() => setPage(queue.page + 1)}>Next reviews</button>
      </nav>
    </>}
  </section>;
}
