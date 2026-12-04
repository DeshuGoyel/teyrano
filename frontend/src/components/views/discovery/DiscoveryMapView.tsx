import React from 'react';
import {
  Building,
  Calculator,
  CalendarCheck,
  Coins,
  Compass,
  Handshake,
  Images,
  Map,
  MapPin,
  Percent,
  Scale,
} from 'lucide-react';
import { ListingItem, formatMoney } from './discoveryTypes';

interface DiscoveryMapViewProps {
  filtered: ListingItem[];
  selectedCity: string;
  selectedMapListingId: string | null;
  setSelectedMapListingId: (id: string) => void;
  onOpenPassport: (listing: ListingItem) => void;
  onOpenViewingModal: (listing: ListingItem) => void;
  onOpenRentVsBuy: (listing: ListingItem) => void;
  onOpenFinancialSchedule: (listing: ListingItem) => void;
  onOpenTitleChain: (listing: ListingItem) => void;
  onOpenFxRemittance: (listing: ListingItem) => void;
  onOpenOfferModal: (listing: ListingItem) => void;
}

export const DiscoveryMapView: React.FC<DiscoveryMapViewProps> = ({
  filtered,
  selectedCity,
  selectedMapListingId,
  setSelectedMapListingId,
  onOpenPassport,
  onOpenViewingModal,
  onOpenRentVsBuy,
  onOpenFinancialSchedule,
  onOpenTitleChain,
  onOpenFxRemittance,
  onOpenOfferModal,
}) => (
  <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl overflow-hidden shadow-xl p-4 sm:p-6 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
      <div className="flex items-center space-x-2">
        <Map className="w-5 h-5 text-[#0E7A55]" />
        <div>
          <h3 className="font-bold text-sm text-[#1D1F1E]">Interactive Corridor Discovery Map</h3>
          <span className="text-[11px] text-[#5C615D]">Explore active listings by price pins across key markets</span>
        </div>
      </div>
      <div className="flex items-center space-x-2">
        <span className="text-xs text-[#5C615D]">{filtered.length} homes mapped</span>
      </div>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 bg-[#F7F6F3] rounded-2xl border border-[#E8E6E1] p-4 relative min-h-[420px] flex flex-col justify-between overflow-hidden">
        <div className="absolute inset-0 opacity-15 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#0E7A55 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

        <div className="relative z-10 flex items-center justify-between">
          <span className="px-2.5 py-1 rounded-lg bg-[#FFFFFF] border border-[#D4D0C7] text-[11px] font-bold text-[#4A4F4C] shadow-sm flex items-center space-x-1.5">
            <Compass className="w-3.5 h-3.5 text-[#0E7A55]" />
            <span>Market: {selectedCity === 'All' ? 'Cross-Border Corridor' : selectedCity}</span>
          </span>
          <span className="text-[10px] text-[#5C615D] bg-[#FFFFFF] px-2 py-0.5 rounded border border-[#E8E6E1]">
            Click pin to inspect
          </span>
        </div>

        <div className="relative z-10 my-8 py-8 flex flex-wrap gap-4 items-center justify-center min-h-[260px]">
          {filtered.map((l) => {
            const isSelected = (selectedMapListingId || filtered[0]?.id) === l.id;
            const priceStr = formatMoney(l.asking_price, l.currency);
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => setSelectedMapListingId(l.id)}
                className={`group relative rounded-full px-3 py-1.5 text-xs font-extrabold shadow-md transition-all flex items-center space-x-1.5 active:scale-95 focus:ring-2 focus:ring-[#0E7A55] ${
                  isSelected
                    ? 'bg-[#0E7A55] text-white ring-4 ring-[#0E7A55]/20 scale-105 z-20 shadow-xl'
                    : 'bg-[#FFFFFF] text-[#0A6346] border border-[#AFD5C6] hover:bg-[#E5F3EC] hover:border-[#0E7A55] z-10'
                }`}
              >
                <MapPin className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-[#0E7A55]'}`} />
                <span>{priceStr}</span>
                {l.is_promoted && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E69200]" title="Sponsored" />
                )}
              </button>
            );
          })}
        </div>

        <div className="relative z-10 flex items-center justify-between text-[10px] text-[#5C615D]">
          <span>Coordinates trace to verified municipal jurisdictions</span>
          <span>Dual-currency exchange live</span>
        </div>
      </div>

      <div className="lg:col-span-4 flex flex-col justify-between p-4 bg-[#FFFFFF] rounded-2xl border border-[#E8E6E1] shadow-sm">
        {(() => {
          const active = filtered.find((x) => x.id === (selectedMapListingId || filtered[0]?.id)) || filtered[0];
          if (!active) {
            return (
              <div className="text-center py-12 text-xs text-[#5C615D]">
                Select a pin on the map to preview property passport.
              </div>
            );
          }
          const p = active.property;
          const area = p?.carpet_area_sqft ?? p?.built_up_area_sqft ?? null;
          return (
            <div className="space-y-3.5">
              <div className="aspect-[16/10] bg-[#F7F6F3] rounded-xl border border-[#E8E6E1] flex flex-col items-center justify-center relative overflow-hidden">
                <Building className="w-10 h-10 text-[#5C615D]" />
                <span className="text-[10px] text-[#5C615D] mt-1">Verified on-site survey</span>
                <div className="absolute top-2 left-2 flex gap-1">
                  <span className="px-2 py-0.5 rounded bg-white text-[9.5px] font-bold text-[#0A6346] border border-[#AFD5C6]">
                    Trust {p?.is_verified ? Math.round(p.trust_score) : '—'}
                  </span>
                  {active.is_promoted && (
                    <span className="px-2 py-0.5 rounded bg-[#FDF2E2] text-[#8A5200] text-[9.5px] font-bold border border-[#EBD3A8]">
                      Sponsored
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <span className="text-base font-extrabold text-[#1D1F1E]">
                    {formatMoney(active.asking_price, active.currency)}
                  </span>
                  <span className="text-xs text-[#5C615D] font-mono">{active.currency}</span>
                </div>
                <h4 className="font-bold text-xs text-[#1D1F1E] line-clamp-1 mt-0.5">
                  {p?.title || `Listing ${active.id.slice(0, 8)}`}
                </h4>
                <p className="text-[11px] text-[#5C615D] flex items-center space-x-1 mt-0.5">
                  <MapPin className="w-3 h-3 text-[#5C615D]" />
                  <span>{[p?.society_name, p?.city].filter(Boolean).join(', ')}</span>
                </p>
              </div>

              <div className="grid grid-cols-3 gap-1.5 p-2 bg-[#F7F6F3] rounded-xl text-center text-xs">
                <div>
                  <span className="text-[9.5px] text-[#5C615D] block">Beds</span>
                  <span className="font-bold text-[#1D1F1E]">{p?.bedrooms ?? '—'}</span>
                </div>
                <div className="border-x border-[#E8E6E1]">
                  <span className="text-[9.5px] text-[#5C615D] block">Baths</span>
                  <span className="font-bold text-[#1D1F1E]">{p?.bathrooms ?? '—'}</span>
                </div>
                <div>
                  <span className="text-[9.5px] text-[#5C615D] block">Carpet</span>
                  <span className="font-bold text-[#1D1F1E]">{area ? `${Math.round(area)} sqft` : '—'}</span>
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenPassport(active)}
                  className="w-full py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center justify-center space-x-1.5 shadow-sm"
                >
                  <Images className="w-3.5 h-3.5" />
                  <span>Inspect Passport &amp; Rooms</span>
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenViewingModal(active)}
                    className="py-1.5 px-2 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] border border-[#AFD5C6] text-xs font-bold text-[#0A6346] flex items-center justify-center space-x-1"
                  >
                    <CalendarCheck className="w-3.5 h-3.5" />
                    <span>Request Viewing</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenRentVsBuy(active)}
                    className="py-1.5 px-2 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#4A4F4C] flex items-center justify-center space-x-1"
                  >
                    <Percent className="w-3.5 h-3.5" />
                    <span>Rent vs Buy</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenFinancialSchedule(active)}
                  className="w-full py-1.5 px-3 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                >
                  <Calculator className="w-3.5 h-3.5 text-[#0E7A55]" />
                  <span>Payment Plan &amp; Benchmarks</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenTitleChain(active)}
                  className="w-full py-1.5 px-3 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                >
                  <Scale className="w-3.5 h-3.5 text-[#0E7A55]" />
                  <span>15-Yr Chain of Title &amp; Liens</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFxRemittance(active)}
                  className="w-full py-1.5 px-3 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                >
                  <Coins className="w-3.5 h-3.5 text-[#0E7A55]" />
                  <span>Cross-Border FX &amp; Wire Desk</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenOfferModal(active)}
                  className="w-full py-1.5 px-3 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] border border-[#AFD5C6] text-xs font-bold text-[#0A6346] flex items-center justify-center space-x-1.5 transition-colors"
                >
                  <Handshake className="w-3.5 h-3.5" />
                  <span>Make Digital Offer (LOI)</span>
                </button>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  </div>
);
