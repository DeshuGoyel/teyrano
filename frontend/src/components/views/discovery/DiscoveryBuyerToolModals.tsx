import React from 'react';
import {
  CalendarCheck, FileCheck, Flag, FolderPlus, Handshake, Percent, X,
} from 'lucide-react';
import type { RentVsBuyResponse } from '../../../types/api';
import { FinancialScheduleView } from '../FinancialScheduleView';
import { TitleChainGraphModal } from '../TitleChainGraphModal';
import { FxRemittanceDeskView } from '../FxRemittanceDeskView';
import { formatMoney, ListingItem } from './discoveryTypes';

export interface RentInputsState {
  monthlyRent: number;
  downPaymentPct: number;
  loanRatePct: number;
  tenureYears: number;
  maintenanceCost: number;
}

interface DiscoveryBuyerToolModalsProps {
  showNewCollectionModal: boolean;
  onSetShowNewCollectionModal: (open: boolean) => void;
  newCollectionName: string;
  onSetNewCollectionName: (v: string) => void;
  newCollectionDesc: string;
  onSetNewCollectionDesc: (v: string) => void;
  collectionLoading: boolean;
  onCreateCollection: (e: React.FormEvent) => void;
  showFinancialScheduleModal: boolean;
  onSetShowFinancialScheduleModal: (open: boolean) => void;
  financialScheduleListing: ListingItem | null;
  titleChainListing: ListingItem | null;
  onSetTitleChainListing: (l: ListingItem | null) => void;
  fxListing: ListingItem | null;
  onSetFxListing: (l: ListingItem | null) => void;
  showRentVsBuyModal: boolean;
  onSetShowRentVsBuyModal: (open: boolean) => void;
  rentVsBuyListing: ListingItem | null;
  rentInputs: RentInputsState;
  onSetRentInputs: React.Dispatch<React.SetStateAction<RentInputsState>>;
  rentVsBuyResult: RentVsBuyResponse | null;
  rentVsBuyLoading: boolean;
  rentVsBuyError: string | null;
  onComputeRentVsBuy: () => void;
  showViewingModal: boolean;
  onSetShowViewingModal: (open: boolean) => void;
  viewingListing: ListingItem | null;
  viewingType: 'in_person' | 'virtual_video';
  onSetViewingType: (v: 'in_person' | 'virtual_video') => void;
  viewingSlot1: string;
  onSetViewingSlot1: (v: string) => void;
  viewingSlot2: string;
  onSetViewingSlot2: (v: string) => void;
  viewingNotes: string;
  onSetViewingNotes: (v: string) => void;
  viewingSending: boolean;
  viewingError: string | null;
  onSendViewingRequest: (e: React.FormEvent) => void;
  showBriefModal: boolean;
  onSetShowBriefModal: (open: boolean) => void;
  briefListing: ListingItem | null;
  briefConsideration: number;
  onSetBriefConsideration: (v: number) => void;
  briefDepositPct: number;
  onSetBriefDepositPct: (v: number) => void;
  briefHandover: string;
  onSetBriefHandover: (v: string) => void;
  briefInventory: string;
  onSetBriefInventory: (v: string) => void;
  briefNotes: string;
  onSetBriefNotes: (v: string) => void;
  briefSaving: boolean;
  briefError: string | null;
  onSaveBrief: (e: React.FormEvent) => void;
  showReportModal: boolean;
  onSetShowReportModal: (open: boolean) => void;
  reportingListing: ListingItem | null;
  reportCategory: 'misleading_pricing' | 'fake_photos' | 'wrong_status' | 'unauthorized_broker' | 'title_dispute' | 'other';
  onSetReportCategory: (v: 'misleading_pricing' | 'fake_photos' | 'wrong_status' | 'unauthorized_broker' | 'title_dispute' | 'other') => void;
  reportDetails: string;
  onSetReportDetails: (v: string) => void;
  reportSubmitting: boolean;
  reportError: string | null;
  onSubmitReport: (e: React.FormEvent) => void;
  showOfferModal: boolean;
  onSetShowOfferModal: (open: boolean) => void;
  offerListing: ListingItem | null;
  offerAmount: number;
  onSetOfferAmount: (v: number) => void;
  earnestPercent: number;
  onSetEarnestPercent: (v: number) => void;
  financingType: 'cash' | 'mortgage' | 'mixed';
  onSetFinancingType: (v: 'cash' | 'mortgage' | 'mixed') => void;
  mortgagePreApproved: boolean;
  onSetMortgagePreApproved: (v: boolean) => void;
  validityHours: number;
  onSetValidityHours: (v: number) => void;
  offerConditions: string[];
  onSetOfferConditions: React.Dispatch<React.SetStateAction<string[]>>;
  offerNotes: string;
  onSetOfferNotes: (v: string) => void;
  offerSubmitting: boolean;
  offerError: string | null;
  onSubmitOffer: (e: React.FormEvent) => void;
}

