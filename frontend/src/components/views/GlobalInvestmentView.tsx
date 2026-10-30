import React, { useState } from 'react';
import {
  Coins,
  TrendingUp,
  Building2,
  Globe2,
  ShieldCheck,
  CheckCircle2,
  FileText,
  DollarSign,
  ArrowUpRight,
  PieChart,
  Percent,
  Sparkles,
} from 'lucide-react';

interface FractionalAsset {
  id: string;
  name: string;
  type: string;
  location: string;
  country: string;
  assetValue: string;
  rentalYieldNet: number;
  minTicket: string;
  fundedPct: number;
  tenant: string;
  leaseTermYears: number;
  structure: 'SEBI SM-REIT SPV' | 'DIFC Cat-3C SPV' | 'UK Regulated LP';
  image: string;
}

const mockAssets: FractionalAsset[] = [
  {
    id: 'spv-1',
    name: 'CyberCity Grade-A Tech Campus (Tower C)',
    type: 'Commercial Office IT Park',
    location: 'CyberHub, Gurugram',
    country: 'India',
    assetValue: '₹ 84.0 Cr',
    rentalYieldNet: 8.85,
    minTicket: '₹ 5,000',
    fundedPct: 82,
    tenant: 'Fortune 50 MNC (12-yr triple net lease)',
    leaseTermYears: 12,
    structure: 'SEBI SM-REIT SPV',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'spv-2',
    name: 'DIFC Gateway Financial Tower Suites',
    type: 'Prime Institutional Office',
    location: 'DIFC, Dubai',
    country: 'UAE',
    assetValue: 'AED 38.5M',
    rentalYieldNet: 7.9,
    minTicket: 'AED 2,500 ($680)',
    fundedPct: 94,
    tenant: 'Tier-1 Hedge Fund & Advisory',
    leaseTermYears: 9,
    structure: 'DIFC Cat-3C SPV',
    image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'spv-3',
    name: 'Canary Wharf Prime Logistics Depot',
    type: 'E-Commerce Last-Mile Fulfillment',
    location: 'London East Corridor',
    country: 'UK',
    assetValue: '£ 14.2M',
    rentalYieldNet: 6.75,
    minTicket: '£ 500',
    fundedPct: 68,
    tenant: 'Global Logistics Major',
    leaseTermYears: 15,
    structure: 'UK Regulated LP',
    image: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80',
  },
];

export const GlobalInvestmentView: React.FC = () => {
  const [selectedAsset, setSelectedAsset] = useState<FractionalAsset | null>(null);
  const [investmentAmount, setInvestmentAmount] = useState('25000');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#D4AF37]/20 text-[#E6CA65] border border-[#D4AF37]/40 uppercase tracking-wider font-mono flex items-center space-x-1">
              <Globe2 className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Fractional SPV & NRI Capital Desk</span>
            </span>
            <span className="text-xs text-slate-400">Institutional Real Estate from ₹5,000 / $100</span>
          </div>
          <h2 className="text-2xl font-bold font-display tracking-tight text-white mt-1">
            Global Commercial Asset Syndication
          </h2>
          <p className="text-xs text-slate-400">
            Regulated Special Purpose Vehicle (SPV) structures under SEBI SM-REIT & DIFC guidelines with monthly rent distribution.
          </p>
        </div>

        <div className="flex items-center space-x-3 bg-[#161D2B] p-2 rounded-2xl border border-slate-800 text-xs">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">Weighted Yield</span>
            <span className="font-extrabold text-emerald-400 font-mono text-sm">8.15% Net Annually</span>
          </div>
          <div className="border-l border-slate-700 pl-3">
            <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">Total Syndicated</span>
            <span className="font-extrabold text-[#D4AF37] font-mono text-sm">₹ 142.7 Cr</span>
          </div>
        </div>
      </div>

      {/* Asset Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {mockAssets.map((asset) => (
          <div
            key={asset.id}
            className="bg-[#101520] border border-slate-800 rounded-3xl overflow-hidden hover:border-[#D4AF37]/50 transition-all flex flex-col shadow-xl group"
          >
            <div className="relative aspect-[16/9] overflow-hidden bg-slate-900">
              <img
                src={asset.image}
                alt={asset.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute top-3 left-3">
                <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-black/80 backdrop-blur-md text-[#D4AF37] border border-[#D4AF37]/40 font-mono">
                  {asset.structure}
                </span>
              </div>
              <div className="absolute bottom-3 right-3">
                <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-950/80 backdrop-blur-md text-emerald-300 border border-emerald-500/30 font-mono">
                  {asset.rentalYieldNet}% Net Yield
                </span>
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div>
                <span className="text-xs text-slate-400 font-medium">{asset.type} • {asset.location}</span>
                <h3 className="font-bold text-base text-white font-display mt-0.5 line-clamp-1">{asset.name}</h3>

                <div className="p-3 bg-[#161D2B] rounded-2xl border border-slate-800 mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Anchor Tenant:</span>
                    <span className="font-bold text-slate-200 line-clamp-1">{asset.tenant}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Lease Lock-in:</span>
                    <span className="font-bold text-white font-mono">{asset.leaseTermYears} Years Triple-Net</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Min Investment:</span>
                    <span className="font-bold text-[#D4AF37] font-mono">{asset.minTicket}</span>
                  </div>
                </div>

                {/* Funding Progress Bar */}
                <div className="mt-4 space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-slate-400">Syndication Progress:</span>
                    <span className="text-emerald-400 font-bold">{asset.fundedPct}% Subscribed</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#D4AF37] to-emerald-400 rounded-full"
                      style={{ width: `${asset.fundedPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedAsset(asset)}
                className="w-full py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#B8860B] text-black font-bold text-xs shadow-lg shadow-[#D4AF37]/20 flex items-center justify-center space-x-1.5 font-mono"
              >
                <span>Invest via Regulated SPV</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Regulatory Disclaimers */}
      <div className="p-4 rounded-2xl bg-[#101520] border border-slate-800 text-[11px] text-slate-400 space-y-1">
        <strong className="text-slate-300 block">Statutory Regulatory & FEMA Compliance:</strong>
        <p>
          Fractional units are held via SEBI-registered Small & Medium Real Estate Investment Trust (SM-REIT) Special Purpose Vehicles in India, and DIFC-regulated Cat-3C structures in UAE. Returns are subject to tenant occupancy and market conditions. All cross-border remittances comply with RBI Master Directions on FEMA (Inward Remittance & Repatriation to NRE/FCNR accounts).
        </p>
      </div>
    </div>
  );
};
