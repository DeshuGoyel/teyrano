import React from 'react';
import { Calculator, Bookmark, X, Loader2, ArrowLeftRight } from 'lucide-react';
import { AllInCost, ListingItem, formatMoney } from './discoveryTypes';

interface DiscoveryCostAndCompareModalsProps {
  showCostModal: boolean;
  onCloseCostModal: () => void;
  activeListing: ListingItem | null;
  costLoading: boolean;
  costError: string | null;
  cost: AllInCost | null;
  noteModalOpen: boolean;
  noteModalListingId: string | null;
  onCloseNoteModal: () => void;
  noteError: string | null;
  noteText: string;
  onSetNoteText: (v: string) => void;
  noteSaving: boolean;
  onSaveNote: () => void;
  selectedForCompare: string[];
  listings: ListingItem[];
  onToggleCompare: (id: string) => void;
  onOpenComparison: () => void;
  onClearCompare: () => void;
}

export const DiscoveryCostAndCompareModals: React.FC<DiscoveryCostAndCompareModalsProps> = ({
  showCostModal,
  onCloseCostModal,
  activeListing,
  costLoading,
  costError,
  cost,
  noteModalOpen,
  noteModalListingId,
  onCloseNoteModal,
  noteError,
  noteText,
  onSetNoteText,
  noteSaving,
  onSaveNote,
  selectedForCompare,
  listings,
  onToggleCompare,
  onOpenComparison,
  onClearCompare,
}) => (
  <>
    {showCostModal && activeListing && (
      <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-lg animate-in zoom-in-95 duration-200 max-h-[85vh] overflow-y-auto">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
            <div className="flex items-center space-x-2">
              <Calculator className="w-5 h-5 text-[#0E7A55]" />
              <h3 className="font-bold text-[#1D1F1E] text-base">All-In Acquisition Cost</h3>
            </div>
            <button
              onClick={onCloseCostModal}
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
              onClick={onCloseNoteModal}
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
              onChange={(e) => onSetNoteText(e.target.value.slice(0, 2000))}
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
              onClick={onCloseNoteModal}
              className="px-3 py-1.5 rounded-xl border border-[#E8E6E1] text-xs font-semibold text-[#5C615D] hover:bg-[#F7F6F3] focus:ring-2 focus:ring-[#0E7A55]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSaveNote}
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

    {selectedForCompare.length > 0 && (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#1D1F1E] text-white px-4 py-3 rounded-2xl shadow-2xl border border-[#3E4340] flex flex-wrap sm:flex-nowrap items-center gap-3 animate-in slide-in-from-bottom-5 duration-200 max-w-2xl w-[92vw] sm:w-auto justify-between">
        <div className="flex items-center space-x-2 overflow-x-auto py-0.5">
          {[0, 1, 2].map((idx) => {
            const id = selectedForCompare[idx];
            const match = id ? listings.find((l) => l.id === id) : null;
            if (id && match) {
              return (
                <div
                  key={id}
                  className="flex items-center space-x-1.5 bg-[#2A2E2C] border border-[#0E7A55] px-2.5 py-1 rounded-xl text-xs font-semibold text-white whitespace-nowrap"
                >
                  <span className="text-[#0E7A55] text-[10px] uppercase font-bold">Slot {idx + 1}</span>
                  <span className="max-w-[110px] truncate text-white">{match.property?.title || 'Selected'}</span>
                  <button
                    type="button"
                    onClick={() => onToggleCompare(id)}
                    className="text-[#5C615D] hover:text-white p-0.5 rounded focus:ring-2 focus:ring-[#0E7A55]"
                    aria-label={`Remove ${match.property?.title || 'property'} from comparison`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            }
            return (
              <div
                key={`empty-${idx}`}
                className="flex items-center space-x-1 border border-dashed border-[#5C615D] px-2.5 py-1 rounded-xl text-xs text-[#5C615D] whitespace-nowrap"
              >
                <span>Slot {idx + 1} · empty</span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            type="button"
            onClick={onOpenComparison}
            disabled={selectedForCompare.length < 2}
            className="px-3.5 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold shadow-md shadow-[#0E7A55]/20 flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55]"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>{selectedForCompare.length < 2 ? 'Select 2-3 homes' : `Compare (${selectedForCompare.length})`}</span>
          </button>
          <button
            type="button"
            onClick={onClearCompare}
            className="px-2.5 py-1.5 rounded-xl border border-[#5C615D] hover:bg-[#2A2E2C] text-white hover:text-[#E8E6E1] text-xs font-medium transition-all focus:ring-2 focus:ring-[#0E7A55]"
          >
            Clear
          </button>
        </div>
      </div>
    )}
  </>
);
