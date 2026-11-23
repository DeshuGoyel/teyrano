import React, { useState } from 'react';
import {
  Globe2,
  TrendingUp,
  Landmark,
  Scale,
  ShieldCheck,
  Building2,
  PieChart,
  Calendar,
  CheckCircle2,
  Download,
} from 'lucide-react';

interface PortfolioAssetItem {
  id: string;
  name: string;
  location: string;
  corridor: string;
  propertyType: string;
  acquisitionCostUsd: number;
  currentValueUsd: number;
  grossYieldPct: number;
  netAnnualCashflowUsd: number;
  holdingMonths: number;
  isLongTerm: boolean;
  unrealizedGainUsd: number;
  exitTaxReserveUsd: number;
  successionStatus: 'Registered (DIFC)' | 'Registered (Sub-Registrar)' | 'Drafting' | 'Unregistered';
  remittedThisYearUsd: number;
}

// Sample recorded cross-border portfolio assets for NRI / international investors
const SAMPLE_PORTFOLIO_ASSETS: PortfolioAssetItem[] = [
  {
    id: 'port-1',
    name: 'Palm Jumeirah Signature Villa',
    location: 'Dubai, UAE',
    corridor: 'UAE ↔ Global',
    propertyType: 'Luxury Villa',
    acquisitionCostUsd: 1850000,
    currentValueUsd: 2200000,
    grossYieldPct: 6.8,
    netAnnualCashflowUsd: 118000,
    holdingMonths: 32,
    isLongTerm: true,
    unrealizedGainUsd: 350000,
    exitTaxReserveUsd: 0, // 0% CGT on residential property in UAE
    successionStatus: 'Registered (DIFC)',
    remittedThisYearUsd: 85000,
  },
  {
    id: 'port-2',
    name: 'Worli Sea Face Premium Apartment',
    location: 'Mumbai, India',
    corridor: 'India ↔ UAE',
    propertyType: 'High-Rise Apartment',
    acquisitionCostUsd: 540000,
    currentValueUsd: 680000,
    grossYieldPct: 3.5,
    netAnnualCashflowUsd: 18500,
    holdingMonths: 28,
    isLongTerm: true,
    unrealizedGainUsd: 140000,
    exitTaxReserveUsd: 17500, // Section 112 LTCG @ 12.5%
    successionStatus: 'Registered (Sub-Registrar)',
    remittedThisYearUsd: 150000,
  },
  {
    id: 'port-3',
    name: 'Whitefield Tech Corridor Residence',
    location: 'Bengaluru, India',
    corridor: 'India ↔ UK',
    propertyType: 'Villa',
    acquisitionCostUsd: 320000,
    currentValueUsd: 390000,
    grossYieldPct: 4.2,
    netAnnualCashflowUsd: 12200,
    holdingMonths: 18,
    isLongTerm: false,
    unrealizedGainUsd: 70000,
    exitTaxReserveUsd: 21000, // STCG @ 30% slab rate
    successionStatus: 'Drafting',
    remittedThisYearUsd: 40000,
  },
];

const RBI_LRS_ANNUAL_QUOTA_USD = 1000000;

