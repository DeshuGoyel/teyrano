import React, { useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  CreditCard,
  Building2,
  Scale,
  Globe2,
  ShieldCheck,
  Sparkles,
  PieChart,
  ArrowUpRight,
  Zap,
  BarChart3,
  Percent,
  CheckCircle2,
  Coins,
} from 'lucide-react';

export const MonetizationEngineView: React.FC = () => {
  // Interactive Simulation Sliders
  const [activeAgents, setActiveAgents] = useState(250);
  const [dealsClosedMonthly, setDealsClosedMonthly] = useState(40);
  const [avgDealSizeCr, setAvgDealSizeCr] = useState(2.2); // in Crores INR
  const [mortgagePenetrationPct, setMortgagePenetrationPct] = useState(65); // 65% deals take home loan
  const [nriClientsMonthly, setNriClientsMonthly] = useState(15);

  // Revenue Stream Computations (Monthly)
  // 1. Agent Subscriptions: 70% on Pro (₹999/mo), 30% on Elite (₹4,999/mo)
  const agentSubRevenue = Math.round(
    activeAgents * (0.7 * 999 + 0.3 * 4999)
  );

  // 2. Qualified Lead Credits: avg 12 leads per agent @ ₹450 per verified lead
  const leadCreditRevenue = Math.round(activeAgents * 12 * 450);

  // 3. Deal Room & Escrow Coordination Fee: 0.35% on closed transaction value
  const totalGMV = dealsClosedMonthly * avgDealSizeCr * 10000000;
  const transactionFeeRevenue = Math.round(totalGMV * 0.0035);

  // 4. Regulated Bank DSA Mortgage Payout: 0.65% on loan disbursements (avg 75% LTV on mortgaged deals)
  const mortgagedDealsCount = dealsClosedMonthly * (mortgagePenetrationPct / 100);
  const totalLoanDisbursed = mortgagedDealsCount * (avgDealSizeCr * 10000000 * 0.75);
  const bankDsaRevenue = Math.round(totalLoanDisbursed * 0.0065);

  // 5. Legal Conveyancing & Title Audit Packages: ₹25,000 per deal
  const legalAuditRevenue = dealsClosedMonthly * 25000;

  // 6. Global Investor / NRI Concierge Retainer: ₹75,000 ($900) per overseas buyer
  const nriConciergeRevenue = nriClientsMonthly * 75000;

  // Total Monthly Platform Revenue & Annualized Run Rate
  const totalMonthlyGross =
    agentSubRevenue +
    leadCreditRevenue +
    transactionFeeRevenue +
    bankDsaRevenue +
    legalAuditRevenue +
    nriConciergeRevenue;

  const annualRunRateARR = totalMonthlyGross * 12;

  // Estimated Operational Costs: Cloud/AI (12%), Verification/Field Ops (18%), Support (8%)
  const grossMarginPct = 68.5;
  const monthlyNetProfit = Math.round(totalMonthlyGross * (grossMarginPct / 100));

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#D4AF37]/20 text-[#E6CA65] border border-[#D4AF37]/40 uppercase tracking-wider flex items-center space-x-1 font-mono">
              <Coins className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Capital & Monetization Engine</span>
            </span>
            <span className="text-xs text-slate-400">
              6 Diversified Cashflow Streams • Zero Pay-to-Rank Dependency
            </span>
          </div>
          <h2 className="text-2xl font-bold font-display tracking-tight text-white mt-1">
            Platform Revenue Architecture & Unit Economics
          </h2>
          <p className="text-xs text-slate-400 font-sans max-w-2xl">
            Free unlimited listings guarantee high truthful supply. Revenue is generated purely from
            high-margin software subscriptions, transaction coordination, regulated lender DSA payouts,
            and managed legal due diligence.
          </p>
        </div>

        {/* Global Currency Conversion Toggle */}
        <div className="bg-[#161D2B] p-2 rounded-2xl border border-slate-800 flex items-center space-x-2">
          <span className="text-[11px] text-slate-400 font-medium px-2">Display Mode:</span>
          <span className="px-3 py-1 rounded-xl text-xs font-bold bg-[#D4AF37] text-black shadow-lg shadow-[#D4AF37]/20 font-mono">
            INR (₹ Crores)
          </span>
          <span className="px-3 py-1 rounded-xl text-xs font-semibold text-slate-400 font-mono">
            USD ($ Million)
          </span>
        </div>
      </div>

      {/* Top Telemetry KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-3xl bg-[#101520] border border-slate-800 relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 w-24 h-24 bg-[#D4AF37]/5 rounded-bl-full pointer-events-none" />
          <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block font-sans">
            Total Monthly Revenue
          </span>
          <div className="text-2xl font-black text-white font-mono mt-1">
            ₹ {(totalMonthlyGross / 100000).toFixed(2)} Lakhs
          </div>
          <span className="text-[11px] text-emerald-400 font-medium flex items-center space-x-1 mt-1 font-mono">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>${(totalMonthlyGross / 8600000).toFixed(2)}M / mo equiv</span>
          </span>
        </div>

        <div className="p-4 rounded-3xl bg-[#101520] border border-slate-800 relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-bl-full pointer-events-none" />
          <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block font-sans">
            Annual Run Rate (ARR)
          </span>
          <div className="text-2xl font-black text-[#D4AF37] font-mono mt-1">
            ₹ {(annualRunRateARR / 10000000).toFixed(2)} Crores
          </div>
          <span className="text-[11px] text-slate-400 font-mono block mt-1">
            Targeting $3.8M ARR at 500 agents
          </span>
        </div>

        <div className="p-4 rounded-3xl bg-[#101520] border border-slate-800 relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-bl-full pointer-events-none" />
          <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block font-sans">
            Net Operating Margin
          </span>
          <div className="text-2xl font-black text-emerald-400 font-mono mt-1">
            {grossMarginPct}% Net
          </div>
          <span className="text-[11px] text-slate-400 font-mono block mt-1">
            ₹ {(monthlyNetProfit / 100000).toFixed(2)}L monthly free cashflow
          </span>
        </div>

        <div className="p-4 rounded-3xl bg-[#101520] border border-slate-800 relative overflow-hidden shadow-xl">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-bl-full pointer-events-none" />
          <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block font-sans">
            Monthly GMV Facilitated
          </span>
          <div className="text-2xl font-black text-white font-mono mt-1">
            ₹ {(totalGMV / 10000000).toFixed(1)} Cr
          </div>
          <span className="text-[11px] text-slate-400 font-mono block mt-1">
            {dealsClosedMonthly} closed transactions
          </span>
        </div>
      </div>

      {/* Main Interactive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: The 6 Income Streams Breakdown */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-6 rounded-3xl bg-[#101520] border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <BarChart3 className="w-5 h-5 text-[#D4AF37]" />
                <h3 className="font-bold text-base text-white font-display">
                  Active Revenue Streams Matrix
                </h3>
              </div>
              <span className="text-xs text-slate-400 font-mono">6 Independent P&L Pillars</span>
            </div>

            <div className="space-y-3">
              {/* Stream 1 */}
              <div className="p-4 rounded-2xl bg-[#161D2B] border border-slate-800 flex items-center justify-between hover:border-[#D4AF37]/50 transition-colors">
                <div className="flex items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/10 flex items-center justify-center text-[#D4AF37]">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white flex items-center space-x-2">
                      <span>Broker OS Subscriptions</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                        SaaS Recurring
                      </span>
                    </h4>
                    <p className="text-xs text-slate-400">
                      Pro (₹999/mo) & Elite (₹4,999/mo) tiers for local brokers and team seats.
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-base font-extrabold text-[#D4AF37] font-mono block">
                    ₹ {(agentSubRevenue / 1000).toLocaleString('en-IN')} K
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {activeAgents} active brokers
                  </span>
                </div>
              </div>

              {/* Stream 2 */}
              <div className="p-4 rounded-2xl bg-[#161D2B] border border-slate-800 flex items-center justify-between hover:border-[#D4AF37]/50 transition-colors">
                <div className="flex items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white flex items-center space-x-2">
                      <span>Qualified Lead Credits & Auction</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono">
                        Pay-Per-Match
                      </span>
                    </h4>
                    <p className="text-xs text-slate-400">
                      Verified phone/intent leads matched from AI Voice Chat and Wanted waitlist.
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-base font-extrabold text-white font-mono block">
                    ₹ {(leadCreditRevenue / 1000).toLocaleString('en-IN')} K
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">@ ₹450 / lead</span>
                </div>
              </div>

              {/* Stream 3 */}
              <div className="p-4 rounded-2xl bg-[#161D2B] border border-slate-800 flex items-center justify-between hover:border-[#D4AF37]/50 transition-colors">
                <div className="flex items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white flex items-center space-x-2">
                      <span>Deal Room & Escrow Coordination</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
                        0.35% Take-Rate
                      </span>
                    </h4>
                    <p className="text-xs text-slate-400">
                      Software facilitation fee for stage-gated milestones, document vault & close.
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-base font-extrabold text-emerald-400 font-mono block">
                    ₹ {(transactionFeeRevenue / 100000).toFixed(2)} Lakhs
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    On ₹{(totalGMV / 10000000).toFixed(1)} Cr GMV
                  </span>
                </div>
              </div>

              {/* Stream 4 */}
              <div className="p-4 rounded-2xl bg-[#161D2B] border border-slate-800 flex items-center justify-between hover:border-[#D4AF37]/50 transition-colors">
                <div className="flex items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white flex items-center space-x-2">
                      <span>Regulated Bank Mortgage DSA Payout</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono">
                        0.65% Commission
                      </span>
                    </h4>
                    <p className="text-xs text-slate-400">
                      Direct partnership with HDFC, ICICI, SBI, and international mortgage desks.
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-base font-extrabold text-purple-300 font-mono block">
                    ₹ {(bankDsaRevenue / 100000).toFixed(2)} Lakhs
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {mortgagedDealsCount.toFixed(0)} disbursed loans
                  </span>
                </div>
              </div>

              {/* Stream 5 */}
              <div className="p-4 rounded-2xl bg-[#161D2B] border border-slate-800 flex items-center justify-between hover:border-[#D4AF37]/50 transition-colors">
                <div className="flex items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400">
                    <Scale className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white flex items-center space-x-2">
                      <span>Legal Title Audit & Conveyancing</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono">
                        ₹25K / File
                      </span>
                    </h4>
                    <p className="text-xs text-slate-400">
                      Partner conveyancer sign-off, 30-yr EC report & SRO appointment concierge.
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-base font-extrabold text-amber-300 font-mono block">
                    ₹ {(legalAuditRevenue / 100000).toFixed(2)} Lakhs
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {dealsClosedMonthly} audits executed
                  </span>
                </div>
              </div>

              {/* Stream 6 */}
              <div className="p-4 rounded-2xl bg-[#161D2B] border border-slate-800 flex items-center justify-between hover:border-[#D4AF37]/50 transition-colors">
                <div className="flex items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-400">
                    <Globe2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-white flex items-center space-x-2">
                      <span>Global NRI Concierge & Remote Closes</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 font-mono">
                        $900 / Deal Retainer
                      </span>
                    </h4>
                    <p className="text-xs text-slate-400">
                      Cross-border Dubai/UK/US NRI concierge with remote e-notarization & FEMA handling.
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-base font-extrabold text-teal-300 font-mono block">
                    ₹ {(nriConciergeRevenue / 100000).toFixed(2)} Lakhs
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {nriClientsMonthly} cross-border clients
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Live Financial Interactive Simulator */}
        <div className="space-y-4">
          <div className="p-6 rounded-3xl bg-[#101520] border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-800">
              <TrendingUp className="w-5 h-5 text-[#D4AF37]" />
              <h3 className="font-bold text-base text-white font-display">
                Real-Time Unit Economics Simulator
              </h3>
            </div>
            <p className="text-xs text-slate-400">
              Adjust parameters below to model growth, micro-market liquidity, and operational cashflow.
            </p>

            <div className="space-y-4 text-xs">
              {/* Slider 1 */}
              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Active Subscribed Agents:</span>
                  <strong className="text-[#D4AF37] font-mono">{activeAgents} brokers</strong>
                </div>
                <input
                  type="range"
                  min="50"
                  max="2000"
                  step="25"
                  value={activeAgents}
                  onChange={(e) => setActiveAgents(Number(e.target.value))}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                />
              </div>

              {/* Slider 2 */}
              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Deals Closed Monthly:</span>
                  <strong className="text-white font-mono">{dealsClosedMonthly} deals</strong>
                </div>
                <input
                  type="range"
                  min="5"
                  max="300"
                  step="5"
                  value={dealsClosedMonthly}
                  onChange={(e) => setDealsClosedMonthly(Number(e.target.value))}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                />
              </div>

              {/* Slider 3 */}
              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Average Ticket Size:</span>
                  <strong className="text-white font-mono">₹ {avgDealSizeCr.toFixed(1)} Cr</strong>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="15"
                  step="0.5"
                  value={avgDealSizeCr}
                  onChange={(e) => setAvgDealSizeCr(Number(e.target.value))}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                />
              </div>

              {/* Slider 4 */}
              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Bank Loan Penetration:</span>
                  <strong className="text-white font-mono">{mortgagePenetrationPct}%</strong>
                </div>
                <input
                  type="range"
                  min="20"
                  max="90"
                  step="5"
                  value={mortgagePenetrationPct}
                  onChange={(e) => setMortgagePenetrationPct(Number(e.target.value))}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                />
              </div>

              {/* Slider 5 */}
              <div>
                <div className="flex justify-between text-slate-300 mb-1">
                  <span>Monthly NRI Clients:</span>
                  <strong className="text-white font-mono">{nriClientsMonthly} investors</strong>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={nriClientsMonthly}
                  onChange={(e) => setNriClientsMonthly(Number(e.target.value))}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                />
              </div>

              {/* Summary Box */}
              <div className="p-4 rounded-2xl bg-[#161D2B] border border-[#D4AF37]/30 space-y-2 mt-4">
                <span className="text-[11px] font-bold text-[#D4AF37] uppercase tracking-wider block font-mono">
                  Monthly Net Take Summary
                </span>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400">Gross Billings:</span>
                  <span className="font-bold text-white font-mono">
                    ₹ {(totalMonthlyGross / 100000).toFixed(2)} Lakhs
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400">Direct Ops / Verification Costs:</span>
                  <span className="text-rose-400 font-mono">
                    - ₹ {((totalMonthlyGross * 0.315) / 100000).toFixed(2)} Lakhs
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-slate-700 text-sm font-extrabold">
                  <span className="text-emerald-400">Operating Net Profit:</span>
                  <span className="text-emerald-300 font-mono">
                    ₹ {(monthlyNetProfit / 100000).toFixed(2)} Lakhs
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
