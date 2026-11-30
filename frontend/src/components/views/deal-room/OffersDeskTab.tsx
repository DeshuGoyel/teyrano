import React, { useCallback, useEffect, useState } from 'react';
import {
  Calculator, CheckCircle2, FileCheck2, Handshake, Landmark, Scale, ShieldCheck, X,
} from 'lucide-react';
import { api } from '../../../services/apiClient';
import { errorMessage } from '../../../lib/errors';
import type { MortgagePreApprovalResponse } from '../../../types/api';
import { formatDate, formatMoney, humanize } from './dealRoomFormatters';

export interface OfferItem {
  id: string;
  listing_id: string;
  buyer_id: string;
  agent_id?: string | null;
  offer_amount: number;
  currency: string;
  conditions?: string[] | null;
  financing_type?: string | null;
  mortgage_pre_approval: boolean;
  earnest_money_amount?: number | null;
  validity_hours: number;
  status: string;
  response_note?: string | null;
  submitted_at: string;
  responded_at?: string | null;
}

export interface DealRoomSummary {
  id: string;
  offer_id?: string | null;
}

interface OffersDeskTabProps {
  dealRoomId: string | null;
  agreedPrice?: number;
  userId?: string;
  offers: OfferItem[];
  offersLoading: boolean;
  offersError: string | null;
  rooms: DealRoomSummary[];
  onReloadOffers: () => Promise<void>;
  onReloadRooms: () => Promise<DealRoomSummary[]>;
  onSelectRoom: (roomId: string) => void;
  onOpenEscrowTab: () => void;
  onError: (msg: string | null) => void;
}

