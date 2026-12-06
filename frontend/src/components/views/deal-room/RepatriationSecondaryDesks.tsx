import React from 'react';
import {
  FileCheck2,
  Landmark,
  Lock,
  Percent,
  Scale,
  Send,
} from 'lucide-react';
import type {
  CurrencyForwardRateLockResponse,
  RefinanceRepatriationResponse,
  RentalTaxRemittanceRecord,
  SellerRepatriationClearanceResponse,
  TaxResidencyResponse,
} from '../../../types/api';
import { formatMoney, humanize } from './dealRoomFormatters';

interface RepatriationSecondaryDesksProps {
  // S58: Currency Hedging & Forward Rate Lock
  hedgingRecord: CurrencyForwardRateLockResponse | null;
  hedgingLoading: boolean;
  hedgingError: string | null;
  lockingRate: boolean;
  simulatingQuote: boolean;
  hedgingTenorInput: number;
  setHedgingTenorInput: (val: number) => void;
  hedgedAmountInput: number;
  setHedgedAmountInput: (val: number) => void;
  handleLockForwardRate: () => void;
  handleSimulateHedgeQuote: () => void;

  // S68: Seller Capital Gains & 15CA/CB Repatriation Clearance
  sellerRepatriation: SellerRepatriationClearanceResponse | null;
  sellerRepatriationLoading: boolean;
  sellerRepatriationError: string | null;
  repatriationGrossInput: number;
  setRepatriationGrossInput: (val: number) => void;
  repatriationCostInput: number;
  setRepatriationCostInput: (val: number) => void;
  calculatingSellerRepatriation: boolean;
  updatingSellerRepatriation: boolean;
  handleVerifyUDINClearance: () => void;
  handleRecalculateSellerRepatriation: () => void;

  // S74: Dual Tax Residency Certificate (TRC) & DTAA Relief
  taxResidency: TaxResidencyResponse | null;
  taxResidencyLoading: boolean;
  taxResidencyError: string | null;
  updatingTaxResidency: boolean;
  handleClaimDTAARelief: () => void;

  // S77: NRI Mortgage Refinance Repatriation Clearance
  refinanceRepat: RefinanceRepatriationResponse | null;
  refinanceRepatLoading: boolean;
  refinanceRepatError: string | null;
  updatingRefinanceRepat: boolean;
  handleCreditRepatriationFunds: () => void;

  // S85: Non-Resident Direct Rental Income Remittance
  rentalTaxRemit: RentalTaxRemittanceRecord | null;
  rentalTaxRemitLoading: boolean;
  rentalTaxRemitError: string | null;
  updatingRentalTaxRemit: boolean;
  handleDispatchRentalRemittance: () => void;
}

/**
 * Secondary cross-border tax & repatriation desks (Slices S58, S68, S74, S77, S85).
 */