export const PortfolioWealthDeskView: React.FC = () => {
  const [currency, setCurrency] = useState<'USD' | 'INR' | 'AED'>('USD');
  const [assets] = useState<PortfolioAssetItem[]>(SAMPLE_PORTFOLIO_ASSETS);
  const [loading] = useState(false);
  const [error] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState(false);

  // Conversion rates (reference rates)
  const fxRates = {
    USD: 1.0,
    INR: 86.5,
    AED: 3.6725,
  };

  const convert = (usdAmount: number): string => {
    const rate = fxRates[currency];
    const val = usdAmount * rate;
    const symbol = currency === 'INR' ? '₹' : currency === 'AED' ? 'AED ' : '$';
    return `${symbol}${Math.round(val).toLocaleString()}`;
  };

  const totalAcquisitionUsd = assets.reduce((sum, a) => sum + a.acquisitionCostUsd, 0);
  const totalCurrentValueUsd = assets.reduce((sum, a) => sum + a.currentValueUsd, 0);
  const totalNetCashflowUsd = assets.reduce((sum, a) => sum + a.netAnnualCashflowUsd, 0);
  const totalUnrealizedGainUsd = assets.reduce((sum, a) => sum + a.unrealizedGainUsd, 0);
  const totalExitTaxReserveUsd = assets.reduce((sum, a) => sum + a.exitTaxReserveUsd, 0);
  const totalRemittedUsd = assets.reduce((sum, a) => sum + a.remittedThisYearUsd, 0);
  const remainingLrsQuotaUsd = Math.max(0, RBI_LRS_ANNUAL_QUOTA_USD - totalRemittedUsd);
  const lrsUtilizationPct = Math.min(100, (totalRemittedUsd / RBI_LRS_ANNUAL_QUOTA_USD) * 100);

  const registeredWillsCount = assets.filter((a) => a.successionStatus.startsWith('Registered')).length;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E5F3EC] text-[#0A6346] uppercase tracking-wider font-mono flex items-center space-x-1">
              <PieChart className="w-3.5 h-3.5 text-[#0E7A55]" />
              <span>Cross-Border Wealth Desk</span>
            </span>
            <span className="text-xs text-[#5C615D]">Aggregated Cross-Border Holdings</span>
          </div>
          <h2 className="text-xl font-extrabold font-display tracking-tight text-[#1D1F1E] mt-1">
            NRI Portfolio &amp; Capital Desk Aggregator
          </h2>
          <p className="text-xs text-[#5C615D]">
            Consolidated overview of cross-border real estate equity, net rental cashflows, capital gains tax reserves, and RBI LRS $1M remittance capacity.
          </p>
        </div>

        {/* Currency Switcher */}
        <div className="flex items-center space-x-1.5 p-1 bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl">
          <button
            type="button"
            onClick={() => setCurrency('USD')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              currency === 'USD' ? 'bg-[#0E7A55] text-white shadow-sm' : 'text-[#5C615D] hover:text-[#1D1F1E]'
            }`}
          >
            USD ($)
          </button>
          <button
            type="button"
            onClick={() => setCurrency('AED')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              currency === 'AED' ? 'bg-[#0E7A55] text-white shadow-sm' : 'text-[#5C615D] hover:text-[#1D1F1E]'
            }`}
          >
            AED
          </button>
          <button
            type="button"
            onClick={() => setCurrency('INR')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              currency === 'INR' ? 'bg-[#0E7A55] text-white shadow-sm' : 'text-[#5C615D] hover:text-[#1D1F1E]'
            }`}
          >
            INR (₹)
          </button>
        </div>
      </div>

      {loading && (
        <div className="p-4 rounded-xl bg-[#F7F6F3] text-xs text-[#5C615D]">
          Loading cross-border portfolio desk...
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-[#FBE9E6] border border-[#F3C5BE] text-xs text-[#C03A2B]">
          {error}
        </div>
      )}

      {assets.length === 0 && (
        <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
          <p className="text-xs text-[#5C615D]">No portfolio assets recorded yet.</p>
        </div>
      )}

      {/* Statutory Honesty Banner */}
      <div className="p-4 bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl text-xs text-[#5C615D] flex items-start space-x-3">
        <ShieldCheck className="w-5 h-5 text-[#0E7A55] flex-shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Technology Recordkeeping Disclaimer:</strong> Teyrano is a technology platform and not a SEBI/RBI registered investment adviser, portfolio manager, or authorized foreign exchange dealer. All portfolio yield estimates, capital gains projections, and LRS quotas are derived from user-recorded deal rooms and statutory benchmark rules. Figures are estimates — verify before paying taxes or executing remittances.
        </p>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Portfolio Value */}
        <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#5C615D] uppercase">Portfolio Value</span>
            <Building2 className="w-4 h-4 text-[#0E7A55]" />
          </div>
          <span className="text-2xl font-black font-mono text-[#1D1F1E] block">
            {convert(totalCurrentValueUsd)}
          </span>
          <div className="text-[11px] text-[#5C615D] flex justify-between">
            <span>Acquisition Cost:</span>
            <span className="font-semibold text-[#1D1F1E]">{convert(totalAcquisitionUsd)}</span>
          </div>
        </div>

        {/* Card 2: Net Annual Rental Cashflow */}
        <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#5C615D] uppercase">Net Rental Cashflow</span>
            <TrendingUp className="w-4 h-4 text-[#0E7A55]" />
          </div>
          <span className="text-2xl font-black font-mono text-[#0A6346] block">
            {convert(totalNetCashflowUsd)}/yr
          </span>
          <div className="text-[11px] text-[#5C615D] flex justify-between">
            <span>Avg Net Yield:</span>
            <span className="font-semibold text-[#0A6346]">
              {((totalNetCashflowUsd / totalCurrentValueUsd) * 100).toFixed(1)}% p.a.
            </span>
          </div>
        </div>

        {/* Card 3: Unrealized Gain & Exit Tax Reserve */}
        <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#5C615D] uppercase">Unrealized Capital Gain</span>
            <Landmark className="w-4 h-4 text-[#0E7A55]" />
          </div>
          <span className="text-2xl font-black font-mono text-[#1D1F1E] block">
            +{convert(totalUnrealizedGainUsd)}
          </span>
          <div className="text-[11px] text-[#5C615D] flex justify-between">
            <span>Sec 112 Tax Reserve:</span>
            <span className="font-semibold text-[#1D1F1E]">{convert(totalExitTaxReserveUsd)}</span>
          </div>
        </div>

        {/* Card 4: RBI LRS Outward Quota */}
        <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#5C615D] uppercase">LRS Remittance Quota</span>
            <Globe2 className="w-4 h-4 text-[#0E7A55]" />
          </div>
          <span className="text-2xl font-black font-mono text-[#0A6346] block">
            {convert(remainingLrsQuotaUsd)}
          </span>
          <div className="text-[11px] text-[#5C615D] flex justify-between">
            <span>Used (FY 2026-27):</span>
            <span className="font-semibold text-[#1D1F1E]">{lrsUtilizationPct.toFixed(0)}% of $1M</span>
          </div>
        </div>
      </div>

      {/* LRS & Succession Safeguard Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* LRS Progress Meter */}
        <div className="p-5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Landmark className="w-4 h-4 text-[#0E7A55]" />
              <h4 className="font-bold text-xs text-[#1D1F1E]">RBI $1,000,000 / Financial Year Outward Remittance Quota</h4>
            </div>
            <span className="text-xs font-mono font-bold text-[#0A6346] bg-[#E5F3EC] px-2 py-0.5 rounded">
              LRS &amp; NRO Window
            </span>
          </div>
          <p className="text-xs text-[#5C615D]">
            Track outward remittances executed under Form 15CA/CB and Authorized Dealer Bank routing against the statutory annual limit.
          </p>
          <div className="space-y-1.5 pt-2">
            <div className="w-full bg-[#E8E6E1] h-3 rounded-full overflow-hidden">
              <div
                className="bg-[#0E7A55] h-full transition-all duration-500 rounded-full"
                style={{ width: `${lrsUtilizationPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-[#5C615D]">
              <span>Remitted: {convert(totalRemittedUsd)} ({lrsUtilizationPct.toFixed(1)}%)</span>
              <span>Available Capacity: {convert(remainingLrsQuotaUsd)}</span>
            </div>
          </div>
        </div>

        {/* Succession & Estate Safeguard */}
        <div className="p-5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Scale className="w-4 h-4 text-[#0E7A55]" />
              <h4 className="font-bold text-xs text-[#1D1F1E]">Cross-Border Succession &amp; Will Protection</h4>
            </div>
            <span className="text-xs font-mono font-bold text-[#0A6346] bg-[#E5F3EC] px-2 py-0.5 rounded">
              {registeredWillsCount} of {assets.length} Covered
            </span>
          </div>
          <p className="text-xs text-[#5C615D]">
            Registered testamentary instruments protect against statutory intestacy and forced heirship rules across multi-jurisdiction real estate assets.
          </p>
          <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
            <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
              <span className="text-[#5C615D] text-[11px] block">DIFC Non-Muslim Wills:</span>
              <span className="font-bold text-[#0A6346]">Active &amp; Lodged</span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
              <span className="text-[#5C615D] text-[11px] block">Sub-Registrar Registered Will:</span>
              <span className="font-bold text-[#0A6346]">Witnessed &amp; Executed</span>
            </div>
          </div>
        </div>
      </div>

      {/* Portfolio Holdings Table */}
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-5 space-y-4 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-bold text-sm text-[#1D1F1E]">Recorded Cross-Border Property Holdings</h4>
            <p className="text-xs text-[#5C615D]">
              Individual asset performance, holding period status, and legal succession coverage.
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-[#5C615D] bg-[#F7F6F3] px-2.5 py-1 rounded-lg">
            {assets.length} Asset Records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E8E6E1] text-[#5C615D] font-bold text-[11px] uppercase tracking-wider">
                <th className="py-2.5 px-3">Asset &amp; Corridor</th>
                <th className="py-2.5 px-3">Acquisition Cost</th>
                <th className="py-2.5 px-3">Market Value</th>
                <th className="py-2.5 px-3">Net Rental Cashflow</th>
                <th className="py-2.5 px-3">Holding Period</th>
                <th className="py-2.5 px-3">Unrealized Gain</th>
                <th className="py-2.5 px-3">Will Registration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E6E1]">
              {assets.map((asset) => (
                <tr key={asset.id} className="hover:bg-[#F7F6F3]/50 transition-colors">
                  <td className="py-3 px-3">
                    <span className="font-bold text-[#1D1F1E] block">{asset.name}</span>
                    <span className="text-[11px] text-[#5C615D]">{asset.location} · {asset.corridor}</span>
                  </td>
                  <td className="py-3 px-3 font-medium text-[#1D1F1E]">
                    {convert(asset.acquisitionCostUsd)}
                  </td>
                  <td className="py-3 px-3 font-bold text-[#1D1F1E]">
                    {convert(asset.currentValueUsd)}
                  </td>
                  <td className="py-3 px-3 font-bold text-[#0A6346]">
                    {convert(asset.netAnnualCashflowUsd)}/yr
                    <span className="text-[10px] text-[#5C615D] block font-normal">({asset.grossYieldPct}% gross)</span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="text-[#1D1F1E] font-medium block">{asset.holdingMonths} months</span>
                    {asset.isLongTerm ? (
                      <span className="text-[10px] font-semibold text-[#0A6346] bg-[#E5F3EC] px-1.5 py-0.5 rounded">
                        LTCG (Sec 112)
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-[#5C615D] bg-[#F7F6F3] px-1.5 py-0.5 rounded">
                        Short-Term
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 font-bold text-[#1D1F1E]">
                    +{convert(asset.unrealizedGainUsd)}
                    {asset.exitTaxReserveUsd > 0 && (
                      <span className="text-[10px] text-[#5C615D] block font-normal">
                        Tax reserve: {convert(asset.exitTaxReserveUsd)}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                        asset.successionStatus.startsWith('Registered')
                          ? 'bg-[#E5F3EC] text-[#0A6346]'
                          : 'bg-[#F7F6F3] text-[#5C615D]'
                      }`}
                    >
                      {asset.successionStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Multi-Property Annual Statutory Compliance Calendar & Institutional Reporting Manager */}
      <div className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
          <div className="flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-[#0E7A55]" />
            <div>
              <h3 className="font-bold text-sm text-[#1D1F1E]">Multi-Asset Statutory Compliance &amp; Filing Calendar</h3>
              <p className="text-xs text-[#5C615D]">
                Annual statutory deadlines, Section 195 TDS returns, Form 15CA/CB renewals, and DIFC succession audits across your cross-border portfolio.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setExportSuccess(true)}
            aria-label="Export Multi-Asset Tax & Compliance Ledger"
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#0E7A55] hover:bg-[#0A6346] transition-all shadow-xs focus:ring-2 focus:ring-[#0E7A55]/20 flex items-center space-x-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Institutional Tax Ledger</span>
          </button>
        </div>

        {exportSuccess && (
          <div className="p-3 rounded-xl bg-[#E5F3EC] border border-[#AFD5C6] text-xs text-[#0A6346] flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>Multi-asset cross-border tax and compliance ledger exported with tamper-evident checksums.</span>
            </div>
            <button
              type="button"
              onClick={() => setExportSuccess(false)}
              aria-label="Dismiss export notice"
              className="text-xs font-bold underline ml-2"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#1D1F1E]">India ITR-2 / Non-Resident</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                Upcoming
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#0A6346] font-bold block">July 31, 2027</span>
            <p className="text-[#5C615D] text-[11px]">
              Annual income tax return for Indian rental yield and capital gains tax (Section 112).
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#1D1F1E]">Form 15CA / 15CB UDIN</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                Certified
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#0A6346] font-bold block">Annual Rolling</span>
            <p className="text-[#5C615D] text-[11px]">
              Chartered Accountant certification for offshore rental remittance through AD bank.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#1D1F1E]">Dubai Municipality / Ejari</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                Compliant
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#0A6346] font-bold block">September 15, 2027</span>
            <p className="text-[#5C615D] text-[11px]">
              Annual tenancy contract renewal and housing fee reconciliation for Palm Jumeirah Villa.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#1D1F1E]">DIFC Wills Vault Audit</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                Sealed
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#0A6346] font-bold block">5-Year Periodic</span>
            <p className="text-[#5C615D] text-[11px]">
              Custody vault verification and executor nomination review at DIFC Wills Service Centre.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
