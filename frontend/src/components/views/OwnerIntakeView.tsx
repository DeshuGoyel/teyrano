import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';
import type { IntakeDetails, OwnerIntake } from '../../types/ownerIntake';

const blank: IntakeDetails = { provider_role: 'owner', title: '', country: '', city: '', property_type: 'apartment', asking_price: 0, currency: '', description: '', availability: 'unknown' };
const input = 'min-h-11 w-full rounded-xl border border-line bg-white p-3 focus-visible:ring-2 focus-visible:ring-brand';
const button = 'min-h-11 rounded-xl border border-line px-4 py-2 focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50';
const types = ['apartment','villa','plot','commercial_office','commercial_retail','industrial','farmhouse','penthouse','studio','warehouse','co_working','other'];

export function OwnerIntakeView() {
  const { user } = useApp();
  const [items, setItems] = useState<OwnerIntake[]>([]);
  const [queue, setQueue] = useState<OwnerIntake[]>([]);
  const [details, setDetails] = useState<IntakeDetails>({ ...blank });
  const [editing, setEditing] = useState<OwnerIntake>();
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [rights, setRights] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const reload = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const own = await api.getOwnerIntakes(page);
      const incoming = user?.is_admin ? await api.getOwnerIntakes(page, true) : [];
      setItems(own); setQueue(incoming);
    } catch (cause) { setError(errorMessage(cause, 'Onboarding could not be loaded. Retry.')); }
    finally { setLoading(false); }
  }, [page, user?.is_admin]);
  useEffect(() => { if (user) void reload(); }, [reload, user]);
  if (!user) return <section><h1>Owner / Agent Onboarding</h1><p>Sign in to save your private draft.</p></section>;
  const save = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setNotice(''); setError('');
    try {
      await api.saveOwnerIntake(details, editing); setEditing(undefined); setDetails({ ...blank });
      await reload(); setNotice('Private draft saved. No listing was published.');
    } catch (cause) { setError(errorMessage(cause, 'Draft could not be saved.')); }
    finally { setBusy(false); }
  };
  const download = async (item: OwnerIntake, id: string) => {
    try {
      const blob = await api.downloadOwnerIntakeFile(item, id); const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = 'private-onboarding-file'; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) { setError(errorMessage(cause, 'Private file could not be downloaded.')); }
  };
  const upload = async (item: OwnerIntake, file: File | undefined, purpose: 'photo' | 'permission') => {
    if (!file) return;
    setBusy(true); setError('');
    try { await api.uploadOwnerIntakeFile(item, file, purpose); await reload(); setRights({ ...rights, [item.id]: false }); }
    catch (cause) { setError(errorMessage(cause, 'Private file could not be uploaded.')); }
    finally { setBusy(false); }
  };
  const attachments = (item: OwnerIntake) => <ul>{item.files.map(file => <li key={file.id}><button className={button} onClick={() => void download(item, file.id)}>Download private {file.purpose} ({file.size} bytes)</button></li>)}</ul>;
  const act = async (item: OwnerIntake, decision?: string) => {
    setBusy(true); setError(''); setNotice('');
    try {
      if (decision) await api.reviewOwnerIntake(item, decision, notes[item.id] || '');
      else await api.submitOwnerIntake(item);
      await reload(); setNotice('Application updated. Public inventory was not changed.');
    } catch (cause) { setError(errorMessage(cause, 'Update failed. Refresh before retrying.')); }
    finally { setBusy(false); }
  };
  return <section className="mx-auto max-w-4xl space-y-6 p-4">
    <h1 className="text-2xl font-bold">Owner / Agent Onboarding</h1>
    <p>Save details privately now. Submit only when you have the owner’s permission to offer this property. A submission is a rights assertion, not an ownership check.</p>
    <p className="rounded-xl bg-background-secondary p-4">This application does not create a public listing. Upload a real photo and private permission evidence before submitting. A separate publication decision is still needed before launch. Do not paste identity documents or exact addresses into the description.</p>
    <form onSubmit={e => void save(e)} className="grid gap-4 sm:grid-cols-2">
      <label>Provider role<select className={input} value={details.provider_role} onChange={e => setDetails({ ...details, provider_role: e.target.value as 'owner' | 'agent' })}><option value="owner">Owner</option><option value="agent">Authorized agent</option></select></label>
      <label>Property title<input className={input} required minLength={3} maxLength={255} value={details.title} onChange={e => setDetails({ ...details, title: e.target.value })} /></label>
      <label>Country code (two letters)<input className={input} required pattern="[A-Z]{2}" maxLength={2} value={details.country} onChange={e => setDetails({ ...details, country: e.target.value.toUpperCase() })} /></label>
      <label>City<input className={input} required maxLength={255} value={details.city} onChange={e => setDetails({ ...details, city: e.target.value })} /></label>
      <label>Property type<select className={input} value={details.property_type} onChange={e => setDetails({ ...details, property_type: e.target.value })}>{types.map(type => <option key={type} value={type}>{type.replace(/_/g, ' ')}</option>)}</select></label>
      <label>Asking price<input className={input} required type="number" min="0.01" step="any" value={details.asking_price || ''} onChange={e => setDetails({ ...details, asking_price: Number(e.target.value) })} /></label>
      <label>Currency code (three letters)<input className={input} required pattern="[A-Z]{3}" maxLength={3} value={details.currency} onChange={e => setDetails({ ...details, currency: e.target.value.toUpperCase() })} /></label>
      <label>Availability<select className={input} value={details.availability} onChange={e => setDetails({ ...details, availability: e.target.value as IntakeDetails['availability'] })}><option value="unknown">Unknown</option><option value="available">Available — provider stated</option><option value="unavailable">Unavailable — provider stated</option></select></label>
      <label className="sm:col-span-2">Property facts<textarea className={input} maxLength={4000} value={details.description} onChange={e => setDetails({ ...details, description: e.target.value })} /></label>
      <button className={`${button} bg-brand text-white`} disabled={busy} type="submit">{editing ? 'Save changes' : 'Save private draft'}</button>
      {editing && <button className={button} type="button" onClick={() => { setEditing(undefined); setDetails({ ...blank }); }}>Cancel editing</button>}
    </form>
    {error && <div role="alert"><p>{error}</p><button className={button} onClick={() => void reload()}>Retry loading</button></div>}
    {notice && <p role="status">{notice}</p>}
    {loading ? <p role="status">Loading private applications…</p> : !error && <>
      <h2 className="text-xl font-bold">Your applications</h2>
      {!items.length && <p>No private drafts yet.</p>}
      {items.map(item => <article key={item.id} className="space-y-3 rounded-xl border border-line p-4">
        <h3 className="break-words font-bold">{item.details.title}</h3><p>{item.status.replace(/_/g, ' ')} · {item.details.city}, {item.details.country}</p>
        {attachments(item)}
        {item.review_note && <p className="break-words">Review note: {item.review_note}</p>}
        {['draft','changes_requested'].includes(item.status) && <>
          <button className={button} disabled={busy} onClick={() => { setEditing(item); setDetails({ ...item.details }); }}>Edit draft</button>
          <label className="flex items-start gap-3"><input type="checkbox" className="h-6 w-6 shrink-0" checked={Boolean(rights[item.id])} onChange={e => setRights({ ...rights, [item.id]: e.target.checked })} />I own this property or have the owner’s permission to submit its details for review.</label>
          <label>Private property photo (JPEG, PNG or WebP, up to 8 MiB)<input className={input} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || !rights[item.id]} onChange={e => { void upload(item, e.target.files?.[0], 'photo'); e.target.value = ''; }} /></label>
          <label>Private permission evidence (PDF or image, up to 8 MiB)<input className={input} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" disabled={busy || !rights[item.id]} onChange={e => { void upload(item, e.target.files?.[0], 'permission'); e.target.value = ''; }} /></label>
          <button className={button} disabled={busy || !rights[item.id] || !item.files.some(f => f.purpose === 'photo') || !item.files.some(f => f.purpose === 'permission')} onClick={() => void act(item)}>Submit for review</button>
        </>}
      </article>)}
      {user.is_admin && <><h2 className="text-xl font-bold">Private review queue</h2><p>Review approval does not publish a listing or verify property facts.</p>{!queue.length && <p>No applications awaiting review.</p>}
        {queue.map(item => <article key={item.id} className="space-y-3 rounded-xl border border-line p-4"><h3 className="break-words font-bold">{item.details.title}</h3><p>{item.details.provider_role} · {item.details.city}, {item.details.country}</p><p className="break-words">{item.details.description}</p><p>{item.details.asking_price} {item.details.currency} · Availability: {item.details.availability}</p>
          {attachments(item)}
          <label>Review reason<textarea className={input} minLength={3} maxLength={2000} value={notes[item.id] || ''} onChange={e => setNotes({ ...notes, [item.id]: e.target.value })} /></label>
          <div className="flex flex-wrap gap-2">{['approved','changes_requested','rejected'].map(decision => <button className={button} key={decision} disabled={busy || (notes[item.id] || '').trim().length < 3} onClick={() => void act(item, decision)}>{decision === 'approved' ? 'Approve application' : decision.replace(/_/g, ' ')}</button>)}</div></article>)}</>}
      <nav aria-label="Application pages" className="flex gap-3"><button className={button} disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span className="self-center">Page {page}</span><button className={button} disabled={items.length < 20 && queue.length < 20} onClick={() => setPage(page + 1)}>Next</button></nav>
    </>}
  </section>;
}