export const RepatriationSecondaryDesks: React.FC<RepatriationSecondaryDesksProps> = ({
  hedgingRecord,
  hedgingLoading,
  hedgingError,
  lockingRate,
  simulatingQuote,
  hedgingTenorInput,
  setHedgingTenorInput,
  hedgedAmountInput,
  setHedgedAmountInput,
  handleLockForwardRate,
  handleSimulateHedgeQuote,
  sellerRepatriation,
  sellerRepatriationLoading,
  sellerRepatriationError,
  repatriationGrossInput,
  setRepatriationGrossInput,
  repatriationCostInput,
  setRepatriationCostInput,
  calculatingSellerRepatriation,
  updatingSellerRepatriation,
  handleVerifyUDINClearance,
  handleRecalculateSellerRepatriation,
  taxResidency,
  taxResidencyLoading,
  taxResidencyError,
  updatingTaxResidency,
  handleClaimDTAARelief,
  refinanceRepat,
  refinanceRepatLoading,
  refinanceRepatError,
  updatingRefinanceRepat,
  handleCreditRepatriationFunds,
  rentalTaxRemit,
  rentalTaxRemitLoading,
  rentalTaxRemitError,
  updatingRentalTaxRemit,
  handleDispatchRentalRemittance,
}) => (
  <>
    {/* S58: Cross-Border Currency Hedging & Forward Rate Lock Advisory Desk */}
    <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
              Slice S58
            </span>
            <h3 className="font-bold text-sm text-[#1D1F1E]">Cross-Border Currency Hedging &amp; Forward Rate Lock</h3>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            Simulate tenor curves and lock binding cross-border foreign exchange forward contracts directly with licensed AD-Cat-I banks.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
            {hedgingRecord ? humanize(hedgingRecord.lock_status) : 'Quote'}
          </span>
          <button
            type="button"
            data-testid="lock-forward-rate-btn"
            disabled={lockingRate || hedgingLoading || hedgingRecord?.lock_status === 'rate_locked'}
            onClick={handleLockForwardRate}
            className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
          >
            <Lock className={`w-3.5 h-3.5 ${lockingRate ? 'animate-spin' : ''}`} />
            <span>{hedgingRecord?.lock_status === 'rate_locked' ? 'Forward Rate Locked' : 'Lock Forward Rate with AD-Cat-I Partner'}</span>
          </button>
        </div>
      </div>

      {hedgingLoading && (
        <div className="text-xs text-[#5C615D] py-4 text-center">Loading forward currency hedging records…</div>
      )}

      {hedgingError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {hedgingError}
        </div>
      )}

      {hedgingRecord && typeof hedgingRecord.hedged_amount_base === 'number' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Spot Exchange Rate</span>
              <span className="font-bold text-sm text-[#1D1F1E]">
                1 {hedgingRecord.base_currency} = {hedgingRecord.spot_fx_rate?.toFixed(2) ?? '0.00'} {hedgingRecord.target_currency}
              </span>
              <span className="text-[9.5px] text-[#5C615D] block">Market Reference Spot</span>
            </div>

            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Forward Rate Lock</span>
              <span className="font-bold text-sm text-[#0A6346]">
                1 {hedgingRecord.base_currency} = {hedgingRecord.forward_fx_rate?.toFixed(2) ?? '0.00'} {hedgingRecord.target_currency}
              </span>
              <span className="text-[9.5px] text-[#5C615D] block">
                +{hedgingRecord.margin_bps} bps ({hedgingRecord.tenor_days}-day curve)
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Hedged Principal</span>
              <span className="font-bold text-sm text-[#1D1F1E]">
                {formatMoney(hedgingRecord.hedged_amount_base, hedgingRecord.base_currency)}
              </span>
              <span className="text-[9.5px] text-[#5C615D] block">Expiry: {hedgingRecord.expiry_date}</span>
            </div>

            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Guaranteed Local Payout</span>
              <span className="font-bold text-sm text-[#0A6346]">
                {formatMoney(hedgingRecord.target_payout_amount, hedgingRecord.target_currency)}
              </span>
              <span className="text-[9.5px] text-[#5C615D] block">Ref: {hedgingRecord.mandate_ref}</span>
            </div>
          </div>

          {/* Forward Curve Calculator Form */}
          <div className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-3">
            <h4 className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider">
              Forward FX Tenor &amp; Margin Simulator
            </h4>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center space-x-2">
                <span className="text-[#5C615D]">Amount ({hedgingRecord.base_currency}):</span>
                <input
                  type="number"
                  value={hedgedAmountInput}
                  onChange={(e) => setHedgedAmountInput(Number(e.target.value))}
                  aria-label="Hedged Principal Amount"
                  className="w-32 px-2.5 py-1.5 bg-white border border-[#E8E6E1] rounded-lg text-xs font-semibold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-[#5C615D]">Tenor Days:</span>
                <select
                  value={hedgingTenorInput}
                  onChange={(e) => setHedgingTenorInput(Number(e.target.value))}
                  aria-label="Forward Tenor Selection"
                  className="px-2.5 py-1.5 bg-white border border-[#E8E6E1] rounded-lg text-xs font-semibold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]/20"
                >
                  <option value={30}>30 Days (1 Month)</option>
                  <option value={60}>60 Days (2 Months)</option>
                  <option value={90}>90 Days (3 Months)</option>
                  <option value={180}>180 Days (6 Months)</option>
                </select>
              </div>

              <button
                type="button"
                disabled={simulatingQuote}
                onClick={handleSimulateHedgeQuote}
                className="py-1.5 px-3 rounded-xl bg-white hover:bg-[#E5F3EC] border border-[#AFD5C6] text-[#0A6346] text-xs font-semibold shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
              >
                {simulatingQuote ? 'Simulating…' : 'Recalculate Forward Quote'}
              </button>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
            <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{hedgingRecord.statutory_disclaimer}</p>
          </div>
        </div>
      )}
    </div>

    {/* S68: Cross-Border Seller Capital Gains & Repatriation Clearance Desk */}
    <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
              Slice S68
            </span>
            <h3 className="font-bold text-sm text-[#1D1F1E]">Seller Capital Gains &amp; 15CA/CB Repatriation Clearance Desk</h3>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            Indexed capital gains tax computation under India-UAE DTAA Article 13, Chartered Accountant Form 15CB UDIN verification, and bank repatriation clearance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
            Clearance: {sellerRepatriation?.clearance_status ? humanize(sellerRepatriation.clearance_status) : 'Assessment Pending'}
          </span>
          <button
            type="button"
            data-testid="verify-udin-btn"
            disabled={updatingSellerRepatriation || sellerRepatriationLoading}
            onClick={handleVerifyUDINClearance}
            className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
          >
            <FileCheck2 className={`w-3.5 h-3.5 ${updatingSellerRepatriation ? 'animate-spin' : ''}`} />
            <span>{updatingSellerRepatriation ? 'Verifying…' : 'Verify CA 15CB UDIN Certificate'}</span>
          </button>
        </div>
      </div>

      {sellerRepatriationLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading seller repatriation desk…</div>}
      {sellerRepatriationError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {sellerRepatriationError}
        </div>
      )}

      {sellerRepatriation && typeof sellerRepatriation.gross_sale_proceeds_usd === 'number' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Gross Sale Proceeds</span>
              <span className="font-bold text-[#1D1F1E] text-sm">
                {formatMoney(sellerRepatriation.gross_sale_proceeds_usd, 'USD')}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Indexed Acquisition Cost</span>
              <span className="font-bold text-[#1D1F1E] text-sm">
                {formatMoney(sellerRepatriation.indexed_cost_of_acquisition_usd, 'USD')}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Taxable Capital Gains</span>
              <span className="font-bold text-[#8A5200] text-sm">
                {formatMoney(sellerRepatriation.capital_gains_usd, 'USD')}
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Net Repatriable Amount</span>
              <span className="font-bold text-[#0A6346] text-sm">
                {formatMoney(sellerRepatriation.net_repatriable_amount_usd, 'USD')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-[#F7F6F3] rounded-2xl border border-[#E8E6E1] items-end text-xs">
            <div>
              <label className="text-[11px] font-semibold text-[#1D1F1E] block mb-1">
                Sale Consideration (USD)
              </label>
              <input
                type="number"
                data-testid="repatriation-gross-input"
                value={repatriationGrossInput}
                onChange={(e) => setRepatriationGrossInput(Number(e.target.value))}
                className="w-full p-2 rounded-xl border border-[#D4D0C7] bg-white text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#1D1F1E] block mb-1">
                Original Acquisition Cost (USD)
              </label>
              <input
                type="number"
                data-testid="repatriation-cost-input"
                value={repatriationCostInput}
                onChange={(e) => setRepatriationCostInput(Number(e.target.value))}
                className="w-full p-2 rounded-xl border border-[#D4D0C7] bg-white text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
            <div>
              <button
                type="button"
                data-testid="calc-seller-repatriation-btn"
                disabled={calculatingSellerRepatriation}
                onClick={handleRecalculateSellerRepatriation}
                className="w-full py-2 px-3 rounded-xl bg-white hover:bg-[#E5F3EC] border border-[#AFD5C6] text-[#0A6346] text-xs font-semibold shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
              >
                {calculatingSellerRepatriation ? 'Recalculating…' : 'Recalculate DTAA Tax (20%)'}
              </button>
            </div>
          </div>

          {sellerRepatriation.form_15cb_udin_number && (
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">CA Form 15CB UDIN</span>
                <span className="font-mono font-bold text-[#0A6346]">{sellerRepatriation.form_15cb_udin_number}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Certifying Firm</span>
                <span className="font-medium text-[#1D1F1E]">{sellerRepatriation.chartered_accountant_name || 'Deloitte & Touche'}</span>
              </div>
            </div>
          )}

          <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
            <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{sellerRepatriation.statutory_disclaimer}</p>
          </div>
        </div>
      )}
    </div>

    {/* ----------------- S74: Cross-Border Dual Tax Residency Certificate (TRC) & DTAA Relief Desk ----------------- */}
    <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <Percent className="w-4 h-4 text-[#0E7A55]" />
            <h4 className="font-bold text-sm text-[#1D1F1E]">Dual Tax Residency Certificate (TRC) &amp; DTAA Relief Desk</h4>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
              Slice S74
            </span>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            UAE FTA Tax Residency Certificate, Indian Form 10F filing, and DTAA Article 13 zero-withholding clearance.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs px-2.5 py-1 rounded-lg font-bold bg-[#E5F3EC] text-[#0A6346]">
            Status: {taxResidency?.status ? humanize(taxResidency.status) : 'Approved'}
          </span>
          <button
            type="button"
            data-testid="claim-dtaa-btn"
            disabled={updatingTaxResidency || taxResidencyLoading}
            onClick={handleClaimDTAARelief}
            className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
          >
            <FileCheck2 className={`w-3.5 h-3.5 ${updatingTaxResidency ? 'animate-spin' : ''}`} />
            <span>{updatingTaxResidency ? 'Claiming…' : 'File Form 10F & Claim DTAA'}</span>
          </button>
        </div>
      </div>

      {taxResidencyLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading tax residency relief desk…</div>}
      {taxResidencyError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {taxResidencyError}
        </div>
      )}

      {taxResidency && typeof taxResidency.dtaa_relief_rate_pct === 'number' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">UAE FTA TRC Ref</span>
              <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{taxResidency.trc_certificate_number || 'TRC-PENDING'}</span>
              <span className="text-[10px] text-[#0A6346] font-semibold">{taxResidency.fiscal_year} Certified</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Indian ITD Form 10F</span>
              <span className="font-bold text-[#1D1F1E] text-xs block capitalize">{taxResidency.form_10f_status}</span>
              <span className="text-[10px] font-mono text-[#5C615D]">{taxResidency.form_10f_filing_number || 'E-File Pending'}</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Withholding Relief Rate</span>
              <span className="font-bold text-[#0A6346] text-xs block">{taxResidency.dtaa_relief_rate_pct}% (0% Treaty Rate)</span>
              <span className="text-[10px] text-[#5C615D]">vs {taxResidency.statutory_withholding_rate_pct}% Statutory TDS</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Net Tax Saved</span>
              <span className="font-extrabold text-[#0A6346] text-xs block">{formatMoney(taxResidency.net_tax_saved_usd, 'USD')}</span>
              <span className="text-[10px] text-[#0E7A55] font-semibold">Treaty Withholding Shield</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
            <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{taxResidency.statutory_disclaimer}</p>
          </div>
        </div>
      )}
    </div>

    {/* S77: NRI / Expat Cross-Border Mortgage Refinance Repatriation Clearance Desk */}
    <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
              Slice S77
            </span>
            <h3 className="font-bold text-sm text-[#1D1F1E]">NRI Mortgage Refinance Repatriation Clearance Desk</h3>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            RBI LRS clearance, Form 15CA/15CB CA certification, and Central Bank outward remittance tracking.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
            Status: {refinanceRepat?.status ? humanize(refinanceRepat.status) : 'Central Bank Cleared'}
          </span>
          <button
            type="button"
            data-testid="credit-repat-funds-btn"
            disabled={updatingRefinanceRepat || refinanceRepatLoading}
            onClick={handleCreditRepatriationFunds}
            className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
          >
            <Landmark className={`w-3.5 h-3.5 ${updatingRefinanceRepat ? 'animate-spin' : ''}`} />
            <span>{updatingRefinanceRepat ? 'Transferring…' : 'Execute Capital Repatriation'}</span>
          </button>
        </div>
      </div>

      {refinanceRepatLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading refinance repatriation desk…</div>}
      {refinanceRepatError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {refinanceRepatError}
        </div>
      )}

      {refinanceRepat && typeof refinanceRepat.repatriation_amount_usd === 'number' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Remittance &amp; Corridor</span>
              <span className="font-bold text-[#1D1F1E] text-xs truncate block capitalize">{refinanceRepat.remittance_type.replace(/_/g, ' ')}</span>
              <span className="text-[10px] text-[#5C615D]">{refinanceRepat.source_country} → {refinanceRepat.destination_country}</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Authorized Dealer Bank</span>
              <span className="font-bold text-[#1D1F1E] text-xs truncate block">{refinanceRepat.authorized_dealer_bank}</span>
              <span className="text-[10px] text-[#0A6346] font-semibold">{refinanceRepat.funds_credited ? 'Funds Credited' : 'Remittance Pending'}</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">RBI LRS Reference</span>
              <span className="font-mono font-bold text-[#0A6346] text-xs truncate block">{refinanceRepat.rbi_lrs_clearance_ref || 'RBI-LRS-PENDING'}</span>
              <span className="text-[10px] text-[#5C615D]">FEMA 15CB: {refinanceRepat.fema_15cb_cert_number || 'Pending'}</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Central Bank Approval</span>
              <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{refinanceRepat.central_bank_approval_number || 'CBUAE-PENDING'}</span>
              <span className="text-[10px] text-[#0A6346] font-semibold">${refinanceRepat.repatriation_amount_usd.toLocaleString()} Disbursed</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
            <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{refinanceRepat.statutory_disclaimer}</p>
          </div>
        </div>
      )}
    </div>

    {/* ----------------- S85: Non-Resident Direct Rental Income Remittance & Withholding Tax Clearance Desk ----------------- */}
    <div data-testid="rental-tax-remittance-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
              Slice S85
            </span>
            <h3 className="font-bold text-sm text-[#1D1F1E]">Non-Resident Direct Rental Income Remittance &amp; Tax Clearance Desk</h3>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            Section 195 withholding tax deduction, Chartered Accountant Form 15CB certification, and AD-Category bank repatriation clearance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
            Status: {rentalTaxRemit?.status ? humanize(rentalTaxRemit.status) : 'Remittance Dispatched'}
          </span>
          <button
            type="button"
            data-testid="dispatch-rental-remittance-btn"
            disabled={updatingRentalTaxRemit || rentalTaxRemitLoading}
            onClick={handleDispatchRentalRemittance}
            className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
          >
            <Send className={`w-3.5 h-3.5 ${updatingRentalTaxRemit ? 'animate-spin' : ''}`} />
            <span>{updatingRentalTaxRemit ? 'Dispatching…' : 'File 15CA & Dispatch Remittance'}</span>
          </button>
        </div>
      </div>

      {rentalTaxRemitLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading rental tax remittance desk…</div>}
      {rentalTaxRemitError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {rentalTaxRemitError}
        </div>
      )}

      {rentalTaxRemit && typeof rentalTaxRemit.gross_annual_rent_usd === 'number' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Gross Annual Rent</span>
              <span className="font-bold text-[#1D1F1E] text-xs truncate block">${rentalTaxRemit.gross_annual_rent_usd.toLocaleString()}</span>
              <span className="text-[10px] text-[#5C615D] capitalize">{rentalTaxRemit.landlord_residency.replace(/_/g, ' ')}</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Statutory TDS Deducted</span>
              <span className="font-bold text-[#C03A2B] text-xs truncate block">${rentalTaxRemit.statutory_tds_deducted_usd.toLocaleString()}</span>
              <span className="text-[10px] text-[#5C615D]">{rentalTaxRemit.withholding_tax_rate_pct}% Section 195 TDS</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Net Remittable Rent</span>
              <span className="font-bold text-[#0A6346] text-xs truncate block">${rentalTaxRemit.net_remittable_rent_usd.toLocaleString()}</span>
              <span className="text-[10px] text-[#0A6346] font-semibold">{rentalTaxRemit.remittance_cleared ? 'Remittance Cleared' : 'Pending Clearance'}</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Form 15CB &amp; 15CA Filing</span>
              <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{rentalTaxRemit.form_15cb_cert_number || '15CB-PENDING'}</span>
              <span className="text-[10px] text-[#5C615D]">Ack: {rentalTaxRemit.form_15ca_ack_number || '15CA-PENDING'}</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
            <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{rentalTaxRemit.statutory_disclaimer}</p>
          </div>
        </div>
      )}
    </div>
  </>
);
