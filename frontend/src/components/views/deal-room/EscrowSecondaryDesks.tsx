import React from 'react';
import {
  Building2,
  Handshake,
  Landmark,
  RefreshCw,
  Scale,
} from 'lucide-react';
import type {
  EscrowFxSpotFixingRecord,
  EscrowMilestoneSplitResponse,
  OffPlanConstructionMilestoneResponse,
  ProjectLiquidationResponse,
} from '../../../types/api';
import { formatMoney, humanize } from './dealRoomFormatters';

interface EscrowSecondaryDesksProps {
  dealRoomId: string | null;
  showSpecialistDesks: boolean;
  onExpandSpecialistDesks: () => void;

  // S54: Multi-Currency Escrow Milestone Split & Disbursal Desk
  escrowSplit: EscrowMilestoneSplitResponse | null;
  escrowSplitLoading: boolean;
  escrowSplitError: string | null;
  authorizingMilestoneId: string | null;
  handleAuthorizeMilestone: (milestoneId: string) => void;

  // S67: Expat Off-Plan Milestone Construction Tracker & Oqood Desk
  offplanMilestone: OffPlanConstructionMilestoneResponse | null;
  offplanLoading: boolean;
  offplanError: string | null;
  updatingOffplan: boolean;
  handleAuthorizeMilestoneDisbursement: () => void;

  // S78: Off-Plan Project Cancellation & Liquidation Desk
  projectLiq: ProjectLiquidationResponse | null;
  projectLiqLoading: boolean;
  projectLiqError: string | null;
  updatingProjectLiq: boolean;
  handleDisburseLiquidationDividend: () => void;

  // S91: High-Value International Escrow FX Multi-Currency Spot Fixing & Hedging Desk
  escrowFxSpotFixing: EscrowFxSpotFixingRecord | null;
  escrowFxSpotFixingLoading: boolean;
  escrowFxSpotFixingError: string | null;
  updatingEscrowFxSpotFixing: boolean;
  loadEscrowFxSpotFixing: (roomId: string) => Promise<void>;
  handleLockFxSpotAndWire: () => void;
}

/**
 * Secondary & specialist escrow desks (Slices S54, S67, S78, S91).
 */
export const EscrowSecondaryDesks: React.FC<EscrowSecondaryDesksProps> = ({
  dealRoomId,
  showSpecialistDesks,
  onExpandSpecialistDesks,
  escrowSplit,
  escrowSplitLoading,
  escrowSplitError,
  authorizingMilestoneId,
  handleAuthorizeMilestone,
  offplanMilestone,
  offplanLoading,
  offplanError,
  updatingOffplan,
  handleAuthorizeMilestoneDisbursement,
  projectLiq,
  projectLiqLoading,
  projectLiqError,
  updatingProjectLiq,
  handleDisburseLiquidationDividend,
  escrowFxSpotFixing,
  escrowFxSpotFixingLoading,
  escrowFxSpotFixingError,
  updatingEscrowFxSpotFixing,
  loadEscrowFxSpotFixing,
  handleLockFxSpotAndWire,
}) => (
  <>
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
  </>
);
