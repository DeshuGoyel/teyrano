import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { api, API_BASE_URL } from '../../services/apiClient';
import { WalletInfo, ListingPromotionStatus, PromotionBenchmark } from '../../types/api';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Building2,
  Coins,
  CreditCard,
  Globe2,
  RefreshCw,
  Scale,
  ShieldCheck,
  TrendingUp,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { errorMessage } from '../../lib/errors';

/**
 * Two very different things live on this screen and they must never be
 * confused: the caller's real billing state (plan + credit wallet, read from
 * the API) and a what-if revenue model driven by sliders. The model is labelled
 * as a model everywhere, and none of its numbers are presented as bookings.
 */
export const MonetizationEngineView: React.FC = () => {
  const { currentWorkspace } = useApp();

  // --- Real billing state -------------------------------------------------
  const [wallet, setWallet] = useState<WalletInfo | null>(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);

  const loadWallet = async () => {
    setWalletLoading(true);
    setWalletError(null);
    try {
      setWallet(await api.getWallet());
    } catch (err) {
      setWallet(null);
      setWalletError(errorMessage(err, 'Could not read the workspace credit wallet'));
    } finally {
      setWalletLoading(false);
    }
  };

  useEffect(() => {
    if (currentWorkspace) loadWallet();
    else {
      setWallet(null);
      setWalletError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentWorkspace?.id]);

  // --- Sponsored Placement & Outbid Auction State -------------------------
  interface ManagedListing {
    id: string;
    property_id: string;
    asking_price: number;
    currency: string;
    status: string;
    is_promoted: boolean;
    property?: {
      title?: string;
      city?: string | null;
      bedrooms?: number;
    } | null;
  }

  const [myListings, setMyListings] = useState<ManagedListing[]>([]);
  const [promotions, setPromotions] = useState<Record<string, ListingPromotionStatus>>({});
  const [selectedCity, setSelectedCity] = useState('Dubai');
  const [cityBenchmark, setCityBenchmark] = useState<PromotionBenchmark | null>(null);
  const [auctionLoading, setAuctionLoading] = useState(false);
  const [auctionError, setAuctionError] = useState<string | null>(null);

  const [modalListing, setModalListing] = useState<ManagedListing | null>(null);
  const [modalBid, setModalBid] = useState(100);
  const [modalDays, setModalDays] = useState(7);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalSuccess, setModalSuccess] = useState<string | null>(null);

  const loadAuctionData = async () => {
    setAuctionLoading(true);
    setAuctionError(null);
    try {
      const [listingsData, benchData] = await Promise.all([
        api.getMyListings() as Promise<ManagedListing[]>,
        api.getPromotionBenchmark(selectedCity),
      ]);
      const list = Array.isArray(listingsData) ? listingsData : [];
      setMyListings(list);
      setCityBenchmark(benchData);

      const promoMap: Record<string, ListingPromotionStatus> = {};
      await Promise.all(
        list.map(async (l) => {
          try {
            promoMap[l.id] = await api.getListingPromotion(l.id);
          } catch {
            // Not promoted or forbidden
          }
        }),
      );
      setPromotions(promoMap);
    } catch (err) {
      setAuctionError(errorMessage(err, 'Failed to fetch auction status'));
    } finally {
      setAuctionLoading(false);
    }
  };

  useEffect(() => {
    loadAuctionData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCity]);

  const handleOpenPromote = (listing: ManagedListing, suggestedBid = 100) => {
    setModalListing(listing);
    setModalBid(suggestedBid);
    setModalDays(7);
    setModalError(null);
    setModalSuccess(null);
  };

  const handleConfirmPromote = async () => {
    if (!modalListing) return;
    setModalLoading(true);
    setModalError(null);
    setModalSuccess(null);
    try {
      await api.promoteListing(modalListing.id, {
        bid_amount: Number(modalBid),
        days: Number(modalDays),
      });
      setModalSuccess(`Successfully promoted for ${modalDays} days!`);
      await Promise.all([loadWallet(), loadAuctionData()]);
      setTimeout(() => {
        setModalListing(null);
        setModalSuccess(null);
      }, 1000);
    } catch (err) {
      setModalError(errorMessage(err, 'Failed to place promotion bid'));
    } finally {
      setModalLoading(false);
    }
  };

  const handleCancelPromotion = async (listingId: string) => {
    try {
      await api.cancelListingPromotion(listingId);
      await loadAuctionData();
    } catch (err) {
      setAuctionError(errorMessage(err, 'Failed to cancel promotion'));
    }
  };

  // --- Model assumptions (all editable, none presented as actuals) --------
  const [activeAgents, setActiveAgents] = useState(250);
  const [dealsClosedMonthly, setDealsClosedMonthly] = useState(40);
  const [avgDealSizeCr, setAvgDealSizeCr] = useState(2.2);
  const [mortgagePenetrationPct, setMortgagePenetrationPct] = useState(65);
  const [nriClientsMonthly, setNriClientsMonthly] = useState(15);

  const SUBSCRIPTION_MIX = { pro: 999, elite: 4999, proShare: 0.7 };
  const LEADS_PER_AGENT = 12;
  const LEAD_PRICE = 450;
  const FACILITATION_RATE = 0.0035;
  const DSA_RATE = 0.0065;
  const LEGAL_FILE_FEE = 25000;
  const NRI_RETAINER = 75000;
  const ASSUMED_MARGIN_PCT = 68.5;

  const agentSubRevenue = Math.round(
    activeAgents * (SUBSCRIPTION_MIX.proShare * SUBSCRIPTION_MIX.pro +
      (1 - SUBSCRIPTION_MIX.proShare) * SUBSCRIPTION_MIX.elite),
  );
  const leadCreditRevenue = Math.round(activeAgents * LEADS_PER_AGENT * LEAD_PRICE);
  const totalGMV = dealsClosedMonthly * avgDealSizeCr * 10000000;
  const transactionFeeRevenue = Math.round(totalGMV * FACILITATION_RATE);
  const mortgagedDealsCount = dealsClosedMonthly * (mortgagePenetrationPct / 100);
  const totalLoanDisbursed = mortgagedDealsCount * (avgDealSizeCr * 10000000 * 0.75);
  const bankDsaRevenue = Math.round(totalLoanDisbursed * DSA_RATE);
  const legalAuditRevenue = dealsClosedMonthly * LEGAL_FILE_FEE;
  const nriConciergeRevenue = nriClientsMonthly * NRI_RETAINER;

  const totalMonthlyGross =
    agentSubRevenue +
    leadCreditRevenue +
    transactionFeeRevenue +
    bankDsaRevenue +
    legalAuditRevenue +
    nriConciergeRevenue;
  const annualRunRateARR = totalMonthlyGross * 12;
  const monthlyMargin = Math.round(totalMonthlyGross * (ASSUMED_MARGIN_PCT / 100));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center space-x-2">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0E7A55]/20 text-[#0A6346] border border-[#0E7A55]/40 uppercase tracking-wider flex items-center space-x-1 font-mono">
            <Coins className="w-3.5 h-3.5 text-[#0E7A55]" />
            <span>Billing & Revenue Model</span>
          </span>
        </div>
        <h2 className="text-2xl font-extrabold font-display tracking-tight text-[#1D1F1E] mt-1">
          Plan, Credits & Unit Economics
        </h2>
        <p className="text-xs text-[#5C615D] font-sans max-w-3xl">
          Your plan and promotion credits are read live from this workspace. The revenue figures further down are a
          model you drive with the assumptions panel — they are not bookings, settled revenue, or platform GMV.
        </p>
      </div>

      {/* Real billing state */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-3 shadow-xl">
          <div className="flex items-center justify-between pb-2 border-b border-[#E8E6E1]">
            <div className="flex items-center space-x-2">
              <Coins className="w-4 h-4 text-[#0E7A55]" />
              <h3 className="font-bold text-sm text-[#1D1F1E]">Current plan</h3>
            </div>
          </div>
          <div className="text-2xl font-black text-[#1D1F1E] capitalize font-mono">
            {currentWorkspace?.plan ?? 'no workspace'}
          </div>
          <p className="text-[11px] text-[#5C615D]">
            Plan changes are a billing action applied by a platform administrator. Subscription checkout is served by{' '}
            <span className="font-mono">{API_BASE_URL}/payments/subscribe</span> and returns an explicitly
            &quot;simulated&quot; order whenever gateway keys are absent.
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-3 shadow-xl">
          <div className="flex items-center justify-between pb-2 border-b border-[#E8E6E1]">
            <div className="flex items-center space-x-2">
              <Wallet className="w-4 h-4 text-[#0E7A55]" />
              <h3 className="font-bold text-sm text-[#1D1F1E]">Promotion credits</h3>
            </div>
            <button
              type="button"
              onClick={loadWallet}
              className="text-[11px] px-2 py-1 rounded-lg bg-[#F7F6F3] hover:bg-[#F7F6F3] text-[#4A4F4C] font-semibold flex items-center space-x-1"
            >
              <RefreshCw className={`w-3 h-3 ${walletLoading ? 'animate-spin' : ''}`} />
              <span>Reload</span>
            </button>
          </div>
          {walletError && (
            <div className="p-2.5 rounded-lg bg-[#FBE9E6] border border-[#E7BDB7] text-[11px] text-[#C03A2B] flex items-start space-x-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{walletError}</span>
            </div>
          )}
          <div className="text-2xl font-black text-[#1D1F1E] font-mono">
            {wallet ? wallet.balance : walletError ? '—' : '…'}
          </div>
          <p className="text-[11px] text-[#5C615D]">
            One credit buys one promotion-day; a bid only decides placement priority among already-paid listings.
            Credits move only through the server-side ledger.
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-3 shadow-xl">
          <div className="flex items-center justify-between pb-2 border-b border-[#E8E6E1]">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-[#0E7A55]" />
              <h3 className="font-bold text-sm text-[#1D1F1E]">Escrow stance</h3>
            </div>
          </div>
          <p className="text-[11px] text-[#5C615D]">
            No escrow partner account is connected yet. Teyrano does not hold or route funds; a hold or manually
            entered bank reference is a workspace record, not proof of payment, custody, or registry verification.
          </p>
          <p className="text-[11px] text-[#5C615D]">
            Provider-backed deposit verification and release are unavailable until an approved provider is connected.
            No platform fee is charged on escrow today; the facilitation line below is an assumption, not an invoice.
          </p>
        </div>
      </div>

      {/* Credit ledger */}
      <div className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 border-b border-[#E8E6E1]">
          <div className="flex items-center space-x-2">
            <CreditCard className="w-4 h-4 text-[#0E7A55]" />
            <h3 className="font-bold text-sm text-[#1D1F1E]">Recent credit ledger</h3>
          </div>
          <span className="text-[11px] text-[#5C615D] font-mono">
            {wallet ? `${wallet.transactions.length} entries` : 'workspace scoped'}
          </span>
        </div>
        {walletLoading && !wallet && <p className="text-xs text-[#5C615D]">Loading the ledger…</p>}
        {wallet && wallet.transactions.length === 0 && (
          <p className="text-xs text-[#5C615D]">
            No credit movements in this workspace yet. A top-up in this deployment is recorded as simulated; there is
            no live card capture behind it.
          </p>
        )}
        <div className="space-y-1.5 max-h-64 overflow-y-auto">
          {wallet?.transactions.map((txn) => (
            <div
              key={txn.id}
              className="p-2.5 rounded-lg bg-[#F7F6F3] border border-[#E8E6E1] text-xs flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <span className="text-[#4A4F4C] font-semibold block truncate">{txn.reason}</span>
                <span className="text-[10px] text-[#5C615D] block font-mono">
                  {txn.reference_type ?? 'ledger'}
                  {txn.created_at ? ` · ${new Date(txn.created_at).toLocaleString()}` : ''}
                </span>
              </div>
              <div className="text-right shrink-0">
                <span
                  className={`font-mono font-bold block ${
                    txn.kind === 'credit' ? 'text-[#0E7A55]' : 'text-[#C03A2B]'
                  }`}
                >
                  {txn.kind === 'credit' ? '+' : '−'}
                  {txn.amount}
                </span>
                <span className="text-[10px] text-[#5C615D] font-mono">balance {txn.balance_after}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sponsored Placement & Outbid Auction */}
      <div className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#E8E6E1] gap-2">
          <div>
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-[#0E7A55]" />
              <h3 className="font-bold text-base text-[#1D1F1E]">Sponsored Placement & Outbid Auction</h3>
            </div>
            <p className="text-xs text-[#5C615D] mt-0.5">
              Placement uses bids in each listing’s currency; workspace credits pay for promotion days. Refresh to retrieve the latest recorded ranking.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <label htmlFor="auction-city-select" className="sr-only">Select target market city</label>
            <select
              id="auction-city-select"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
            >
              <option value="Dubai">Dubai</option>
              <option value="Mumbai">Mumbai</option>
              <option value="Pune">Pune</option>
              <option value="Bengaluru">Bengaluru</option>
              <option value="London">London</option>
            </select>
            <button
              type="button"
              onClick={loadAuctionData}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-[#F7F6F3] hover:bg-[#E8E6E1] text-[#4A4F4C] font-semibold flex items-center space-x-1 focus:ring-2 focus:ring-[#0E7A55]"
              aria-label="Refresh auction data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${auctionLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {auctionError && (
          <div className="p-2.5 rounded-lg bg-[#FBE9E6] border border-[#E7BDB7] text-[11px] text-[#C03A2B] flex items-start space-x-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{auctionError}</span>
          </div>
        )}

        {/* City Benchmark Banner */}
        <div className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <Award className="w-4 h-4 text-[#0E7A55]" />
              <span className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider font-mono">
                {selectedCity} Market Benchmark
              </span>
            </div>
            <p className="text-[11px] text-[#5C615D] mt-0.5">
              {!cityBenchmark ? (auctionLoading ? 'Loading benchmark…' : 'Benchmark unavailable.') : cityBenchmark.total_active_promotions
                ? `${cityBenchmark.total_active_promotions} active sponsored listings competing in this corridor.`
                : 'No active sponsored listings recorded in this city.'}
            </p>
          </div>
          <div className="flex items-center space-x-4 shrink-0">
            <div className="text-right">
              <span className="text-[10px] text-[#5C615D] uppercase block">Leading Bid</span>
              <span className="text-sm font-bold font-mono text-[#1D1F1E]">
                {cityBenchmark?.top_bid_amount != null
                  ? `${cityBenchmark.top_bid_amount} ${cityBenchmark.top_bid_currency ?? 'USD'}`
                  : cityBenchmark ? 'None' : '—'}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-[#0A6346] font-bold uppercase block">Min to Rank #1</span>
              <span className="text-sm font-extrabold font-mono text-[#0A6346]">
                {cityBenchmark?.minimum_bid_to_rank_first != null
                  ? `${cityBenchmark.minimum_bid_to_rank_first} ${cityBenchmark.top_bid_currency ?? 'USD'}`
                  : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* My Listings & Outbid Statuses */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-[#4A4F4C] uppercase tracking-wider font-mono">
            Your Managed Listings ({myListings.length})
          </h4>
          {auctionLoading ? <p role="status">Loading managed listings…</p> : auctionError ? <p>Managed listings could not be loaded. Refresh to retry.</p> : myListings.length === 0 ? (
            <p className="text-xs text-[#5C615D] p-4 text-center rounded-xl border border-dashed border-[#E8E6E1]">
              No listings found for this seller account. Create a listing to participate in sponsored placement auctions.
            </p>
          ) : (
            myListings.map((listing) => {
              const promo = promotions[listing.id];
              return (
                <div
                  key={listing.id}
                  className="p-3.5 rounded-2xl border border-[#E8E6E1] bg-[#FFFFFF] flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-[#0E7A55]/40 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-[#1D1F1E] truncate">
                        {listing.property?.title ?? `Listing ${listing.id.slice(0, 8)}`}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#F7F6F3] text-[#4A4F4C] font-mono">
                        {listing.property?.city ?? 'Corridor'}
                      </span>
                    </div>
                    <div className="flex items-center space-x-3 text-[11px] text-[#5C615D] mt-1 font-mono">
                      <span>Asking: {listing.asking_price?.toLocaleString()} {listing.currency}</span>
                      {promo?.is_promoted && (
                        <span>Current Bid: {promo.bid} {promo.currency}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 shrink-0">
                    {!promo ? <span role="status">Promotion status unavailable. Refresh to retry.</span> : promo.is_promoted ? (
                      promo.is_outbid ? (
                        <div className="flex items-center space-x-2">
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FBE9E6] text-[#C03A2B] border border-[#E7BDB7] flex items-center space-x-1">
                            <AlertTriangle className="w-3 h-3 text-[#C03A2B]" />
                            <span>Outbid (Rank #{promo.market_rank})</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenPromote(listing, promo.minimum_bid_to_lead ?? promo.bid + 10)}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#C03A2B] hover:bg-[#A93226] text-white shadow-sm flex items-center space-x-1 focus:ring-2 focus:ring-[#C03A2B]"
                            aria-label={`Reclaim Rank 1 for ${listing.id}`}
                          >
                            <Zap className="w-3.5 h-3.5" />
                            <span>Reclaim #1 ({promo.minimum_bid_to_lead ?? promo.bid + 10} {promo.currency})</span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-2">
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#0E7A55]/15 text-[#0A6346] border border-[#0E7A55]/30 flex items-center space-x-1">
                            <Award className="w-3 h-3 text-[#0E7A55]" />
                            <span>Leading Rank #1</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenPromote(listing, promo.bid)}
                            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#F7F6F3] hover:bg-[#E8E6E1] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                            aria-label={`Edit Bid for ${listing.id}`}
                          >
                            Edit Bid
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCancelPromotion(listing.id)}
                            className="px-2 py-1.5 text-xs text-[#5C615D] hover:text-[#C03A2B] focus:ring-2 focus:ring-[#C03A2B]"
                            aria-label={`Cancel Promotion for ${listing.id}`}
                          >
                            Cancel
                          </button>
                        </div>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenPromote(listing, 100)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#0E7A55] hover:bg-[#0A6346] text-white shadow-sm flex items-center space-x-1 focus:ring-2 focus:ring-[#0E7A55]"
                        aria-label={`Promote Listing ${listing.id}`}
                      >
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>Promote Listing</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Promote Modal */}
      {modalListing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Promote Listing</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalListing(null)}
                className="p-1 rounded-lg text-[#5C615D] hover:text-[#1D1F1E] hover:bg-[#F7F6F3] focus:ring-2 focus:ring-[#0E7A55]"
                aria-label="Close promotion modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#5C615D]">
              Sponsoring <strong>{modalListing.property?.title ?? modalListing.id}</strong> places it above organic
              results in public search. Higher active bids rank above competing sponsored listings.
            </p>

            {modalError && (
              <div className="p-2.5 rounded-lg bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B] flex items-start space-x-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            {modalSuccess && (
              <div className="p-2.5 rounded-lg bg-[#0E7A55]/15 border border-[#0E7A55]/30 text-xs text-[#0A6346] font-semibold">
                {modalSuccess}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label htmlFor="promo-bid-amount" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Placement Bid Amount ({modalListing.currency})
                </label>
                <input
                  id="promo-bid-amount"
                  type="number"
                  min="1"
                  step="1"
                  value={modalBid}
                  onChange={(e) => setModalBid(Number(e.target.value))}
                  className="w-full text-sm font-mono px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
                <span className="text-[10px] text-[#5C615D] mt-0.5 block">
                  Higher bids outrank other promoted listings in {modalListing.property?.city ?? 'this market'}.
                </span>
              </div>

              <div>
                <label htmlFor="promo-duration-days" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Campaign Duration (Days)
                </label>
                <input
                  id="promo-duration-days"
                  type="number"
                  min="1"
                  max="90"
                  value={modalDays}
                  onChange={(e) => setModalDays(Number(e.target.value))}
                  className="w-full text-sm font-mono px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
                <span className="text-[10px] text-[#5C615D] mt-0.5 block">
                  Cost: 1 credit per day ({modalDays} credits will be debited from workspace wallet).
                </span>
              </div>

              <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] flex items-center justify-between text-xs font-mono">
                <span className="text-[#5C615D]">Wallet Balance:</span>
                <span className="font-bold text-[#1D1F1E]">{wallet?.balance ?? 0} Credits</span>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setModalListing(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#5C615D] hover:bg-[#F7F6F3] focus:ring-2 focus:ring-[#0E7A55]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={modalLoading}
                onClick={handleConfirmPromote}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0E7A55] hover:bg-[#0A6346] text-white shadow-md flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55] disabled:opacity-50"
              >
                {modalLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                <span>Confirm & Boost ({modalDays} Credits)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Simulation banner */}
      <div className="p-4 rounded-2xl bg-[#FDF2E2] border border-[#EBD3A8] text-xs text-[#8A5200] flex items-start space-x-2">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong className="font-bold">Simulation, not actuals.</strong> Everything below is computed from the
          assumption sliders on this page. None of it is recorded revenue, a signed contract, or a lender partnership.
        </span>
      </div>

      {/* Model KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ModelKpi
          label="Modelled monthly gross"
          value={`₹ ${(totalMonthlyGross / 100000).toFixed(2)} L`}
          hint={`≈ $${(totalMonthlyGross / 8600000).toFixed(2)}M at the model's FX assumption`}
          tone="gold"
        />
        <ModelKpi
          label="Modelled annual run rate"
          value={`₹ ${(annualRunRateARR / 10000000).toFixed(2)} Cr`}
          hint="12 × the monthly gross above"
        />
        <ModelKpi
          label={`Margin assumption (${ASSUMED_MARGIN_PCT}%)`}
          value={`₹ ${(monthlyMargin / 100000).toFixed(2)} L`}
          hint="An assumed contribution margin, not an audited P&L"
          tone="emerald"
        />
        <ModelKpi
          label="Modelled GMV facilitated"
          value={`₹ ${(totalGMV / 10000000).toFixed(1)} Cr`}
          hint={`${dealsClosedMonthly} closed transactions assumed`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Streams */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-6 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <BarChart3 className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E] font-display">Modelled revenue streams</h3>
              </div>
              <span className="text-xs text-[#5C615D] font-mono">6 assumptions</span>
            </div>

            <StreamRow
              icon={<CreditCard className="w-5 h-5" />}
              tone="gold"
              title="Broker subscriptions"
              badge={`₹${SUBSCRIPTION_MIX.pro} / ₹${SUBSCRIPTION_MIX.elite} per month`}
              description={`Assumes ${Math.round(SUBSCRIPTION_MIX.proShare * 100)}% of agents on the lower tier.`}
              value={`₹ ${(agentSubRevenue / 1000).toLocaleString('en-IN')} K`}
              meta={`${activeAgents} subscribed agents`}
            />
            <StreamRow
              icon={<Zap className="w-5 h-5" />}
              tone="blue"
              title="Qualified lead credits"
              badge={`₹${LEAD_PRICE} / lead · ${LEADS_PER_AGENT} per agent`}
              description="Credits are spent from the workspace wallet; the ledger above is the real record."
              value={`₹ ${(leadCreditRevenue / 1000).toLocaleString('en-IN')} K`}
              meta={`${activeAgents * LEADS_PER_AGENT} leads assumed`}
            />
            <StreamRow
              icon={<ShieldCheck className="w-5 h-5" />}
              tone="emerald"
              title="Deal-room facilitation"
              badge={`${(FACILITATION_RATE * 100).toFixed(2)}% of value`}
              description="Modelled software facilitation fee. Not charged by the product today, and escrow stays non-custodial."
              value={`₹ ${(transactionFeeRevenue / 100000).toFixed(2)} L`}
              meta={`on ₹${(totalGMV / 10000000).toFixed(1)} Cr modelled GMV`}
            />
            <StreamRow
              icon={<Building2 className="w-5 h-5" />}
              tone="purple"
              title="Mortgage DSA payout"
              badge={`${(DSA_RATE * 100).toFixed(2)}% commission`}
              description="A modelled channel. No lender agreement is live in this deployment; treat it as a target, not a contract."
              value={`₹ ${(bankDsaRevenue / 100000).toFixed(2)} L`}
              meta={`${mortgagedDealsCount.toFixed(0)} mortgaged deals assumed`}
            />
            <StreamRow
              icon={<Scale className="w-5 h-5" />}
              tone="amber"
              title="Legal title audit"
              badge={`₹${LEGAL_FILE_FEE.toLocaleString('en-IN')} / file`}
              description="Partner conveyancer sign-off priced per file."
              value={`₹ ${(legalAuditRevenue / 100000).toFixed(2)} L`}
              meta={`${dealsClosedMonthly} files assumed`}
            />
            <StreamRow
              icon={<Globe2 className="w-5 h-5" />}
              tone="teal"
              title="NRI concierge"
              badge={`₹${NRI_RETAINER.toLocaleString('en-IN')} / client`}
              description="Cross-border coordination priced per engaged client. Regulatory handling is partner-delivered."
              value={`₹ ${(nriConciergeRevenue / 100000).toFixed(2)} L`}
              meta={`${nriClientsMonthly} clients assumed`}
            />
          </div>
        </div>

        {/* Assumptions */}
        <div className="space-y-4">
          <div className="p-6 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-4 shadow-xl">
            <div className="flex items-center space-x-2 pb-3 border-b border-[#E8E6E1]">
              <TrendingUp className="w-5 h-5 text-[#0E7A55]" />
              <h3 className="font-bold text-base text-[#1D1F1E] font-display">Model assumptions</h3>
            </div>
            <p className="text-xs text-[#5C615D]">
              Move a slider to re-run the model. Nothing is saved and nothing is sent to the server.
            </p>

            <Slider
              label="Subscribed agents"
              value={`${activeAgents} agents`}
              min={50}
              max={2000}
              step={25}
              raw={activeAgents}
              onChange={setActiveAgents}
            />
            <Slider
              label="Deals closed / month"
              value={`${dealsClosedMonthly} deals`}
              min={5}
              max={300}
              step={5}
              raw={dealsClosedMonthly}
              onChange={setDealsClosedMonthly}
            />
            <Slider
              label="Average ticket size"
              value={`₹ ${avgDealSizeCr.toFixed(1)} Cr`}
              min={0.5}
              max={15}
              step={0.5}
              raw={avgDealSizeCr}
              onChange={setAvgDealSizeCr}
            />
            <Slider
              label="Bank loan penetration"
              value={`${mortgagePenetrationPct}%`}
              min={20}
              max={90}
              step={5}
              raw={mortgagePenetrationPct}
              onChange={setMortgagePenetrationPct}
            />
            <Slider
              label="NRI clients / month"
              value={`${nriClientsMonthly} clients`}
              min={0}
              max={100}
              step={5}
              raw={nriClientsMonthly}
              onChange={setNriClientsMonthly}
            />

            <div className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#0E7A55]/30 space-y-2 mt-4">
              <span className="text-[11px] font-bold text-[#0E7A55] uppercase tracking-wider block font-mono">
                Model output
              </span>
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#5C615D]">Modelled gross:</span>
                <span className="font-bold text-[#1D1F1E] font-mono">
                  ₹ {(totalMonthlyGross / 100000).toFixed(2)} L
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#5C615D]">Assumed cost of delivery:</span>
                <span className="text-[#C03A2B] font-mono">
                  − ₹ {((totalMonthlyGross * (1 - ASSUMED_MARGIN_PCT / 100)) / 100000).toFixed(2)} L
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-[#E8E6E1] text-sm font-extrabold">
                <span className="text-[#0E7A55]">Modelled margin:</span>
                <span className="text-[#0A6346] font-mono">
                  ₹ {(monthlyMargin / 100000).toFixed(2)} L
                </span>
              </div>
              <p className="text-[10px] text-[#5C615D] pt-2 border-t border-[#E8E6E1]">
                These figures recompute as you drag and are never persisted.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ModelKpi: React.FC<{
  label: string;
  value: string;
  hint: string;
  tone?: 'default' | 'gold' | 'emerald';
}> = ({ label, value, hint, tone = 'default' }) => (
  <div className="p-4 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] shadow-xl">
    <span className="text-[11px] uppercase font-bold text-[#5C615D] tracking-wider block">{label}</span>
    <div
      className={`text-2xl font-black font-mono mt-1 ${
        tone === 'gold' ? 'text-[#0E7A55]' : tone === 'emerald' ? 'text-[#0E7A55]' : 'text-[#1D1F1E]'
      }`}
    >
      {value}
    </div>
    <span className="text-[11px] text-[#5C615D] block mt-1 font-mono">{hint}</span>
  </div>
);

const TONES: Record<string, string> = {
  gold: 'bg-[#0E7A55]/10 text-[#0E7A55]',
  blue: 'bg-[#E6F4F1] text-[#0F766E]',
  emerald: 'bg-[#E5F3EC] text-[#0E7A55]',
  purple: 'bg-[#E6F4F1] text-[#0F766E]',
  amber: 'bg-[#FDF2E2] text-[#9A5B00]',
  teal: 'bg-[#E6F4F1] text-[#0F766E]',
};

const StreamRow: React.FC<{
  icon: React.ReactNode;
  tone: keyof typeof TONES;
  title: string;
  badge: string;
  description: string;
  value: string;
  meta: string;
}> = ({ icon, tone, title, badge, description, value, meta }) => (
  <div className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div className="flex items-start space-x-3.5">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TONES[tone]}`}>{icon}</div>
      <div>
        <h4 className="font-bold text-sm text-[#1D1F1E] flex flex-wrap items-center gap-2">
          <span>{title}</span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-[#F7F6F3] text-[#4A4F4C] font-mono border border-[#E8E6E1]">
            {badge}
          </span>
        </h4>
        <p className="text-xs text-[#5C615D]">{description}</p>
      </div>
    </div>
    <div className="text-right shrink-0">
      <span className="text-base font-extrabold text-[#1D1F1E] font-mono block">{value}</span>
      <span className="text-[11px] text-[#5C615D] font-mono">{meta}</span>
    </div>
  </div>
);

const Slider: React.FC<{
  label: string;
  value: string;
  min: number;
  max: number;
  step: number;
  raw: number;
  onChange: (value: number) => void;
}> = ({ label, value, min, max, step, raw, onChange }) => (
  <div>
    <div className="flex justify-between text-[#4A4F4C] mb-1 text-xs">
      <span>{label}</span>
      <strong className="text-[#0A6346] font-mono">{value}</strong>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={raw}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-[#0E7A55] cursor-pointer"
    />
  </div>
);
