import React, { useState, useEffect, useCallback } from 'react';
import {
  Coins,
  ShieldCheck,
  Building2,
  FileCheck2,
  AlertCircle,
  ArrowRight,
  Info,
  RefreshCw,
  X,
} from 'lucide-react';
import { api } from '../../services/apiClient';
import type { FxRemittanceResponse, FxRemittanceRequest } from '../../types/api';

interface FxRemittanceDeskViewProps {
  initialTargetAmount?: number;
  initialTargetCurrency?: string;
  initialSourceCurrency?: string;
  initialPropertyCountry?: string;
  onClose?: () => void;
}

const SUPPORTED_SOURCE_CURRENCIES = ['AED', 'USD', 'GBP', 'EUR', 'SGD', 'CAD', 'AUD', 'SAR'];
const SUPPORTED_TARGET_CURRENCIES = ['INR', 'AED', 'USD', 'EUR', 'GBP'];

export const FxRemittanceDeskView: React.FC<FxRemittanceDeskViewProps> = ({
  initialTargetAmount = 15000000,
  initialTargetCurrency = 'INR',
  initialSourceCurrency = 'AED',
  initialPropertyCountry = 'IN',
  onClose,
}) => {
  const [sourceCurrency, setSourceCurrency] = useState(initialSourceCurrency);
  const [targetCurrency, setTargetCurrency] = useState(initialTargetCurrency);
  const [targetAmount, setTargetAmount] = useState<number>(initialTargetAmount);
  const [propertyCountry, setPropertyCountry] = useState(initialPropertyCountry);

  const [data, setData] = useState<FxRemittanceResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forwardTenor, setForwardTenor] = useState<30 | 60 | 90 | 180>(60);
  const [forwardLocked, setForwardLocked] = useState(false);

  const fetchPlan = useCallback(async () => {
    if (!targetAmount || targetAmount <= 0) {
      setData(null);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const payload: FxRemittanceRequest = {
        source_currency: sourceCurrency,
        target_currency: targetCurrency,
        target_amount: targetAmount,
        property_country: propertyCountry,
        buyer_residency_country: sourceCurrency === 'AED' ? 'AE' : 'US',
      };
      const res = await api.getFxRemittancePlan(payload);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to calculate remittance plan');
    } finally {
      setLoading(false);
    }
  }, [sourceCurrency, targetCurrency, targetAmount, propertyCountry]);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

  const formatNum = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="space-y-6 text-[#1D1F1E]">
      {/* View Header with required h2 */}
      <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-[#E5F3EC] border border-[#AFD5C6] flex items-center justify-center text-[#0A6346]">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base font-bold text-[#1D1F1E]">
                Cross-Border Remittance &amp; FX Margin Planner
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                A Place in the Sun Spec
              </span>
            </div>
            <p className="text-xs text-[#5C615D] mt-0.5">
              Compare retail bank markups vs institutional spreads, calculate wire savings, and audit LRS / FEMA compliance.
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close FX Remittance view"
            className="p-2 rounded-lg text-[#5C615D] hover:text-[#1D1F1E] hover:bg-[#F7F6F3] transition-colors focus:ring-2 focus:ring-[#0E7A55]"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Calculator Controls */}
      <div className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label htmlFor="source-currency-select" className="block text-[11px] font-bold text-[#5C615D] uppercase tracking-wider mb-1">
              Wiring From (Source)
            </label>
            <select
              id="source-currency-select"
              value={sourceCurrency}
              onChange={(e) => setSourceCurrency(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
            >
              {SUPPORTED_SOURCE_CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="target-currency-select" className="block text-[11px] font-bold text-[#5C615D] uppercase tracking-wider mb-1">
              Property Currency (Target)
            </label>
            <select
              id="target-currency-select"
              value={targetCurrency}
              onChange={(e) => setTargetCurrency(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
            >
              {SUPPORTED_TARGET_CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="target-amount-input" className="block text-[11px] font-bold text-[#5C615D] uppercase tracking-wider mb-1">
              Amount Required ({targetCurrency})
            </label>
            <div className="relative">
              <input
                id="target-amount-input"
                type="number"
                min={10000}
                step={50000}
                value={targetAmount}
                onChange={(e) => setTargetAmount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#D4D0C7] text-xs font-extrabold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              />
              <span className="absolute right-3 top-2 text-xs font-bold text-[#5C615D]">
                {targetCurrency}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between pt-1 gap-2">
          <div className="flex items-center space-x-2 text-xs text-[#5C615D]">
            <span>Jurisdiction Destination:</span>
            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={() => setPropertyCountry('IN')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors focus:ring-2 focus:ring-[#0E7A55] ${
                  propertyCountry === 'IN'
                    ? 'bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]'
                    : 'bg-white text-[#5C615D] border-[#E8E6E1]'
                }`}
              >
                India (FEMA/LRS)
              </button>
              <button
                type="button"
                onClick={() => setPropertyCountry('AE')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors focus:ring-2 focus:ring-[#0E7A55] ${
                  propertyCountry === 'AE'
                    ? 'bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]'
                    : 'bg-white text-[#5C615D] border-[#E8E6E1]'
                }`}
              >
                UAE (DLD Escrow)
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchPlan}
            disabled={loading}
            className="px-4 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#0E7A55] disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Recalculate Spread</span>
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="py-12 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-[#0E7A55] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-[#5C615D]">
            Fetching real-time interbank reference cross rates &amp; spreads...
          </p>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="p-4 rounded-xl bg-[#FDE8E8] border border-[#F8B4B4] text-[#9B1C1C] flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="text-xs font-bold">Remittance Calculation Failed</h4>
            <p className="text-xs mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && !data && (
        <div className="py-12 text-center space-y-2">
          <Coins className="w-8 h-8 text-[#5C615D] mx-auto" />
          <p className="text-xs text-[#5C615D]">No plan yet. Enter a transfer amount above 0 to view cross-border FX breakdown.</p>
        </div>
      )}

      {/* Populated State */}
      {!loading && !error && data && (
        <div className="space-y-6">
          {/* Rate Direction Header */}
          <div className="p-3.5 rounded-xl bg-[#E5F3EC] border border-[#AFD5C6] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-[#0E7A55]" />
              <span className="text-xs font-extrabold text-[#0A6346]">{data.rate_direction_summary}</span>
            </div>
            <span className="text-[11px] text-[#5C615D] font-mono">
              Neutral Reference Comparison Basis
            </span>
          </div>

          {/* Comparison Cards: Bank vs Institutional Desk */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Traditional Bank */}
            <div className="p-4 rounded-2xl bg-white border border-[#E8E6E1] shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#E8E6E1]">
                <div className="flex items-center space-x-2">
                  <Building2 className="w-4 h-4 text-[#5C615D]" />
                  <h4 className="text-xs font-bold text-[#1D1F1E]">{data.traditional_bank_scenario.channel_name}</h4>
                </div>
                <span className="px-2 py-0.5 rounded bg-[#FBE9E6] text-[#C03A2B] text-[10px] font-bold">
                  +{data.traditional_bank_scenario.estimated_fx_margin_pct}% Markup
                </span>
              </div>

              <div className="space-y-1.5">
                <span className="text-[10.5px] text-[#5C615D] uppercase font-medium">Source Currency Required</span>
                <div className="text-lg font-black text-[#1D1F1E]">
                  {formatNum(data.traditional_bank_scenario.total_source_currency_required)} {data.source_currency}
                </div>
                <p className="text-[11px] text-[#5C615D]">
                  Applied Rate: 1 {data.source_currency} = {data.traditional_bank_scenario.exchange_rate_applied} {data.target_currency}
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-[#F7F6F3] text-[11px] text-[#5C615D] space-y-1 border border-[#E8E6E1]">
                <div className="flex justify-between">
                  <span>Estimated Hidden Spread Cost:</span>
                  <span className="font-bold text-[#C03A2B]">
                    ~{formatNum(data.traditional_bank_scenario.estimated_hidden_markup_amount)} {data.source_currency}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>SWIFT Wire Outward Fee:</span>
                  <span className="font-mono">
                    ~{formatNum(data.traditional_bank_scenario.estimated_wire_fee_source_curr)} {data.source_currency}
                  </span>
                </div>
              </div>
            </div>

            {/* Institutional Desk */}
            <div className="p-4 rounded-2xl bg-white border-2 border-[#0E7A55] shadow-xs space-y-3 relative overflow-hidden">
              <div className="absolute top-0 right-0 px-2.5 py-0.5 bg-[#0E7A55] text-white text-[9.5px] font-black uppercase rounded-bl-lg">
                Recommended Desk
              </div>

              <div className="flex items-center justify-between pb-2 border-b border-[#AFD5C6]">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-[#0E7A55]" />
                  <h4 className="text-xs font-bold text-[#0A6346]">{data.institutional_desk_scenario.channel_name}</h4>
                </div>
                <span className="px-2 py-0.5 rounded bg-[#E5F3EC] text-[#0A6346] text-[10px] font-bold">
                  {data.institutional_desk_scenario.estimated_fx_margin_pct}% Spread
                </span>
              </div>

              <div className="space-y-1.5">
                <span className="text-[10.5px] text-[#5C615D] uppercase font-medium">Source Currency Required</span>
                <div className="text-lg font-black text-[#0A6346]">
                  {formatNum(data.institutional_desk_scenario.total_source_currency_required)} {data.source_currency}
                </div>
                <p className="text-[11px] text-[#5C615D]">
                  Applied Rate: 1 {data.source_currency} = {data.institutional_desk_scenario.exchange_rate_applied} {data.target_currency}
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-[#E5F3EC] text-[11px] text-[#0A6346] space-y-1 border border-[#AFD5C6]">
                <div className="flex justify-between items-center">
                  <span className="font-bold">Net Estimated Savings:</span>
                  <span className="font-extrabold text-sm text-[#0E7A55]">
                    {formatNum(data.estimated_savings_source_curr)} {data.source_currency} ({data.savings_percentage}%)
                  </span>
                </div>
                <p className="text-[10.5px] text-[#5C615D] pt-0.5">
                  Equivalent to ~{formatNum(data.estimated_savings_target_curr)} {data.target_currency} saved in property equity.
                </p>
              </div>
            </div>
          </div>

          {/* Forward Rate Lock & FX Risk Hedging Desk */}
          <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Coins className="w-4 h-4 text-[#0E7A55]" />
                <h3 className="font-bold text-xs uppercase tracking-wider text-[#1D1F1E]">
                  Forward Rate Lock &amp; FX Risk Hedging Desk
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                ISDA-Aligned Bank Hedging
              </span>
            </div>

            <p className="text-xs text-[#5C615D]">
              Protect against currency fluctuation during the 30–180 day escrow closing window. Lock your exchange rate with our authorized dealer (AD) partner bank.
            </p>

            <div className="space-y-2">
              <span className="text-[11px] font-bold text-[#1D1F1E] block">Select Escrow Closing Horizon (Forward Tenor):</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {([30, 60, 90, 180] as const).map((tenor) => (
                  <button
                    key={tenor}
                    type="button"
                    onClick={() => {
                      setForwardTenor(tenor);
                      setForwardLocked(false);
                    }}
                    aria-label={`Select ${tenor} days tenor`}
                    className={`p-2.5 rounded-xl text-center border text-xs font-semibold transition-all focus:ring-2 focus:ring-[#0E7A55]/20 ${
                      forwardTenor === tenor
                        ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346] shadow-xs'
                        : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D] hover:bg-white'
                    }`}
                  >
                    <span className="block text-sm font-extrabold">{tenor} Days</span>
                    <span className="text-[10px] opacity-75">
                      {tenor <= 60 ? 'Standard Close' : 'Long Completion'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                <span className="text-[10.5px] text-[#5C615D] block">Locked Forward Rate</span>
                <span className="font-mono font-bold text-sm text-[#0A6346]">
                  1 {data.source_currency} = {(data.institutional_desk_scenario.exchange_rate_applied * (1 - (forwardTenor * 0.0001))).toFixed(4)} {data.target_currency}
                </span>
                <span className="text-[10px] text-[#5C615D] block">Includes {forwardTenor}d carry adjustment</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                <span className="text-[10.5px] text-[#5C615D] block">Volatility Hedging Buffer</span>
                <span className="font-bold text-sm text-[#1D1F1E]">2.50% Protective Margin</span>
                <span className="text-[10px] text-[#5C615D] block">Refundable if rate moves favorably</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                <span className="text-[10.5px] text-[#5C615D] block">Estimated Hedged Wire Total</span>
                <span className="font-bold text-sm text-[#1D1F1E]">
                  {formatNum(data.institutional_desk_scenario.total_source_currency_required * 1.002)} {data.source_currency}
                </span>
                <span className="text-[10px] text-[#5C615D] block">Fixed maximum commitment</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-[11px] text-[#5C615D]">
                {forwardLocked
                  ? 'Forward rate contract drafted. Partner AD bank lock confirmation reference generated.'
                  : 'Rate locks are executed directly between the buyer and licensed partner AD banks.'}
              </span>
              <button
                type="button"
                onClick={() => setForwardLocked(true)}
                aria-label="Lock Forward Exchange Rate"
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-xs focus:ring-2 focus:ring-[#0E7A55]/20 flex items-center space-x-1.5 ${
                  forwardLocked
                    ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                    : 'bg-[#0E7A55] text-white hover:bg-[#0A6346]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{forwardLocked ? 'Forward Rate Locked (Draft Ref: FWD-2026-LOCK)' : `Lock ${forwardTenor}-Day Forward Rate`}</span>
              </button>
            </div>
          </div>

          {/* Statutory & FEMA / Central Bank Compliance Checklist */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider flex items-center space-x-1.5">
              <FileCheck2 className="w-4 h-4 text-[#0E7A55]" />
              <span>Cross-Border Compliance &amp; Capital Repatriation Checklist</span>
            </h4>

            <div className="space-y-2.5">
              {data.compliance_checklist.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-white border border-[#E8E6E1] space-y-1.5 text-xs shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-extrabold text-[#1D1F1E]">{item.title}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                      {item.statutory_reference}
                    </span>
                  </div>
                  <p className="text-[#5C615D] text-[11.5px]">{item.requirement}</p>
                  <div className="p-2 rounded-lg bg-[#F7F6F3] text-[11px] text-[#0A6346] font-medium flex items-start space-x-1.5">
                    <ArrowRight className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-[#0E7A55]" />
                    <span><strong>Action:</strong> {item.action_required}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Non-Custodial Escrow & Statutory Disclaimers */}
          <div className="space-y-2 pt-2">
            <div className="p-3.5 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-xs text-[#8A5200] flex items-start space-x-2.5">
              <ShieldCheck className="w-5 h-5 flex-shrink-0 text-[#8A5200] mt-0.5" />
              <div>
                <span className="font-extrabold block">Strict Non-Custodial Policy (Rule #1)</span>
                <p className="mt-0.5 text-[11.5px]">{data.non_custodial_escrow_notice}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[11px] text-[#5C615D] flex items-start space-x-2">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block text-[#1D1F1E]">Statutory Pricing Disclaimer</span>
                <p className="mt-0.5">{data.statutory_disclaimer}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