/** Tab 1: Formal Digital Offers & Letters of Intent + S60 Cross-Border Mortgage Eligibility & Underwriting Desk. */
export const OffersDeskTab: React.FC<OffersDeskTabProps> = ({
  dealRoomId,
  agreedPrice,
  userId,
  offers,
  offersLoading,
  offersError,
  rooms,
  onReloadOffers,
  onReloadRooms,
  onSelectRoom,
  onOpenEscrowTab,
  onError,
}) => {
  const [offerActionBusy, setOfferActionBusy] = useState<string | null>(null);

  // Counter offer modal
  const [showCounterModal, setShowCounterModal] = useState(false);
  const [counterTargetOffer, setCounterTargetOffer] = useState<OfferItem | null>(null);
  const [counterAmount, setCounterAmount] = useState<number>(0);
  const [counterNote, setCounterNote] = useState('');
  const [counterValidity, setCounterValidity] = useState(72);
  const [counterSubmitting, setCounterSubmitting] = useState(false);
  const [counterError, setCounterError] = useState<string | null>(null);

  // Cross-Border Mortgage Eligibility & Pre-Approval Desk (S60)
  const [mortgageRecord, setMortgageRecord] = useState<MortgagePreApprovalResponse | null>(null);
  const [mortgageLoading, setMortgageLoading] = useState(false);
  const [mortgageError, setMortgageError] = useState<string | null>(null);
  const [mortgageIncomeInput, setMortgageIncomeInput] = useState<number>(120000);
  const [mortgageEmiInput, setMortgageEmiInput] = useState<number>(1500);
  const [mortgageRequestedLoanInput, setMortgageRequestedLoanInput] = useState<number>(350000);
  const [mortgageTenorInput, setMortgageTenorInput] = useState<number>(240);
  const [calculatingMortgage, setCalculatingMortgage] = useState(false);
  const [submittingMortgage, setSubmittingMortgage] = useState(false);

  // Load Mortgage Pre-Approval (S60)
  const loadMortgagePreApproval = useCallback(async (roomId: string) => {
    setMortgageLoading(true);
    setMortgageError(null);
    try {
      const res = await api.getMortgagePreApproval(roomId);
      setMortgageRecord(res);
      if (res) {
        setMortgageIncomeInput(res.annual_income_usd || 120000);
        setMortgageEmiInput(res.existing_emi_usd || 1500);
        setMortgageRequestedLoanInput(res.requested_loan_amount_usd || 350000);
        setMortgageTenorInput(res.eligible_tenor_months || 240);
      }
    } catch (err) {
      setMortgageError(errorMessage(err, 'Could not load mortgage pre-approval eligibility.'));
    } finally {
      setMortgageLoading(false);
    }
  }, []);

  const handleCalculateMortgage = async () => {
    if (!dealRoomId || calculatingMortgage) return;
    setCalculatingMortgage(true);
    setMortgageError(null);
    try {
      const updated = await api.calculateMortgageEligibility(dealRoomId, {
        jurisdiction: 'in',
        employment_type: 'expat_nri',
        annual_income_usd: Number(mortgageIncomeInput) || 120000,
        existing_emi_usd: Number(mortgageEmiInput) || 1500,
        property_value_usd: agreedPrice || 500000,
        requested_loan_amount_usd: Number(mortgageRequestedLoanInput) || 350000,
        eligible_tenor_months: Number(mortgageTenorInput) || 240,
      });
      setMortgageRecord(updated);
    } catch (err) {
      setMortgageError(errorMessage(err, 'Failed to calculate mortgage underwriting.'));
    } finally {
      setCalculatingMortgage(false);
    }
  };

  const handleSubmitMortgageBank = async () => {
    if (!dealRoomId || submittingMortgage) return;
    setSubmittingMortgage(true);
    setMortgageError(null);
    try {
      const updated = await api.updateMortgageStatus(dealRoomId, {
        pre_approval_status: 'submitted_to_bank',
        partner_bank_name: 'ICICI NRI Home Loans & Emirates NBD',
        notes: 'Underwriting dossier submitted to partner bank credit team.',
      });
      setMortgageRecord(updated);
    } catch (err) {
      setMortgageError(errorMessage(err, 'Failed to submit mortgage application.'));
    } finally {
      setSubmittingMortgage(false);
    }
  };

  const handleOpenDealRoomForOffer = async (offer: OfferItem) => {
    setOfferActionBusy(offer.id);
    onError(null);
    try {
      const existing = rooms.find((r) => r.offer_id === offer.id);
      if (existing) {
        onSelectRoom(existing.id);
        onOpenEscrowTab();
        return;
      }
      const created = (await api.createDealRoom({
        listing_id: offer.listing_id,
        offer_id: offer.id,
      })) as DealRoomSummary;
      await onReloadRooms();
      if (created?.id) onSelectRoom(created.id);
      onOpenEscrowTab();
    } catch (err) {
      onError(errorMessage(err, 'Could not open Deal Room for this accepted offer.'));
    } finally {
      setOfferActionBusy(null);
    }
  };

  const handleRespondOffer = async (offerId: string, accept: boolean) => {
    setOfferActionBusy(offerId);
    onError(null);
    try {
      await api.respondToOffer(offerId, accept);
      await onReloadOffers();
      if (accept) {
        const refreshedRooms = await onReloadRooms();
        const existing = refreshedRooms.find((r) => r.offer_id === offerId);
        if (existing) {
          onSelectRoom(existing.id);
        } else {
          const acceptedOffer = offers.find((o) => o.id === offerId);
          if (acceptedOffer) {
            const created = (await api.createDealRoom({
              listing_id: acceptedOffer.listing_id,
              offer_id: acceptedOffer.id,
            })) as DealRoomSummary;
            await onReloadRooms();
            if (created?.id) onSelectRoom(created.id);
          }
        }
      }
    } catch (err) {
      onError(errorMessage(err, `Failed to ${accept ? 'accept' : 'decline'} offer.`));
    } finally {
      setOfferActionBusy(null);
    }
  };

  const handleOpenCounter = (offer: OfferItem) => {
    setCounterTargetOffer(offer);
    setCounterAmount(offer.offer_amount);
    setCounterNote('');
    setCounterValidity(72);
    setCounterError(null);
    setShowCounterModal(true);
  };

  const handleSubmitCounter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!counterTargetOffer) return;
    setCounterSubmitting(true);
    setCounterError(null);
    try {
      await api.counterOffer(counterTargetOffer.id, {
        offer_amount: counterAmount,
        response_note: counterNote,
        validity_hours: counterValidity,
      });
      setShowCounterModal(false);
      await onReloadOffers();
    } catch (err) {
      setCounterError(errorMessage(err, 'Failed to submit counter offer.'));
    } finally {
      setCounterSubmitting(false);
    }
  };

  useEffect(() => {
    if (!dealRoomId) return;
    loadMortgagePreApproval(dealRoomId);
  }, [dealRoomId, loadMortgagePreApproval]);

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
          <div>
            <h3 className="font-bold text-sm text-[#1D1F1E]">Formal Digital Offers &amp; Letters of Intent</h3>
            <p className="text-xs text-[#5C615D]">
              Party-scoped offer ledger. Acceptance enters transaction mode and unlocks escrow milestones.
            </p>
          </div>
          <span className="text-xs font-mono text-[#0E7A55] bg-[#E5F3EC] px-2.5 py-1 rounded-lg">
            {offers.length} recorded offer(s)
          </span>
        </div>

        {offersLoading && <div className="text-xs text-[#5C615D]">Loading offers ledger…</div>}

        {offersError && (
          <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            {offersError}
          </div>
        )}

        {!offersLoading && offers.length === 0 && (
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-8 text-center space-y-2 shadow-xl">
            <Handshake className="w-8 h-8 text-[#5C615D] mx-auto opacity-70" />
            <h3 className="text-sm font-bold text-[#4A4F4C]">No offers on file yet</h3>
            <p className="text-xs text-[#5C615D] max-w-md mx-auto">
              Buyers can submit a formal digital offer from any listing card or detail view. When an offer is submitted,
              both buyer and seller can review, counter, or accept it here.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {offers.map((offer) => {
            const isSentByMe = offer.buyer_id === userId;
            const isPending = offer.status.toLowerCase() === 'pending';
            const isAccepted = offer.status.toLowerCase() === 'accepted';
            const isCountered = offer.status.toLowerCase() === 'countered';

            return (
              <div
                key={offer.id}
                className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-5 shadow-md hover:border-[#AFD5C6] transition-all space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                      Offer #{offer.id.slice(0, 8)}
                    </span>
                    <div className="flex items-center space-x-1.5">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                          isAccepted
                            ? 'bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]'
                            : isPending
                            ? 'bg-[#FDF2E2] text-[#8A5200] border-[#EBD3A8]'
                            : isCountered
                            ? 'bg-[#E5F3EC] text-[#0E7A55] border-[#AFD5C6]'
                            : 'bg-[#FBE9E6] text-[#C03A2B] border-[#E7BDB7]'
                        }`}
                      >
                        {offer.status}
                      </span>
                      <span className="text-[9.5px] text-[#5C615D]">
                        {isSentByMe ? '• Sent by Me' : '• Inbound Offer'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#5C615D] block">Offered Purchase Price</span>
                    <span className="text-xl font-extrabold text-[#1D1F1E]">
                      {formatMoney(offer.offer_amount, offer.currency)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                    <div className="p-2 bg-[#F7F6F3] rounded-xl border border-[#E8E6E1]">
                      <span className="text-[9.5px] text-[#5C615D] block">Earnest Escrow</span>
                      <span className="font-bold text-[#0A6346]">
                        {formatMoney(offer.earnest_money_amount, offer.currency)}
                      </span>
                    </div>
                    <div className="p-2 bg-[#F7F6F3] rounded-xl border border-[#E8E6E1]">
                      <span className="text-[9.5px] text-[#5C615D] block">Financing Mode</span>
                      <span className="font-bold text-[#1D1F1E] capitalize">
                        {offer.financing_type || 'Unspecified'}
                        {offer.mortgage_pre_approval && ' (Pre-approved)'}
                      </span>
                    </div>
                  </div>

                  {offer.conditions && offer.conditions.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <span className="text-[9.5px] font-bold text-[#5C615D] uppercase">Contingencies</span>
                      <div className="flex flex-wrap gap-1">
                        {offer.conditions.map((c, i) => (
                          <span key={i} className="text-[10px] px-2 py-0.5 rounded-md bg-[#F7F6F3] border border-[#E8E6E1] text-[#4A4F4C]">
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {offer.response_note && (
                    <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs space-y-0.5">
                      <span className="text-[9.5px] font-bold text-[#5C615D] block">Seller Note:</span>
                      <p className="italic text-[#1D1F1E]">{offer.response_note}</p>
                    </div>
                  )}

                  <div className="text-[10px] text-[#5C615D] flex items-center justify-between pt-1 border-t border-[#E8E6E1]">
                    <span>Submitted: {formatDate(offer.submitted_at)}</span>
                    <span>Validity: {offer.validity_hours}h</span>
                  </div>
                </div>

                {/* Actions for Inbound Offers (Seller Side) */}
                {!isSentByMe && isPending && (
                  <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-[#E8E6E1]">
                    <button
                      type="button"
                      disabled={offerActionBusy === offer.id}
                      onClick={() => handleRespondOffer(offer.id, true)}
                      className="py-1.5 px-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center justify-center space-x-1 shadow-sm disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Accept</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenCounter(offer)}
                      className="py-1.5 px-2 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] border border-[#AFD5C6] text-xs font-bold text-[#0A6346] flex items-center justify-center space-x-1"
                    >
                      <Handshake className="w-3.5 h-3.5" />
                      <span>Counter</span>
                    </button>
                    <button
                      type="button"
                      disabled={offerActionBusy === offer.id}
                      onClick={() => handleRespondOffer(offer.id, false)}
                      className="py-1.5 px-2 rounded-xl bg-[#FBE9E6] hover:bg-[#F8D7DA] border border-[#E7BDB7] text-xs font-bold text-[#C03A2B] flex items-center justify-center space-x-1 disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Decline</span>
                    </button>
                  </div>
                )}

                {isAccepted && (
                  <div className="pt-2 border-t border-[#E8E6E1]">
                    <button
                      type="button"
                      disabled={offerActionBusy === offer.id}
                      onClick={() => void handleOpenDealRoomForOffer(offer)}
                      className="w-full py-1.5 px-3 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] text-[#0A6346] border border-[#AFD5C6] text-xs font-bold flex items-center justify-center space-x-1.5 disabled:opacity-50"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>
                        {rooms.some((r) => r.offer_id === offer.id)
                          ? 'Offer Accepted · Open Deal Room'
                          : 'Offer Accepted · Create & Open Deal Room'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ----------------- S60: Cross-Border Mortgage Eligibility & Pre-Approval Desk ----------------- */}
        <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
            <div>
              <div className="flex items-center space-x-2">
                <Landmark className="w-4 h-4 text-[#0E7A55]" />
                <h4 className="font-bold text-sm text-[#1D1F1E]">Cross-Border Mortgage Eligibility &amp; Underwriting Desk</h4>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                  S60 Pre-Approval
                </span>
              </div>
              <p className="text-xs text-[#5C615D] mt-0.5">
                Indicative borrowing capacity, foreign income assessment, and partner bank underwriting pre-qualification dossiers.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                Status: {mortgageRecord ? humanize(mortgageRecord.pre_approval_status) : 'Draft'}
              </span>
              <button
                type="button"
                data-testid="submit-mortgage-bank-btn"
                disabled={submittingMortgage || mortgageLoading}
                onClick={handleSubmitMortgageBank}
                className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
              >
                <FileCheck2 className={`w-3.5 h-3.5 ${submittingMortgage ? 'animate-spin' : ''}`} />
                <span>{submittingMortgage ? 'Submitting…' : 'Submit Pre-Approval to Partner Bank'}</span>
              </button>
            </div>
          </div>

          {mortgageLoading && (
            <div className="text-xs text-[#5C615D] py-4 text-center">Loading mortgage pre-approval underwriting…</div>
          )}

          {mortgageError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {mortgageError}
            </div>
          )}

          {mortgageRecord && typeof mortgageRecord.indicative_ltv_pct === 'number' && (
            <div className="space-y-4">
              {/* Underwriting Parameters & Simulator */}
              <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-[#F7F6F3] pb-2">
                  <span className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider">NRI / Expat Underwriting Inputs</span>
                  <button
                    type="button"
                    data-testid="calculate-mortgage-btn"
                    disabled={calculatingMortgage}
                    onClick={handleCalculateMortgage}
                    className="py-1 px-3 rounded-lg bg-[#E5F3EC] hover:bg-[#D1EADC] text-[#0A6346] border border-[#AFD5C6] text-xs font-bold flex items-center space-x-1 transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                  >
                    <Calculator className={`w-3.5 h-3.5 ${calculatingMortgage ? 'animate-spin' : ''}`} />
                    <span>{calculatingMortgage ? 'Calculating…' : 'Recalculate Underwriting'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="text-[11px] text-[#5C615D] font-medium block mb-1">Annual Foreign Income (USD)</label>
                    <input
                      type="number"
                      value={mortgageIncomeInput}
                      onChange={(e) => setMortgageIncomeInput(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]/20 focus:border-[#0E7A55]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-[#5C615D] font-medium block mb-1">Existing Monthly Obligations (USD)</label>
                    <input
                      type="number"
                      value={mortgageEmiInput}
                      onChange={(e) => setMortgageEmiInput(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]/20 focus:border-[#0E7A55]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-[#5C615D] font-medium block mb-1">Requested Loan Amount (USD)</label>
                    <input
                      type="number"
                      value={mortgageRequestedLoanInput}
                      onChange={(e) => setMortgageRequestedLoanInput(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]/20 focus:border-[#0E7A55]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-[#5C615D] font-medium block mb-1">Tenor (Months)</label>
                    <input
                      type="number"
                      value={mortgageTenorInput}
                      onChange={(e) => setMortgageTenorInput(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]/20 focus:border-[#0E7A55]"
                    />
                  </div>
                </div>
              </div>

              {/* Underwriting Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
                <div>
                  <span className="text-[#5C615D] block text-[11px]">Max Eligible Loan</span>
                  <span className="font-bold text-[#0A6346] text-sm">
                    {formatMoney(mortgageRecord.max_eligible_loan_amount_usd, 'USD')}
                  </span>
                </div>
                <div>
                  <span className="text-[#5C615D] block text-[11px]">Indicative LTV Ratio</span>
                  <span className="font-bold text-[#1D1F1E] text-sm">
                    {mortgageRecord.indicative_ltv_pct.toFixed(1)}%
                  </span>
                </div>
                <div>
                  <span className="text-[#5C615D] block text-[11px]">FOIR / Debt Burden</span>
                  <span className="font-bold text-[#1D1F1E] text-sm">
                    {mortgageRecord.foir_pct.toFixed(1)}%
                  </span>
                </div>
                <div>
                  <span className="text-[#5C615D] block text-[11px]">Indicative Benchmark Rate</span>
                  <span className="font-bold text-[#1D1F1E] text-sm">
                    {mortgageRecord.indicative_interest_rate_pct.toFixed(2)}% p.a.
                  </span>
                </div>
              </div>

              {/* Partner Bank & Dossier Info */}
              <div className="p-3.5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Underwriting Bank Partner</span>
                  <strong className="text-sm text-[#1D1F1E]">{mortgageRecord.partner_bank_name}</strong>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Dossier Reference</span>
                  <span className="font-mono text-xs text-[#0E7A55]">{mortgageRecord.dossier_reference || 'DOSSIER-PENDING'}</span>
                </div>
              </div>

              {/* Statutory Honesty Disclaimer */}
              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{mortgageRecord.disclaimer}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Counter Offer Modal */}
      {showCounterModal && counterTargetOffer && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Handshake className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Submit Counter Offer</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCounterModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs">
              <span className="text-[#5C615D] block">Buyer&apos;s Initial Offer:</span>
              <span className="font-bold text-[#1D1F1E] text-sm">
                {formatMoney(counterTargetOffer.offer_amount, counterTargetOffer.currency)}
              </span>
            </div>

            <form onSubmit={handleSubmitCounter} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Your Counter Price ({counterTargetOffer.currency}) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={counterAmount}
                  onChange={(e) => setCounterAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono font-bold focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Validity (Hours)</label>
                <select
                  value={counterValidity}
                  onChange={(e) => setCounterValidity(Number(e.target.value))}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                >
                  <option value={24}>24 Hours</option>
                  <option value={48}>48 Hours</option>
                  <option value={72}>72 Hours</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Seller Notes / Terms</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Willing to meet midway if closing happens this month..."
                  value={counterNote}
                  onChange={(e) => setCounterNote(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              {counterError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {counterError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowCounterModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={counterSubmitting || counterAmount <= 0}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-sm"
                >
                  {counterSubmitting ? 'Submitting…' : 'Send Counter Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