export const DiscoveryBuyerToolModals: React.FC<DiscoveryBuyerToolModalsProps> = ({
  showNewCollectionModal,
  onSetShowNewCollectionModal,
  newCollectionName,
  onSetNewCollectionName,
  newCollectionDesc,
  onSetNewCollectionDesc,
  collectionLoading,
  onCreateCollection,
  showFinancialScheduleModal,
  onSetShowFinancialScheduleModal,
  financialScheduleListing,
  titleChainListing,
  onSetTitleChainListing,
  fxListing,
  onSetFxListing,
  showRentVsBuyModal,
  onSetShowRentVsBuyModal,
  rentVsBuyListing,
  rentInputs,
  onSetRentInputs,
  rentVsBuyResult,
  rentVsBuyLoading,
  rentVsBuyError,
  onComputeRentVsBuy,
  showViewingModal,
  onSetShowViewingModal,
  viewingListing,
  viewingType,
  onSetViewingType,
  viewingSlot1,
  onSetViewingSlot1,
  viewingSlot2,
  onSetViewingSlot2,
  viewingNotes,
  onSetViewingNotes,
  viewingSending,
  viewingError,
  onSendViewingRequest,
  showBriefModal,
  onSetShowBriefModal,
  briefListing,
  briefConsideration,
  onSetBriefConsideration,
  briefDepositPct,
  onSetBriefDepositPct,
  briefHandover,
  onSetBriefHandover,
  briefInventory,
  onSetBriefInventory,
  briefNotes,
  onSetBriefNotes,
  briefSaving,
  briefError,
  onSaveBrief,
  showReportModal,
  onSetShowReportModal,
  reportingListing,
  reportCategory,
  onSetReportCategory,
  reportDetails,
  onSetReportDetails,
  reportSubmitting,
  reportError,
  onSubmitReport,
  showOfferModal,
  onSetShowOfferModal,
  offerListing,
  offerAmount,
  onSetOfferAmount,
  earnestPercent,
  onSetEarnestPercent,
  financingType,
  onSetFinancingType,
  mortgagePreApproved,
  onSetMortgagePreApproved,
  validityHours,
  onSetValidityHours,
  offerConditions,
  onSetOfferConditions,
  offerNotes,
  onSetOfferNotes,
  offerSubmitting,
  offerError,
  onSubmitOffer,
}) => {
  return (
    <>
      {/* Modal 1: New Collection / Folder Modal (Slice A) */}
      {showNewCollectionModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <FolderPlus className="w-4 h-4 text-[#0E7A55]" />
                <h3 className="font-bold text-sm text-[#1D1F1E]">Create Private Collection</h3>
              </div>
              <button
                type="button"
                aria-label="Close collection modal"
                onClick={() => onSetShowNewCollectionModal(false)}
                className="p-1 rounded-lg text-[#5C615D] hover:text-[#1D1F1E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={onCreateCollection} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Collection Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mumbai Shortlist, Downtown Dubai Picks"
                  value={newCollectionName}
                  onChange={(e) => onSetNewCollectionName(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Notes / Description (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="Private criteria for this folder..."
                  value={newCollectionDesc}
                  onChange={(e) => onSetNewCollectionDesc(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>
              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => onSetShowNewCollectionModal(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={collectionLoading || !newCollectionName.trim()}
                  className="px-4 py-1.5 rounded-xl bg-[#0E7A55] text-white text-xs font-bold hover:bg-[#0A6346] disabled:opacity-50"
                >
                  {collectionLoading ? 'Creating…' : 'Create Folder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Financial Schedule & Price Benchmark Modal (Slice S39) */}
      {showFinancialScheduleModal && financialScheduleListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-4xl w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
            <FinancialScheduleView
              initialPrice={financialScheduleListing.asking_price}
              initialCurrency={financialScheduleListing.currency || 'INR'}
              initialCountry={financialScheduleListing.property?.country_code || 'IN'}
              initialCity={financialScheduleListing.property?.city || 'Mumbai'}
              initialAreaSqft={financialScheduleListing.property?.built_up_area_sqft || financialScheduleListing.property?.carpet_area_sqft || 1200}
              onClose={() => onSetShowFinancialScheduleModal(false)}
            />
          </div>
        </div>
      )}

      {/* Modal: 15-Year Chain-of-Title & Encumbrance Graph (Slice S40) */}
      {titleChainListing && (
        <TitleChainGraphModal
          isOpen={!!titleChainListing}
          propertyId={titleChainListing.property?.id || titleChainListing.id}
          propertyTitle={titleChainListing.property?.title}
          city={titleChainListing.property?.city || undefined}
          onClose={() => onSetTitleChainListing(null)}
        />
      )}

      {/* Modal: Cross-Border FX & Remittance Planner (Slice S41) */}
      {fxListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-4xl w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
            <FxRemittanceDeskView
              initialTargetAmount={fxListing.asking_price}
              initialTargetCurrency={fxListing.currency || 'INR'}
              initialSourceCurrency={fxListing.currency === 'AED' ? 'USD' : 'AED'}
              initialPropertyCountry={fxListing.property?.country_code || 'IN'}
              onClose={() => onSetFxListing(null)}
            />
          </div>
        </div>
      )}

      {/* Modal 2: Rent-vs-Buy Calculator Modal (Slice A) */}
      {showRentVsBuyModal && rentVsBuyListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Percent className="w-5 h-5 text-[#0E7A55]" />
                <div>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Rent vs. Buy Financial Analysis</h3>
                  <span className="text-[11px] text-[#5C615D]">{rentVsBuyListing.property?.title}</span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close rent vs buy modal"
                onClick={() => onSetShowRentVsBuyModal(false)}
                className="p-1 rounded-lg text-[#5C615D] hover:text-[#1D1F1E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs">
              <div>
                <label className="text-[10px] uppercase font-bold text-[#5C615D] block mb-1">Estimated Rent / Mo</label>
                <input
                  type="number"
                  value={rentInputs.monthlyRent}
                  onChange={(e) => onSetRentInputs((prev) => ({ ...prev, monthlyRent: Number(e.target.value) }))}
                  className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-[#D4D0C7] bg-white font-semibold"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-[#5C615D] block mb-1">Down Payment %</label>
                <input
                  type="number"
                  value={rentInputs.downPaymentPct}
                  onChange={(e) => onSetRentInputs((prev) => ({ ...prev, downPaymentPct: Number(e.target.value) }))}
                  className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-[#D4D0C7] bg-white font-semibold"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-[#5C615D] block mb-1">Loan Interest %</label>
                <input
                  type="number"
                  step="0.1"
                  value={rentInputs.loanRatePct}
                  onChange={(e) => onSetRentInputs((prev) => ({ ...prev, loanRatePct: Number(e.target.value) }))}
                  className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-[#D4D0C7] bg-white font-semibold"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-[#5C615D] block mb-1">Tenure (Years)</label>
                <input
                  type="number"
                  value={rentInputs.tenureYears}
                  onChange={(e) => onSetRentInputs((prev) => ({ ...prev, tenureYears: Number(e.target.value) }))}
                  className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-[#D4D0C7] bg-white font-semibold"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-[#5C615D] block mb-1">Maintenance / Mo</label>
                <input
                  type="number"
                  value={rentInputs.maintenanceCost}
                  onChange={(e) => onSetRentInputs((prev) => ({ ...prev, maintenanceCost: Number(e.target.value) }))}
                  className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-[#D4D0C7] bg-white font-semibold"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={onComputeRentVsBuy}
                  disabled={rentVsBuyLoading}
                  className="w-full py-1.5 px-3 rounded-lg bg-[#0E7A55] text-white text-xs font-bold hover:bg-[#0A6346] shadow-sm disabled:opacity-50"
                >
                  {rentVsBuyLoading ? 'Calculating…' : 'Compute'}
                </button>
              </div>
            </div>

            {rentVsBuyError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                {rentVsBuyError}
              </div>
            )}

            {rentVsBuyResult && (
              <div className="space-y-3 animate-in fade-in">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-xl bg-[#E5F3EC]/50 border border-[#AFD5C6]">
                    <span className="text-[10px] font-bold uppercase text-[#0A6346] block">Monthly EMI</span>
                    <span className="text-base font-extrabold text-[#1D1F1E] font-mono">
                      {formatMoney(rentVsBuyResult.monthly_emi, rentVsBuyListing.currency)}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] font-bold uppercase text-[#5C615D] block">Total Monthly Cost</span>
                    <span className="text-base font-extrabold text-[#1D1F1E] font-mono">
                      {formatMoney(rentVsBuyResult.total_monthly_buy_cost, rentVsBuyListing.currency)}
                    </span>
                    <span className="text-[10px] text-[#5C615D] block">(EMI + Maintenance)</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] font-bold uppercase text-[#5C615D] block">Breakeven Year</span>
                    <span className="text-base font-extrabold text-[#0E7A55] font-mono">
                      {rentVsBuyResult.breakeven_year ? `Year ${rentVsBuyResult.breakeven_year}` : 'Beyond 10 Years'}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-xs space-y-1">
                  <span className="font-bold text-[#1D1F1E] block">Recommendation:</span>
                  <p className="text-[#4A4F4C]">{rentVsBuyResult.recommendation}</p>
                </div>

                <div className="p-3 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-[11px] text-[#8A5200]">
                  <strong>Statutory Caveat:</strong> {rentVsBuyResult.caveat}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal 3: Request Viewing Modal (Slice B) */}
      {showViewingModal && viewingListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <CalendarCheck className="w-5 h-5 text-[#0E7A55]" />
                <div>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Request a Viewing</h3>
                  <span className="text-[11px] text-[#5C615D]">{viewingListing.property?.title}</span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close viewing request modal"
                onClick={() => onSetShowViewingModal(false)}
                className="p-1 rounded-lg text-[#5C615D] hover:text-[#1D1F1E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#E5F3EC]/60 border border-[#AFD5C6] text-[11px] text-[#0A6346]">
              <strong>Human-Gated Workflow:</strong> Zero auto-booking. Your request is sent directly to the licensed host agent to confirm, reschedule, or decline.
            </div>

            <form onSubmit={onSendViewingRequest} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Viewing Format</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onSetViewingType('in_person')}
                    className={`p-2 rounded-xl border text-center font-semibold transition-all ${
                      viewingType === 'in_person'
                        ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346]'
                        : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D]'
                    }`}
                  >
                    In-Person Site Visit
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetViewingType('virtual_video')}
                    className={`p-2 rounded-xl border text-center font-semibold transition-all ${
                      viewingType === 'virtual_video'
                        ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346]'
                        : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D]'
                    }`}
                  >
                    Virtual Video Walk
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Preferred Slot 1 *</label>
                <input
                  type="datetime-local"
                  required
                  value={viewingSlot1}
                  onChange={(e) => onSetViewingSlot1(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Alternate Slot 2 (Optional)</label>
                <input
                  type="datetime-local"
                  value={viewingSlot2}
                  onChange={(e) => onSetViewingSlot2(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Notes for Host Agent</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Please arrange access to the terrace and parking bay."
                  value={viewingNotes}
                  onChange={(e) => onSetViewingNotes(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              {viewingError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {viewingError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => onSetShowViewingModal(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={viewingSending || !viewingSlot1}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] text-white text-xs font-bold hover:bg-[#0A6346] shadow-sm disabled:opacity-50"
                >
                  {viewingSending ? 'Submitting…' : 'Submit Viewing Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 4: Property Brief & Shared Assumptions Modal (Slice A) */}
      {showBriefModal && briefListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <FileCheck className="w-5 h-5 text-[#0E7A55]" />
                <div>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Shared Deal Assumptions &amp; Brief</h3>
                  <span className="text-[11px] text-[#5C615D]">{briefListing.property?.title}</span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close deal brief modal"
                onClick={() => onSetShowBriefModal(false)}
                className="p-1 rounded-lg text-[#5C615D] hover:text-[#1D1F1E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={onSaveBrief} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Target Consideration</label>
                  <input
                    type="number"
                    value={briefConsideration}
                    onChange={(e) => onSetBriefConsideration(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Earnest Deposit %</label>
                  <input
                    type="number"
                    value={briefDepositPct}
                    onChange={(e) => onSetBriefDepositPct(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Proposed Handover Date</label>
                <input
                  type="date"
                  value={briefHandover}
                  onChange={(e) => onSetBriefHandover(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Included Inventory (Comma separated)</label>
                <textarea
                  rows={2}
                  value={briefInventory}
                  onChange={(e) => onSetBriefInventory(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Private Negotiation Notes</label>
                <textarea
                  rows={2}
                  placeholder="Shared conditions or prerequisites..."
                  value={briefNotes}
                  onChange={(e) => onSetBriefNotes(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              {briefError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {briefError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => onSetShowBriefModal(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={briefSaving}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] text-white text-xs font-bold hover:bg-[#0A6346] shadow-sm disabled:opacity-50"
                >
                  {briefSaving ? 'Saving…' : 'Record Deal Assumptions'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 5: Report Listing Modal (Slice C Anti-Griefing) */}
      {showReportModal && reportingListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Flag className="w-5 h-5 text-[#C03A2B]" />
                <div>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Report Listing</h3>
                  <span className="text-[11px] text-[#5C615D]">{reportingListing.property?.title}</span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close report modal"
                onClick={() => onSetShowReportModal(false)}
                className="p-1 rounded-lg text-[#5C615D] hover:text-[#1D1F1E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#E5F3EC]/50 border border-[#AFD5C6] text-[11px] text-[#0A6346]">
              <strong>Anti-Griefing Guard:</strong> Submitting a report queues it for human platform review. It will NEVER automatically hide the listing.
            </div>

            <form onSubmit={onSubmitReport} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Reason Category *</label>
                <select
                  value={reportCategory}
                  onChange={(e) => onSetReportCategory(e.target.value as typeof reportCategory)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                >
                  <option value="misleading_pricing">Misleading Pricing</option>
                  <option value="fake_photos">Fake or Irrelevant Photos</option>
                  <option value="wrong_status">Wrong Status (Already Sold / Unavailable)</option>
                  <option value="unauthorized_broker">Unauthorized Broker / Agent</option>
                  <option value="title_dispute">Suspected Title / Legal Dispute</option>
                  <option value="other">Other Issue</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Details &amp; Evidence *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe specifically what is incorrect or misleading..."
                  value={reportDetails}
                  onChange={(e) => onSetReportDetails(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              {reportError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {reportError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => onSetShowReportModal(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reportSubmitting || !reportDetails.trim()}
                  className="px-5 py-2 rounded-xl bg-[#C03A2B] text-white text-xs font-bold hover:bg-[#A93226] shadow-sm disabled:opacity-50"
                >
                  {reportSubmitting ? 'Submitting…' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Digital Offer (LOI) Submission Modal */}
      {showOfferModal && offerListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Handshake className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Make a Digital Offer (LOI)</h3>
              </div>
              <button
                type="button"
                onClick={() => onSetShowOfferModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
              <span className="text-[10px] uppercase font-bold text-[#5C615D] tracking-wider block">Target Property</span>
              <h4 className="font-bold text-sm text-[#1D1F1E]">
                {offerListing.property?.title || `Listing ${offerListing.id.slice(0, 8)}`}
              </h4>
              <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E8E6E1]">
                <span className="text-[#5C615D]">Official Asking Price:</span>
                <span className="font-bold text-[#1D1F1E]">
                  {formatMoney(offerListing.asking_price, offerListing.currency)}
                </span>
              </div>
            </div>

            <form onSubmit={onSubmitOffer} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Your Offer Amount ({offerListing.currency}) *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={1}
                    required
                    value={offerAmount}
                    onChange={(e) => onSetOfferAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono font-bold focus:ring-2 focus:ring-[#0E7A55]"
                  />
                  {offerListing.asking_price > 0 && offerAmount > 0 && (
                    <span
                      className={`absolute right-3 top-2.5 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        offerAmount >= offerListing.asking_price
                          ? 'bg-[#E5F3EC] text-[#0A6346]'
                          : 'bg-[#FDF2E2] text-[#8A5200]'
                      }`}
                    >
                      {offerAmount === offerListing.asking_price
                        ? '100% of Ask'
                        : `${Math.round(((offerAmount - offerListing.asking_price) / offerListing.asking_price) * 100)}% vs Ask`}
                    </span>
                  )}
                </div>
              </div>

              {/* Earnest Money Escrow Deposit */}
              <div className="p-3 bg-[#E5F3EC]/40 border border-[#AFD5C6] rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0A6346]">Earnest Escrow Deposit</span>
                  <span className="font-mono font-bold text-xs text-[#0A6346]">
                    {formatMoney(Math.round((offerAmount * earnestPercent) / 100), offerListing.currency)} ({earnestPercent}%)
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  {[5, 10, 15, 20].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => onSetEarnestPercent(pct)}
                      className={`flex-1 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                        earnestPercent === pct
                          ? 'bg-[#0E7A55] text-white border-[#0E7A55]'
                          : 'bg-white text-[#4A4F4C] border-[#AFD5C6] hover:bg-[#E5F3EC]'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-[#0A6346] leading-relaxed">
                  <strong>Non-custodial rule:</strong> Earnest money is deposited ONLY with a licensed escrow partner upon seller acceptance. Teyrano never holds customer funds.
                </p>
              </div>

              {/* Financing Type */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Financing Mode</label>
                  <select
                    value={financingType}
                    onChange={(e) => onSetFinancingType(e.target.value as typeof financingType)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                  >
                    <option value="cash">All Cash (No Loan)</option>
                    <option value="mortgage">Bank Mortgage Loan</option>
                    <option value="mixed">Mixed (Cash + Loan)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Offer Validity</label>
                  <select
                    value={validityHours}
                    onChange={(e) => onSetValidityHours(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                  >
                    <option value={24}>24 Hours</option>
                    <option value={48}>48 Hours</option>
                    <option value={72}>72 Hours (Standard)</option>
                    <option value={168}>7 Days</option>
                  </select>
                </div>
              </div>

              {financingType !== 'cash' && (
                <div className="flex items-center space-x-2">
                  <input
                    id="mortgage-preapproved"
                    type="checkbox"
                    checked={mortgagePreApproved}
                    onChange={(e) => onSetMortgagePreApproved(e.target.checked)}
                    className="rounded text-[#0E7A55] focus:ring-[#0E7A55]"
                  />
                  <label htmlFor="mortgage-preapproved" className="text-xs text-[#1D1F1E]">
                    I have a formal bank mortgage pre-approval letter
                  </label>
                </div>
              )}

              {/* Contingencies & Conditions */}
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1.5">
                  Standard Protection Contingencies
                </label>
                <div className="space-y-1.5 bg-[#F7F6F3] p-2.5 rounded-xl border border-[#E8E6E1]">
                  {[
                    'Subject to 7-Check Sourced Title Report passing',
                    'Subject to Physical On-Site Inspection clearance',
                    'Subject to Bank Mortgage Approval within 21 days',
                  ].map((cond) => {
                    const isChecked = offerConditions.includes(cond);
                    return (
                      <label key={cond} className="flex items-center space-x-2 text-[11px] text-[#4A4F4C]">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              onSetOfferConditions((prev) => [...prev, cond]);
                            } else {
                              onSetOfferConditions((prev) => prev.filter((c) => c !== cond));
                            }
                          }}
                          className="rounded text-[#0E7A55] focus:ring-[#0E7A55]"
                        />
                        <span>{cond}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Buyer Notes &amp; Special Conditions (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Target possession by end of next quarter, request furniture inclusion..."
                  value={offerNotes}
                  onChange={(e) => onSetOfferNotes(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              {offerError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {offerError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => onSetShowOfferModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D] hover:bg-[#E8E6E1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={offerSubmitting || offerAmount <= 0}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-md shadow-[#0E7A55]/15 flex items-center space-x-1.5 disabled:opacity-50"
                >
                  {offerSubmitting ? (
                    <span>Submitting Offer…</span>
                  ) : (
                    <>
                      <Handshake className="w-3.5 h-3.5" />
                      <span>Submit Digital Offer</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
