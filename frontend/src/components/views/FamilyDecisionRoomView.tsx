import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Filter,
  Info,
  Send,
  ShieldCheck,
  StickyNote,
  Users,
  X,
} from 'lucide-react';
import { api } from '../../services/apiClient';

interface ListingPropertyBrief {
  id: string;
  title: string;
  city?: string | null;
  state_province?: string | null;
  country_code?: string | null;
  property_type: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  carpet_area_sqft?: number | null;
  built_up_area_sqft?: number | null;
  facing?: string | null;
  furnishing?: string | null;
  society_name?: string | null;
  rera_id?: string | null;
  oc_cc_status?: string | null;
  is_verified: boolean;
  verification_level: string;
  trust_score: number;
}

interface ListingItem {
  id: string;
  property_id: string;
  asking_price: number;
  currency: string;
  price_per_sqft?: number | null;
  listing_health_score: number;
  view_count: number;
  inquiry_count: number;
  status: string;
  property?: ListingPropertyBrief | null;
}

interface ListingPage {
  results: ListingItem[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

type Decision = 'undecided' | 'consider' | 'concern';

interface RoomNote {
  decision: Decision;
  note: string;
  updatedAt: string;
}

const STORAGE_KEY = 'teyrano.family-room.notes.v1';
const MAX_COMPARISON = 4;

const DECISIONS: { value: Decision; label: string; tone: string }[] = [
  { value: 'undecided', label: 'Undecided', tone: 'text-zinc-300 border-zinc-600' },
  { value: 'consider', label: 'Worth pursuing', tone: 'text-emerald-300 border-emerald-600' },
  { value: 'concern', label: 'Raised a concern', tone: 'text-amber-300 border-amber-600' },
];

const VERIFICATION_LABEL: Record<string, string> = {
  level1_self_declared: 'Self-declared',
  level2_doc_uploaded: 'Document uploaded',
  level3_source_checked: 'Source checked',
  level4_professional_reviewed: 'Professional reviewed',
  level5_exception: 'Exception',
};

function money(amount?: number | null, currency = 'INR'): string {
  if (amount == null) return '—';
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
}

function humanize(value?: string | null): string {
  if (!value) return '—';
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function plain(value?: string | number | null, suffix = ''): string {
  if (value === null || value === undefined || value === '') return '—';
  return `${value}${suffix}`;
}

function verificationLabel(level?: string | null): string {
  if (!level) return 'Unverified';
  return VERIFICATION_LABEL[level] || humanize(level);
}

function loadNotes(): Record<string, RoomNote> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, RoomNote>) : {};
  } catch {
    return {};
  }
}

function persistNotes(notes: Record<string, RoomNote>): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    return true;
  } catch {
    // Storage can be blocked or full; the room still works for this session.
    return false;
  }
}

interface CompareRow {
  label: string;
  value: (item: ListingItem) => string;
}

const COMPARE_ROWS: CompareRow[] = [
  { label: 'Asking price', value: (i) => money(i.asking_price, i.currency) },
  { label: 'Quoted in', value: (i) => plain(i.currency) },
  { label: 'Price per sq ft', value: (i) => money(i.price_per_sqft, i.currency) },
  { label: 'Bedrooms', value: (i) => plain(i.property?.bedrooms) },
  { label: 'Bathrooms', value: (i) => plain(i.property?.bathrooms) },
  { label: 'Carpet area', value: (i) => plain(i.property?.carpet_area_sqft, ' sq ft') },
  { label: 'Built-up area', value: (i) => plain(i.property?.built_up_area_sqft, ' sq ft') },
  { label: 'Property type', value: (i) => humanize(i.property?.property_type) },
  { label: 'Facing', value: (i) => humanize(i.property?.facing) },
  { label: 'Furnishing', value: (i) => humanize(i.property?.furnishing) },
  { label: 'Society', value: (i) => plain(i.property?.society_name) },
  { label: 'Locality', value: (i) => plain(i.property?.city) },
  {
    label: 'Verification',
    value: (i) => `${verificationLabel(i.property?.verification_level)}${i.property?.is_verified ? ' (verified)' : ''}`,
  },
  { label: 'Trust score', value: (i) => plain(i.property?.trust_score) },
  { label: 'RERA / registry ID', value: (i) => plain(i.property?.rera_id) },
  { label: 'OC / CC status', value: (i) => humanize(i.property?.oc_cc_status) },
  { label: 'Listing health score', value: (i) => plain(i.listing_health_score) },
  { label: 'Views / enquiries', value: (i) => `${i.view_count} / ${i.inquiry_count}` },
];

