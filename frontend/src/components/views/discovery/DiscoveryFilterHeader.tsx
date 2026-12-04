import React from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Bookmark,
  Building,
  Images,
  LayoutGrid,
  Map,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ListingItem } from './discoveryTypes';

interface DiscoveryFilterHeaderProps {
  userPresent: boolean;
  onOpenAdd: () => void;
  onOpenMyDrafts: () => void;
  cities: string[];
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  viewMode: 'grid' | 'map';
  setViewMode: (mode: 'grid' | 'map') => void;
  filtered: ListingItem[];
  selectedMapListingId: string | null;
  setSelectedMapListingId: (id: string) => void;
  error: string | null;
  bookmarkError: string | null;
  onDismissBookmarkError: () => void;
  noEvidenceYet: boolean;
  loading: boolean;
  showBuyerGuide: boolean;
  onDismissBuyerGuide: () => void;
  showSavedOnly: boolean;
  setShowSavedOnly: React.Dispatch<React.SetStateAction<boolean>>;
  savedCount: number;
  selectedForCompare: string[];
  onOpenComparison: () => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  setPage: (page: number) => void;
  bedroomOptions: string[];
  selectedBhk: string;
  setSelectedBhk: (bhk: string) => void;
  comparisonError: string | null;
  onDismissComparisonError: () => void;
}

