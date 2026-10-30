import React, { useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  ShieldCheck,
  Calculator,
  Compass,
  MapPin,
  Bed,
  Bath,
  Maximize2,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  ExternalLink,
  Star,
  Sparkles,
} from 'lucide-react';

interface PropertyItem {
  id: string;
  title: string;
  locality: string;
  city: string;
  country: string;
  price: string;
  priceRaw: number;
  currency: string;
  beds: number;
  baths: number;
  sqft: number;
  facing: string;
  trustScore: number;
  verificationLevel: 'Source-Checked' | 'Professional-Reviewed' | 'Self-Declared';
  priceHealth: 'Fair Price' | 'Underpriced' | 'Overpriced';
  imageUrl: string;
  waterRating: number;
  powerRating: number;
  noiseLevel: string;
  reraId?: string;
  ocCcVerified: boolean;
}

const mockProperties: PropertyItem[] = [
  {
    id: 'prop-1',
    title: 'The Camellias Luxury Golf Residence',
    locality: 'Golf Course Extension Road, Sector 42',
    city: 'Gurugram',
    country: 'India',
    price: '₹ 18.5 Cr',
    priceRaw: 185000000,
    currency: 'INR',
    beds: 4,
    baths: 5,
    sqft: 7400,
    facing: 'North-East',
    trustScore: 98,
    verificationLevel: 'Professional-Reviewed',
    priceHealth: 'Fair Price',
    imageUrl: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80',
    waterRating: 5,
    powerRating: 5,
    noiseLevel: 'Ultra Quiet (<35dB)',
    reraId: 'HRERA-GGM-2021-482',
    ocCcVerified: true,
  },
  {
    id: 'prop-2',
    title: 'Park View City Heights 3BHK',
    locality: 'Sector 50',
    city: 'Gurugram',
    country: 'India',
    price: '₹ 1.85 Cr',
    priceRaw: 18500000,
    currency: 'INR',
    beds: 3,
    baths: 3,
    sqft: 1850,
    facing: 'East (Vastu Compliant)',
    trustScore: 92,
    verificationLevel: 'Source-Checked',
    priceHealth: 'Underpriced',
    imageUrl: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80',
    waterRating: 4,
    powerRating: 5,
    noiseLevel: 'Moderate',
    reraId: 'HRERA-GGM-2019-108',
    ocCcVerified: true,
  },
  {
    id: 'prop-3',
    title: 'Marina Bay Skyline Penthouse',
    locality: 'Dubai Marina Walk',
    city: 'Dubai',
    country: 'UAE',
    price: 'AED 3,450,000',
    priceRaw: 3450000,
    currency: 'AED',
    beds: 2,
    baths: 2,
    sqft: 1650,
    facing: 'Full Marina View',
    trustScore: 95,
    verificationLevel: 'Professional-Reviewed',
    priceHealth: 'Fair Price',
    imageUrl: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
    waterRating: 5,
    powerRating: 5,
    noiseLevel: 'Quiet',
    ocCcVerified: true,
  },
];

