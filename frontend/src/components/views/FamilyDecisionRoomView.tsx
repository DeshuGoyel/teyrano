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
import { errorMessage } from '../../lib/errors';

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
  { value: 'undecided', label: 'Undecided', tone: 'text-[#4A4F4C] border-[#E8E6E1]' },
  { value: 'consider', label: 'Worth pursuing', tone: 'text-[#0A6346] border-[#0E7A55]' },
  { value: 'concern', label: 'Raised a concern', tone: 'text-[#8A5200] border-[#EBD3A8]' },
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
  {
    label: 'Trust score',
    // A stored 0.0 on an unverified home is the column default, not a measurement;
    // plain() cannot see that difference, so gate on the one fact that can (is_verified).
    value: (i) => (i.property?.is_verified ? plain(i.property.trust_score) : '—'),
  },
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
      } catch (e) {
        if (!cancelled) setError(errorMessage(e, 'Could not load the public catalogue from the server.'));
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
    } catch (e) {
      setEnquiryState((prev) => ({ ...prev, [item.id]: 'idle' }));
      setEnquiryError((prev) => ({
        ...prev,
        [item.id]: errorMessage(e, 'The enquiry could not be recorded.'),
      }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E6F4F1] text-[#0F766E] border border-[#B9D9D4] uppercase tracking-wider font-mono">
              Household Comparison
            </span>
            <span className="text-xs text-[#5C615D]">Real listing data • browser-local notes</span>
          </div>
          <h2 className="text-2xl font-extrabold font-display tracking-tight text-[#1D1F1E] mt-1">
            Family Decision Room
          </h2>
          <p className="text-xs text-[#5C615D] max-w-3xl">
            Put up to {MAX_COMPARISON} live listings side by side on the attributes the server
            actually holds, agree on what matters, and record your own notes. There is no shared
            household, shortlist, or voting endpoint in this deployment — notes stay in this
            browser, and the only server-side effect is an enquiry sent to the seller.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-[#F7F6F3] px-4 py-2 rounded-2xl border border-[#E8E6E1] text-xs self-start md:self-auto">
          <Users className="w-4 h-4 text-[#0F766E]" />
          <span className="text-[#4A4F4C] font-mono">
            {selected.length}/{MAX_COMPARISON} in comparison
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Filters */}
        <div className="xl:col-span-2 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] overflow-hidden">
          <div className="p-4 border-b border-[#E8E6E1] space-y-3">
            <h3 className="font-bold text-sm text-[#1D1F1E] flex items-center space-x-2">
              <Filter className="w-4 h-4 text-[#0F766E]" />
              <span>Household brief</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <label className="block">
                <span className="text-[10px] uppercase font-bold text-[#5C615D] font-mono block mb-1">
                  Country
                </span>
                <select
                  value={countryFilter}
                  onChange={(e) => setCountryFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-xs text-[#1D1F1E] focus:border-[#B9D9D4]"
                >
                  {countryOptions.map((code) => (
                    <option key={code} value={code}>
                      {code === 'ALL' ? 'All countries' : code}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[10px] uppercase font-bold text-[#5C615D] font-mono block mb-1">
                  City / society
                </span>
                <input
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="e.g. Gurugram"
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-xs text-[#1D1F1E] focus:border-[#B9D9D4]"
                />
              </label>
              <label className="block">
                <span className="text-[10px] uppercase font-bold text-[#5C615D] font-mono block mb-1">
                  Minimum bedrooms
                </span>
                <select
                  value={minBedrooms}
                  onChange={(e) => setMinBedrooms(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-xs text-[#1D1F1E] focus:border-[#B9D9D4]"
                >
                  <option value="any">Any</option>
                  <option value="1">1+</option>
                  <option value="2">2+</option>
                  <option value="3">3+</option>
                  <option value="4">4+</option>
                </select>
              </label>
              <label className="flex items-end pb-1.5">
                <span className="flex items-center space-x-2 text-xs text-[#4A4F4C]">
                  <input
                    type="checkbox"
                    checked={verifiedOnly}
                    onChange={(e) => setVerifiedOnly(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-[#E8E6E1] bg-[#FFFFFF]"
                  />
                  <span>Verified only</span>
                </span>
              </label>
            </div>
            <p className="text-[10px] text-[#5C615D]">
              These filters narrow the catalogue page already loaded in this browser; they are not a
              server-side search.
            </p>
          </div>

          {/* Candidate list */}
          {loading ? (
            <div className="p-8 text-center text-xs text-[#5C615D]">Loading catalogue…</div>
          ) : error ? (
            <div className="p-6 text-xs text-[#C03A2B] flex items-start space-x-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          ) : listings.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#5C615D] space-y-1">
              <p className="text-[#4A4F4C] font-medium">No active listings are published yet.</p>
              <p>Nothing is shown rather than placeholder properties.</p>
            </div>
          ) : candidates.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#5C615D]">
              No listing in the loaded catalogue matches this brief. Widen the filters to see more.
            </div>
          ) : (
            <div className="divide-y divide-[#E8E6E1]/80 max-h-[28rem] overflow-y-auto">
              {candidates.map((item) => {
                const p = item.property;
                const isSelected = selectedIds.includes(item.id);
                const isFull = selectedIds.length >= MAX_COMPARISON && !isSelected;
                return (
                  <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-sm text-[#1D1F1E] truncate">
                          {p?.title ?? 'Untitled listing'}
                        </span>
                        {p?.is_verified && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] flex items-center space-x-0.5">
                            <ShieldCheck className="w-2.5 h-2.5" />
                            <span>Verified</span>
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#5C615D] mt-0.5">
                        {[p?.society_name, p?.city, p?.country_code].filter(Boolean).join(' · ') || '—'}
                      </div>
                      <div className="text-[11px] text-[#5C615D] mt-1 font-mono">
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
                          ? 'bg-[#E6F4F1] text-[#0F766E] border-[#B9D9D4]'
                          : isFull
                            ? 'bg-[#F7F6F3] text-[#5C615D] border-[#E8E6E1] cursor-not-allowed'
                            : 'bg-[#F7F6F3] text-[#4A4F4C] border-[#E8E6E1] hover:border-[#B9D9D4]'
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
        <div className="rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] p-5 space-y-3">
          <h3 className="font-bold text-sm text-[#1D1F1E] flex items-center space-x-2">
            <Info className="w-4 h-4 text-[#0F766E]" />
            <span>What is real here</span>
          </h3>
          <ul className="text-[11px] text-[#5C615D] space-y-2 list-disc pl-4">
            <li>Every property, price, area, and verification badge below comes from the public catalogue endpoint.</li>
            <li>There is no server-side shortlist: the comparison set lives in this tab and resets on reload.</li>
            <li>Notes and decisions are stored in this browser's local storage only — no other account can see them.</li>
            <li>An enquiry is a real write: it creates a lead in the seller's CRM workspace and increments the listing's enquiry count.</li>
          </ul>
          <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] text-[11px] text-[#5C615D] flex items-start space-x-2">
            <StickyNote className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-[#5C615D]" />
            <span>
              {notesPersisted
                ? 'Local notes are being saved on this device.'
                : 'This browser blocked local storage, so notes will be lost on reload.'}
            </span>
          </div>
        </div>
      </div>

      {/* Comparison */}
      <div className="rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] overflow-hidden">
        <div className="p-5 border-b border-[#E8E6E1] flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-[#1D1F1E] flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-[#0F766E]" />
              <span>Side-by-side comparison</span>
            </h3>
            <p className="text-[11px] text-[#5C615D] mt-0.5">
              Attributes only — no fit score, ranking, or recommendation is computed for you.
            </p>
          </div>
          {selected.length > 0 && (
            <button
              onClick={() => setSelectedIds([])}
              className="text-[11px] text-[#5C615D] hover:text-[#4A4F4C] flex items-center space-x-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {selected.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5C615D]">
            Add a listing from the brief above to compare it here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F7F6F3]">
                <tr>
                  <th className="text-left px-5 py-3 text-[10px] uppercase font-mono text-[#5C615D] sticky left-0 bg-[#F7F6F3]">
                    Attribute
                  </th>
                  {selected.map((item) => (
                    <th key={item.id} className="text-left px-4 py-3 min-w-[14rem] align-bottom">
                      <div className="font-semibold text-sm text-[#1D1F1E] line-clamp-2">
                        {item.property?.title ?? 'Untitled listing'}
                      </div>
                      <div className="text-[10px] text-[#5C615D] font-normal mt-0.5">
                        {[item.property?.city, item.property?.country_code].filter(Boolean).join(', ') || '—'}
                      </div>
                      <button
                        onClick={() => toggleSelected(item.id)}
                        className="mt-1 text-[10px] text-[#5C615D] hover:text-[#C03A2B]"
                      >
                        Remove
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E6E1]/80">
                {COMPARE_ROWS.map((row) => (
                  <tr key={row.label} className="hover:bg-[#FFFFFF]">
                    <td className="px-5 py-2 text-[11px] text-[#5C615D] sticky left-0 bg-[#FFFFFF]">
                      {row.label}
                    </td>
                    {selected.map((item) => (
                      <td key={item.id} className="px-4 py-2 font-mono text-[#4A4F4C]">
                        {row.value(item)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-5 py-3 bg-[#F7F6F3] border-t border-[#E8E6E1] text-[11px] text-[#5C615D] flex items-start space-x-2">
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
          <h3 className="text-base font-bold text-[#1D1F1E] font-display flex items-center space-x-2">
            <StickyNote className="w-4 h-4 text-[#0F766E]" />
            <span>Household notes &amp; next step</span>
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {selected.map((item) => {
              const propertyId = item.property_id;
              const entry = notes[propertyId];
              const state = enquiryState[item.id] ?? 'idle';
              return (
                <div key={item.id} className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-3">
                  <div>
                    <h4 className="font-semibold text-sm text-[#1D1F1E]">
                      {item.property?.title ?? 'Untitled listing'}
                    </h4>
                    <span className="text-[11px] text-[#5C615D] font-mono">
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
                              : 'text-[#5C615D] border-[#E8E6E1] hover:border-[#E8E6E1]'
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
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-xs text-[#1D1F1E] focus:border-[#B9D9D4] resize-y"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-[#5C615D] font-mono">
                      {entry?.updatedAt ? `Saved ${new Date(entry.updatedAt).toLocaleString()}` : 'Not saved yet'}
                    </span>
                    <button
                      onClick={() => sendEnquiry(item)}
                      disabled={state === 'sending' || state === 'sent'}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 ${
                        state === 'sent'
                          ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                          : state === 'sending'
                            ? 'bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1] cursor-wait'
                            : 'bg-[#D7EBE7] hover:bg-[#D7EBE7] text-[#1D1F1E]'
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
                    <p className="text-[11px] text-[#C03A2B] flex items-start space-x-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                      <span>{enquiryError[item.id]}</span>
                    </p>
                  )}
                  {state === 'sent' && (
                    <p className="text-[11px] text-[#0A6346]/90">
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