export const DiscoveryFilterHeader: React.FC<DiscoveryFilterHeaderProps> = ({
  userPresent,
  onOpenAdd,
  onOpenMyDrafts,
  cities,
  selectedCity,
  setSelectedCity,
  viewMode,
  setViewMode,
  filtered,
  selectedMapListingId,
  setSelectedMapListingId,
  error,
  bookmarkError,
  onDismissBookmarkError,
  noEvidenceYet,
  loading,
  showBuyerGuide,
  onDismissBuyerGuide,
  showSavedOnly,
  setShowSavedOnly,
  savedCount,
  selectedForCompare,
  onOpenComparison,
  searchTerm,
  setSearchTerm,
  setPage,
  bedroomOptions,
  selectedBhk,
  setSelectedBhk,
  comparisonError,
  onDismissComparisonError,
}) => (
  <>
    <div className="flex flex-wrap items-center gap-3 justify-end">
        <button
          type="button"
          onClick={onOpenAdd}
          className="px-4 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-[#0E7A55]/15 transition-all focus:ring-2 focus:ring-[#0E7A55] focus:ring-offset-2 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Add Listing</span>
        </button>

        {userPresent && (
          <button
            type="button"
            onClick={onOpenMyDrafts}
            className="px-3.5 py-2 rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] hover:bg-[#F7F6F3] text-[#1D1F1E] text-xs font-semibold flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55] focus:ring-offset-2"
          >
            <Images className="w-4 h-4 text-[#0E7A55]" />
            <span>My Drafts &amp; Go Live</span>
          </button>
        )}

        <div className="flex flex-wrap items-center gap-2 bg-[#F7F6F3] p-1.5 rounded-xl border border-[#E8E6E1]">
          {cities.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => setSelectedCity(city)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all focus:ring-2 focus:ring-[#0E7A55] ${
                selectedCity === city
                  ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                  : 'text-[#5C615D] hover:text-[#4A4F4C]'
              }`}
            >
              {city}
            </button>
          ))}
        </div>

        <div className="flex items-center bg-[#F7F6F3] p-1 rounded-xl border border-[#E8E6E1]">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="Grid view"
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55] ${
              viewMode === 'grid'
                ? 'bg-[#FFFFFF] text-[#0A6346] shadow-sm border border-[#D4D0C7]'
                : 'text-[#5C615D] hover:text-[#1D1F1E]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode('map');
              if (filtered.length > 0 && !selectedMapListingId && filtered[0]) {
                setSelectedMapListingId(filtered[0].id);
              }
            }}
            aria-label="Interactive map view"
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55] ${
              viewMode === 'map'
                ? 'bg-[#FFFFFF] text-[#0A6346] shadow-sm border border-[#D4D0C7]'
                : 'text-[#5C615D] hover:text-[#1D1F1E]'
            }`}
          >
            <Map className="w-3.5 h-3.5" />
            <span>Map View</span>
          </button>
        </div>
      </div>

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
          onClick={onDismissBookmarkError}
          className="text-xs font-semibold underline ml-2 hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#C03A2B]"
        >
          Dismiss
        </button>
      </div>
    )}

    {noEvidenceYet && !loading && (
      <div className="flex items-center space-x-2 px-3 py-2 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-[#8A5200] text-[11px]">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
        <span>
          Sample inventory — no listing is verified yet; badges show stored verification level (a dash means unmeasured).
        </span>
      </div>
    )}

    {showBuyerGuide && (
      <div
        data-testid="buyer-onboarding-strip"
        className="px-4 py-2.5 rounded-xl bg-[#E5F3EC]/50 border border-[#AFD5C6] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#1D1F1E]">
          <span className="font-bold text-[#0A6346]">How Teyrano Works:</span>
          <span>1. Inspect 7-Check Passport</span>
          <span className="text-[#5C615D]">&rarr;</span>
          <span>2. Compare All-In Cost &amp; ML Forecast</span>
          <span className="text-[#5C615D]">&rarr;</span>
          <span>3. Submit Digital Offer &amp; Close in 5-Step Escrow</span>
        </div>
        <button
          type="button"
          onClick={onDismissBuyerGuide}
          className="text-[11px] font-semibold text-[#0A6346] hover:underline self-start sm:self-center shrink-0"
        >
          Dismiss
        </button>
      </div>
    )}

    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
      <button
        type="button"
        onClick={() => {
          setSelectedCity('All');
          setShowSavedOnly(false);
        }}
        className="text-left px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] hover:border-[#0E7A55]/40 hover:shadow-md transition-all group flex items-center justify-between"
      >
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5C615D] block">
            Matching Homes
          </span>
          <span className="text-lg font-extrabold text-[#1D1F1E] group-hover:text-[#0A6346] transition-colors">
            {filtered.length}
          </span>
        </div>
        <Building className="w-4 h-4 text-[#5C615D] group-hover:text-[#0E7A55]" />
      </button>
      <button
        type="button"
        onClick={() => setViewMode(viewMode === 'grid' ? 'map' : 'grid')}
        className="text-left px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] hover:border-[#0E7A55]/40 hover:shadow-md transition-all group flex items-center justify-between"
      >
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5C615D] block">
            Active Markets
          </span>
          <span className="text-lg font-extrabold text-[#1D1F1E] group-hover:text-[#0A6346] transition-colors">
            {Math.max(0, cities.length - 1)} Cities
          </span>
        </div>
        <MapPin className="w-4 h-4 text-[#5C615D] group-hover:text-[#0E7A55]" />
      </button>
      <button
        type="button"
        onClick={() => setShowSavedOnly((prev) => !prev)}
        className={`text-left px-3.5 py-2.5 rounded-xl border transition-all hover:shadow-md flex items-center justify-between ${
          showSavedOnly
            ? 'bg-[#E5F3EC] border-[#AFD5C6]'
            : 'bg-[#FFFFFF] border-[#E8E6E1] hover:border-[#0E7A55]/40'
        }`}
      >
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5C615D] block">
            Saved Shortlist
          </span>
          <span className="text-lg font-extrabold text-[#0A6346]">
            {savedCount}
          </span>
        </div>
        <Bookmark className="w-4 h-4 text-[#0E7A55]" />
      </button>
      <button
        type="button"
        onClick={() => {
          if (selectedForCompare.length >= 2) onOpenComparison();
        }}
        className={`text-left px-3.5 py-2.5 rounded-xl border transition-all flex items-center justify-between ${
          selectedForCompare.length >= 2
            ? 'bg-[#E5F3EC] border-[#AFD5C6] hover:shadow-md cursor-pointer'
            : 'bg-[#FFFFFF] border-[#E8E6E1] opacity-90'
        }`}
      >
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5C615D] block">
            Compare Matrix
          </span>
          <span className="text-lg font-extrabold text-[#1D1F1E]">
            {selectedForCompare.length}/4
          </span>
        </div>
        <ArrowLeftRight className="w-4 h-4 text-[#5C615D]" />
      </button>
    </div>

    <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
      <div className="flex items-center space-x-2 flex-1 min-w-[240px] bg-[#F7F6F3] px-3.5 py-2 rounded-xl border border-[#E8E6E1]">
        <Search className="w-4 h-4 text-[#5C615D]" />
        <input
          type="text"
          aria-label="Search listings by title, city, or society"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setPage(1);
          }}
          placeholder="Search locality, society name (e.g. Sector 50, Marina, Camellias)..."
          className="bg-transparent border-none text-xs text-[#4A4F4C] placeholder-[#5C615D] w-full"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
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

        {selectedForCompare.length > 0 && (
          <button
            type="button"
            onClick={onOpenComparison}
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
          {bedroomOptions.map((bhk) => (
            <button
              key={bhk}
              type="button"
              onClick={() => setSelectedBhk(bhk)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border focus:ring-2 focus:ring-[#0E7A55] ${
                selectedBhk === bhk
                  ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346]'
                  : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D]'
              }`}
            >
              {bhk === 'All' ? 'Any' : `${bhk} BHK`}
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
          onClick={onDismissComparisonError}
          className="p-1 hover:text-[#9A2D20] focus:ring-2 focus:ring-[#0E7A55]"
          aria-label="Dismiss comparison alert"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    )}

    {loading && <div className="text-xs text-[#5C615D]">Loading live listings…</div>}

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

    {!loading && !error && filtered.length === 0 && !(showSavedOnly && savedCount === 0) && (
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-8 text-center space-y-2 shadow-xl">
        <Building className="w-6 h-6 text-[#5C615D] mx-auto" />
        <h3 className="text-sm font-bold text-[#4A4F4C]">
          {showSavedOnly ? 'No matching saved homes' : 'No active listings found'}
        </h3>
        <p className="text-xs text-[#5C615D] max-w-md mx-auto">
          {showSavedOnly
            ? 'None of your bookmarked homes match the current search or filters.'
            : 'There are no active listings matching these filters. Sellers publish listings from the listing API; the catalogue only ever shows real, active inventory.'}
        </p>
      </div>
    )}
  </>
);
