import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Building2,
  Globe2,
  Info,
  RefreshCw,
  TrendingUp,
  Calculator,
  Coins,
  PieChart,
} from 'lucide-react';
import { api } from '../../services/apiClient';
import { FxRates } from '../../types/api';
import { errorMessage } from '../../lib/errors';
import { FinancialScheduleView } from './FinancialScheduleView';
import { FxRemittanceDeskView } from './FxRemittanceDeskView';
import { PortfolioWealthDeskView } from './PortfolioWealthDeskView';

interface ListingPropertyBrief {
  id: string;
  title: string;
  city?: string | null;
  state_province?: string | null;
  country_code?: string | null;
  property_type: string;
  bedrooms?: number | null;
  is_verified: boolean;
  verification_level: string;
  trust_score: number;
}

interface ListingItem {
  id: string;
  property_id: string;
  asking_price: number;
  currency: string;
  listing_health_score: number;
  status: string;
  property?: ListingPropertyBrief | null;
}

interface ListingPage {
  results: ListingItem[];
  total: number;
  page: number;
  page_size: number;
  has_more: boolean;
}

const COUNTRY_NAME: Record<string, string> = {
  IN: 'India',
  AE: 'United Arab Emirates',
  GB: 'United Kingdom',
  US: 'United States',
  SG: 'Singapore',
  SA: 'Saudi Arabia',
  QA: 'Qatar',
  OM: 'Oman',
  CH: 'Switzerland',
  AU: 'Australia',
  CA: 'Canada',
  DE: 'Germany',
  FR: 'France',
  NL: 'Netherlands',
  UNKNOWN: 'Country not recorded',
};

const FX_SOURCE: Record<string, { label: string; tone: string; detail: string }> = {
  live: {
    label: 'Live provider feed',
    tone: 'text-[#0A6346] bg-[#E5F3EC] border-[#AFD5C6]',
    detail: 'Fetched from the public rate provider and cached for a few minutes server-side.',
  },
  live_stale: {
    label: 'Cached — provider unreachable',
    tone: 'text-[#8A5200] bg-[#FDF2E2] border-[#EBD3A8]',
    detail: 'The provider could not be reached on this request, so the last successful fetch is being reused.',
  },
  static: {
    label: 'Static reference table',
    tone: 'text-[#4A4F4C] bg-[#F7F6F3] border-[#E8E6E1]',
    detail: 'The provider has never been reached. These are built-in reference rates, not a market quote.',
  },
};

function money(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
}

// USD value of an amount, using the reference table only. Returns null when the
// currency has no known rate, so the UI can say "not converted" instead of
// silently treating the local amount as dollars.
function usdEquivalent(
  amount: number,
  currency: string,
  rates: Record<string, number> | null
): number | null {
  if (!rates) return null;
  const rate = rates[(currency || '').trim().toUpperCase()];
  if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) return null;
  return amount * rate;
}

interface MarketRow {
  code: string;
  name: string;
  count: number;
  currencies: string[];
  lowestUsd: number | null;
  highestUsd: number | null;
  totalUsd: number;
  untracked: number;
}

