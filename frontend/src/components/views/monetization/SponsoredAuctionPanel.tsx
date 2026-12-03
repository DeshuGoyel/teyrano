import React from 'react';
import {
  AlertTriangle,
  Award,
  RefreshCw,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { ListingPromotionStatus, PromotionBenchmark, WalletInfo } from '../../../types/api';

export interface ManagedListing {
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

interface SponsoredAuctionPanelProps {
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  loadAuctionData: () => void;
  auctionLoading: boolean;
  auctionError: string | null;
  cityBenchmark: PromotionBenchmark | null;
  myListings: ManagedListing[];
  promotions: Record<string, ListingPromotionStatus>;
  onOpenPromote: (listing: ManagedListing, suggestedBid: number) => void;
  onCancelPromotion: (listingId: string) => void;
  modalListing: ManagedListing | null;
  setModalListing: (l: ManagedListing | null) => void;
  modalError: string | null;
  modalSuccess: string | null;
  modalBid: number;
  setModalBid: (v: number) => void;
  modalDays: number;
  setModalDays: (v: number) => void;
  wallet: WalletInfo | null;
  modalLoading: boolean;
  onConfirmPromote: () => void;
}

export const SponsoredAuctionPanel: React.FC<SponsoredAuctionPanelProps> = ({
  selectedCity,
  setSelectedCity,
  loadAuctionData,
  auctionLoading,
  auctionError,
  cityBenchmark,
  myListings,
  promotions,
  onOpenPromote,
  onCancelPromotion,
  modalListing,
  setModalListing,
  modalError,
  modalSuccess,
  modalBid,
  setModalBid,
  modalDays,
  setModalDays,
  wallet,
  modalLoading,
  onConfirmPromote,
}) => (
  <>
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
                          onClick={() => onOpenPromote(listing, promo.minimum_bid_to_lead ?? promo.bid + 10)}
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
                          onClick={() => onOpenPromote(listing, promo.bid)}
                          className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#F7F6F3] hover:bg-[#E8E6E1] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                          aria-label={`Edit Bid for ${listing.id}`}
                        >
                          Edit Bid
                        </button>
                        <button
                          type="button"
                          onClick={() => onCancelPromotion(listing.id)}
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
                      onClick={() => onOpenPromote(listing, 100)}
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
              onClick={onConfirmPromote}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0E7A55] hover:bg-[#0A6346] text-white shadow-md flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55] disabled:opacity-50"
            >
              {modalLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
              <span>Confirm & Boost ({modalDays} Credits)</span>
            </button>
          </div>
        </div>
      </div>
    )}
  </>
);
