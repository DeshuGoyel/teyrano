import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  ShieldCheck,
  Calculator,
  Compass,
  MapPin,
  Bed,
  Bath,
  Maximize2,
  AlertCircle,
  QrCode,
  Building,
  Sparkles,
  Eye,
  MessageSquare,
  FileText,
  Bookmark,
  Edit3,
  Loader2,
  X,
  ArrowLeftRight,
  CheckCircle2,
  XCircle,
  Minus,
} from 'lucide-react';
import { api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';
import { SavedListingItem, SavedHomesComparisonResponse } from '../../types/api';
import { useApp } from '../../context/AppContext';
import { ListingPhotoPicker } from './ListingPhotoPicker';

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
  description?: string | null;
}
interface ListingItem {
  id: string;
  property_id: string;
  asking_price: number;
  currency: string;
  price_per_sqft?: number | null;
  listing_health_score: number;
  is_promoted?: boolean;
  featured: boolean;
  view_count: number;
  inquiry_count: number;
  status: string;
  property?: ListingPropertyBrief | null;
}
interface PropertyDoc {
  id: string;
  document_type: string;
  file_name?: string | null;
  file_url?: string | null;
  verification_level?: string | null;
  source_name?: string | null;
  notes?: string | null;
  is_confidential?: boolean;
}
interface VerificationEvent {
  id: string;
  field_verified: string;
  evidence_level: string;
  source_name?: string | null;
  verified_at?: string | null;
}
interface PropertyDetail extends ListingPropertyBrief {
  media?: unknown[];
  documents?: PropertyDoc[];
  verifications?: VerificationEvent[];
}
interface AllInCost {
  property_price: number;
  stamp_duty: number;
  registration_fee: number;
  legal_fees: number;
  agent_commission: number;
  other_charges: number;
  total_cost: number;
  currency: string;
  breakdown_notes: string[];
  gst?: number | null;
  tds?: number | null;
  state_code?: string | null;
  construction_stage?: string | null;
}

const VERIFICATION_LABEL: Record<string, string> = {
  level1_self_declared: 'Self-Declared',
  level2_doc_uploaded: 'Document Uploaded',
  level3_source_checked: 'Source Checked',
  level4_professional_reviewed: 'Professional Reviewed',
  level5_exception: 'Exception',
};

function verificationLabel(level?: string | null): string {
  if (!level) return 'Unverified';
  return VERIFICATION_LABEL[level] || level.replace(/_/g, ' ');
}

function humanize(value?: string | null): string {
  if (!value) return '—';
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatMoney(amount?: number | null, currency = 'INR'): string {
  if (amount == null) return '—';
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
}

function formatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString();
}

const LISTINGS_PAGE_SIZE = 20;
const BEDROOM_FILTERS = ['All', '1', '2', '3', '4', '5'] as const;

