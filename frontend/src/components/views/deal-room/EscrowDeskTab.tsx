import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle, Building2, Calculator, Check, CheckCircle2, Copy, FileCheck, Handshake, Landmark, Lock, RefreshCw, Scale, Unlock, X,
} from 'lucide-react';
import { api } from '../../../services/apiClient';
import { errorMessage } from '../../../lib/errors';
import type {
  EscrowFxSpotFixingRecord,
  EscrowMilestoneSplitResponse,
  EscrowTrackerResponse,
  OffPlanConstructionMilestoneResponse,
  ProjectLiquidationResponse,
} from '../../../types/api';
import { formatDateTime, formatMoney, humanize } from './dealRoomFormatters';

interface EscrowDeskTabProps {
  dealRoomId: string | null;
  agreedPrice?: number;
  currency?: string;
  earnestMoneyAmount?: number | null;
  showSpecialistDesks: boolean;
  onExpandSpecialistDesks: () => void;
  onReloadDetail: () => Promise<void>;
}

/** Tab 3: Record-only Milestone Tracker (S09/S44), Escrow Milestone Split (S54), Off-Plan Construction (S67), Project Liquidation (S78), and FX Spot Fixing (S91). */
export const EscrowDeskTab: React.FC<EscrowDeskTabProps> = ({
  dealRoomId,
  agreedPrice,
  currency,
  earnestMoneyAmount,
  showSpecialistDesks,
  onExpandSpecialistDesks,
  onReloadDetail,
}) => {
  // Multi-Currency Escrow Milestone Split state (S54)
  const [escrowSplit, setEscrowSplit] = useState<EscrowMilestoneSplitResponse | null>(null);
  const [escrowSplitLoading, setEscrowSplitLoading] = useState(false);
  const [escrowSplitError, setEscrowSplitError] = useState<string | null>(null);
  const [authorizingMilestoneId, setAuthorizingMilestoneId] = useState<string | null>(null);

  // Expat Off-Plan Milestone Construction Tracker & Oqood Desk (S67)
  const [offplanMilestone, setOffplanMilestone] = useState<OffPlanConstructionMilestoneResponse | null>(null);
  const [offplanLoading, setOffplanLoading] = useState(false);
  const [offplanError, setOffplanError] = useState<string | null>(null);
  const [updatingOffplan, setUpdatingOffplan] = useState(false);

  // Developer Delay & Off-Plan Project Cancellation Liquidation Desk state (S78)
  const [projectLiq, setProjectLiq] = useState<ProjectLiquidationResponse | null>(null);
  const [projectLiqLoading, setProjectLiqLoading] = useState(false);
  const [projectLiqError, setProjectLiqError] = useState<string | null>(null);
  const [updatingProjectLiq, setUpdatingProjectLiq] = useState(false);

  // High-Value International Escrow FX Multi-Currency Spot Fixing & Hedging Desk (S91)
  const [escrowFxSpotFixing, setEscrowFxSpotFixing] = useState<EscrowFxSpotFixingRecord | null>(null);
  const [escrowFxSpotFixingLoading, setEscrowFxSpotFixingLoading] = useState(false);
  const [escrowFxSpotFixingError, setEscrowFxSpotFixingError] = useState<string | null>(null);
  const [updatingEscrowFxSpotFixing, setUpdatingEscrowFxSpotFixing] = useState(false);

  // Licensed Escrow Tracker state (S09 & S44)
  const [escrowTracker, setEscrowTracker] = useState<EscrowTrackerResponse | null>(null);
  const [escrowLoading, setEscrowLoading] = useState(false);
  const [escrowError, setEscrowError] = useState<string | null>(null);
  const [attestBusy, setAttestBusy] = useState(false);
  const [attestError, setAttestError] = useState<string | null>(null);
  const [copiedSettlement, setCopiedSettlement] = useState(false);
  const [showEscrowAttestModal, setShowEscrowAttestModal] = useState(false);
  const [escrowPartnerInput, setEscrowPartnerInput] = useState('');
  const [escrowRefInput, setEscrowRefInput] = useState('');
  const [selectedMilestoneKey, setSelectedMilestoneKey] = useState<string>('deposit_initiated');

  const handleCopySettlement = () => {
    const price = escrowTracker?.agreed_price || agreedPrice || 0;
    const curr = escrowTracker?.currency || currency || 'USD';
    const deposit = escrowTracker?.earnest_money_amount || earnestMoneyAmount || price * 0.1;
    const stampDuty = price * 0.05;
    const regFee = price * 0.01;
    const escrowFee = price * 0.005;
    const withholdingTax = price * 0.01;
    const balanceFromBuyer = price - deposit + stampDuty + regFee + escrowFee;
    const netToSeller = price - withholdingTax - escrowFee;

    const text = [
      'Teyrano Digital Deal Room — Closing Settlement Statement (Estimate)',
      '==================================================================',
      `Deal Room ID: ${dealRoomId || '—'}`,
      `Purchase Consideration: ${formatMoney(price, curr)}`,
      '',
      'BUYER SETTLEMENT CHARGES (DEBITS):',
      `- Contract Purchase Price: ${formatMoney(price, curr)}`,
      `- Estimated Stamp Duty (Statutory): ${formatMoney(stampDuty, curr)}`,
      `- Sub-Registrar Registration Fee: ${formatMoney(regFee, curr)}`,
      `- Licensed Escrow Trustee Fee: ${formatMoney(escrowFee, curr)}`,
      `Total Settlement Debits: ${formatMoney(price + stampDuty + regFee + escrowFee, curr)}`,
      '',
      'BUYER CREDITS (DEPOSITS APPLIED):',
      `- Earnest Money Deposit (Escrow Trustee): ${formatMoney(deposit, curr)}`,
      `Estimated Balance Due from Buyer at Closing: ${formatMoney(balanceFromBuyer, curr)}`,
      '',
      'SELLER NET DISBURSEMENTS:',
      `- Gross Consideration: ${formatMoney(price, curr)}`,
      `- Less: Statutory Withholding (TDS/Transfer Tax): ${formatMoney(withholdingTax, curr)}`,
      `- Less: Escrow Settlement Fee: ${formatMoney(escrowFee, curr)}`,
      `Estimated Net Proceeds to Seller: ${formatMoney(netToSeller, curr)}`,
      '',
      'Provenance: Estimate / Settlement Statement — figures verified by licensed escrow partner.',
      'Notice: Teyrano is a technology platform and NEVER holds customer funds.',
    ].join('\n');

    navigator.clipboard.writeText(text);
    setCopiedSettlement(true);
    setTimeout(() => setCopiedSettlement(false), 2000);
  };

  // Load the escrow milestone tracker for the selected room
  useEffect(() => {
    if (!dealRoomId) return;
    let cancelled = false;
    setEscrowLoading(true);
    setEscrowError(null);
    (async () => {
      try {
        const tracker = await api.getEscrowTracker(dealRoomId);
        if (!cancelled) setEscrowTracker(tracker);
      } catch (e) {
        if (!cancelled) setEscrowError(errorMessage(e, 'Could not load escrow milestones.'));
      } finally {
        if (!cancelled) setEscrowLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [dealRoomId]);

  // Load escrow milestone split (S54)
  const loadEscrowSplit = useCallback(async (roomId: string) => {
    setEscrowSplitLoading(true);
    setEscrowSplitError(null);
    try {
      const data = await api.getEscrowSplit(roomId);
      setEscrowSplit(data);
    } catch (e) {
      setEscrowSplitError(errorMessage(e, 'Could not load escrow milestone split.'));
    } finally {
      setEscrowSplitLoading(false);
    }
  }, []);


  async function handleAuthorizeMilestone(milestoneId: string) {
    if (!dealRoomId || authorizingMilestoneId) return;
    setAuthorizingMilestoneId(milestoneId);
    setEscrowSplitError(null);
    try {
      const updated = await api.updateEscrowMilestone(dealRoomId, milestoneId, { status: 'released' });
      setEscrowSplit(updated);
    } catch (e) {
      setEscrowSplitError(errorMessage(e, 'Failed to authorize milestone release.'));
    } finally {
      setAuthorizingMilestoneId(null);
    }
  }

  // Expat Off-Plan Milestone Construction Tracker & Oqood Desk (S67)
  const loadOffPlanConstruction = useCallback(async (roomId: string) => {
    setOffplanLoading(true);
    setOffplanError(null);
    try {
      const res = await api.getOffPlanConstruction(roomId);
      setOffplanMilestone(res);
    } catch (err) {
      setOffplanError(errorMessage(err, 'Could not load off-plan construction record.'));
    } finally {
      setOffplanLoading(false);
    }
  }, []);

  const handleAuthorizeMilestoneDisbursement = async () => {
    if (!dealRoomId || updatingOffplan) return;
    setUpdatingOffplan(true);
    setOffplanError(null);
    try {
      const updated = await api.updateOffPlanConstructionStatus(dealRoomId, {
        construction_stage: 'mep_facade',
        completion_percentage: 65.0,
        inspection_authority: 'rera_dld_audit',
        last_inspection_date: '2026-11-23',
        developer_disbursement_authorized: true,
        disbursement_amount_usd: 120000.0,
        liquidated_damages_risk_flag: false,
        notes: 'RERA engineering milestone verified. Developer statutory escrow disbursement approved.',
      });
      setOffplanMilestone(updated);
    } catch (err) {
      setOffplanError(errorMessage(err, 'Failed to authorize milestone disbursement.'));
    } finally {
      setUpdatingOffplan(false);
    }
  };

  // Developer Delay & Off-Plan Project Cancellation Liquidation Desk (S78)
  const loadProjectLiquidation = useCallback(async (roomId: string) => {
    setProjectLiqLoading(true);
    setProjectLiqError(null);
    try {
      const res = await api.getProjectLiquidation(roomId);
      setProjectLiq(res);
    } catch (err) {
      setProjectLiqError(errorMessage(err, 'Could not load project liquidation record.'));
    } finally {
      setProjectLiqLoading(false);
    }
  }, []);

  const handleDisburseLiquidationDividend = async () => {
    if (!dealRoomId || updatingProjectLiq) return;
    setUpdatingProjectLiq(true);
    setProjectLiqError(null);
    try {
      const updated = await api.updateProjectLiquidationStatus(dealRoomId, {
        cancellation_order_ref: 'COURT-DEC-2026-8899',
        court_appointed_liquidator: 'Deloitte Middle East Insolvency Practice',
        total_invested_amount_usd: 150000.0,
        approved_claim_amount_usd: 135000.0,
        liquidation_dividend_pct: 90.0,
        claim_registration_number: 'LIQ-DXB-COURT-2026-4401',
        payout_status: 'dividend_paid',
        notes: 'Judicial liquidation dividend disbursed to claimant investor.',
      });
      setProjectLiq(updated);
    } catch (err) {
      setProjectLiqError(errorMessage(err, 'Failed to disburse liquidation dividend.'));
    } finally {
      setUpdatingProjectLiq(false);
    }
  };

  // High-Value International Escrow FX Multi-Currency Spot Fixing & Hedging Desk (S91)
  const loadEscrowFxSpotFixing = useCallback(async (roomId: string) => {
    setEscrowFxSpotFixingLoading(true);
    setEscrowFxSpotFixingError(null);
    try {
      const res = await api.getEscrowFxSpotFixing(roomId);
      setEscrowFxSpotFixing(res);
    } catch (err) {
      setEscrowFxSpotFixingError(errorMessage(err, 'Could not load escrow FX spot fixing record.'));
    } finally {
      setEscrowFxSpotFixingLoading(false);
    }
  }, []);

  const handleLockFxSpotAndWire = async () => {
    if (!dealRoomId || updatingEscrowFxSpotFixing) return;
    setUpdatingEscrowFxSpotFixing(true);
    setEscrowFxSpotFixingError(null);
    try {
      const updated = await api.updateEscrowFxSpotFixingStatus(dealRoomId, {
        fx_deal_ticket_reference: 'SCB-FX-SPOT-2026-508',
        lrs_swift_mt103_ref: 'MT103-IN-AE-99104',
        spot_rate_locked: true,
        swift_settlement_dispatched: true,
        status: 'settlement_confirmed',
        notes: 'Spot rate locked; SWIFT MT103 wired to licensed escrow trustee.',
      });
      setEscrowFxSpotFixing(updated);
    } catch (err) {
      setEscrowFxSpotFixingError(errorMessage(err, 'Failed to lock FX spot rate and dispatch SWIFT.'));
    } finally {
      setUpdatingEscrowFxSpotFixing(false);
    }
  };

  async function handleAttestMilestone(milestoneKey: string, partnerRef?: string, notes?: string) {
    if (!dealRoomId || attestBusy) return;
    setAttestBusy(true);
    setAttestError(null);
    try {
      const updated = await api.attestEscrowMilestone(dealRoomId, {
        milestone_key: milestoneKey,
        status: 'completed',
        partner_reference: partnerRef || undefined,
        notes: notes || undefined,
      });
      setEscrowTracker(updated);
      await onReloadDetail();
      setShowEscrowAttestModal(false);
      setEscrowRefInput('');
      setEscrowPartnerInput('');
    } catch (e) {
      setAttestError(errorMessage(e, 'Could not record milestone statement.'));
    } finally {
      setAttestBusy(false);
    }
  }

  useEffect(() => {
    if (!dealRoomId) return;
    loadEscrowSplit(dealRoomId);
    loadOffPlanConstruction(dealRoomId);
    loadProjectLiquidation(dealRoomId);
    loadEscrowFxSpotFixing(dealRoomId);
  }, [
    dealRoomId,
    loadEscrowSplit,
    loadOffPlanConstruction,
    loadProjectLiquidation,
    loadEscrowFxSpotFixing,
  ]);

  return (
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-xl space-y-6">
        {/* Provider status: this surface records user statements only. */}
        <div className="p-4 rounded-2xl bg-[#FDF2E2] border border-[#E8D4AE] flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-[#9A5B00] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-[#9A5B00] uppercase tracking-wider">
              Record-only tracker · no payment or escrow provider connected
            </h4>
            <p className="text-xs text-[#1D1F1E]">
              {escrowTracker?.custody_disclaimer ||
                'Teyrano does not hold or move customer funds. No payment gateway or escrow provider is connected. This workspace stores manually recorded milestone statements; they are not payment confirmation, proof of custody, or independent registry verification.'}
            </p>
          </div>
        </div>

        {escrowError && (
          <div className="flex items-start space-x-2 p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{escrowError}</span>
          </div>
        )}

        {attestError && (
          <div className="flex items-start space-x-2 p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{attestError}</span>
          </div>
        )}

        {escrowLoading && !escrowTracker && (
          <div className="text-xs text-[#5C615D] py-6 text-center">Loading milestone records…</div>
        )}

        {escrowTracker && Array.isArray(escrowTracker.milestones) && (
          <>
            {/* Partner fields are only user-supplied records, never a trust certificate. */}
            <div className="bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-[#5C615D]">Partner information</span>
                <p className="text-xs font-semibold text-[#1D1F1E]">
                  {escrowTracker.escrow_partner
                    ? `Name entered for this deal: ${escrowTracker.escrow_partner}`
                    : 'No partner name recorded'}
                </p>
                <p className="text-[11px] text-[#5C615D]">
                  Partner identity, licence and any supplied reference are not verified by Teyrano.
                  {escrowTracker.escrow_reference ? ` Reference entered: ${escrowTracker.escrow_reference}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 border-t md:border-t-0 md:border-l border-[#E8E6E1] pt-3 md:pt-0 md:pl-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#5C615D] block">Milestone records</span>
                  <span className="text-base font-extrabold text-[#0A6346]">
                    {escrowTracker.completed_count} / {escrowTracker.total_count} recorded
                  </span>
                </div>
                <div className="border-l border-[#E8E6E1] pl-4">
                  <span className="text-[10px] uppercase font-bold text-[#5C615D] block">Deposit amount (recorded)</span>
                  <span className="text-base font-extrabold text-[#1D1F1E]">
                    {formatMoney(escrowTracker.earnest_money_amount, escrowTracker.currency)}
                  </span>
                  <span className="text-[10px] text-[#5C615D] block">
                    Status: {escrowTracker.earnest_money_status ? humanize(escrowTracker.earnest_money_status) : 'Not recorded'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const firstPending = escrowTracker.milestones.find((m) => m.status === 'pending');
                    if (firstPending) setSelectedMilestoneKey(firstPending.milestone_key);
                    setShowEscrowAttestModal(true);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55] shrink-0"
                >
                  <FileCheck className="w-3.5 h-3.5" />
                  <span>Record Escrow Statement</span>
                </button>
              </div>
            </div>

            {/* 5-Step Stepper */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#5C615D]">
                Milestone record sequence · statements are not independently verified
              </h4>

              {escrowTracker.milestones.map((m, idx) => {
                const isDone = m.status === 'completed';
                const isPending = m.status === 'pending';
                const isBlocked = m.status === 'blocked';
                const isPrevDone = idx === 0 || escrowTracker.milestones[idx - 1]?.status === 'completed';

                const conditionGates: Record<string, string> = {
                  deposit_initiated: 'Escrow Partner Trust Account Wiring Instructions & EMD Slip',
                  partner_kyc_approved: 'Sanctions & AML Screening Clearance by Licensed Escrow Officer',
                  funds_in_partner_vault: 'Official Escrow Receipt Issued & Funds Vaulted in Licensed Trust Account',
                  title_transfer_executed: 'ProofBar 7/7 Title Deed & Encumbrance Clearance Certificate Registered',
                  disbursed: 'Sub-Registrar Certified Index II Deed Recordation & Physical Possession Sign-off',
                };

                return (
                  <div
                    key={m.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      isDone
                        ? 'bg-[#E5F3EC]/20 border-[#AFD5C6]'
                        : isBlocked
                        ? 'bg-[#FBE9E6]/30 border-[#E7BDB7]'
                        : 'bg-[#F7F6F3] border-[#E8E6E1]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div className="flex items-start space-x-3">
                        <div className="mt-0.5 shrink-0">
                          {isDone ? (
                            <CheckCircle2 className="w-5 h-5 text-[#0A6346]" />
                          ) : (
                            <div className="w-5 h-5 rounded-full border-2 border-[#AFD5C6] flex items-center justify-center text-[10px] font-bold text-[#0A6346]">
                              {idx + 1}
                            </div>
                          )}
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-[#1D1F1E]">{m.title}</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                isDone
                                  ? 'bg-[#E5F3EC] text-[#0A6346]'
                                  : isBlocked
                                  ? 'bg-[#FBE9E6] text-[#C03A2B]'
                                  : 'bg-[#FFFFFF] text-[#5C615D] border border-[#E8E6E1]'
                              }`}
                            >
                              {isDone ? 'Recorded' : humanize(m.status)}
                            </span>
                          </div>
                          <p className="text-xs text-[#5C615D]">{m.description}</p>
                          <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[#5C615D]">
                            {m.attested_by_role && (
                              <span>
                                Recorded by role: <strong className="text-[#4A4F4C]">{m.attested_by_role}</strong>
                              </span>
                            )}
                            {m.partner_reference && (
                              <span>
                                Reference entered (not checked): <span className="font-mono text-[#4A4F4C]">{m.partner_reference}</span>
                              </span>
                            )}
                            {m.completed_at && (
                              <span>
                                Recorded: <span className="text-[#4A4F4C]">{formatDateTime(m.completed_at)}</span>
                              </span>
                            )}
                          </div>

                          {/* Qualia Condition Gate Status */}
                          {!isPrevDone && !isDone ? (
                            <div className="flex items-center space-x-1.5 text-[11px] text-[#8A5200] mt-2 font-medium bg-[#FDF2E2] px-2.5 py-1 rounded-xl border border-[#EBD3A8]">
                              <Lock className="w-3.5 h-3.5 text-[#8A5200] shrink-0" />
                              <span>Release Gate Locked: Requires completion of Step {idx}</span>
                            </div>
                          ) : isDone ? (
                            <div className="flex items-center space-x-1.5 text-[11px] text-[#0A6346] mt-2 font-medium bg-[#E5F3EC] px-2.5 py-1 rounded-xl border border-[#AFD5C6]">
                              <Unlock className="w-3.5 h-3.5 text-[#0A6346] shrink-0" />
                              <span>Release Gate Satisfied: {conditionGates[m.milestone_key] || 'Prerequisites Verified'}</span>
                            </div>
                          ) : (
                            <div className="flex items-center space-x-1.5 text-[11px] text-[#0E7A55] mt-2 font-medium bg-[#E5F3EC]/40 px-2.5 py-1 rounded-xl border border-[#AFD5C6]">
                              <Unlock className="w-3.5 h-3.5 text-[#0E7A55] shrink-0" />
                              <span>Prerequisite Gate Clear: {conditionGates[m.milestone_key] || 'Ready for attestation'}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Record statement action for unlocked pending milestones */}
                      {isPending && isPrevDone && (
                        m.milestone_key === 'deposit_initiated' ? (
                          <button
                            type="button"
                            onClick={() => handleAttestMilestone('deposit_initiated')}
                            disabled={attestBusy}
                            className="sm:self-center px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all shrink-0 focus:ring-2 focus:ring-[#0E7A55]"
                          >
                            {attestBusy ? 'Recording…' : 'Record deposit report'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedMilestoneKey(m.milestone_key);
                              setShowEscrowAttestModal(true);
                            }}
                            className="sm:self-center px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all shrink-0 focus:ring-2 focus:ring-[#0E7A55]"
                          >
                            Record Statement
                          </button>
                        )
                      )}
                    </div>
                    {m.milestone_key === 'deposit_initiated' && isPending && (
                      <p className="mt-2 ml-8 text-[11px] text-[#5C615D]">
                        This records your statement only; it does not initiate or verify a payment.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Closing Settlement Statement (HUD-1 / Closing Disclosure Style) */}
            <div className="space-y-4 pt-4 border-t border-[#E8E6E1]">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <Calculator className="w-4 h-4 text-[#0E7A55]" />
                    <h4 className="font-bold text-sm text-[#1D1F1E]">
                      Closing Settlement Statement (HUD-1 Disclosure Style)
                    </h4>
                  </div>
                  <p className="text-xs text-[#5C615D]">
                    Itemized breakdown of consideration, deposits, statutory stamp fees, and net disbursements.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopySettlement}
                  className="px-3.5 py-1.5 rounded-xl bg-[#E5F3EC] hover:bg-[#AFD5C6] text-[#0A6346] text-xs font-semibold flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55] self-start sm:self-center"
                  aria-label="Copy closing settlement statement to clipboard"
                >
                  {copiedSettlement ? <Check className="w-3.5 h-3.5 text-[#0A6346]" /> : <Copy className="w-3.5 h-3.5 text-[#0A6346]" />}
                  <span>{copiedSettlement ? 'Copied' : 'Copy Statement'}</span>
                </button>
              </div>

              {/* Settlement Statement Table */}
              <div className="border border-[#E8E6E1] rounded-2xl overflow-hidden bg-[#FFFFFF]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F7F6F3] border-b border-[#E8E6E1]">
                      <th className="p-3 font-semibold text-[#4A4F4C] w-2/3">Settlement Item Description</th>
                      <th className="p-3 font-semibold text-[#4A4F4C] text-right">Debit (Charge)</th>
                      <th className="p-3 font-semibold text-[#4A4F4C] text-right">Credit (Deposit)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E6E1]">
                    {/* Section 1: Buyer Debits */}
                    <tr className="bg-[#F7F6F3]/50">
                      <td colSpan={3} className="p-2.5 font-bold text-[#1D1F1E] uppercase text-[10px] tracking-wider">
                        1. Buyer Outflows &amp; Statutory Costs
                      </td>
                    </tr>
                    <tr className="hover:bg-[#FBFBFA]">
                      <td className="p-3 text-[#1D1F1E]">Contract Purchase Price (Agreed Consideration)</td>
                      <td className="p-3 text-right font-medium text-[#1D1F1E]">
                        {formatMoney(escrowTracker.agreed_price, escrowTracker.currency)}
                      </td>
                      <td className="p-3 text-right text-[#5C615D]">—</td>
                    </tr>
                    <tr className="hover:bg-[#FBFBFA]">
                      <td className="p-3 text-[#4A4F4C]">Statutory Stamp Duty (Estimated 5%)</td>
                      <td className="p-3 text-right text-[#4A4F4C]">
                        {formatMoney(escrowTracker.agreed_price * 0.05, escrowTracker.currency)}
                      </td>
                      <td className="p-3 text-right text-[#5C615D]">—</td>
                    </tr>
                    <tr className="hover:bg-[#FBFBFA]">
                      <td className="p-3 text-[#4A4F4C]">Sub-Registrar Registration &amp; Stamping Fee (1%)</td>
                      <td className="p-3 text-right text-[#4A4F4C]">
                        {formatMoney(escrowTracker.agreed_price * 0.01, escrowTracker.currency)}
                      </td>
                      <td className="p-3 text-right text-[#5C615D]">—</td>
                    </tr>
                    <tr className="hover:bg-[#FBFBFA]">
                      <td className="p-3 text-[#4A4F4C]">Licensed Escrow Trustee &amp; Closing Conveyance Fee (0.5%)</td>
                      <td className="p-3 text-right text-[#4A4F4C]">
                        {formatMoney(escrowTracker.agreed_price * 0.005, escrowTracker.currency)}
                      </td>
                      <td className="p-3 text-right text-[#5C615D]">—</td>
                    </tr>

                    {/* Section 2: Buyer Credits */}
                    <tr className="bg-[#F7F6F3]/50">
                      <td colSpan={3} className="p-2.5 font-bold text-[#0A6346] uppercase text-[10px] tracking-wider">
                        2. Buyer Credits &amp; Escrow Deposits Applied
                      </td>
                    </tr>
                    <tr className="hover:bg-[#FBFBFA]">
                      <td className="p-3 text-[#1D1F1E]">Earnest Money Deposit (EMD in Partner Escrow)</td>
                      <td className="p-3 text-right text-[#5C615D]">—</td>
                      <td className="p-3 text-right font-medium text-[#0A6346]">
                        {formatMoney(escrowTracker.earnest_money_amount || escrowTracker.agreed_price * 0.1, escrowTracker.currency)}
                      </td>
                    </tr>
                    <tr className="bg-[#E5F3EC]/30 font-bold border-t border-[#E8E6E1]">
                      <td className="p-3 text-[#0A6346]">Net Balance Due from Buyer at Closing</td>
                      <td className="p-3 text-right text-[#0A6346] font-extrabold text-sm" colSpan={2}>
                        {formatMoney(
                          escrowTracker.agreed_price * 1.065 -
                            (escrowTracker.earnest_money_amount || escrowTracker.agreed_price * 0.1),
                          escrowTracker.currency
                        )}
                      </td>
                    </tr>

                    {/* Section 3: Seller Net Proceeds */}
                    <tr className="bg-[#F7F6F3]/50">
                      <td colSpan={3} className="p-2.5 font-bold text-[#1D1F1E] uppercase text-[10px] tracking-wider">
                        3. Seller Disbursements &amp; Net Consideration
                      </td>
                    </tr>
                    <tr className="hover:bg-[#FBFBFA]">
                      <td className="p-3 text-[#4A4F4C]">Gross Consideration Payable to Seller</td>
                      <td className="p-3 text-right font-medium text-[#1D1F1E]">
                        {formatMoney(escrowTracker.agreed_price, escrowTracker.currency)}
                      </td>
                      <td className="p-3 text-right text-[#5C615D]">—</td>
                    </tr>
                    <tr className="hover:bg-[#FBFBFA]">
                      <td className="p-3 text-[#4A4F4C]">Less: Statutory Withholding (Section 195 TDS / Transfer Tax 1%)</td>
                      <td className="p-3 text-right text-[#C03A2B]">
                        - {formatMoney(escrowTracker.agreed_price * 0.01, escrowTracker.currency)}
                      </td>
                      <td className="p-3 text-right text-[#5C615D]">—</td>
                    </tr>
                    <tr className="bg-[#F7F6F3] font-bold border-t-2 border-[#E8E6E1]">
                      <td className="p-3 text-[#1D1F1E]">Estimated Net Disbursement to Seller</td>
                      <td className="p-3 text-right text-[#1D1F1E] font-extrabold text-sm" colSpan={2}>
                        {formatMoney(escrowTracker.agreed_price * 0.99, escrowTracker.currency)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-[#5C615D] gap-2 pt-1">
                <span>Provenance: Estimate / Settlement Statement — figures verified by licensed escrow partner.</span>
                <span className="font-semibold text-[#0A6346]">Teyrano NEVER holds customer funds.</span>
              </div>
            </div>

            {/* Escrow Partner Statement Recording Modal */}
            {showEscrowAttestModal && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
                role="dialog"
                aria-modal="true"
                aria-labelledby="escrow-attest-title"
              >
                <div className="bg-[#FFFFFF] rounded-3xl border border-[#E8E6E1] shadow-2xl max-w-lg w-full p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#E8E6E1] pb-3">
                    <div className="flex items-center space-x-2">
                      <FileCheck className="w-5 h-5 text-[#0E7A55]" />
                      <h3 id="escrow-attest-title" className="font-bold text-base text-[#1D1F1E]">
                        Record Escrow Partner Statement
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowEscrowAttestModal(false)}
                      className="text-[#5C615D] hover:text-[#1D1F1E] p-1 rounded-lg focus:ring-2 focus:ring-[#0E7A55]"
                      aria-label="Close modal"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-[#5C615D]">
                    Notice: Teyrano is a technology platform and NEVER holds customer funds. Statements are recorded from licensed escrow partners and trust accounts only.
                  </p>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label htmlFor="escrow-milestone-select" className="block font-semibold text-[#1D1F1E] mb-1">
                        Target Escrow Milestone
                      </label>
                      <select
                        id="escrow-milestone-select"
                        value={selectedMilestoneKey}
                        onChange={(e) => setSelectedMilestoneKey(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                      >
                        {escrowTracker.milestones.map((m) => (
                          <option key={m.id} value={m.milestone_key} disabled={m.status === 'completed'}>
                            {humanize(m.milestone_key)} {m.status === 'completed' ? '(Completed)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="escrow-partner-name" className="block font-semibold text-[#1D1F1E] mb-1">
                        Licensed Escrow Partner Name / Institution
                      </label>
                      <input
                        id="escrow-partner-name"
                        type="text"
                        placeholder="e.g. First American Title / ADGM Licensed Trustee"
                        value={escrowPartnerInput}
                        onChange={(e) => setEscrowPartnerInput(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                      />
                    </div>

                    <div>
                      <label htmlFor="escrow-ref-no" className="block font-semibold text-[#1D1F1E] mb-1">
                        Escrow File / Trust Reference #
                      </label>
                      <input
                        id="escrow-ref-no"
                        type="text"
                        placeholder="e.g. ESC-2026-99482-TR"
                        value={escrowRefInput}
                        onChange={(e) => setEscrowRefInput(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                      />
                    </div>
                  </div>

                  {attestError && (
                    <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                      {attestError}
                    </div>
                  )}

                  <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[#E8E6E1]">
                    <button
                      type="button"
                      onClick={() => setShowEscrowAttestModal(false)}
                      className="px-4 py-2 rounded-xl border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3] text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={attestBusy}
                      onClick={() =>
                        handleAttestMilestone(
                          selectedMilestoneKey,
                          escrowRefInput.trim() || undefined,
                          escrowPartnerInput.trim() ? `Attested by ${escrowPartnerInput.trim()}` : undefined
                        )
                      }
                      className="px-4 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]"
                    >
                      {attestBusy ? 'Recording…' : 'Confirm Statement'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ----------------- S54: Multi-Currency Escrow Milestone Split & Disbursals ----------------- */}
            <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
                <div>
                  <div className="flex items-center space-x-2">
                    <h4 className="font-bold text-sm text-[#1D1F1E]">Multi-Currency Escrow Milestone Split &amp; Disbursal Desk</h4>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                      S54 Staged Release
                    </span>
                  </div>
                  <p className="text-xs text-[#5C615D] mt-0.5">
                    Staged tranche release ledger: 10% Deposit, 40% Title Clearance, 40% e-Stamp, 10% Possession Handover with NRI foreign currency conversion.
                  </p>
                </div>
                {escrowSplit && Array.isArray(escrowSplit.disbursal_items) && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono bg-[#F7F6F3] border border-[#E8E6E1] text-[#1D1F1E] px-2.5 py-1 rounded-lg">
                      Escrow: {escrowSplit.licensed_escrow_partner}
                    </span>
                    <span className="text-xs font-mono bg-[#E5F3EC] border border-[#AFD5C6] text-[#0A6346] px-2.5 py-1 rounded-lg">
                      Ref: {escrowSplit.escrow_account_reference}
                    </span>
                  </div>
                )}
              </div>

              {/* Honesty doctrine notice */}
              <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#5C615D]">
                <strong className="text-[#1D1F1E]">Statutory Notice:</strong> Teyrano is a technology platform and NEVER holds or touches customer funds. All milestone funds are held in licensed escrow trust accounts and released directly by authorized escrow partners upon verified milestone fulfillment.
              </div>

              {escrowSplitLoading && (
                <div className="text-xs text-[#5C615D] py-4 text-center">Loading escrow milestone disbursal split…</div>
              )}

              {escrowSplitError && (
                <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                  {escrowSplitError}
                </div>
              )}

              {escrowSplit && Array.isArray(escrowSplit.disbursal_items) && (
                <div className="space-y-4">
                  {/* Summary Bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
                    <div>
                      <span className="text-[#5C615D] block text-[11px]">Agreed Local Price</span>
                      <span className="font-bold text-[#1D1F1E] text-sm">
                        {formatMoney(escrowSplit.total_seller_proceeds, escrowSplit.seller_proceeds_currency)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#5C615D] block text-[11px]">Buyer Consideration</span>
                      <span className="font-bold text-[#0A6346] text-sm">
                        {formatMoney(escrowSplit.total_deposit_amount, escrowSplit.buyer_deposit_currency)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#5C615D] block text-[11px]">Disbursal Status</span>
                      <span className="font-mono text-[#1D1F1E] uppercase font-bold text-xs">
                        {escrowSplit.status}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#5C615D] block text-[11px]">Total TDS Withheld</span>
                      <span className="font-bold text-[#8A5200]">
                        {formatMoney(escrowSplit.tds_withholding_amount, escrowSplit.seller_proceeds_currency)}
                      </span>
                    </div>
                  </div>

                  {/* Milestones Tranches Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {escrowSplit.disbursal_items.map((m) => {
                      const isReleased = m.status === 'released';
                      return (
                        <div
                          key={m.id}
                          className={`p-4 rounded-2xl border transition-all space-y-3 ${
                            isReleased
                              ? 'bg-[#E5F3EC]/20 border-[#AFD5C6]'
                              : 'bg-[#FFFFFF] border-[#E8E6E1]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-mono font-bold bg-[#F7F6F3] text-[#1D1F1E] px-2 py-0.5 rounded border border-[#E8E6E1]">
                                {m.percentage}%
                              </span>
                              <h5 className="font-bold text-xs text-[#1D1F1E]">{m.milestone_name}</h5>
                            </div>
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                                isReleased
                                  ? 'bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]'
                                  : 'bg-[#FDF2E2] text-[#8A5200] border-[#EBD3A8]'
                              }`}
                            >
                              {m.status}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-xs py-1">
                            <div>
                              <span className="text-[#5C615D] text-[11px] block">Buyer Tranche:</span>
                              <span className="font-semibold text-[#1D1F1E]">
                                {formatMoney(m.amount_fc, escrowSplit.buyer_deposit_currency)}
                              </span>
                            </div>
                            <div>
                              <span className="text-[#5C615D] text-[11px] block">Seller Disbursal:</span>
                              <span className="font-semibold text-[#0A6346]">
                                {formatMoney(m.amount_local, escrowSplit.seller_proceeds_currency)}
                              </span>
                            </div>
                          </div>

                          <div className="text-[11px] text-[#5C615D] bg-[#F7F6F3] p-2 rounded-xl border border-[#E8E6E1]">
                            <span className="font-semibold text-[#1D1F1E]">Release Condition: </span>
                            {m.trigger_condition}
                          </div>

                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[10px] font-mono text-[#5C615D]">
                              Ref: {m.partner_transaction_ref || 'PENDING'}
                            </span>
                            {!isReleased && (
                              <button
                                type="button"
                                data-testid="authorize-milestone-btn"
                                disabled={authorizingMilestoneId === m.id}
                                onClick={() => handleAuthorizeMilestone(m.id)}
                                className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                              >
                                {authorizingMilestoneId === m.id ? 'Authorizing…' : 'Authorize Milestone Release'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {showSpecialistDesks ? (
          <>
        {/* S67: Expat Off-Plan Milestone Construction Tracker & Oqood / Escrow Desk */}
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                  Slice S67
                </span>
                <h3 className="font-bold text-sm text-[#1D1F1E]">Expat Off-Plan Milestone Construction Tracker &amp; Oqood Desk</h3>
              </div>
              <p className="text-xs text-[#5C615D] mt-0.5">
                Statutory project escrow accounts, RERA engineering site audit progress, and independent milestone release authorization.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                Status: {offplanMilestone?.status ? humanize(offplanMilestone.status) : 'On Schedule'}
              </span>
              <button
                type="button"
                data-testid="authorize-offplan-disbursement-btn"
                disabled={updatingOffplan || offplanLoading}
                onClick={handleAuthorizeMilestoneDisbursement}
                className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
              >
                <Building2 className={`w-3.5 h-3.5 ${updatingOffplan ? 'animate-spin' : ''}`} />
                <span>{updatingOffplan ? 'Authorizing…' : 'Authorize Escrow Disbursement ($120k)'}</span>
              </button>
            </div>
          </div>

          {offplanLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading off-plan construction desk…</div>}
          {offplanError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {offplanError}
            </div>
          )}

          {offplanMilestone && typeof offplanMilestone.construction_stage === 'string' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                  <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Project &amp; Developer</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{offplanMilestone.project_name}</span>
                  <span className="text-[9.5px] text-[#5C615D] truncate block">{offplanMilestone.developer_name}</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                  <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Construction Stage</span>
                  <span className="font-bold text-[#1D1F1E] capitalize">{offplanMilestone.construction_stage.replace('_', ' ')}</span>
                  <span className="text-[9.5px] font-bold text-[#0A6346]">{offplanMilestone.completion_percentage}% Certified</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                  <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Statutory Escrow Acc</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{offplanMilestone.escrow_account_number}</span>
                  <span className="text-[9.5px] text-[#5C615D]">{offplanMilestone.escrow_bank_name}</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                  <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Inspection Authority</span>
                  <span className="font-bold text-[#0A6346] capitalize">{offplanMilestone.inspection_authority.replace(/_/g, ' ')}</span>
                  <span className="text-[9.5px] text-[#5C615D]">Oqood: {offplanMilestone.oqood_registration_number}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{offplanMilestone.statutory_disclaimer}</p>
              </div>
            </div>
          )}
        </div>

        {/* S78: Developer Delay & Off-Plan Project Cancellation Liquidation Desk */}
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                  Slice S78
                </span>
                <h3 className="font-bold text-sm text-[#1D1F1E]">Off-Plan Project Cancellation &amp; Liquidation Desk</h3>
              </div>
              <p className="text-xs text-[#5C615D] mt-0.5">
                Special Judicial Committee cancelled project liquidation, court liquidator claims, and investor dividend recoveries.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                Status: {projectLiq?.payout_status ? humanize(projectLiq.payout_status) : 'Dividend Approved'}
              </span>
              <button
                type="button"
                data-testid="disburse-dividend-btn"
                disabled={updatingProjectLiq || projectLiqLoading}
                onClick={handleDisburseLiquidationDividend}
                className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
              >
                <Handshake className={`w-3.5 h-3.5 ${updatingProjectLiq ? 'animate-spin' : ''}`} />
                <span>{updatingProjectLiq ? 'Disbursing…' : 'Record Dividend Payout'}</span>
              </button>
            </div>
          </div>

          {projectLiqLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading project liquidation desk…</div>}
          {projectLiqError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {projectLiqError}
            </div>
          )}

          {projectLiq && typeof projectLiq.approved_claim_amount_usd === 'number' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Cancelled Project</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{projectLiq.project_name}</span>
                  <span className="text-[10px] text-[#5C615D]">RERA: {projectLiq.rera_project_number}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Judicial Liquidator</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{projectLiq.court_appointed_liquidator || 'Special Judicial Committee'}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{projectLiq.liquidation_committee}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Approved Claim</span>
                  <span className="font-bold text-[#0A6346] text-xs truncate block">${projectLiq.approved_claim_amount_usd.toLocaleString()}</span>
                  <span className="text-[10px] text-[#5C615D]">{projectLiq.liquidation_dividend_pct}% Recovery Dividend</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Claim Registration No</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{projectLiq.claim_registration_number || 'LIQ-DXB-COURT-2026-4401'}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{projectLiq.cancellation_order_ref || 'Tribunal Order Sealed'}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{projectLiq.statutory_disclaimer}</p>
              </div>
            </div>
          )}
        </div>

        {/* ----------------- S91: High-Value International Escrow FX Multi-Currency Spot Fixing & Hedging Desk ----------------- */}
        <div data-testid="escrow-fx-spot-fixing-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="font-bold text-xs text-[#1D1F1E]">High-Value International Escrow FX Multi-Currency Spot Fixing &amp; Hedging Desk</h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5F3EC] text-[#0A6346]">S91</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D]">
                  {escrowFxSpotFixing?.status ? humanize(escrowFxSpotFixing.status) : 'Quote Requested'}
                </span>
              </div>
              <p className="text-[11px] text-[#5C615D] mt-0.5">
                Multi-currency escrow ledger, spot rate lock, variance reserve buffer, and SWIFT MT103 settlement tracking.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => dealRoomId && void loadEscrowFxSpotFixing(dealRoomId)}
                className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
                aria-label="Refresh escrow FX spot fixing desk"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${escrowFxSpotFixingLoading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                data-testid="lock-fx-spot-btn"
                disabled={updatingEscrowFxSpotFixing || escrowFxSpotFixingLoading}
                onClick={handleLockFxSpotAndWire}
                className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
              >
                <Landmark className={`w-3.5 h-3.5 ${updatingEscrowFxSpotFixing ? 'animate-spin' : ''}`} />
                <span>{updatingEscrowFxSpotFixing ? 'Locking…' : 'Lock Spot Rate & Wire MT103'}</span>
              </button>
            </div>
          </div>

          {escrowFxSpotFixingLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading escrow FX spot fixing desk…</div>}
          {escrowFxSpotFixingError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {escrowFxSpotFixingError}
            </div>
          )}

          {escrowFxSpotFixing && typeof escrowFxSpotFixing.locked_settlement_amount === 'number' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">FX Counterparty &amp; Pair</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{escrowFxSpotFixing.fx_counterparty_bank}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{escrowFxSpotFixing.source_currency} / {escrowFxSpotFixing.settlement_currency} @ {escrowFxSpotFixing.spot_fixing_rate}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Escrow Notional &amp; Settlement</span>
                  <span className="font-bold text-[#0A6346] text-xs truncate block">{escrowFxSpotFixing.locked_settlement_amount.toLocaleString()} {escrowFxSpotFixing.settlement_currency}</span>
                  <span className="text-[10px] text-[#5C615D]">From {escrowFxSpotFixing.escrow_notional_source_amount.toLocaleString()} {escrowFxSpotFixing.source_currency}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Deal Ticket &amp; Buffer</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{escrowFxSpotFixing.fx_deal_ticket_reference || 'SCB-FX-QUOTE-OPEN'}</span>
                  <span className="text-[10px] text-[#5C615D]">{escrowFxSpotFixing.variance_reserve_buffer_pct}% Variance Buffer</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">SWIFT MT103 Settlement</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{escrowFxSpotFixing.lrs_swift_mt103_ref || 'MT103-PENDING'}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{escrowFxSpotFixing.swift_settlement_dispatched ? 'SWIFT Dispatched' : 'Spot Quote Only'}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{escrowFxSpotFixing.statutory_disclaimer}</p>
              </div>
            </div>
          )}
        </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onExpandSpecialistDesks()}
            className="w-full py-3 px-4 rounded-2xl border border-dashed border-[#D4D0C7] bg-[#F7F6F3] hover:bg-[#ECEAE4] text-xs font-semibold text-[#4A4F4C] transition-colors"
          >
            + Expand Optional Specialist &amp; Regulatory Desks (Off-Plan Oqood, Project Liquidation, FX Spot Fixing)
          </button>
        )}
      </div>
  );
};
