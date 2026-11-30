import React from 'react';
import {
  Calculator, Check, CheckCircle2, Coins, Copy, FileCheck, Loader2, MapPin, Minus, Scale, ShieldCheck, Sparkles, X, XCircle,
} from 'lucide-react';
import type { SavedHomesComparisonResponse } from '../../../types/api';
import { ListingItem, formatMoney } from './discoveryTypes';

interface DiscoveryComparisonModalProps {
  compareModalOpen: boolean;
  comparisonLoading: boolean;
  comparisonError: string | null;
  comparisonData: SavedHomesComparisonResponse | null;
  copiedCompare: boolean;
  listings: ListingItem[];
  onClose: () => void;
  onCopySummary: () => void;
  onOpenFinancialSchedule: (listing: ListingItem) => void;
  onOpenTitleChain: (listing: ListingItem) => void;
  onOpenFxRemittance: (listing: ListingItem) => void;
}

export const DiscoveryComparisonModal: React.FC<DiscoveryComparisonModalProps> = ({
  compareModalOpen,
  comparisonLoading,
  comparisonError,
  comparisonData,
  copiedCompare,
  listings,
  onClose,
  onCopySummary,
  onOpenFinancialSchedule,
  onOpenTitleChain,
  onOpenFxRemittance,
}) => {
  if (!compareModalOpen) return null;

  return (
    <>
      {/* Comparison Matrix Modal (S08 / S40 / S42) */}
      {compareModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="comparison-modal-title"
          className="fixed inset-0 z-50 bg-[#1D1F1E]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-6 border-b border-[#E8E6E1] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shrink-0">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#E5F3EC] border border-[#AFD5C6] text-[#0A6346] text-[10px] font-bold uppercase tracking-wider">
                    Comparison Desk · Slice S40
                  </span>
                </div>
                <h3 id="comparison-modal-title" className="font-extrabold text-[#1D1F1E] text-xl">
                  Compare properties with proof, not brochures.
                </h3>
                <p className="text-xs text-[#5C615D]">
                  Shortlist 2–3 homes and open the Comparison Desk: a ProofBar 7-point audit, your cash outflow till possession and the exact all-in cost difference — side by side.
                </p>
              </div>
              <div className="flex items-center space-x-2 self-start sm:self-center">
                <button
                  type="button"
                  onClick={onCopySummary}
                  className="px-3 py-1.5 rounded-xl bg-[#E5F3EC] hover:bg-[#AFD5C6] text-[#0A6346] text-xs font-semibold flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55]"
                  aria-label="Copy comparison summary to clipboard"
                >
                  {copiedCompare ? <Check className="w-3.5 h-3.5 text-[#0A6346]" /> : <Copy className="w-3.5 h-3.5 text-[#0A6346]" />}
                  <span>{copiedCompare ? 'Copied' : 'Share / Copy Summary'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onClose()}
                  className="p-2 rounded-xl hover:bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  aria-label="Close comparison dialog"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              {comparisonLoading && (
                <div className="py-16 text-center space-y-3">
                  <Loader2 className="w-8 h-8 text-[#0E7A55] animate-spin mx-auto" />
                  <p className="text-xs text-[#5C615D]">Loading comparison matrix...</p>
                </div>
              )}

              {comparisonError && !comparisonLoading && (
                <div role="alert" className="p-4 rounded-2xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                  {comparisonError}
                </div>
              )}

              {comparisonData && !comparisonLoading && (
                <div className="space-y-8">
                  {/* Property Summary Cards Grid */}
                  <div
                    className="grid gap-4"
                    style={{ gridTemplateColumns: `repeat(${comparisonData.properties.length}, minmax(0, 1fr))` }}
                  >
                    {comparisonData.properties.map((p) => {
                      const isLowestPrice = comparisonData.deltas.lowest_price_listing_id === p.listing_id;
                      const isLargestArea = comparisonData.deltas.largest_area_listing_id === p.listing_id;
                      const isMostVerified = comparisonData.deltas.highest_checks_passed_listing_id === p.listing_id;
                      const isBestValue = comparisonData.deltas.best_value_benchmark_listing_id === p.listing_id;
                      const fullListing = listings.find((l) => l.id === p.listing_id) || (p as unknown as ListingItem);

                      return (
                        <div key={p.listing_id} className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-3 flex flex-col justify-between">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap gap-1">
                              {isBestValue && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] flex items-center space-x-1">
                                  <Sparkles className="w-2.5 h-2.5 text-[#0A6346]" />
                                  <span>Best Value</span>
                                </span>
                              )}
                              {isLowestPrice && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                                  Lowest Price
                                </span>
                              )}
                              {isLargestArea && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                                  Largest Area
                                </span>
                              )}
                              {isMostVerified && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0E7A55] border border-[#AFD5C6]">
                                  Most Verified
                                </span>
                              )}
                            </div>
                            <h4 className="font-bold text-sm text-[#1D1F1E] line-clamp-2">{p.title}</h4>
                            <p className="text-xs text-[#5C615D] flex items-center space-x-1">
                              <MapPin className="w-3 h-3 text-[#5C615D]" />
                              <span>{p.city}, {p.country_code}</span>
                            </p>
                          </div>

                          <div className="pt-2 border-t border-[#E8E6E1]/60 space-y-2">
                            <div className="text-base font-extrabold text-[#1D1F1E]">
                              {formatMoney(p.asking_price, p.currency)}
                            </div>
                            <div className="text-[11px] text-[#5C615D] flex items-center justify-between">
                              <span>{p.bedrooms || 0} Beds · {p.bathrooms || 0} Baths</span>
                              <span>{p.carpet_area_sqft ? `${p.carpet_area_sqft} sqft` : 'N/A'}</span>
                            </div>

                            {p.submarket_registry_median_sqft ? (
                              <div className="p-2 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-[10px] space-y-1">
                                <div className="flex items-center justify-between font-semibold text-[#1D1F1E]">
                                  <span className="text-[#5C615D]">Registry Median:</span>
                                  <span>{formatMoney(p.submarket_registry_median_sqft, p.currency)}/sqft</span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-[#5C615D]">Valuation Status:</span>
                                  <span className={`px-1.5 py-0.2 rounded font-bold ${
                                    p.valuation_status === 'below_market'
                                      ? 'bg-[#E5F3EC] text-[#0A6346]'
                                      : p.valuation_status === 'premium'
                                      ? 'bg-[#FDF2E2] text-[#8A5200]'
                                      : 'bg-[#F7F6F3] text-[#5C615D]'
                                  }`}>
                                    {p.premium_vs_registry_pct != null ? `${p.premium_vs_registry_pct >= 0 ? '+' : ''}${p.premium_vs_registry_pct}% vs median` : 'At Market'}
                                  </span>
                                </div>
                              </div>
                            ) : null}

                            {p.title_chain_headline && (
                              <div className="p-2 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-[10px] space-y-0.5">
                                <span className="font-semibold text-[#0E7A55] flex items-center space-x-1">
                                  <FileCheck className="w-3 h-3 text-[#0E7A55]" />
                                  <span>15-Yr Chain: {p.title_chain_verdict?.replace(/_/g, ' ') || 'Audited'}</span>
                                </span>
                                <p className="text-[#5C615D] line-clamp-1">{p.title_chain_headline}</p>
                              </div>
                            )}

                            {/* Quick Action Tools */}
                            <div className="grid grid-cols-3 gap-1 pt-1">
                              <button
                                type="button"
                                onClick={() => onOpenFinancialSchedule(fullListing)}
                                className="py-1 px-1 rounded-lg bg-[#FFFFFF] border border-[#E8E6E1] hover:bg-[#F7F6F3] text-[10px] font-semibold text-[#1D1F1E] flex items-center justify-center space-x-0.5 focus:ring-2 focus:ring-[#0E7A55]"
                                aria-label={`View financial milestones for ${p.title}`}
                              >
                                <Coins className="w-3 h-3 text-[#0E7A55]" />
                                <span>Milestones</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenTitleChain(fullListing)}
                                className="py-1 px-1 rounded-lg bg-[#FFFFFF] border border-[#E8E6E1] hover:bg-[#F7F6F3] text-[10px] font-semibold text-[#1D1F1E] flex items-center justify-center space-x-0.5 focus:ring-2 focus:ring-[#0E7A55]"
                                aria-label={`View 15-year title chain for ${p.title}`}
                              >
                                <FileCheck className="w-3 h-3 text-[#0E7A55]" />
                                <span>15-Yr Chain</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenFxRemittance(fullListing)}
                                className="py-1 px-1 rounded-lg bg-[#FFFFFF] border border-[#E8E6E1] hover:bg-[#F7F6F3] text-[10px] font-semibold text-[#1D1F1E] flex items-center justify-center space-x-0.5 focus:ring-2 focus:ring-[#0E7A55]"
                                aria-label={`Calculate FX wire for ${p.title}`}
                              >
                                <Scale className="w-3 h-3 text-[#0E7A55]" />
                                <span>FX Wire</span>
                              </button>
                            </div>

                            {p.notes && (
                              <div className="mt-2 p-2 rounded-lg bg-[#FFFFFF] border border-[#E8E6E1] text-[11px] text-[#4A4F4C] italic">
                                &ldquo;{p.notes}&rdquo;
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 1. Sourced Checks Comparison Matrix */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <ShieldCheck className="w-4 h-4 text-[#0E7A55]" />
                      <h4 className="font-bold text-sm text-[#1D1F1E]">The 7 Sourced Checks Matrix</h4>
                    </div>
                    <div className="border border-[#E8E6E1] rounded-2xl overflow-hidden bg-[#FFFFFF]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F7F6F3] border-b border-[#E8E6E1]">
                            <th className="p-3 font-semibold text-[#4A4F4C] w-1/4">Check Primitive</th>
                            {comparisonData.properties.map((p) => (
                              <th key={p.listing_id} className="p-3 font-semibold text-[#4A4F4C] text-center">
                                {p.title.slice(0, 20)}...
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8E6E1]">
                          {comparisonData.verification_matrix.map((row) => (
                            <tr key={row.key} className="hover:bg-[#FBFBFA]">
                              <td className="p-3 font-medium text-[#1D1F1E]">{row.label}</td>
                              {comparisonData.properties.map((p) => {
                                const check = row.checks_by_listing[p.listing_id];
                                return (
                                  <td key={p.listing_id} className="p-3 text-center">
                                    {check?.passed === true ? (
                                      <div className="inline-flex items-center space-x-1 text-[#0E7A55] font-semibold">
                                        <CheckCircle2 className="w-4 h-4" />
                                        <span>Verified</span>
                                      </div>
                                    ) : check?.passed === false ? (
                                      <div className="inline-flex items-center space-x-1 text-[#C03A2B] font-semibold">
                                        <XCircle className="w-4 h-4" />
                                        <span>Did not pass</span>
                                      </div>
                                    ) : (
                                      <div className="inline-flex items-center space-x-1 text-[#5C615D]">
                                        <Minus className="w-4 h-4" />
                                        <span>Not checked yet</span>
                                      </div>
                                    )}
                                    {check?.source && (
                                      <div className="text-[10px] text-[#5C615D] mt-0.5 truncate max-w-[150px] mx-auto">
                                        {check.source}
                                      </div>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 2. Valuation & Payment Milestones Matrix */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Scale className="w-4 h-4 text-[#0E7A55]" />
                      <h4 className="font-bold text-sm text-[#1D1F1E]">Registry Valuation & Payment Milestones</h4>
                    </div>
                    <div className="border border-[#E8E6E1] rounded-2xl overflow-hidden bg-[#FFFFFF]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F7F6F3] border-b border-[#E8E6E1]">
                            <th className="p-3 font-semibold text-[#4A4F4C] w-1/4">Valuation & Capital Metrics</th>
                            {comparisonData.properties.map((p) => (
                              <th key={p.listing_id} className="p-3 font-semibold text-[#4A4F4C] text-center">
                                {p.title.slice(0, 20)}...
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8E6E1]">
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 font-medium text-[#1D1F1E]">Registry Valuation Status</td>
                            {comparisonData.properties.map((p) => (
                              <td key={p.listing_id} className="p-3 text-center">
                                {p.valuation_status ? (
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    p.valuation_status === 'below_market'
                                      ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                                      : p.valuation_status === 'premium'
                                      ? 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                                      : 'bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]'
                                  }`}>
                                    {p.valuation_status.replace(/_/g, ' ')}
                                    {p.premium_vs_registry_pct != null && ` (${p.premium_vs_registry_pct >= 0 ? '+' : ''}${p.premium_vs_registry_pct}%)`}
                                  </span>
                                ) : (
                                  <span className="text-[#5C615D] text-[11px]">Benchmark pending</span>
                                )}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 font-medium text-[#1D1F1E]">Submarket Median / sqft</td>
                            {comparisonData.properties.map((p) => (
                              <td key={p.listing_id} className="p-3 text-center text-[#4A4F4C]">
                                {p.submarket_registry_median_sqft
                                  ? `${formatMoney(p.submarket_registry_median_sqft, p.currency)}/sqft`
                                  : '—'}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 font-medium text-[#1D1F1E]">Payment Scheme Type</td>
                            {comparisonData.properties.map((p) => (
                              <td key={p.listing_id} className="p-3 text-center font-medium text-[#1D1F1E]">
                                {p.payment_scheme_type ? p.payment_scheme_type.replace(/_/g, ' ') : 'STANDARD DOWNPAYMENT'}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 font-medium text-[#1D1F1E]">Estimated Initial Down Payment</td>
                            {comparisonData.properties.map((p) => (
                              <td key={p.listing_id} className="p-3 text-center text-[#0A6346] font-semibold">
                                {p.estimated_down_payment ? formatMoney(p.estimated_down_payment, p.currency) : '—'}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 font-medium text-[#1D1F1E]">Estimated Handover Payment</td>
                            {comparisonData.properties.map((p) => (
                              <td key={p.listing_id} className="p-3 text-center text-[#4A4F4C]">
                                {p.estimated_handover_payment ? formatMoney(p.estimated_handover_payment, p.currency) : '—'}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 font-medium text-[#1D1F1E]">15-Yr Title Chain Verdict</td>
                            {comparisonData.properties.map((p) => (
                              <td key={p.listing_id} className="p-3 text-center">
                                <span className="text-[11px] font-semibold text-[#0E7A55]">
                                  {p.title_chain_verdict ? p.title_chain_verdict.replace(/_/g, ' ') : 'AUDITED'}
                                </span>
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 3. All-in Cost Comparison */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Calculator className="w-4 h-4 text-[#0E7A55]" />
                      <h4 className="font-bold text-sm text-[#1D1F1E]">True All-In Acquisition Cost (Estimate)</h4>
                    </div>
                    <div className="border border-[#E8E6E1] rounded-2xl overflow-hidden bg-[#FFFFFF]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F7F6F3] border-b border-[#E8E6E1]">
                            <th className="p-3 font-semibold text-[#4A4F4C] w-1/4">Cost Component</th>
                            {comparisonData.all_in_costs.map((c, idx) => (
                              <th key={c.listing_id} className="p-3 font-semibold text-[#4A4F4C] text-right">
                                Property {idx + 1}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8E6E1]">
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 text-[#4A4F4C]">Asking Price</td>
                            {comparisonData.all_in_costs.map((c) => (
                              <td key={c.listing_id} className="p-3 text-right font-medium text-[#1D1F1E]">
                                {formatMoney(c.property_price, c.currency)}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 text-[#4A4F4C]">Stamp Duty</td>
                            {comparisonData.all_in_costs.map((c) => (
                              <td key={c.listing_id} className="p-3 text-right text-[#4A4F4C]">
                                {formatMoney(c.stamp_duty, c.currency)}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 text-[#4A4F4C]">Registration Fee</td>
                            {comparisonData.all_in_costs.map((c) => (
                              <td key={c.listing_id} className="p-3 text-right text-[#4A4F4C]">
                                {formatMoney(c.registration_fee, c.currency)}
                              </td>
                            ))}
                          </tr>
                          {comparisonData.all_in_costs.some((c) => c.gst > 0) && (
                            <tr className="hover:bg-[#FBFBFA]">
                              <td className="p-3 text-[#4A4F4C]">GST (Under-Construction)</td>
                              {comparisonData.all_in_costs.map((c) => (
                                <td key={c.listing_id} className="p-3 text-right text-[#4A4F4C]">
                                  {formatMoney(c.gst, c.currency)}
                                </td>
                              ))}
                            </tr>
                          )}
                          <tr className="bg-[#E5F3EC]/40 font-bold border-t-2 border-[#E8E6E1]">
                            <td className="p-3 text-[#0A6346]">Estimated Total Cost</td>
                            {comparisonData.all_in_costs.map((c) => (
                              <td key={c.listing_id} className="p-3 text-right text-[#0A6346] text-sm font-extrabold">
                                {formatMoney(c.total_cost, c.currency)}
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <p className="text-[11px] text-[#5C615D] italic">
                      Estimate — verify before paying. Sourced from jurisdiction statutory schedules (sub-registrar and budget schedules).
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-[#E8E6E1] flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => onClose()}
                className="px-5 py-2 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] text-[#1D1F1E] text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]"
              >
                Close Comparison
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