export const GlobalInvestmentView: React.FC = () => {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [catalogueTotal, setCatalogueTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [fx, setFx] = useState<FxRates | null>(null);
  const [fxError, setFxError] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const [amount, setAmount] = useState('1000000');
  const [currency, setCurrency] = useState('INR');
  const [activeSection, setActiveSection] = useState<'portfolio' | 'financial_schedule' | 'fx_remittance' | 'nri_portfolio_desk'>('portfolio');

  const rates = fx?.usd_per_unit ?? null;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setFxError(null);

    (async () => {
      const [listingsRes, fxRes] = await Promise.allSettled([
        api.getListings({ page_size: 100, sort_by: 'newest' }),
        api.getFxRates(),
      ]);
      if (cancelled) return;

      if (listingsRes.status === 'fulfilled') {
        const page = listingsRes.value as ListingPage;
        setListings(page?.results ?? []);
        setCatalogueTotal(page?.total ?? page?.results?.length ?? 0);
      } else {
        setListings([]);
        setCatalogueTotal(0);
        setError(
          errorMessage(listingsRes.reason, 'Could not load the public catalogue from the server.')
        );
      }

      if (fxRes.status === 'fulfilled') {
        setFx(fxRes.value);
      } else {
        setFx(null);
        setFxError(
          errorMessage(fxRes.reason, 'Could not load the reference FX rates.')
        );
      }

      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const currencies = useMemo(() => {
    const set = new Set<string>();
    listings.forEach((l) => {
      const code = (l.currency || '').trim().toUpperCase();
      if (code) set.add(code);
    });
    return Array.from(set).sort();
  }, [listings]);

  const markets = useMemo(() => {
    const acc = new Map<
      string,
      { code: string; count: number; currencies: Set<string>; values: number[]; untracked: number }
    >();

    for (const listing of listings) {
      const rawCode = (listing.property?.country_code || '').trim().toUpperCase();
      const code = rawCode || 'UNKNOWN';
      const listingCurrency = (listing.currency || '').trim().toUpperCase();

      const entry =
        acc.get(code) ?? { code, count: 0, currencies: new Set<string>(), values: [], untracked: 0 };
      entry.count += 1;
      if (listingCurrency) entry.currencies.add(listingCurrency);

      const usd = usdEquivalent(listing.asking_price, listingCurrency, rates);
      if (usd == null) entry.untracked += 1;
      else entry.values.push(usd);

      acc.set(code, entry);
    }

    const rows: MarketRow[] = Array.from(acc.values()).map((entry) => ({
      code: entry.code,
      name: COUNTRY_NAME[entry.code] || entry.code,
      count: entry.count,
      currencies: Array.from(entry.currencies).sort(),
      lowestUsd: entry.values.length ? Math.min(...entry.values) : null,
      highestUsd: entry.values.length ? Math.max(...entry.values) : null,
      totalUsd: entry.values.reduce((sum, value) => sum + value, 0),
      untracked: entry.untracked,
    }));

    const grandTotalUsd = rows.reduce((sum, row) => sum + row.totalUsd, 0);
    return {
      rows: rows.sort((a, b) => b.totalUsd - a.totalUsd || a.name.localeCompare(b.name)),
      grandTotalUsd,
    };
  }, [listings, rates]);

  const fxRows = useMemo(() => {
    const inCatalogue = new Set(currencies);
    return Object.entries(fx?.usd_per_unit ?? {})
      .map(([code, rate]) => ({
        code,
        rate,
        inverse: rate > 0 ? 1 / rate : null,
        inCatalogue: inCatalogue.has(code),
      }))
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [fx, currencies]);

  const calcRate = rates?.[currency] ?? null;
  const parsedAmount = Number.parseFloat(amount);
  const convertedUsd =
    Number.isFinite(parsedAmount) && calcRate ? parsedAmount * calcRate : null;

  const sourceMeta = fx ? FX_SOURCE[fx.source] ?? FX_SOURCE.static : null;
  const truncationNote =
    catalogueTotal > listings.length
      ? `Values below cover the ${listings.length} listings returned by one catalogue page (server total: ${catalogueTotal}).`
      : `Values below cover all ${listings.length} active listing${listings.length === 1 ? '' : 's'} in the public catalogue.`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0E7A55]/20 text-[#0A6346] border border-[#0E7A55]/40 uppercase tracking-wider font-mono flex items-center space-x-1">
              <Globe2 className="w-3.5 h-3.5 text-[#0E7A55]" />
              <span>Cross-Border Capital Desk</span>
            </span>
            <span className="text-xs text-[#5C615D]">Reference data &amp; live catalogue exposure</span>
          </div>
          <h2 className="text-2xl font-extrabold font-display tracking-tight text-[#1D1F1E] mt-1">
            Cross-Border Exposure &amp; FX Reference
          </h2>
          <p className="text-xs text-[#5C615D]">
            What the platform can show today: where active inventory sits, which currency each
            price is quoted in, and the reference rates used to compare across markets.
          </p>
        </div>

        <button
          onClick={() => setReloadKey((key) => key + 1)}
          className="self-start md:self-auto py-2.5 px-4 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#E8E6E1] text-[#4A4F4C] font-semibold text-xs flex items-center space-x-2"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Section Switcher Tabs */}
      <div className="flex border-b border-[#E8E6E1] space-x-6">
        <button
          type="button"
          onClick={() => setActiveSection('portfolio')}
          className={`pb-3 text-sm font-extrabold flex items-center space-x-2 transition-colors relative ${
            activeSection === 'portfolio'
              ? 'text-[#0E7A55]'
              : 'text-[#5C615D] hover:text-[#1D1F1E]'
          }`}
        >
          <Globe2 className="w-4 h-4" />
          <span>Cross-Border Exposure &amp; FX Reference</span>
          {activeSection === 'portfolio' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0E7A55] rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('financial_schedule')}
          className={`pb-3 text-sm font-extrabold flex items-center space-x-2 transition-colors relative ${
            activeSection === 'financial_schedule'
              ? 'text-[#0E7A55]'
              : 'text-[#5C615D] hover:text-[#1D1F1E]'
          }`}
        >
          <Calculator className="w-4 h-4" />
          <span>Payment Plans &amp; Benchmarks</span>
          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#E5F3EC] text-[#0A6346] uppercase">
            Square Yards
          </span>
          {activeSection === 'financial_schedule' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0E7A55] rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('fx_remittance')}
          className={`pb-3 text-sm font-extrabold flex items-center space-x-2 transition-colors relative ${
            activeSection === 'fx_remittance'
              ? 'text-[#0E7A55]'
              : 'text-[#5C615D] hover:text-[#1D1F1E]'
          }`}
        >
          <Coins className="w-4 h-4" />
          <span>Cross-Border FX &amp; Remittance</span>
          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#E5F3EC] text-[#0A6346] uppercase">
            A Place in the Sun
          </span>
          {activeSection === 'fx_remittance' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0E7A55] rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('nri_portfolio_desk')}
          className={`pb-3 text-sm font-extrabold flex items-center space-x-2 transition-colors relative ${
            activeSection === 'nri_portfolio_desk'
              ? 'text-[#0E7A55]'
              : 'text-[#5C615D] hover:text-[#1D1F1E]'
          }`}
        >
          <PieChart className="w-4 h-4" />
          <span>NRI Portfolio &amp; Wealth Summary</span>
          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#E5F3EC] text-[#0A6346] uppercase">
            Aggregator
          </span>
          {activeSection === 'nri_portfolio_desk' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0E7A55] rounded-full" />
          )}
        </button>
      </div>

      {activeSection === 'financial_schedule' ? (
        <FinancialScheduleView />
      ) : activeSection === 'fx_remittance' ? (
        <FxRemittanceDeskView />
      ) : activeSection === 'nri_portfolio_desk' ? (
        <PortfolioWealthDeskView />
      ) : (
        <>
          {/* Real counters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1]">
          <span className="text-[10px] uppercase font-bold text-[#5C615D] font-mono block">
            Markets with active inventory
          </span>
          <span className="text-2xl font-black font-mono text-[#1D1F1E] mt-1 block">
            {loading ? '—' : markets.rows.length}
          </span>
          <span className="text-[11px] text-[#5C615D]">
            Country codes present in the catalogue, not a launch roadmap.
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1]">
          <span className="text-[10px] uppercase font-bold text-[#5C615D] font-mono block">
            Active listings
          </span>
          <span className="text-2xl font-black font-mono text-[#1D1F1E] mt-1 block">
            {loading ? '—' : catalogueTotal}
          </span>
          <span className="text-[11px] text-[#5C615D]">
            {loading ? 'Reading the public catalogue…' : `${listings.length} read in this view.`}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1]">
          <span className="text-[10px] uppercase font-bold text-[#5C615D] font-mono block">
            Currencies quoted
          </span>
          <span className="text-2xl font-black font-mono text-[#1D1F1E] mt-1 block">
            {loading ? '—' : currencies.length}
          </span>
          <span className="text-[11px] text-[#5C615D] line-clamp-1">
            {currencies.length ? currencies.join(' · ') : 'No priced listings yet.'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Market exposure */}
        <div className="lg:col-span-2 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] overflow-hidden">
          <div className="p-5 border-b border-[#E8E6E1] flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-[#1D1F1E] flex items-center space-x-2">
                <Building2 className="w-4 h-4 text-[#0E7A55]" />
                <span>Catalogue exposure by market</span>
              </h3>
              <p className="text-[11px] text-[#5C615D] mt-0.5">{truncationNote}</p>
            </div>
            <span className="text-[11px] font-mono text-[#5C615D]">
              {markets.grandTotalUsd > 0 ? `${money(markets.grandTotalUsd)} asked` : '—'}
            </span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-[#5C615D]">Loading catalogue…</div>
          ) : error ? (
            <div className="p-6 text-xs text-[#C03A2B] flex items-start space-x-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          ) : markets.rows.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#5C615D] space-y-1">
              <p className="text-[#4A4F4C] font-medium">No active listings are published yet.</p>
              <p>
                Exposure figures are computed from real listings only — nothing is shown rather than
                placeholder inventory. Publish a listing from the Property Catalogue to populate this
                view.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F7F6F3] text-[#5C615D] font-mono text-[10px] uppercase">
                  <tr>
                    <th className="text-left px-5 py-2.5">Market</th>
                    <th className="text-right px-3 py-2.5">Listings</th>
                    <th className="text-left px-3 py-2.5">Currency</th>
                    <th className="text-right px-3 py-2.5">Lowest (USD eq.)</th>
                    <th className="text-right px-3 py-2.5">Highest (USD eq.)</th>
                    <th className="text-right px-5 py-2.5">Share of value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E6E1]/80">
                  {markets.rows.map((row) => {
                    const share =
                      markets.grandTotalUsd > 0 ? (row.totalUsd / markets.grandTotalUsd) * 100 : 0;
                    return (
                      <tr key={row.code} className="hover:bg-[#FFFFFF]">
                        <td className="px-5 py-3">
                          <div className="font-semibold text-[#1D1F1E]">{row.name}</div>
                          <div className="text-[10px] text-[#5C615D] font-mono">{row.code}</div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-[#4A4F4C]">{row.count}</td>
                        <td className="px-3 py-3 font-mono text-[#4A4F4C]">
                          {row.currencies.length ? row.currencies.join(', ') : '—'}
                          {row.untracked > 0 && (
                            <span className="block text-[10px] text-[#9A5B00]">
                              {row.untracked} unpriced by the reference table
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-[#4A4F4C]">
                          {row.lowestUsd == null ? '—' : money(row.lowestUsd)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-[#4A4F4C]">
                          {row.highestUsd == null ? '—' : money(row.highestUsd)}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end space-x-2">
                            <div className="w-16 h-1.5 rounded-full bg-[#F7F6F3] overflow-hidden">
                              <div
                                className="h-full bg-[#0E7A55]"
                                style={{ width: `${Math.min(100, share)}%` }}
                              />
                            </div>
                            <span className="font-mono text-[#4A4F4C] w-10 text-right">
                              {share.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="px-5 py-3 bg-[#F7F6F3] border-t border-[#E8E6E1] text-[11px] text-[#5C615D] flex items-start space-x-2">
            <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
            <span>
              USD equivalents are the listing's own asking price multiplied by the reference rate for
              its currency. An asking price is not a valuation, and an unconvertible currency is
              reported as unpriced rather than guessed.
            </span>
          </div>
        </div>

        {/* FX reference */}
        <div className="rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] overflow-hidden flex flex-col">
          <div className="p-5 border-b border-[#E8E6E1]">
            <h3 className="font-bold text-sm text-[#1D1F1E] flex items-center space-x-2">
              <ArrowLeftRight className="w-4 h-4 text-[#0E7A55]" />
              <span>Reference FX rates</span>
            </h3>
            <p className="text-[11px] text-[#5C615D] mt-0.5">
              USD value of one unit of each tracked currency.
            </p>

            {sourceMeta && fx && (
              <div className="mt-3 space-y-1.5">
                <span
                  className={`inline-block px-2 py-0.5 rounded-lg border text-[10px] font-bold uppercase tracking-wider font-mono ${sourceMeta.tone}`}
                >
                  {sourceMeta.label}
                </span>
                <p className="text-[11px] text-[#5C615D]">{sourceMeta.detail}</p>
                <p className="text-[10px] text-[#5C615D] font-mono">
                  as of: {fx.as_of ? new Date(fx.as_of).toLocaleString() : 'not reported'}
                </p>
              </div>
            )}

            {fxError && (
              <p className="mt-3 text-[11px] text-[#C03A2B] flex items-start space-x-1.5">
                <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                <span>{fxError}</span>
              </p>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {fxRows.length === 0 ? (
              <div className="p-6 text-xs text-[#5C615D]">
                {loading ? 'Loading rates…' : 'No rates returned by the server.'}
              </div>
            ) : (
              <table className="w-full text-xs">
                <thead className="bg-[#F7F6F3] text-[#5C615D] font-mono text-[10px] uppercase sticky top-0">
                  <tr>
                    <th className="text-left px-4 py-2">Code</th>
                    <th className="text-right px-2 py-2">USD / 1</th>
                    <th className="text-right px-4 py-2">Units / USD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E6E1]/80">
                  {fxRows.map((row) => (
                    <tr
                      key={row.code}
                      className={row.inCatalogue ? 'bg-[#0E7A55]/5' : undefined}
                    >
                      <td className="px-4 py-2 font-mono text-[#4A4F4C]">
                        {row.code}
                        {row.inCatalogue && (
                          <span className="ml-1.5 text-[9px] text-[#0E7A55] uppercase">
                            in catalogue
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2 text-right font-mono text-[#4A4F4C]">
                        {row.rate.toFixed(4)}
                      </td>
                      <td className="px-4 py-2 text-right font-mono text-[#5C615D]">
                        {row.inverse == null ? '—' : row.inverse.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {fx?.note && (
            <div className="px-4 py-3 bg-[#F7F6F3] border-t border-[#E8E6E1] text-[10px] text-[#5C615D]">
              {fx.note}
            </div>
          )}
        </div>
      </div>

      {/* Converter + honest scope */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] p-5 space-y-3">
          <h3 className="font-bold text-sm text-[#1D1F1E] flex items-center space-x-2">
            <TrendingUp className="w-4 h-4 text-[#0E7A55]" />
            <span>Reference conversion</span>
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[10px] uppercase font-bold text-[#5C615D] font-mono block mb-1">
                Amount
              </span>
              <input
                type="number"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-sm text-[#1D1F1E] font-mono focus:border-[#0E7A55]"
              />
            </label>
            <label className="block">
              <span className="text-[10px] uppercase font-bold text-[#5C615D] font-mono block mb-1">
                Currency
              </span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-sm text-[#1D1F1E] font-mono focus:border-[#0E7A55]"
              >
                {fxRows.length === 0 && <option value={currency}>{currency}</option>}
                {fxRows.map((row) => (
                  <option key={row.code} value={row.code}>
                    {row.code}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
            <span className="text-[10px] uppercase font-bold text-[#5C615D] font-mono block">
              USD equivalent
            </span>
            <span className="text-xl font-black font-mono text-[#0A6346]">
              {convertedUsd == null ? '—' : money(convertedUsd)}
            </span>
            <span className="block text-[10px] text-[#5C615D] font-mono mt-1">
              {calcRate == null
                ? 'No reference rate for this currency.'
                : `1 ${currency} = ${calcRate.toFixed(4)} USD`}
            </span>
          </div>

          <p className="text-[11px] text-[#5C615D]">
            Arithmetic on the reference table above. No transfer, invoice, or settlement happens
            here.
          </p>
        </div>

        <div className="lg:col-span-2 rounded-3xl bg-[#FFFFFF] border border-[#EBD3A8] p-5 space-y-3">
          <h3 className="font-bold text-sm text-[#8A5200] flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4" />
            <span>What this desk does not do</span>
          </h3>
          <ul className="text-[11px] text-[#5C615D] space-y-2 list-disc pl-5">
            <li>
              <strong className="text-[#4A4F4C]">No fractional ownership, SPV, syndication, or
              yield product.</strong>{' '}
              Nothing in this deployment issues units, pools investor capital, or pays a
              distribution. The figures above describe listings for sale, not investment offers.
            </li>
            <li>
              <strong className="text-[#4A4F4C]">No securities registration is claimed.</strong> No
              SEBI SM-REIT, DIFC Cat-3C, or FCA vehicle is registered for any offering here, because
              there is no offering to register.
            </li>
            <li>
              <strong className="text-[#4A4F4C]">No cross-border remittance or repatriation.</strong>{' '}
              The platform does not move money between countries or handle FEMA paperwork. Money
              movement is limited to the non-custodial escrow holds on a specific deal room, and a
              hold is released only by a platform officer after conditions are met.
            </li>
            <li>
              <strong className="text-[#4A4F4C]">No lender or DSA relationship.</strong> No mortgage
              partner, pre-approval feed, or commission arrangement is live in this deployment.
            </li>
          </ul>
        </div>
      </div>
      </>
      )}
    </div>
  );
};
