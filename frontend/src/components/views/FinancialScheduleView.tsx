import React, { useState, useEffect, useCallback } from 'react';
import {
  Calculator,
  TrendingUp,
  Calendar,
  AlertCircle,
  Layers,
  ShieldCheck,
  RefreshCw,
  Info,
} from 'lucide-react';
import { api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';
import {
  PaymentScheduleResponse,
  PriceBenchmarkResponse,
  YearlyPriceTrend,
} from '../../types/api';

interface FinancialScheduleViewProps {
  initialPrice?: number;
  initialCurrency?: string;
  initialCountry?: string;
  initialCity?: string;
  initialSubmarket?: string;
  initialAreaSqft?: number;
  onClose?: () => void;
}

const CITY_SUBMARKETS: Record<string, string[]> = {
  Dubai: ['Downtown Dubai', 'Dubai Marina', 'Business Bay'],
  Mumbai: ['Bandra West', 'Andheri West', 'Worli'],
  Bengaluru: ['Whitefield', 'Bellandur'],
  Austin: ['Downtown Austin'],
  London: ['Mayfair'],
};

export const FinancialScheduleView: React.FC<FinancialScheduleViewProps> = ({
  initialPrice = 15000000,
  initialCurrency = 'INR',
  initialCountry = 'IN',
  initialCity = 'Mumbai',
  initialSubmarket = 'Bandra West',
  initialAreaSqft = 1200,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'schedule' | 'benchmark'>('schedule');

  // Schedule state
  const [propertyPrice, setPropertyPrice] = useState<number>(initialPrice);
  const [currency, setCurrency] = useState<string>(initialCurrency);
  const [countryCode, setCountryCode] = useState<string>(initialCountry);
  const [planType, setPlanType] = useState<'standard_clp' | 'possession_linked_20_80' | 'ready_lump_sum'>('standard_clp');
  const [possessionMonths, setPossessionMonths] = useState<number>(36);
  const [scheduleLoading, setScheduleLoading] = useState<boolean>(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduleData, setScheduleData] = useState<PaymentScheduleResponse | null>(null);

  // Benchmark state
  const [city, setCity] = useState<string>(initialCity);
  const [submarket, setSubmarket] = useState<string>(initialSubmarket);
  const [askingPrice, setAskingPrice] = useState<number>(initialPrice);
  const [builtUpSqft, setBuiltUpSqft] = useState<number>(initialAreaSqft);
  const [benchmarkLoading, setBenchmarkLoading] = useState<boolean>(false);
  const [benchmarkError, setBenchmarkError] = useState<string | null>(null);
  const [benchmarkData, setBenchmarkData] = useState<PriceBenchmarkResponse | null>(null);

  // Update submarket choices when city changes
  const handleCityChange = (newCity: string) => {
    setCity(newCity);
    const available = CITY_SUBMARKETS[newCity] || [];
    setSubmarket(available[0] || '');
  };

  const fetchSchedule = useCallback(async () => {
    setScheduleLoading(true);
    setScheduleError(null);
    try {
      const res = await api.getPaymentSchedule({
        total_price: propertyPrice,
        currency,
        plan_type: planType,
        country_code: countryCode,
        possession_months: possessionMonths,
      });
      setScheduleData(res);
    } catch (err) {
      setScheduleError(errorMessage(err, 'Failed to compute payment schedule.'));
    } finally {
      setScheduleLoading(false);
    }
  }, [propertyPrice, currency, planType, countryCode, possessionMonths]);

  const fetchBenchmark = useCallback(async () => {
    setBenchmarkLoading(true);
    setBenchmarkError(null);
    try {
      const res = await api.getPriceBenchmark({
        city,
        submarket: submarket || undefined,
        asking_price: askingPrice,
        built_up_sqft: builtUpSqft,
        currency,
      });
      setBenchmarkData(res);
    } catch (err) {
      setBenchmarkError(errorMessage(err, 'Failed to compute submarket price benchmark.'));
    } finally {
      setBenchmarkLoading(false);
    }
  }, [city, submarket, askingPrice, builtUpSqft, currency]);

  useEffect(() => {
    void fetchSchedule();
  }, [fetchSchedule]);

  useEffect(() => {
    void fetchBenchmark();
  }, [fetchBenchmark]);

  const formatMoney = (val: number, cur: string) => {
    return `${cur} ${Math.round(val).toLocaleString()}`;
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-1.5 rounded-lg bg-[#E5F3EC] text-[#0A6346]">
              <Calculator className="w-5 h-5" />
            </span>
            <h2 className="text-lg font-extrabold text-[#1D1F1E] tracking-tight">
              Financial Schedule & Price Trend Engine
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#5C615D]">
            Interactive Construction-Linked Payment (CLP) milestones & official submarket registry benchmarks.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="flex rounded-xl bg-[#F7F6F3] p-1 border border-[#E8E6E1]">
            <button
              type="button"
              onClick={() => setActiveTab('schedule')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === 'schedule'
                  ? 'bg-[#FFFFFF] text-[#0E7A55] shadow-xs border border-[#E8E6E1]'
                  : 'text-[#5C615D] hover:text-[#1D1F1E]'
              }`}
            >
              Payment Milestones
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('benchmark')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeTab === 'benchmark'
                  ? 'bg-[#FFFFFF] text-[#0E7A55] shadow-xs border border-[#E8E6E1]'
                  : 'text-[#5C615D] hover:text-[#1D1F1E]'
              }`}
            >
              Price Benchmarks
            </button>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs font-bold border border-[#E8E6E1] text-[#5C615D] hover:bg-[#F7F6F3] transition-colors"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* Main Tab Content */}
      {activeTab === 'schedule' && (
        <div className="space-y-6">
          {/* Controls Panel */}
          <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-[#1D1F1E] flex items-center space-x-2">
              <Layers className="w-4 h-4 text-[#0E7A55]" />
              <span>Configure Milestone Plan</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="fin-prop-price" className="block text-xs font-semibold text-[#4A4F4C] mb-1">
                  Total Property Price
                </label>
                <div>
                  <input
                    id="fin-prop-price"
                    type="number"
                    min="10000"
                    step="100000"
                    value={propertyPrice}
                    onChange={(e) => setPropertyPrice(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="fin-currency" className="block text-xs font-semibold text-[#4A4F4C] mb-1">
                  Currency & Region
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    id="fin-currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-2 py-2 text-xs font-medium rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="AED">AED (د.إ)</option>
                    <option value="USD">USD ($)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                  <select
                    id="fin-country"
                    aria-label="Country of property"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="w-full px-2 py-2 text-xs font-medium rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <option value="IN">India (IN)</option>
                    <option value="AE">UAE (AE)</option>
                    <option value="GB">UK (GB)</option>
                    <option value="US">USA (US)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="fin-plan-type" className="block text-xs font-semibold text-[#4A4F4C] mb-1">
                  Payment Plan Type
                </label>
                <select
                  id="fin-plan-type"
                  value={planType}
                  onChange={(e) => setPlanType(e.target.value as 'standard_clp' | 'possession_linked_20_80' | 'ready_lump_sum')}
                  className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                >
                  <option value="standard_clp">Standard Construction-Linked (CLP)</option>
                  <option value="possession_linked_20_80">20:80 Possession-Linked Plan</option>
                  <option value="ready_lump_sum">Ready-to-Move Lump Sum</option>
                </select>
              </div>

              <div>
                <label htmlFor="fin-possession" className="block text-xs font-semibold text-[#4A4F4C] mb-1">
                  Projected Duration (Months)
                </label>
                <input
                  id="fin-possession"
                  type="number"
                  min="6"
                  max="72"
                  value={possessionMonths}
                  onChange={(e) => setPossessionMonths(Number(e.target.value) || 36)}
                  className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={fetchSchedule}
                disabled={scheduleLoading}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0E7A55] text-white hover:bg-[#0A6346] transition-colors flex items-center space-x-1.5 disabled:opacity-50"
              >
                {scheduleLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Calculating…</span>
                  </>
                ) : (
                  <>
                    <Calculator className="w-3.5 h-3.5" />
                    <span>Calculate Milestones</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Schedule Error State */}
          {scheduleError && (
            <div className="p-4 rounded-xl bg-[#FBE9E6] border border-[#C03A2B]/30 flex items-center space-x-3 text-xs text-[#C03A2B]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{scheduleError}</span>
            </div>
          )}

          {/* Schedule Loading State */}
          {scheduleLoading && !scheduleData && (
            <div className="p-12 text-center rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1]">
              <RefreshCw className="w-6 h-6 animate-spin text-[#0E7A55] mx-auto mb-2" />
              <p className="text-xs text-[#5C615D]">Computing construction-linked milestones and statutory taxes…</p>
            </div>
          )}

          {/* Schedule Empty State */}
          {!scheduleLoading && !scheduleError && !scheduleData && (
            <div className="p-12 text-center rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1]">
              <Info className="w-6 h-6 text-[#5C615D] mx-auto mb-2" />
              <p className="text-xs text-[#5C615D]">No payment schedule calculated yet. Adjust inputs and click Calculate Milestones.</p>
            </div>
          )}

          {/* Schedule Results */}
          {scheduleData && (
            <div className="space-y-4">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] shadow-xs">
                  <span className="text-[11px] font-semibold text-[#5C615D] uppercase tracking-wider block">
                    Base Agreement Value
                  </span>
                  <span className="text-lg font-extrabold text-[#1D1F1E] mt-1 block">
                    {formatMoney(scheduleData.total_base_price, scheduleData.currency)}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] shadow-xs">
                  <span className="text-[11px] font-semibold text-[#5C615D] uppercase tracking-wider block">
                    Estimated Statutory Tax / GST
                  </span>
                  <span className="text-lg font-extrabold text-[#0A6346] mt-1 block">
                    {formatMoney(scheduleData.total_statutory_gst, scheduleData.currency)}
                  </span>
                  <span className="text-[10px] text-[#5C615D]">
                    {countryCode === 'IN' ? '5% Under-Construction GST' : 'Reference Transfer Tax'}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] shadow-xs">
                  <span className="text-[11px] font-semibold text-[#5C615D] uppercase tracking-wider block">
                    Total Estimated Outflow
                  </span>
                  <span className="text-lg font-extrabold text-[#1D1F1E] mt-1 block">
                    {formatMoney(scheduleData.total_milestone_payable, scheduleData.currency)}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] shadow-xs">
                  <span className="text-[11px] font-semibold text-[#5C615D] uppercase tracking-wider block">
                    Milestone Schedule
                  </span>
                  <span className="text-lg font-extrabold text-[#1D1F1E] mt-1 block">
                    {scheduleData.milestones.length} Stages
                  </span>
                  <span className="text-[10px] font-medium text-[#0A6346] bg-[#E5F3EC] px-1.5 py-0.5 rounded">
                    {scheduleData.plan_name}
                  </span>
                </div>
              </div>

              {/* Milestones Table */}
              <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] overflow-hidden shadow-xs">
                <div className="p-4 border-b border-[#E8E6E1] bg-[#F7F6F3] flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[#1D1F1E] flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-[#0E7A55]" />
                    <span>Detailed Payment Schedule by Construction Stage</span>
                  </h4>
                  <span className="text-[11px] text-[#5C615D]">
                    Cumulative 100% at handover
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E8E6E1] bg-[#F7F6F3]/50 text-[#5C615D]">
                        <th className="py-2.5 px-4 font-semibold">Stage</th>
                        <th className="py-2.5 px-4 font-semibold">Milestone / Construction Event</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Share (%)</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Milestone Amount</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Est. Tax / GST</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Total Due</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Cumulative (%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E6E1]">
                      {scheduleData.milestones.map((ms) => (
                        <tr key={ms.milestone_index} className="hover:bg-[#F7F6F3]/40 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-[#0E7A55]">
                            #{ms.milestone_index}
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-bold text-[#1D1F1E] block">{ms.title}</span>
                            <span className="text-[11px] text-[#5C615D]">{ms.description}</span>
                          </td>
                          <td className="py-3 px-4 text-right font-medium text-[#4A4F4C]">
                            {ms.percentage.toFixed(1)}%
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-medium text-[#1D1F1E]">
                            {formatMoney(ms.base_amount, scheduleData.currency)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-[#5C615D]">
                            {formatMoney(ms.estimated_gst, scheduleData.currency)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-[#1D1F1E]">
                            {formatMoney(ms.total_due, scheduleData.currency)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346]">
                              {ms.cumulative_percentage.toFixed(1)}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Provenance and Regulatory Compliance Note */}
              <div className="p-4 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#5C615D] space-y-1">
                <div className="flex items-center space-x-1.5 font-bold text-[#1D1F1E]">
                  <ShieldCheck className="w-4 h-4 text-[#0E7A55]" />
                  <span>Honest Notice & Escrow Policy</span>
                </div>
                <p>
                  {scheduleData.statutory_disclaimer}
                </p>
                <div className="text-[11px] text-[#5C615D]/90 pt-1">
                  {scheduleData.provenance.join(' · ')}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Benchmark Tab Content */}
      {activeTab === 'benchmark' && (
        <div className="space-y-6">
          {/* Controls Panel */}
          <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-[#1D1F1E] flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-[#0E7A55]" />
              <span>Submarket Registry Price Benchmark Comparator</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="fin-bm-city" className="block text-xs font-semibold text-[#4A4F4C] mb-1">
                  City
                </label>
                <select
                  id="fin-bm-city"
                  value={city}
                  onChange={(e) => handleCityChange(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                >
                  {Object.keys(CITY_SUBMARKETS).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="fin-bm-submarket" className="block text-xs font-semibold text-[#4A4F4C] mb-1">
                  Submarket / Locality
                </label>
                <select
                  id="fin-bm-submarket"
                  value={submarket}
                  onChange={(e) => setSubmarket(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                >
                  {(CITY_SUBMARKETS[city] || []).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="fin-bm-price" className="block text-xs font-semibold text-[#4A4F4C] mb-1">
                  Asking Price ({currency})
                </label>
                <input
                  id="fin-bm-price"
                  type="number"
                  min="10000"
                  step="50000"
                  value={askingPrice}
                  onChange={(e) => setAskingPrice(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div>
                <label htmlFor="fin-bm-area" className="block text-xs font-semibold text-[#4A4F4C] mb-1">
                  Built-up Area (Sq Ft)
                </label>
                <input
                  id="fin-bm-area"
                  type="number"
                  min="100"
                  step="50"
                  value={builtUpSqft}
                  onChange={(e) => setBuiltUpSqft(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={fetchBenchmark}
                disabled={benchmarkLoading}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0E7A55] text-white hover:bg-[#0A6346] transition-colors flex items-center space-x-1.5 disabled:opacity-50"
              >
                {benchmarkLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Fetching Benchmark…</span>
                  </>
                ) : (
                  <>
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Compare Against Registry</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Benchmark Error State */}
          {benchmarkError && (
            <div className="p-4 rounded-xl bg-[#FBE9E6] border border-[#C03A2B]/30 flex items-center space-x-3 text-xs text-[#C03A2B]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{benchmarkError}</span>
            </div>
          )}

          {/* Benchmark Loading State */}
          {benchmarkLoading && !benchmarkData && (
            <div className="p-12 text-center rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1]">
              <RefreshCw className="w-6 h-6 animate-spin text-[#0E7A55] mx-auto mb-2" />
              <p className="text-xs text-[#5C615D]">Fetching official government registry medians and 3-year trends…</p>
            </div>
          )}

          {/* Benchmark Empty State */}
          {!benchmarkLoading && !benchmarkError && !benchmarkData && (
            <div className="p-12 text-center rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1]">
              <Info className="w-6 h-6 text-[#5C615D] mx-auto mb-2" />
              <p className="text-xs text-[#5C615D]">No registry comparison data yet. Click Compare Against Registry to view official benchmarks.</p>
            </div>
          )}

          {/* Benchmark Results */}
          {benchmarkData && (
            <div className="space-y-4">
              {/* Comparator Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] shadow-xs">
                  <span className="text-[11px] font-semibold text-[#5C615D] uppercase tracking-wider block">
                    Listing Asking Rate
                  </span>
                  <span className="text-2xl font-black text-[#1D1F1E] mt-1 block">
                    {formatMoney(benchmarkData.asking_price_per_sqft, benchmarkData.currency)}
                    <span className="text-xs font-medium text-[#5C615D]"> / sqft</span>
                  </span>
                  <span className="text-[11px] text-[#5C615D] mt-1 block">
                    Based on {builtUpSqft.toLocaleString()} sqft built-up
                  </span>
                </div>

                <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] shadow-xs">
                  <span className="text-[11px] font-semibold text-[#5C615D] uppercase tracking-wider block">
                    Submarket Registry Median
                  </span>
                  <span className="text-2xl font-black text-[#0A6346] mt-1 block">
                    {formatMoney(benchmarkData.submarket_registry_median_sqft, benchmarkData.currency)}
                    <span className="text-xs font-medium text-[#5C615D]"> / sqft</span>
                  </span>
                  <span className="text-[11px] text-[#5C615D] mt-1 block">
                    {benchmarkData.submarket}, {benchmarkData.city}
                  </span>
                </div>

                <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] shadow-xs">
                  <span className="text-[11px] font-semibold text-[#5C615D] uppercase tracking-wider block">
                    Valuation Status
                  </span>
                  <div className="mt-2 flex items-center space-x-2">
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                        benchmarkData.valuation_status === 'below_market'
                          ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                          : benchmarkData.valuation_status === 'premium'
                          ? 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                          : 'bg-[#F7F6F3] text-[#4A4F4C] border border-[#E8E6E1]'
                      }`}
                    >
                      {benchmarkData.premium_vs_registry_pct > 0 ? '+' : ''}
                      {benchmarkData.premium_vs_registry_pct.toFixed(1)}% vs Registry
                    </span>
                    <span className="text-xs font-semibold text-[#4A4F4C] capitalize">
                      {benchmarkData.valuation_status.replace('_', ' ')}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#5C615D] mt-1.5 block">
                    {benchmarkData.valuation_summary}
                  </span>
                </div>
              </div>

              {/* Historical Trend Bar */}
              <div className="rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] p-5 shadow-xs">
                <h4 className="text-xs font-bold text-[#1D1F1E] flex items-center space-x-2 mb-4">
                  <TrendingUp className="w-4 h-4 text-[#0E7A55]" />
                  <span>3-Year Submarket Registry Appreciation Trend ({benchmarkData.submarket})</span>
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {benchmarkData.historical_trend_3yr.map((trend: YearlyPriceTrend) => (
                    <div
                      key={trend.year}
                      className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#1D1F1E]">{trend.year}</span>
                        {trend.appreciation_yoy_pct != null && (
                          <span
                            className={`text-[10px] font-bold ${
                              trend.appreciation_yoy_pct >= 0 ? 'text-[#0A6346]' : 'text-[#C03A2B]'
                            }`}
                          >
                            {trend.appreciation_yoy_pct >= 0 ? '+' : ''}
                            {trend.appreciation_yoy_pct.toFixed(1)}%
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-sm font-extrabold text-[#1D1F1E]">
                        {formatMoney(trend.registry_rate_sqft, benchmarkData.currency)}
                      </div>
                      <div className="text-[10px] text-[#5C615D]">per sqft</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Provenance Stamp */}
              <div className="p-4 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#5C615D] space-y-1">
                <div className="flex items-center space-x-1.5 font-bold text-[#1D1F1E]">
                  <ShieldCheck className="w-4 h-4 text-[#0E7A55]" />
                  <span>Government Land Registry Data Provenance</span>
                </div>
                <p>
                  {benchmarkData.provenance_note}
                </p>
                <p className="text-[11px] text-[#5C615D]/90">
                  Transaction benchmarks represent recorded government deeds, not portal asking rates. Actual individual unit pricing varies by floor, view, and layout.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
