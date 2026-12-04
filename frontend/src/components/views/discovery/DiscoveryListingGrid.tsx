import React from 'react';
import {
  ArrowLeftRight,
  Bath,
  Bed,
  Bookmark,
  Calculator,
  CalendarCheck,
  Coins,
  Compass,
  Edit,
  Edit3,
  Eye,
  FileCheck,
  Flag,
  Folder,
  Handshake,
  Loader2,
  MapPin,
  Maximize2,
  MessageSquare,
  Percent,
  QrCode,
  Scale,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { BuyerCollection, SavedListingItem } from '../../../types/api';
import { ListingItem, formatMoney, verificationLabel } from './discoveryTypes';

interface DiscoveryListingGridProps {
  filtered: ListingItem[];
  savedMap: Record<string, SavedListingItem>;
  savingListingIds: Record<string, boolean>;
  selectedForCompare: string[];
  collections: BuyerCollection[];
  deletingListingId: string | null;
  loading: boolean;
  error: string | null;
  totalListings: number;
  page: number;
  pageSize: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  onToggleCompare: (id: string) => void;
  onOpenNoteModal: (id: string) => void;
  onOpenReportModal: (listing: ListingItem) => void;
  onToggleSave: (id: string) => void;
  onAssignCollection: (listingId: string, collectionId: string | null) => void;
  onOpenPassport: (listing: ListingItem) => void;
  onOpenCost: (listing: ListingItem) => void;
  onOpenRentVsBuy: (listing: ListingItem) => void;
  onOpenViewingModal: (listing: ListingItem) => void;
  onOpenFinancialSchedule: (listing: ListingItem) => void;
  onOpenTitleChain: (listing: ListingItem) => void;
  onOpenFxRemittance: (listing: ListingItem) => void;
  onOpenBriefModal: (listing: ListingItem) => void;
  onOpenOfferModal: (listing: ListingItem) => void;
  onOpenEditModal: (listing: ListingItem) => void;
  onDeleteListing: (listing: ListingItem) => void;
}

export const DiscoveryListingGrid: React.FC<DiscoveryListingGridProps> = ({
  filtered,
  savedMap,
  savingListingIds,
  selectedForCompare,
  collections,
  deletingListingId,
  loading,
  error,
  totalListings,
  page,
  pageSize,
  setPage,
  onToggleCompare,
  onOpenNoteModal,
  onOpenReportModal,
  onToggleSave,
  onAssignCollection,
  onOpenPassport,
  onOpenCost,
  onOpenRentVsBuy,
  onOpenViewingModal,
  onOpenFinancialSchedule,
  onOpenTitleChain,
  onOpenFxRemittance,
  onOpenBriefModal,
  onOpenOfferModal,
  onOpenEditModal,
  onDeleteListing,
}) => (
  <>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {filtered.map((l) => {
        const p = l.property;
        const area = p?.carpet_area_sqft ?? p?.built_up_area_sqft ?? null;
        const ppsf = l.price_per_sqft ?? (area ? l.asking_price / area : null);
        const savedItem = savedMap[l.id];
        const isSaved = Boolean(savedItem);
        const isSaving = Boolean(savingListingIds[l.id]);
        return (
          <div
            key={l.id}
            className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl overflow-hidden hover:border-[#0E7A55]/40 hover:-translate-y-0.5 hover:shadow-xl transition-all duration-200 flex flex-col group shadow-md"
          >
            <div className="px-4 py-3 bg-[#F7F6F3] border-b border-[#E8E6E1] flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-[#FFFFFF] text-[#0A6346] border border-[#AFD5C6] flex items-center space-x-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Trust {p?.is_verified ? Math.round(p.trust_score) : '—'}</span>
                </span>
                <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]">
                  {verificationLabel(p?.verification_level)}
                </span>
                {(l.is_promoted || l.featured) && (
                  <span
                    title="Paid promotion / Bid placement — organic verification trust score is 100% independent"
                    className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider border bg-[#FDF2E2] text-[#8A5200] border-[#EBD3A8] flex items-center space-x-1"
                  >
                    <Sparkles className="w-3 h-3 text-[#8A5200]" />
                    <span>SPONSORED</span>
                  </span>
                )}
                <span className="text-[10px] text-[#5C615D]">· No photo</span>
              </div>

              <div className="flex items-center space-x-1 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleCompare(l.id);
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
                      onOpenNoteModal(l.id);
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
                    onOpenReportModal(l);
                  }}
                  title="Report issue with listing"
                  aria-label={`Report issue with ${p?.title || 'property'}`}
                  className="p-1.5 rounded-lg bg-[#FFFFFF]/90 hover:bg-[#FFFFFF] text-[#5C615D] hover:text-[#C03A2B] border border-[#E8E6E1] shadow-sm transition-all focus:ring-2 focus:ring-[#C03A2B] focus:ring-offset-1"
                >
                  <Flag className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSave(l.id);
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

                <div className="mt-2.5 flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#E5F3EC]/50 border border-[#AFD5C6] text-[10.5px]">
                  <div className="flex items-center space-x-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#0E7A55]" />
                    <span className="font-bold text-[#0A6346]">7-Check Dossier:</span>
                    <span className="text-[#0E7A55] font-semibold">{p?.is_verified ? '100% Sourced' : 'Checks Recorded'}</span>
                  </div>
                  <span className="px-1.5 py-0.5 rounded bg-white font-mono text-[10px] text-[#0A6346] border border-[#AFD5C6]">
                    AVM Validated
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#F7F6F3] border border-[#E8E6E1] text-[10.5px]">
                  <span className="text-[#5C615D] font-medium flex items-center space-x-1">
                    <ShieldCheck className="w-3 h-3 text-[#0E7A55]" />
                    <span>RERA / Authority:</span>
                  </span>
                  <span className="font-semibold text-[#1D1F1E] font-mono truncate max-w-[170px]">
                    {p?.rera_id ? `${p.rera_authority || 'RERA'} #${p.rera_id}` : 'Unregistered / Not Checked'}
                  </span>
                </div>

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

                {isSaved && collections.length > 0 && (
                  <div className="mt-2.5 flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#E5F3EC]/40 border border-[#AFD5C6] text-[10.5px]">
                    <span className="text-[#0A6346] font-semibold flex items-center space-x-1">
                      <Folder className="w-3 h-3 text-[#0E7A55]" />
                      <span>Collection:</span>
                    </span>
                    <select
                      value={savedItem?.collection_id || ''}
                      onChange={(e) => onAssignCollection(l.id, e.target.value || null)}
                      className="bg-white border border-[#AFD5C6] rounded px-1.5 py-0.5 text-xs text-[#1D1F1E] font-medium"
                    >
                      <option value="">General Wishlist</option>
                      {collections.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                )}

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

              <div className="space-y-2 pt-2 border-t border-[#E8E6E1]">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenPassport(l)}
                    className="py-2 px-3 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#E8E6E1] text-xs font-semibold text-[#4A4F4C] flex items-center justify-center space-x-1.5 active:scale-95 transition-transform focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <QrCode className="w-3.5 h-3.5 text-[#0E7A55]" />
                    <span>Passport</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenCost(l)}
                    className="py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-xs font-semibold text-white flex items-center justify-center space-x-1.5 shadow-md shadow-[#0E7A55]/10 active:scale-95 transition-transform focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    <span>All-In Cost</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenRentVsBuy(l)}
                    className="py-1.5 px-2.5 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] border border-[#AFD5C6] text-xs font-bold text-[#0A6346] flex items-center justify-center space-x-1 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <Percent className="w-3.5 h-3.5 text-[#0E7A55]" />
                    <span>Rent vs Buy</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenViewingModal(l)}
                    className="py-1.5 px-2.5 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] flex items-center justify-center space-x-1 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <CalendarCheck className="w-3.5 h-3.5 text-[#0E7A55]" />
                    <span>Request Viewing</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenFinancialSchedule(l)}
                  className="w-full py-1.5 px-2.5 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                >
                  <Calculator className="w-3.5 h-3.5 text-[#0E7A55]" />
                  <span>Payment Plan &amp; Benchmarks</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenTitleChain(l)}
                  className="w-full py-1.5 px-2.5 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                >
                  <Scale className="w-3.5 h-3.5 text-[#0E7A55]" />
                  <span>15-Yr Chain of Title &amp; Liens</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenFxRemittance(l)}
                  className="w-full py-1.5 px-2.5 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                >
                  <Coins className="w-3.5 h-3.5 text-[#0E7A55]" />
                  <span>Cross-Border FX &amp; Wire Desk</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenBriefModal(l)}
                  className="w-full py-1.5 px-2.5 rounded-xl bg-[#FFFFFF] hover:bg-[#F7F6F3] border border-[#E8E6E1] text-[11px] font-semibold text-[#5C615D] flex items-center justify-center space-x-1 transition-colors"
                >
                  <FileCheck className="w-3.5 h-3.5 text-[#0E7A55]" />
                  <span>Shared Deal Assumptions &amp; Brief</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenOfferModal(l)}
                  className="w-full py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center justify-center space-x-1.5 shadow-sm active:scale-95 transition-all focus:ring-2 focus:ring-[#0E7A55]"
                >
                  <Handshake className="w-3.5 h-3.5" />
                  <span>Make Digital Offer (LOI)</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-dashed border-[#E8E6E1]">
                <button
                  type="button"
                  onClick={() => onOpenEditModal(l)}
                  className="py-1.5 px-3 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#E8E6E1] text-xs font-semibold text-[#4A4F4C] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                >
                  <Edit className="w-3.5 h-3.5 text-[#0E7A55]" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteListing(l)}
                  disabled={deletingListingId === l.id}
                  className="py-1.5 px-3 rounded-xl bg-[#FBE9E6] hover:bg-[#F8D7DA] border border-[#E7BDB7] text-xs font-semibold text-[#C03A2B] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#C03A2B]"
                >
                  {deletingListingId === l.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>

    {!loading && !error && totalListings > 0 && (
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#5C615D]">
        <span>
          Showing {filtered.length === 0 ? 0 : (page - 1) * pageSize + 1}–
          {Math.min((page - 1) * pageSize + filtered.length, totalListings)} of {totalListings} active database listings
        </span>
        <div className="flex items-center space-x-2">
          <button
            type="button"
            aria-label="Previous listings page"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 rounded-lg bg-[#F7F6F3] border border-[#E8E6E1] text-[#1D1F1E] font-medium disabled:opacity-40"
          >
            Previous
          </button>
          <span className="font-mono text-[#1D1F1E]">
            Page {page} of {Math.max(1, Math.ceil(totalListings / pageSize))}
          </span>
          <button
            type="button"
            aria-label="Next listings page"
            disabled={page >= Math.ceil(totalListings / pageSize)}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1.5 rounded-lg bg-[#F7F6F3] border border-[#E8E6E1] text-[#1D1F1E] font-medium disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    )}
  </>
);