export const FamilyDecisionRoomView: React.FC = () => {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [countryFilter, setCountryFilter] = useState('ALL');
  const [cityQuery, setCityQuery] = useState('');
  const [minBedrooms, setMinBedrooms] = useState('any');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [notes, setNotes] = useState<Record<string, RoomNote>>(() => loadNotes());
  const [notesPersisted, setNotesPersisted] = useState(true);

  const [enquiryState, setEnquiryState] = useState<Record<string, 'idle' | 'sending' | 'sent'>>({});
  const [enquiryError, setEnquiryError] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const page = (await api.getListings({ page_size: 100, sort_by: 'newest' })) as ListingPage;
        if (cancelled) return;
        setListings(page?.results ?? []);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'Could not load the public catalogue from the server.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const saveNotes = (next: Record<string, RoomNote>) => {
    setNotes(next);
    setNotesPersisted(persistNotes(next));
  };

  const countryOptions = useMemo(() => {
    const set = new Set<string>();
    listings.forEach((l) => {
      const code = (l.property?.country_code || '').trim().toUpperCase();
      if (code) set.add(code);
    });
    return ['ALL', ...Array.from(set).sort()];
  }, [listings]);

  const candidates = useMemo(() => {
    const term = cityQuery.trim().toLowerCase();
    const minBeds = minBedrooms === 'any' ? null : Number.parseInt(minBedrooms, 10);
    return listings.filter((l) => {
      const p = l.property;
      const code = (p?.country_code || '').trim().toUpperCase();
      if (countryFilter !== 'ALL' && code !== countryFilter) return false;
      if (term) {
        const haystack = `${p?.city ?? ''} ${p?.society_name ?? ''} ${p?.title ?? ''}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      if (minBeds != null && (p?.bedrooms ?? 0) < minBeds) return false;
      if (verifiedOnly && !p?.is_verified) return false;
      return true;
    });
  }, [listings, countryFilter, cityQuery, minBedrooms, verifiedOnly]);

  const selected = useMemo(
    () => selectedIds.map((id) => listings.find((l) => l.id === id)).filter(Boolean) as ListingItem[],
    [selectedIds, listings]
  );

  const toggleSelected = (listingId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(listingId)) return prev.filter((id) => id !== listingId);
      if (prev.length >= MAX_COMPARISON) return prev;
      return [...prev, listingId];
    });
  };

  const setDecision = (propertyId: string, decision: Decision) => {
    const current = notes[propertyId];
    saveNotes({
      ...notes,
      [propertyId]: {
        decision,
        note: current?.note ?? '',
        updatedAt: new Date().toISOString(),
      },
    });
  };

  const setNoteText = (propertyId: string, note: string) => {
    const current = notes[propertyId];
    saveNotes({
      ...notes,
      [propertyId]: {
        decision: current?.decision ?? 'undecided',
        note,
        updatedAt: new Date().toISOString(),
      },
    });
  };

  const sendEnquiry = async (item: ListingItem) => {
    setEnquiryError((prev) => ({ ...prev, [item.id]: '' }));
    setEnquiryState((prev) => ({ ...prev, [item.id]: 'sending' }));
    const note = notes[item.property_id]?.note?.trim();
    try {
      await api.inquireListing(
        item.id,
        note || `Household comparison enquiry for ${item.property?.title ?? 'this listing'}`
      );
      setEnquiryState((prev) => ({ ...prev, [item.id]: 'sent' }));
    } catch (e: any) {
      setEnquiryState((prev) => ({ ...prev, [item.id]: 'idle' }));
      setEnquiryError((prev) => ({
        ...prev,
        [item.id]: e?.message || 'The enquiry could not be recorded.',
      }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-500/20 text-teal-300 border border-teal-500/40 uppercase tracking-wider font-mono">
              Household Comparison
            </span>
            <span className="text-xs text-zinc-400">Real listing data • browser-local notes</span>
          </div>
          <h2 className="text-2xl font-bold font-display tracking-tight text-white mt-1">
            Family Decision Room
          </h2>
          <p className="text-xs text-zinc-400 max-w-3xl">
            Put up to {MAX_COMPARISON} live listings side by side on the attributes the server
            actually holds, agree on what matters, and record your own notes. There is no shared
            household, shortlist, or voting endpoint in this deployment — notes stay in this
            browser, and the only server-side effect is an enquiry sent to the seller.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-[#1D2321] px-4 py-2 rounded-2xl border border-zinc-800 text-xs self-start md:self-auto">
          <Users className="w-4 h-4 text-teal-300" />
          <span className="text-zinc-300 font-mono">
            {selected.length}/{MAX_COMPARISON} in comparison
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Filters */}
        <div className="xl:col-span-2 rounded-3xl bg-[#161A19] border border-zinc-800 overflow-hidden">
          <div className="p-4 border-b border-zinc-800 space-y-3">
            <h3 className="font-bold text-sm text-white flex items-center space-x-2">
              <Filter className="w-4 h-4 text-teal-300" />
              <span>Household brief</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <label className="block">
                <span className="text-[10px] uppercase font-bold text-zinc-400 font-mono block mb-1">
                  Country
                </span>
                <select
                  value={countryFilter}
                  onChange={(e) => setCountryFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0E1110] border border-zinc-700 text-xs text-zinc-100 focus:outline-none focus:border-teal-500"
                >
                  {countryOptions.map((code) => (
                    <option key={code} value={code}>
                      {code === 'ALL' ? 'All countries' : code}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[10px] uppercase font-bold text-zinc-400 font-mono block mb-1">
                  City / society
                </span>
                <input
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="e.g. Gurugram"
                  className="w-full px-3 py-2 rounded-xl bg-[#0E1110] border border-zinc-700 text-xs text-zinc-100 focus:outline-none focus:border-teal-500"
                />
              </label>
              <label className="block">
                <span className="text-[10px] uppercase font-bold text-zinc-400 font-mono block mb-1">
                  Minimum bedrooms
                </span>
                <select
                  value={minBedrooms}
                  onChange={(e) => setMinBedrooms(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0E1110] border border-zinc-700 text-xs text-zinc-100 focus:outline-none focus:border-teal-500"
                >
                  <option value="any">Any</option>
                  <option value="1">1+</option>
                  <option value="2">2+</option>
                  <option value="3">3+</option>
                  <option value="4">4+</option>
                </select>
              </label>
              <label className="flex items-end pb-1.5">
                <span className="flex items-center space-x-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={verifiedOnly}
                    onChange={(e) => setVerifiedOnly(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-zinc-600 bg-[#0E1110]"
                  />
                  <span>Verified only</span>
                </span>
              </label>
            </div>
            <p className="text-[10px] text-zinc-500">
              These filters narrow the catalogue page already loaded in this browser; they are not a
              server-side search.
            </p>
          </div>

          {/* Candidate list */}
          {loading ? (
            <div className="p-8 text-center text-xs text-zinc-400">Loading catalogue…</div>
          ) : error ? (
            <div className="p-6 text-xs text-rose-300 flex items-start space-x-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          ) : listings.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-400 space-y-1">
              <p className="text-zinc-300 font-medium">No active listings are published yet.</p>
              <p>Nothing is shown rather than placeholder properties.</p>
            </div>
          ) : candidates.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-400">
              No listing in the loaded catalogue matches this brief. Widen the filters to see more.
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/80 max-h-[28rem] overflow-y-auto">
              {candidates.map((item) => {
                const p = item.property;
                const isSelected = selectedIds.includes(item.id);
                const isFull = selectedIds.length >= MAX_COMPARISON && !isSelected;
                return (
                  <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-sm text-zinc-100 truncate">
                          {p?.title ?? 'Untitled listing'}
                        </span>
                        {p?.is_verified && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center space-x-0.5">
                            <ShieldCheck className="w-2.5 h-2.5" />
                            <span>Verified</span>
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">
                        {[p?.society_name, p?.city, p?.country_code].filter(Boolean).join(' · ') || '—'}
                      </div>
                      <div className="text-[11px] text-zinc-500 mt-1 font-mono">
                        {money(item.asking_price, item.currency)}
                        {p?.bedrooms != null ? ` · ${p.bedrooms} bed` : ''}
                        {p?.carpet_area_sqft != null ? ` · ${p.carpet_area_sqft} sq ft` : ''}
                        {` · ${verificationLabel(p?.verification_level)}`}
                      </div>
                    </div>

                    <button
                      onClick={() => toggleSelected(item.id)}
                      disabled={isFull}
                      className={`self-start sm:self-auto shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                        isSelected
                          ? 'bg-teal-500/20 text-teal-200 border-teal-500/50'
                          : isFull
                            ? 'bg-[#1D2321] text-zinc-600 border-zinc-800 cursor-not-allowed'
                            : 'bg-[#1D2321] text-zinc-200 border-zinc-700 hover:border-teal-500/60'
                      }`}
                    >
                      {isSelected ? 'In comparison' : isFull ? 'Comparison full' : 'Add to comparison'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* How it works */}
        <div className="rounded-3xl bg-[#161A19] border border-zinc-800 p-5 space-y-3">
          <h3 className="font-bold text-sm text-white flex items-center space-x-2">
            <Info className="w-4 h-4 text-teal-300" />
            <span>What is real here</span>
          </h3>
          <ul className="text-[11px] text-zinc-400 space-y-2 list-disc pl-4">
            <li>Every property, price, area, and verification badge below comes from the public catalogue endpoint.</li>
            <li>There is no server-side shortlist: the comparison set lives in this tab and resets on reload.</li>
            <li>Notes and decisions are stored in this browser's local storage only — no other account can see them.</li>
            <li>An enquiry is a real write: it creates a lead in the seller's CRM workspace and increments the listing's enquiry count.</li>
          </ul>
          <div className="p-3 rounded-2xl bg-[#1D2321] border border-zinc-800 text-[11px] text-zinc-400 flex items-start space-x-2">
            <StickyNote className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-zinc-500" />
            <span>
              {notesPersisted
                ? 'Local notes are being saved on this device.'
                : 'This browser blocked local storage, so notes will be lost on reload.'}
            </span>
          </div>
        </div>
      </div>

      {/* Comparison */}
      <div className="rounded-3xl bg-[#161A19] border border-zinc-800 overflow-hidden">
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-white flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-teal-300" />
              <span>Side-by-side comparison</span>
            </h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Attributes only — no fit score, ranking, or recommendation is computed for you.
            </p>
          </div>
          {selected.length > 0 && (
            <button
              onClick={() => setSelectedIds([])}
              className="text-[11px] text-zinc-400 hover:text-zinc-200 flex items-center space-x-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {selected.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-400">
            Add a listing from the brief above to compare it here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#0E1110]">
                <tr>
                  <th className="text-left px-5 py-3 text-[10px] uppercase font-mono text-zinc-400 sticky left-0 bg-[#0E1110]">
                    Attribute
                  </th>
                  {selected.map((item) => (
                    <th key={item.id} className="text-left px-4 py-3 min-w-[14rem] align-bottom">
                      <div className="font-semibold text-sm text-zinc-100 line-clamp-2">
                        {item.property?.title ?? 'Untitled listing'}
                      </div>
                      <div className="text-[10px] text-zinc-500 font-normal mt-0.5">
                        {[item.property?.city, item.property?.country_code].filter(Boolean).join(', ') || '—'}
                      </div>
                      <button
                        onClick={() => toggleSelected(item.id)}
                        className="mt-1 text-[10px] text-zinc-500 hover:text-rose-300"
                      >
                        Remove
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {COMPARE_ROWS.map((row) => (
                  <tr key={row.label} className="hover:bg-[#1A201E]">
                    <td className="px-5 py-2 text-[11px] text-zinc-400 sticky left-0 bg-[#161A19]">
                      {row.label}
                    </td>
                    {selected.map((item) => (
                      <td key={item.id} className="px-4 py-2 font-mono text-zinc-200">
                        {row.value(item)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-5 py-3 bg-[#0E1110] border-t border-zinc-800 text-[11px] text-zinc-500 flex items-start space-x-2">
          <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
          <span>
            Prices stay in the currency the seller quoted; this room does not convert them. A dash
            means the server holds no value for that attribute — it is not a zero.
          </span>
        </div>
      </div>

      {/* Household notes */}
      {selected.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-bold text-white font-display flex items-center space-x-2">
            <StickyNote className="w-4 h-4 text-teal-300" />
            <span>Household notes &amp; next step</span>
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {selected.map((item) => {
              const propertyId = item.property_id;
              const entry = notes[propertyId];
              const state = enquiryState[item.id] ?? 'idle';
              return (
                <div key={item.id} className="p-4 rounded-2xl bg-[#161A19] border border-zinc-800 space-y-3">
                  <div>
                    <h4 className="font-semibold text-sm text-zinc-100">
                      {item.property?.title ?? 'Untitled listing'}
                    </h4>
                    <span className="text-[11px] text-zinc-500 font-mono">
                      {money(item.asking_price, item.currency)} · {verificationLabel(item.property?.verification_level)}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {DECISIONS.map((option) => {
                      const active = (entry?.decision ?? 'undecided') === option.value;
                      return (
                        <button
                          key={option.value}
                          onClick={() => setDecision(propertyId, option.value)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                            active
                              ? `${option.tone} bg-white/5`
                              : 'text-zinc-500 border-zinc-800 hover:border-zinc-600'
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>

                  <textarea
                    value={entry?.note ?? ''}
                    onChange={(e) => setNoteText(propertyId, e.target.value)}
                    rows={3}
                    placeholder="What did the household agree on? (kept in this browser)"
                    className="w-full px-3 py-2 rounded-xl bg-[#0E1110] border border-zinc-700 text-xs text-zinc-100 focus:outline-none focus:border-teal-500 resize-y"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-zinc-500 font-mono">
                      {entry?.updatedAt ? `Saved ${new Date(entry.updatedAt).toLocaleString()}` : 'Not saved yet'}
                    </span>
                    <button
                      onClick={() => sendEnquiry(item)}
                      disabled={state === 'sending' || state === 'sent'}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 ${
                        state === 'sent'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                          : state === 'sending'
                            ? 'bg-[#1D2321] text-zinc-500 border border-zinc-800 cursor-wait'
                            : 'bg-teal-600 hover:bg-teal-500 text-white'
                      }`}
                    >
                      {state === 'sent' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Enquiry recorded</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>{state === 'sending' ? 'Sending…' : 'Send enquiry to seller'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {enquiryError[item.id] && (
                    <p className="text-[11px] text-rose-300 flex items-start space-x-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                      <span>{enquiryError[item.id]}</span>
                    </p>
                  )}
                  {state === 'sent' && (
                    <p className="text-[11px] text-emerald-300/90">
                      A lead was created in the seller's CRM with your note. Booking a visit is
                      arranged with the seller — nothing is scheduled by this screen.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