export const PropertyDiscoveryView: React.FC = () => {
  const [selectedCity, setSelectedCity] = useState('All');
  const [selectedBhk, setSelectedBhk] = useState('All');
  const [activeProperty, setActiveProperty] = useState<PropertyItem | null>(null);
  const [showCostModal, setShowCostModal] = useState(false);
  const [showPassportModal, setShowPassportModal] = useState(false);

  const filtered = mockProperties.filter((p) => {
    if (selectedCity !== 'All' && p.city !== selectedCity) return false;
    if (selectedBhk !== 'All' && p.beds.toString() !== selectedBhk) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase tracking-wider">
              Global Property OS
            </span>
            <span className="text-xs text-slate-400">Zero Listing Fees • Source-Labelled Trust</span>
          </div>
          <h2 className="text-2xl font-bold text-white mt-1">Property Catalogue & Passport</h2>
          <p className="text-sm text-slate-400">
            Browse multi-country resale & luxury inventory with auditable registry evidence.
          </p>
        </div>

        {/* Global Currency & Market Selector */}
        <div className="flex items-center space-x-2 bg-[#1A2234] p-1.5 rounded-xl border border-slate-800">
          {['All', 'Gurugram', 'Dubai', 'Mumbai'].map((city) => (
            <button
              key={city}
              onClick={() => setSelectedCity(city)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedCity === city
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {city}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#101623] border border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center space-x-2 flex-1 min-w-[240px] bg-[#1A2234] px-3.5 py-2 rounded-xl border border-slate-700/60">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search locality, society name (e.g. Sector 50, Marina, Camellias)..."
            className="bg-transparent border-none text-xs text-slate-200 placeholder-slate-500 focus:outline-none w-full"
          />
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-400 font-medium">Bedrooms:</span>
          {['All', '2', '3', '4'].map((bhk) => (
            <button
              key={bhk}
              onClick={() => setSelectedBhk(bhk)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                selectedBhk === bhk
                  ? 'bg-indigo-500/20 border-indigo-500 text-indigo-300'
                  : 'bg-[#1A2234] border-slate-800 text-slate-400'
              }`}
            >
              {bhk === 'All' ? 'Any BHK' : `${bhk} BHK`}
            </button>
          ))}
        </div>
      </div>

      {/* Property Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((prop) => (
          <div
            key={prop.id}
            className="bg-[#101623] border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 transition-all flex flex-col group shadow-xl"
          >
            {/* Image Header with Badges */}
            <div className="relative aspect-[16/10] overflow-hidden bg-slate-900">
              <img
                src={prop.imageUrl}
                alt={prop.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-black/70 backdrop-blur-md text-emerald-400 border border-emerald-500/40 flex items-center space-x-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Trust Score: {prop.trustScore}%</span>
                </span>
                <span
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider backdrop-blur-md border ${
                    prop.priceHealth === 'Underpriced'
                      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/30'
                      : 'bg-indigo-950/80 text-indigo-300 border-indigo-500/30'
                  }`}
                >
                  {prop.priceHealth}
                </span>
              </div>

              <div className="absolute bottom-3 right-3">
                <span className="px-2.5 py-1 rounded-lg text-[10px] font-medium bg-black/60 backdrop-blur-md text-slate-300 flex items-center space-x-1">
                  <Compass className="w-3 h-3 text-amber-400" />
                  <span>{prop.facing}</span>
                </span>
              </div>
            </div>

            {/* Body */}
            <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xl font-extrabold text-white">{prop.price}</span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    ₹{Math.round(prop.priceRaw / prop.sqft).toLocaleString('en-IN')}/sq.ft
                  </span>
                </div>
                <h3 className="font-bold text-sm text-slate-100 mt-1 line-clamp-1 group-hover:text-indigo-300 transition-colors">
                  {prop.title}
                </h3>
                <p className="text-xs text-slate-400 flex items-center space-x-1 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="truncate">{prop.locality}, {prop.city}</span>
                </p>

                {/* Specs */}
                <div className="grid grid-cols-3 gap-2 mt-3 p-2 rounded-xl bg-[#1A2234] border border-slate-800 text-slate-300 text-xs">
                  <div className="flex items-center space-x-1.5 justify-center">
                    <Bed className="w-3.5 h-3.5 text-slate-400" />
                    <span>{prop.beds} Beds</span>
                  </div>
                  <div className="flex items-center space-x-1.5 justify-center border-x border-slate-700/60">
                    <Bath className="w-3.5 h-3.5 text-slate-400" />
                    <span>{prop.baths} Baths</span>
                  </div>
                  <div className="flex items-center space-x-1.5 justify-center">
                    <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>{prop.sqft} sqft</span>
                  </div>
                </div>

                {/* Sach Wala Ghar Ground Truth Indicator */}
                <div className="mt-3 p-2 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Sach Wala Ghar:</span>
                  <div className="flex items-center space-x-3 text-slate-300 font-medium">
                    <span>💧 Paani {prop.waterRating}/5</span>
                    <span>⚡ Power {prop.powerRating}/5</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80">
                <button
                  onClick={() => {
                    setActiveProperty(prop);
                    setShowPassportModal(true);
                  }}
                  className="py-2 px-3 rounded-xl bg-[#1A2234] hover:bg-[#222C42] border border-slate-700 text-xs font-semibold text-slate-200 flex items-center justify-center space-x-1.5 active:scale-95 transition-transform"
                >
                  <QrCode className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Passport QR</span>
                </button>

                <button
                  onClick={() => {
                    setActiveProperty(prop);
                    setShowCostModal(true);
                  }}
                  className="py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center justify-center space-x-1.5 shadow-md shadow-indigo-600/30 active:scale-95 transition-transform"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>All-In Cost</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Property Passport Modal */}
      {showPassportModal && activeProperty && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#101623] border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-white text-base">Property Passport™</h3>
              </div>
              <button
                onClick={() => setShowPassportModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="p-3 bg-[#1A2234] rounded-2xl border border-slate-800">
              <h4 className="font-bold text-sm text-slate-100">{activeProperty.title}</h4>
              <p className="text-xs text-slate-400">{activeProperty.locality}, {activeProperty.city}</p>
            </div>

            {/* Checklist */}
            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-slate-200 font-medium">30-Year Encumbrance Certificate (EC)</span>
                </div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase">Clear Title</span>
              </div>

              <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-slate-200 font-medium">Occupation Certificate (OC / CC)</span>
                </div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase">Verified</span>
              </div>

              <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-slate-200 font-medium">Co-op Society Dues & NOC</span>
                </div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase">₹0 Dues</span>
              </div>

              <div className="p-3 rounded-xl bg-indigo-950/20 border border-indigo-500/30 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  <span className="text-slate-200 font-medium">RERA Registration Authority</span>
                </div>
                <span className="text-[10px] font-mono text-indigo-300">{activeProperty.reraId || 'Verified Local'}</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 text-center italic">
              Evidence validated via sub-registrar digital extracts and verified partner legal reviews.
            </p>
          </div>
        </div>
      )}

      {/* All-In Cost Modal */}
      {showCostModal && activeProperty && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#101623] border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Calculator className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-white text-base">All-In Acquisition Cost</h3>
              </div>
              <button
                onClick={() => setShowCostModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="p-4 bg-[#1A2234] rounded-2xl border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-700/60">
                <span className="text-slate-400">Agreed Property Price:</span>
                <span className="font-bold text-white">{activeProperty.price}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-700/60">
                <span className="text-slate-400">State Stamp Duty (6%):</span>
                <span className="font-medium text-slate-200">₹{(activeProperty.priceRaw * 0.06).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-700/60">
                <span className="text-slate-400">Sub-Registrar Registration Fee:</span>
                <span className="font-medium text-slate-200">₹50,000</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-700/60">
                <span className="text-slate-400">Legal Title Search + Opinion:</span>
                <span className="font-medium text-slate-200">₹35,000</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-700/60">
                <span className="text-slate-400">Society Share Transfer Charges:</span>
                <span className="font-medium text-slate-200">₹50,000</span>
              </div>
              <div className="flex justify-between pt-2 text-sm font-extrabold text-indigo-400">
                <span>Total Net Outflow:</span>
                <span>₹{(activeProperty.priceRaw * 1.06 + 135000).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 text-center">
              "No hidden surprise fee policy." Exact calculation according to state government gazettes.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