export const PropertyDiscoveryView: React.FC = () => {
  const { user } = useApp();
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedBhk, setSelectedBhk] = useState('All');
  const [page, setPage] = useState(1);
  const [totalListings, setTotalListings] = useState(0);
  const [debouncedFilters, setDebouncedFilters] = useState({ search: '', city: '' });

  const [activeListing, setActiveListing] = useState<ListingItem | null>(null);
  const [detail, setDetail] = useState<PropertyDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [showPassportModal, setShowPassportModal] = useState(false);

  const [cost, setCost] = useState<AllInCost | null>(null);
  const [costLoading, setCostLoading] = useState(false);
  const [costError, setCostError] = useState<string | null>(null);
  const [showCostModal, setShowCostModal] = useState(false);

  // Saved homes / Wishlist (S07)
  const [savedMap, setSavedMap] = useState<Record<string, SavedListingItem>>({});
  const [savingListingIds, setSavingListingIds] = useState<Record<string, boolean>>({});
  const [bookmarkError, setBookmarkError] = useState<string | null>(null);
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  // Private note editing modal
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteModalListingId, setNoteModalListingId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  // Comparison Matrix (S08)
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [comparisonLoading, setComparisonLoading] = useState(false);
  const [comparisonData, setComparisonData] = useState<SavedHomesComparisonResponse | null>(null);
  const [comparisonError, setComparisonError] = useState<string | null>(null);

  const handleToggleCompare = (listingId: string) => {
    setSelectedForCompare((prev) => {
      if (prev.includes(listingId)) {
        return prev.filter((id) => id !== listingId);
      }
      if (prev.length >= 4) {
        setComparisonError('You can select at most 4 properties to compare.');
        return prev;
      }
      setComparisonError(null);
      return [...prev, listingId];
    });
  };

  const handleOpenComparison = async () => {
    if (selectedForCompare.length < 2) {
      setComparisonError('Select at least 2 properties to compare.');
      return;
    }
    setCompareModalOpen(true);
    setComparisonLoading(true);
    setComparisonError(null);
    try {
      const res = await api.compareSavedHomes(selectedForCompare);
      setComparisonData(res);
    } catch (err) {
      setComparisonError(errorMessage(err, 'Failed to load property comparison matrix.'));
    } finally {
      setComparisonLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = { search: searchTerm.trim(), city: selectedCity.trim() };
      setDebouncedFilters((current) =>
        current.search === next.search && current.city === next.city ? current : next,
      );
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchTerm, selectedCity]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setListings([]);
    setTotalListings(0);

    (async () => {
      try {
        const res = await api.getListings({
          search: debouncedFilters.search || undefined,
          city: debouncedFilters.city || undefined,
          bedrooms: selectedBhk === 'All' ? undefined : Number(selectedBhk),
          page,
          page_size: LISTINGS_PAGE_SIZE,
          sort_by: 'newest',
        });
        if (cancelled) return;
        const maxPage = Math.max(1, Math.ceil((res?.total ?? 0) / LISTINGS_PAGE_SIZE));
        if (page > maxPage) {
          setPage(maxPage);
          return;
        }
        setListings((res?.results ?? []) as ListingItem[]);
        setTotalListings(res?.total ?? 0);
      } catch (e) {
        if (!cancelled) setError(errorMessage(e, 'Could not load the property catalogue from the server.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [debouncedFilters, selectedBhk, page]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const saved = await api.getSavedHomes();
        if (cancelled) return;
        const map: Record<string, SavedListingItem> = {};
        for (const item of saved) map[item.listing_id] = item;
        setSavedMap(map);
      } catch {
        // If unauthenticated or no saved homes yet, keep wishlist empty.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleSave = async (listingId: string) => {
    const isCurrentlySaved = Boolean(savedMap[listingId]);
    setSavingListingIds((prev) => ({ ...prev, [listingId]: true }));
    setBookmarkError(null);
    try {
      if (isCurrentlySaved) {
        await api.unsaveListing(listingId);
        setSavedMap((prev) => {
          const next = { ...prev };
          delete next[listingId];
          return next;
        });
      } else {
        const savedItem = await api.saveListing(listingId);
        setSavedMap((prev) => ({ ...prev, [listingId]: savedItem }));
      }
    } catch (e) {
      setBookmarkError(errorMessage(e, `Failed to ${isCurrentlySaved ? 'remove' : 'save'} property.`));
    } finally {
      setSavingListingIds((prev) => ({ ...prev, [listingId]: false }));
    }
  };

  const openNoteModal = (listingId: string) => {
    const existing = savedMap[listingId];
    setNoteModalListingId(listingId);
    setNoteText(existing?.notes ?? '');
    setNoteError(null);
    setNoteModalOpen(true);
  };

  const handleSaveNote = async () => {
    if (!noteModalListingId) return;
    setNoteSaving(true);
    setNoteError(null);
    try {
      const isCurrentlySaved = Boolean(savedMap[noteModalListingId]);
      let updated: SavedListingItem;
      if (isCurrentlySaved) {
        updated = await api.updateSavedNotes(noteModalListingId, noteText);
      } else {
        updated = await api.saveListing(noteModalListingId, noteText);
      }
      setSavedMap((prev) => ({ ...prev, [noteModalListingId]: updated }));
      setNoteModalOpen(false);
    } catch (e) {
      setNoteError(errorMessage(e, 'Could not save wishlist note.'));
    } finally {
      setNoteSaving(false);
    }
  };

  const savedCount = useMemo(() => Object.keys(savedMap).length, [savedMap]);

  const visibleListings = useMemo(() => {
    return listings.filter((l) => {
      if (showSavedOnly && !savedMap[l.id]) return false;
      return true;
    });
  }, [listings, showSavedOnly, savedMap]);

  const totalPages = Math.max(1, Math.ceil(totalListings / LISTINGS_PAGE_SIZE));
  const firstResult = totalListings === 0 ? 0 : ((page - 1) * LISTINGS_PAGE_SIZE) + 1;
  const lastResult = Math.min(page * LISTINGS_PAGE_SIZE, totalListings);

  // This reflects only the stored flag on the currently loaded page; it does not
  // establish an external registry check or independent verification.
  const noEvidenceYet = listings.length > 0 && listings.every((l) => !l.property?.is_verified);

  const openPassport = async (listing: ListingItem) => {
    setActiveListing(listing);
    setShowPassportModal(true);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const d = await api.getPropertyDetail(listing.property_id);
      setDetail(d as PropertyDetail);
    } catch (e) {
      setDetailError(errorMessage(e, 'Could not load the property passport.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const openCost = async (listing: ListingItem) => {
    setActiveListing(listing);
    setShowCostModal(true);
    setCost(null);
    setCostError(null);
    setCostLoading(true);
    try {
      const country = listing.property?.country_code || 'IN';
      const c = await api.getAllInCost(listing.asking_price, country, listing.property?.city ?? undefined);
      setCost(c as AllInCost);
    } catch (e) {
      setCostError(errorMessage(e, 'Could not compute the all-in cost.'));
    } finally {
      setCostLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase tracking-wider">
              Property Workspace
            </span>
            <span className="text-xs text-[#5C615D]">Active database records • Stored evidence status on each card</span>
          </div>
          <h2 className="text-2xl font-extrabold font-display tracking-tight text-[#1D1F1E] mt-1">Property Catalogue & Passport</h2>
          <p className="text-sm text-[#5C615D]">
            Every home shows the verification level stored on its record, and the passport
            lists the checks an auditor has signed off. No registry feed is connected yet —
            where evidence is missing, that is shown as missing.
          </p>
        </div>

        <label className="flex items-center gap-2 bg-[#F7F6F3] px-3 py-2 rounded-xl border border-[#E8E6E1] text-xs text-[#5C615D]">
          <MapPin className="w-4 h-4 shrink-0" />
          <span>City</span>
          <input
            id="catalogue-city-filter"
            type="search"
            value={selectedCity}
            onChange={(e) => { setSelectedCity(e.target.value); setPage(1); }}
            placeholder="Any city"
            aria-label="Filter listings by city"
            className="min-w-0 w-32 bg-transparent text-xs text-[#1D1F1E] placeholder-[#5C615D]"
          />
        </label>
      </div>

      <ListingPhotoPicker userId={user?.id ?? null} />

      {error && (
        <div className="flex items-start space-x-2 p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error} — showing nothing rather than placeholder listings.</span>
        </div>
      )}

      {bookmarkError && (
        <div
          role="alert"
          className="flex items-center justify-between p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs"
        >
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{bookmarkError}</span>
          </div>
          <button
            type="button"
            onClick={() => setBookmarkError(null)}
            className="text-xs font-semibold underline ml-2 hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#C03A2B]"
          >
            Dismiss
          </button>
        </div>
      )}

      {noEvidenceYet && !loading && (
        <div className="flex items-start space-x-2 p-3 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-[#8A5200] text-xs">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            No listing on this page has a stored verified flag. No external registry feed is
            connected, and a stored flag alone is not proof of an independent check.
          </span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center space-x-2 flex-1 min-w-[240px] bg-[#F7F6F3] px-3.5 py-2 rounded-xl border border-[#E8E6E1]">
            <Search className="w-4 h-4 text-[#5C615D]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
              aria-label="Search listings by title, city, or society"
              placeholder="Search title, city, or society..."
              className="bg-transparent border-none text-xs text-[#4A4F4C] placeholder-[#5C615D] w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Wishlist filter toggle */}
          <button
            type="button"
            onClick={() => setShowSavedOnly((prev) => !prev)}
            aria-pressed={showSavedOnly}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 border transition-all focus:ring-2 focus:ring-[#0E7A55] ${
              showSavedOnly
                ? 'bg-[#0E7A55] border-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D] hover:text-[#4A4F4C]'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${showSavedOnly ? 'fill-current text-white' : ''}`} />
            <span>Saved {savedCount > 0 ? `(${savedCount})` : ''}</span>
          </button>

          {/* Compare launcher button */}
          {selectedForCompare.length > 0 && (
            <button
              type="button"
              onClick={handleOpenComparison}
              disabled={selectedForCompare.length < 2}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 border transition-all focus:ring-2 focus:ring-[#0E7A55] ${
                selectedForCompare.length >= 2
                  ? 'bg-[#0E7A55] border-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10 hover:bg-[#0A6346]'
                  : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D] cursor-not-allowed opacity-75'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Compare ({selectedForCompare.length}/4)</span>
            </button>
          )}

          <div className="flex items-center space-x-1">
            <span className="text-xs text-[#5C615D] font-medium mr-1">Bedrooms:</span>
            {BEDROOM_FILTERS.map((bhk) => (
              <button
                key={bhk}
                type="button"
                onClick={() => { setSelectedBhk(bhk); setPage(1); }}
                aria-pressed={selectedBhk === bhk}
                  className={`min-h-[44px] px-2.5 py-1.5 rounded-lg text-xs font-medium border focus:ring-2 focus:ring-[#0E7A55] ${
                  selectedBhk === bhk
                    ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346]'
                    : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D]'
                }`}
              >
                {bhk === 'All' ? 'Any' : `${bhk}+ BHK`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {comparisonError && (
        <div role="alert" className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs flex items-center justify-between">
          <span>{comparisonError}</span>
          <button
            type="button"
            onClick={() => setComparisonError(null)}
            className="p-1 hover:text-[#9A2D20] focus:ring-2 focus:ring-[#0E7A55]"
            aria-label="Dismiss comparison alert"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {loading && <div className="text-xs text-[#5C615D]" role="status">Loading active catalogue records…</div>}

      {showSavedOnly && savedCount > 0 && (
        <p className="text-xs text-[#5C615D]">
          Saved-only checks the current results page. Use the page controls to find saved homes on other pages.
        </p>
      )}

      {!loading && !error && showSavedOnly && savedCount === 0 && (
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-8 text-center space-y-3 shadow-xl">
          <Bookmark className="w-8 h-8 text-[#5C615D] mx-auto" />
          <h3 className="text-sm font-bold text-[#4A4F4C]">No saved homes yet</h3>
          <p className="text-xs text-[#5C615D] max-w-md mx-auto">
            You have not bookmarked any properties yet. Click the bookmark icon on any home in the catalogue to save it to your wishlist.
          </p>
          <button
            type="button"
            onClick={() => setShowSavedOnly(false)}
            className="px-4 py-2 rounded-xl bg-[#0E7A55] text-white text-xs font-semibold hover:bg-[#0A6346] transition-colors focus:ring-2 focus:ring-[#0E7A55] focus:ring-offset-2"
          >
            Browse All Homes
          </button>
        </div>
      )}

      {!loading && !error && visibleListings.length === 0 && !(showSavedOnly && savedCount === 0) && (
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-8 text-center space-y-2 shadow-xl">
          <Building className="w-6 h-6 text-[#5C615D] mx-auto" />
          <h3 className="text-sm font-bold text-[#4A4F4C]">
            {showSavedOnly ? 'No matching saved homes' : 'No active listings found'}
          </h3>
          <p className="text-xs text-[#5C615D] max-w-md mx-auto">
            {showSavedOnly
              ? 'None of your bookmarked homes match the current search or filters.'
              : 'There are no active database listings matching these filters. This catalogue does not establish that external inventory is connected or current.'}
          </p>
        </div>
      )}

      {!loading && !error && totalListings > 0 && (
        <nav className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3" aria-label="Catalogue pagination">
          <p className="text-xs text-[#5C615D]" aria-live="polite">
            Showing {firstResult}–{lastResult} of {totalListings} active database listings
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
              aria-label="Previous listings page"
              className="min-h-[44px] px-3 rounded-lg border border-[#E8E6E1] text-xs font-semibold text-[#4A4F4C] disabled:opacity-50 disabled:cursor-not-allowed focus:ring-2 focus:ring-[#0E7A55]"
            >
              Previous
            </button>
            <span className="text-xs text-[#4A4F4C]" aria-current="page">Page {page} of {totalPages}</span>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={page >= totalPages}
              aria-label="Next listings page"
              className="min-h-[44px] px-3 rounded-lg border border-[#E8E6E1] text-xs font-semibold text-[#4A4F4C] disabled:opacity-50 disabled:cursor-not-allowed focus:ring-2 focus:ring-[#0E7A55]"
            >
              Next
            </button>
          </div>
        </nav>
      )}

      {/* Property Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {visibleListings.map((l) => {
          const p = l.property;
          const area = p?.carpet_area_sqft ?? p?.built_up_area_sqft ?? null;
          const ppsf = l.price_per_sqft ?? (area ? l.asking_price / area : null);
          const savedItem = savedMap[l.id];
          const isSaved = Boolean(savedItem);
          const isSaving = Boolean(savingListingIds[l.id]);
          return (
            <div
              key={l.id}
              className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl overflow-hidden hover:border-[#E8E6E1] transition-all flex flex-col group shadow-xl"
            >
              {/* Media — the search payload carries no image for this home, so show an
                  honest placeholder and assert nothing about a photo that isn't here. */}
              <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-[#F7F6F3] to-[#FFFFFF] flex flex-col items-center justify-center">
                <Building className="w-10 h-10 text-[#5C615D]" />
                <span className="mt-1 text-[10px] text-[#5C615D]">No photo in this result</span>
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 max-w-[65%]">
                  <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-[#FFFFFF]/85 backdrop-blur-md text-[#0A6346] border border-[#AFD5C6] flex items-center space-x-1">
                    <ShieldCheck className="w-3 h-3" />
                    {/* A home with no verification has no trust measurement to show — its
                        stored score is the non-null default, not a reading. Render the
                        absence as a dash, honoring the app's own "a dash means absence,
                        never a zero" rule (a default value is not a measurement). */}
                    <span>Trust {p?.is_verified ? Math.round(p.trust_score) : '—'}</span>
                  </span>
                  <span className="px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider backdrop-blur-md border bg-[#E5F3EC]/80 text-[#0A6346] border-[#AFD5C6]">
                    {verificationLabel(p?.verification_level)}
                  </span>
                  {(l.is_promoted || l.featured) && (
                    <span className="px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider backdrop-blur-md border bg-[#FDF2E2] text-[#8A5200] border-[#EBD3A8]">
                      {l.is_promoted ? 'Promoted' : 'Featured'}
                    </span>
                  )}
                </div>

                {/* Bookmark / Wishlist Action */}
                <div className="absolute top-3 right-3 z-10 flex items-center space-x-1">
                  {/* Compare Action */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleCompare(l.id);
                    }}
                    title={selectedForCompare.includes(l.id) ? 'Remove from comparison' : 'Add to comparison'}
                    aria-label={selectedForCompare.includes(l.id) ? `Remove ${p?.title || 'property'} from comparison` : `Add ${p?.title || 'property'} to comparison`}
                    aria-pressed={selectedForCompare.includes(l.id)}
                    className={`p-1.5 rounded-lg border shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55] focus:ring-offset-1 ${
                      selectedForCompare.includes(l.id)
                        ? 'bg-[#0E7A55] border-[#0E7A55] text-white'
                        : 'bg-[#FFFFFF]/90 hover:bg-[#FFFFFF] border-[#E8E6E1] text-[#5C615D] hover:text-[#0E7A55]'
                    }`}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </button>

                  {isSaved && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openNoteModal(l.id);
                      }}
                      title={savedItem?.notes ? 'Edit wishlist note' : 'Add wishlist note'}
                      aria-label={savedItem?.notes ? `Edit note for ${p?.title || 'property'}` : `Add note for ${p?.title || 'property'}`}
                      className="p-1.5 rounded-lg bg-[#FFFFFF]/90 hover:bg-[#FFFFFF] text-[#4A4F4C] hover:text-[#0E7A55] border border-[#E8E6E1] shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55] focus:ring-offset-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleSave(l.id);
                    }}
                    disabled={isSaving}
                    title={isSaved ? 'Remove from saved homes' : 'Save to wishlist'}
                    aria-label={isSaved ? `Remove ${p?.title || 'property'} from saved homes` : `Save ${p?.title || 'property'} to wishlist`}
                    aria-pressed={isSaved}
                    className={`p-1.5 rounded-lg border shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55] focus:ring-offset-1 ${
                      isSaved
                        ? 'bg-[#E5F3EC] border-[#AFD5C6] text-[#0E7A55]'
                        : 'bg-[#FFFFFF]/90 hover:bg-[#FFFFFF] border-[#E8E6E1] text-[#5C615D] hover:text-[#0E7A55]'
                    } ${isSaving ? 'opacity-60 cursor-not-allowed' : 'active:scale-95'}`}
                  >
                    {isSaving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0E7A55]" />
                    ) : (
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current text-[#0E7A55]' : ''}`} />
                    )}
                  </button>
                </div>

                {p?.facing && (
                  <div className="absolute bottom-3 right-3">
                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-medium bg-[#FFFFFF]/85 backdrop-blur-md text-[#4A4F4C] border border-[#E8E6E1] flex items-center space-x-1">
                      <Compass className="w-3 h-3 text-[#9A5B00]" />
                      <span>{p.facing}</span>
                    </span>
                  </div>
                )}
              </div>

              {/* Body */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-extrabold text-[#1D1F1E]">{formatMoney(l.asking_price, l.currency)}</span>
                    <span className="text-[11px] text-[#5C615D] font-mono">{formatMoney(ppsf, l.currency)}/sq.ft</span>
                  </div>
                  <h3 className="font-bold text-sm text-[#1D1F1E] mt-1 line-clamp-1 group-hover:text-[#0A6346] transition-colors">
                    {p?.title || `Listing ${l.id.slice(0, 8)}`}
                  </h3>
                  <p className="text-xs text-[#5C615D] flex items-center space-x-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#5C615D] shrink-0" />
                    <span className="truncate">
                      {[p?.society_name, p?.city].filter(Boolean).join(', ') || 'Location not recorded'}
                    </span>
                  </p>

                  {/* Specs */}
                  <div className="grid grid-cols-3 gap-2 mt-3 p-2 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[#4A4F4C] text-xs">
                    <div className="flex items-center space-x-1.5 justify-center">
                      <Bed className="w-3.5 h-3.5 text-[#5C615D]" />
                      <span>{p?.bedrooms ?? '—'} Beds</span>
                    </div>
                    <div className="flex items-center space-x-1.5 justify-center border-x border-[#E8E6E1]">
                      <Bath className="w-3.5 h-3.5 text-[#5C615D]" />
                      <span>{p?.bathrooms ?? '—'} Baths</span>
                    </div>
                    <div className="flex items-center space-x-1.5 justify-center">
                      <Maximize2 className="w-3.5 h-3.5 text-[#5C615D]" />
                      <span>{area ? `${Math.round(area)} sqft` : '—'}</span>
                    </div>
                  </div>

                  {/* Real listing telemetry (no invented resident ratings) */}
                  <div className="mt-3 p-2 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] flex items-center justify-between text-[11px]">
                    <span className="text-[#5C615D]">Listing Telemetry:</span>
                    <div className="flex items-center space-x-3 text-[#4A4F4C] font-medium">
                      <span className="flex items-center space-x-1">
                        <Eye className="w-3 h-3" />
                        <span>{l.view_count}</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <MessageSquare className="w-3 h-3" />
                        <span>{l.inquiry_count}</span>
                      </span>
                      <span>Health {Math.round(l.listing_health_score)}</span>
                    </div>
                  </div>

                  {/* Saved Wishlist Note Preview */}
                  {savedItem?.notes && (
                    <div className="mt-3 p-2 rounded-xl bg-[#E5F3EC]/50 border border-[#AFD5C6] text-[11px] text-[#0A6346] flex items-start space-x-1.5">
                      <Bookmark className="w-3 h-3 mt-0.5 shrink-0 fill-current text-[#0E7A55]" />
                      <div className="min-w-0 flex-1">
                        <span className="font-semibold text-[10px] uppercase tracking-wider block text-[#0A6346]">Wishlist Note</span>
                        <p className="line-clamp-2 italic text-[#1D1F1E]">{savedItem.notes}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E8E6E1]">
                  <button
                    type="button"
                    onClick={() => openPassport(l)}
                    className="py-2 px-3 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#E8E6E1] text-xs font-semibold text-[#4A4F4C] flex items-center justify-center space-x-1.5 active:scale-95 transition-transform focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <QrCode className="w-3.5 h-3.5 text-[#0E7A55]" />
                    <span>Passport</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openCost(l)}
                    className="py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-xs font-semibold text-white flex items-center justify-center space-x-1.5 shadow-md shadow-[#0E7A55]/10 active:scale-95 transition-transform focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    <span>All-In Cost</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Property Passport Modal — real media/docs/verifications from /properties/{id} */}
      {showPassportModal && activeListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-lg animate-in zoom-in-95 duration-200 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-[#1D1F1E] text-base">Property Passport™</h3>
              </div>
              <button
                onClick={() => setShowPassportModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E]"
              >
                Close
              </button>
            </div>

            <div className="p-3 bg-[#F7F6F3] rounded-2xl border border-[#E8E6E1]">
              <h4 className="font-bold text-sm text-[#1D1F1E]">
                {detail?.title || activeListing.property?.title || `Listing ${activeListing.id.slice(0, 8)}`}
              </h4>
              <p className="text-xs text-[#5C615D]">
                {[detail?.society_name || activeListing.property?.society_name, detail?.city || activeListing.property?.city]
                  .filter(Boolean)
                  .join(', ') || 'Location not recorded'}
              </p>
            </div>

            {detailLoading && <div className="text-xs text-[#5C615D]">Loading passport evidence…</div>}
            {detailError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">{detailError}</div>
            )}

            {detail && (
              <>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] uppercase font-bold text-[#5C615D] block">Verification Level</span>
                    <span className="text-[#4A4F4C] font-semibold">{verificationLabel(detail.verification_level)}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] uppercase font-bold text-[#5C615D] block">Trust Score</span>
                    <span className="text-[#4A4F4C] font-semibold">
                      {/* Same rule as the card badge: an unverified home's stored 0.0 is the
                          column default, not a measurement - show the absence, not a zero. */}
                      {detail.is_verified ? Math.round(detail.trust_score) : '—'}
                      {detail.is_verified ? ' • Verified' : ' • Not yet verified'}
                    </span>
                  </div>
                </div>

                {/* Evidence documents */}
                <div className="space-y-2 text-xs">
                  <span className="text-[11px] font-bold text-[#5C615D] uppercase tracking-wider">Evidence Documents</span>
                  {(detail.documents ?? []).length === 0 && (
                    <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[#5C615D]">
                      No documents on file yet.
                    </div>
                  )}
                  {(detail.documents ?? []).map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-2 min-w-0">
                        <FileText className="w-4 h-4 text-[#0E7A55] shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[#4A4F4C] font-medium block truncate">
                            {doc.file_name || humanize(doc.document_type)}
                          </span>
                          <span className="text-[10px] text-[#5C615D]">
                            {humanize(doc.document_type)}
                            {doc.source_name ? ` • ${doc.source_name}` : ''}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-[#0E7A55] uppercase shrink-0">
                        {verificationLabel(doc.verification_level)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Verification events */}
                <div className="space-y-2 text-xs">
                  <span className="text-[11px] font-bold text-[#5C615D] uppercase tracking-wider">Verified Fields</span>
                  {(detail.verifications ?? []).length === 0 && (
                    <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[#5C615D]">
                      No field-level verification events recorded yet.
                    </div>
                  )}
                  {(detail.verifications ?? []).slice(0, 8).map((v) => (
                    <div
                      key={v.id}
                      className="p-3 rounded-xl bg-[#E5F3EC]/20 border border-[#AFD5C6] flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-2 min-w-0">
                        <Sparkles className="w-4 h-4 text-[#0E7A55] shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[#4A4F4C] font-medium block truncate">{humanize(v.field_verified)}</span>
                          <span className="text-[10px] text-[#5C615D]">
                            {v.source_name || 'Source not recorded'} • {formatDate(v.verified_at)}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-[#0A6346] shrink-0">{verificationLabel(v.evidence_level)}</span>
                    </div>
                  ))}
                </div>

                {detail.rera_id && (
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] flex items-center justify-between text-xs">
                    <span className="text-[#5C615D]">RERA Registration</span>
                    <span className="text-[10px] font-mono text-[#0A6346]">{detail.rera_id}</span>
                  </div>
                )}

                <p className="text-[11px] text-[#5C615D] text-center italic">
                  Every badge above is backed by a stored document or verification event. Absence is shown as absence,
                  never as a claim.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* All-In Cost Modal — computed server-side from the jurisdiction pack */}
      {showCostModal && activeListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-lg animate-in zoom-in-95 duration-200 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Calculator className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-[#1D1F1E] text-base">All-In Acquisition Cost</h3>
              </div>
              <button
                onClick={() => setShowCostModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E]"
              >
                Close
              </button>
            </div>

            {costLoading && <div className="text-xs text-[#5C615D]">Computing from the jurisdiction pack…</div>}
            {costError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">{costError}</div>
            )}

            {cost && (
              <>
                <div className="p-4 bg-[#F7F6F3] rounded-2xl border border-[#E8E6E1] space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-[#E8E6E1]">
                    <span className="text-[#5C615D]">Property Price:</span>
                    <span className="font-bold text-[#1D1F1E]">{formatMoney(cost.property_price, cost.currency)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#E8E6E1]">
                    <span className="text-[#5C615D]">Stamp Duty:</span>
                    <span className="font-medium text-[#4A4F4C]">{formatMoney(cost.stamp_duty, cost.currency)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#E8E6E1]">
                    <span className="text-[#5C615D]">Registration Fee:</span>
                    <span className="font-medium text-[#4A4F4C]">{formatMoney(cost.registration_fee, cost.currency)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#E8E6E1]">
                    <span className="text-[#5C615D]">Legal Fees:</span>
                    <span className="font-medium text-[#4A4F4C]">{formatMoney(cost.legal_fees, cost.currency)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#E8E6E1]">
                    <span className="text-[#5C615D]">Agent Commission:</span>
                    <span className="font-medium text-[#4A4F4C]">{formatMoney(cost.agent_commission, cost.currency)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#E8E6E1]">
                    <span className="text-[#5C615D]">Other Charges:</span>
                    <span className="font-medium text-[#4A4F4C]">{formatMoney(cost.other_charges, cost.currency)}</span>
                  </div>
                  {cost.gst != null && (
                    <div className="flex justify-between py-1 border-b border-[#E8E6E1]">
                      <span className="text-[#5C615D]">GST:</span>
                      <span className="font-medium text-[#4A4F4C]">{formatMoney(cost.gst, cost.currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 text-sm font-extrabold text-[#0E7A55]">
                    <span>Total Cost:</span>
                    <span>{formatMoney(cost.total_cost, cost.currency)}</span>
                  </div>
                  {cost.tds != null && (
                    <div className="flex justify-between pt-1 text-[11px] text-[#8A5200]">
                      <span>TDS (withheld from consideration):</span>
                      <span>{formatMoney(cost.tds, cost.currency)}</span>
                    </div>
                  )}
                </div>

                {(cost.breakdown_notes ?? []).length > 0 && (
                  <ul className="text-[11px] text-[#5C615D] space-y-1 list-disc pl-4">
                    {cost.breakdown_notes.map((note, i) => (
                      <li key={i}>{note}</li>
                    ))}
                  </ul>
                )}

                <p className="text-[11px] text-[#5C615D] text-center">
                  Statutory charges resolved from the jurisdiction pack
                  {cost.state_code ? ` (${cost.state_code})` : ''}; TDS is withheld from the consideration, not added.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Wishlist Note Modal */}
      {noteModalOpen && noteModalListingId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wishlist-note-modal-title"
          className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-lg animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Bookmark className="w-5 h-5 text-[#0E7A55] fill-current" />
                <h3 id="wishlist-note-modal-title" className="font-bold text-[#1D1F1E] text-base">
                  Private Wishlist Note
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setNoteModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                aria-label="Close note dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#5C615D]">
              Attach private notes to this property (e.g. renovation estimates, agent impressions, financing notes). Only visible to your account.
            </p>

            {noteError && (
              <div role="alert" className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {noteError}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="wishlist-note-input" className="block text-xs font-semibold text-[#4A4F4C]">
                Notes (max 2000 characters)
              </label>
              <textarea
                id="wishlist-note-input"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value.slice(0, 2000))}
                rows={4}
                placeholder="Write your private notes here..."
                className="w-full p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#1D1F1E] placeholder-[#5C615D] focus:ring-2 focus:ring-[#0E7A55] focus:border-transparent transition-all resize-none"
              />
              <div className="text-right text-[11px] text-[#5C615D]">
                {noteText.length} / 2000
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[#E8E6E1]">
              <button
                type="button"
                onClick={() => setNoteModalOpen(false)}
                className="px-3 py-1.5 rounded-xl border border-[#E8E6E1] text-xs font-semibold text-[#5C615D] hover:bg-[#F7F6F3] focus:ring-2 focus:ring-[#0E7A55]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveNote}
                disabled={noteSaving}
                className="px-4 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-md shadow-[#0E7A55]/10 flex items-center space-x-1.5 disabled:opacity-60 focus:ring-2 focus:ring-[#0E7A55]"
              >
                {noteSaving && <Loader2 className="w-3 h-3 animate-spin" />}
                <span>Save Note</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating comparison action bar (S08) */}
      {selectedForCompare.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#1D1F1E] text-white px-5 py-3 rounded-2xl shadow-2xl border border-[#3E4340] flex items-center space-x-4 animate-in slide-in-from-bottom-5 duration-200">
          <div className="text-xs font-medium">
            <span className="font-extrabold text-white underline">{selectedForCompare.length}</span> of 4 properties selected
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleOpenComparison}
              disabled={selectedForCompare.length < 2}
              className="px-3.5 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold shadow-md shadow-[#0E7A55]/20 flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55]"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Compare Properties</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedForCompare([])}
              className="px-2.5 py-1.5 rounded-xl border border-[#5C615D] hover:bg-[#2A2E2C] text-white hover:text-[#E8E6E1] text-xs font-medium transition-all focus:ring-2 focus:ring-[#0E7A55]"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Comparison Matrix Modal (S08) */}
      {compareModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="comparison-modal-title"
          className="fixed inset-0 z-50 bg-[#1D1F1E]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-6 border-b border-[#E8E6E1] flex items-center justify-between shrink-0">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <ArrowLeftRight className="w-5 h-5 text-[#0E7A55]" />
                  <h3 id="comparison-modal-title" className="font-bold text-[#1D1F1E] text-lg">
                    Property Comparison Matrix
                  </h3>
                </div>
                <p className="text-xs text-[#5C615D]">
                  Side-by-side analysis of the 7 sourced checks, specs, and estimated all-in acquisition cost.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                className="p-2 rounded-xl hover:bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                aria-label="Close comparison dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              {comparisonLoading && (
                <div className="py-16 text-center space-y-3">
                  <Loader2 className="w-8 h-8 text-[#0E7A55] animate-spin mx-auto" />
                  <p className="text-xs text-[#5C615D]">Loading comparison matrix...</p>
                </div>
              )}

              {comparisonError && !comparisonLoading && (
                <div role="alert" className="p-4 rounded-2xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                  {comparisonError}
                </div>
              )}

              {comparisonData && !comparisonLoading && (
                <div className="space-y-8">
                  {/* Property Summary Cards Grid */}
                  <div
                    className="grid gap-4"
                    style={{ gridTemplateColumns: `repeat(${comparisonData.properties.length}, minmax(0, 1fr))` }}
                  >
                    {comparisonData.properties.map((p) => {
                      const isLowestPrice = comparisonData.deltas.lowest_price_listing_id === p.listing_id;
                      const isLargestArea = comparisonData.deltas.largest_area_listing_id === p.listing_id;
                      const isMostVerified = comparisonData.deltas.highest_checks_passed_listing_id === p.listing_id;

                      return (
                        <div key={p.listing_id} className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-3 flex flex-col justify-between">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap gap-1">
                              {isLowestPrice && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                                  Lowest Price
                                </span>
                              )}
                              {isLargestArea && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                                  Largest Area
                                </span>
                              )}
                              {isMostVerified && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0E7A55] border border-[#AFD5C6]">
                                  Most Verified
                                </span>
                              )}
                            </div>
                            <h4 className="font-bold text-sm text-[#1D1F1E] line-clamp-2">{p.title}</h4>
                            <p className="text-xs text-[#5C615D] flex items-center space-x-1">
                              <MapPin className="w-3 h-3 text-[#5C615D]" />
                              <span>{p.city}, {p.country_code}</span>
                            </p>
                          </div>

                          <div className="pt-2 border-t border-[#E8E6E1]/60 space-y-1">
                            <div className="text-base font-extrabold text-[#1D1F1E]">
                              {formatMoney(p.asking_price, p.currency)}
                            </div>
                            <div className="text-[11px] text-[#5C615D] flex items-center justify-between">
                              <span>{p.bedrooms || 0} Beds · {p.bathrooms || 0} Baths</span>
                              <span>{p.carpet_area_sqft ? `${p.carpet_area_sqft} sqft` : 'N/A'}</span>
                            </div>
                            {p.notes && (
                              <div className="mt-2 p-2 rounded-lg bg-[#FFFFFF] border border-[#E8E6E1] text-[11px] text-[#4A4F4C] italic">
                                &ldquo;{p.notes}&rdquo;
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 1. Sourced Checks Comparison Matrix */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <ShieldCheck className="w-4 h-4 text-[#0E7A55]" />
                      <h4 className="font-bold text-sm text-[#1D1F1E]">The 7 Sourced Checks Matrix</h4>
                    </div>
                    <div className="border border-[#E8E6E1] rounded-2xl overflow-hidden bg-[#FFFFFF]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F7F6F3] border-b border-[#E8E6E1]">
                            <th className="p-3 font-semibold text-[#4A4F4C] w-1/4">Check Primitive</th>
                            {comparisonData.properties.map((p) => (
                              <th key={p.listing_id} className="p-3 font-semibold text-[#4A4F4C] text-center">
                                {p.title.slice(0, 20)}...
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8E6E1]">
                          {comparisonData.verification_matrix.map((row) => (
                            <tr key={row.key} className="hover:bg-[#FBFBFA]">
                              <td className="p-3 font-medium text-[#1D1F1E]">{row.label}</td>
                              {comparisonData.properties.map((p) => {
                                const check = row.checks_by_listing[p.listing_id];
                                return (
                                  <td key={p.listing_id} className="p-3 text-center">
                                    {check?.passed === true ? (
                                      <div className="inline-flex items-center space-x-1 text-[#0E7A55] font-semibold">
                                        <CheckCircle2 className="w-4 h-4" />
                                        <span>Verified</span>
                                      </div>
                                    ) : check?.passed === false ? (
                                      <div className="inline-flex items-center space-x-1 text-[#C03A2B] font-semibold">
                                        <XCircle className="w-4 h-4" />
                                        <span>Did not pass</span>
                                      </div>
                                    ) : (
                                      <div className="inline-flex items-center space-x-1 text-[#5C615D]">
                                        <Minus className="w-4 h-4" />
                                        <span>Not checked yet</span>
                                      </div>
                                    )}
                                    {check?.source && (
                                      <div className="text-[10px] text-[#5C615D] mt-0.5 truncate max-w-[150px] mx-auto">
                                        {check.source}
                                      </div>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 2. All-in Cost Comparison */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Calculator className="w-4 h-4 text-[#0E7A55]" />
                      <h4 className="font-bold text-sm text-[#1D1F1E]">True All-In Acquisition Cost (Estimate)</h4>
                    </div>
                    <div className="border border-[#E8E6E1] rounded-2xl overflow-hidden bg-[#FFFFFF]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F7F6F3] border-b border-[#E8E6E1]">
                            <th className="p-3 font-semibold text-[#4A4F4C] w-1/4">Cost Component</th>
                            {comparisonData.all_in_costs.map((c, idx) => (
                              <th key={c.listing_id} className="p-3 font-semibold text-[#4A4F4C] text-right">
                                Property {idx + 1}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8E6E1]">
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 text-[#4A4F4C]">Asking Price</td>
                            {comparisonData.all_in_costs.map((c) => (
                              <td key={c.listing_id} className="p-3 text-right font-medium text-[#1D1F1E]">
                                {formatMoney(c.property_price, c.currency)}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 text-[#4A4F4C]">Stamp Duty</td>
                            {comparisonData.all_in_costs.map((c) => (
                              <td key={c.listing_id} className="p-3 text-right text-[#4A4F4C]">
                                {formatMoney(c.stamp_duty, c.currency)}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 text-[#4A4F4C]">Registration Fee</td>
                            {comparisonData.all_in_costs.map((c) => (
                              <td key={c.listing_id} className="p-3 text-right text-[#4A4F4C]">
                                {formatMoney(c.registration_fee, c.currency)}
                              </td>
                            ))}
                          </tr>
                          {comparisonData.all_in_costs.some((c) => c.gst > 0) && (
                            <tr className="hover:bg-[#FBFBFA]">
                              <td className="p-3 text-[#4A4F4C]">GST (Under-Construction)</td>
                              {comparisonData.all_in_costs.map((c) => (
                                <td key={c.listing_id} className="p-3 text-right text-[#4A4F4C]">
                                  {formatMoney(c.gst, c.currency)}
                                </td>
                              ))}
                            </tr>
                          )}
                          <tr className="bg-[#E5F3EC]/40 font-bold border-t-2 border-[#E8E6E1]">
                            <td className="p-3 text-[#0A6346]">Estimated Total Cost</td>
                            {comparisonData.all_in_costs.map((c) => (
                              <td key={c.listing_id} className="p-3 text-right text-[#0A6346] text-sm font-extrabold">
                                {formatMoney(c.total_cost, c.currency)}
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <p className="text-[11px] text-[#5C615D] italic">
                      Estimate — verify before paying. Sourced from jurisdiction statutory schedules (sub-registrar and budget schedules).
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-[#E8E6E1] flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] text-[#1D1F1E] text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]"
              >
                Close Comparison
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
