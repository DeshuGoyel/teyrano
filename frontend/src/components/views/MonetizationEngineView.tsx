import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { api, API_BASE_URL } from '../../services/apiClient';
import { WalletInfo } from '../../types/api';
import {
  AlertTriangle,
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
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0F5C48]/20 text-[#0B4738] border border-[#0F5C48]/40 uppercase tracking-wider flex items-center space-x-1 font-mono">
            <Coins className="w-3.5 h-3.5 text-[#0F5C48]" />
            <span>Billing & Revenue Model</span>
          </span>
        </div>
        <h2 className="text-2xl font-bold font-display tracking-tight text-[#15171A] mt-1">
          Plan, Credits & Unit Economics
        </h2>
        <p className="text-xs text-[#5F646D] font-sans max-w-3xl">
          Your plan and promotion credits are read live from this workspace. The revenue figures further down are a
          model you drive with the assumptions panel — they are not bookings, settled revenue, or platform GMV.
        </p>
      </div>

      {/* Real billing state */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#E6E3DC] space-y-3 shadow-xl">
          <div className="flex items-center justify-between pb-2 border-b border-[#E6E3DC]">
            <div className="flex items-center space-x-2">
              <Coins className="w-4 h-4 text-[#0F5C48]" />
              <h3 className="font-bold text-sm text-[#15171A]">Current plan</h3>
            </div>
          </div>
          <div className="text-2xl font-black text-[#15171A] capitalize font-mono">
            {currentWorkspace?.plan ?? 'no workspace'}
          </div>
          <p className="text-[11px] text-[#5F646D]">
            Plan changes are a billing action applied by a platform administrator. Subscription checkout is served by{' '}
            <span className="font-mono">{API_BASE_URL}/payments/subscribe</span> and returns an explicitly
            &quot;simulated&quot; order whenever gateway keys are absent.
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#E6E3DC] space-y-3 shadow-xl">
          <div className="flex items-center justify-between pb-2 border-b border-[#E6E3DC]">
            <div className="flex items-center space-x-2">
              <Wallet className="w-4 h-4 text-[#0F5C48]" />
              <h3 className="font-bold text-sm text-[#15171A]">Promotion credits</h3>
            </div>
            <button
              type="button"
              onClick={loadWallet}
              className="text-[11px] px-2 py-1 rounded-lg bg-[#F1EFEA] hover:bg-[#F1EFEA] text-[#3D4148] font-semibold flex items-center space-x-1"
            >
              <RefreshCw className={`w-3 h-3 ${walletLoading ? 'animate-spin' : ''}`} />
              <span>Reload</span>
            </button>
          </div>
          {walletError && (
            <div className="p-2.5 rounded-lg bg-[#FBEAE7] border border-[#E7BDB7] text-[11px] text-[#B4362B] flex items-start space-x-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{walletError}</span>
            </div>
          )}
          <div className="text-2xl font-black text-[#15171A] font-mono">
            {wallet ? wallet.balance : walletError ? '—' : '…'}
          </div>
          <p className="text-[11px] text-[#5F646D]">
            One credit buys one promotion-day; a bid only decides placement priority among already-paid listings.
            Credits move only through the server-side ledger.
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#E6E3DC] space-y-3 shadow-xl">
          <div className="flex items-center justify-between pb-2 border-b border-[#E6E3DC]">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-[#0F5C48]" />
              <h3 className="font-bold text-sm text-[#15171A]">Escrow stance</h3>
            </div>
          </div>
          <p className="text-[11px] text-[#5F646D]">
            The platform is non-custodial. Token deposits are verified against the payment gateway (Razorpay with an
            HMAC signature, Stripe by event), and a hold can only be released once every registry condition is
            verified and a platform escrow officer signs the release.
          </p>
          <p className="text-[11px] text-[#5F646D]">
            No platform fee is charged on escrow today; the facilitation line in the model below is an assumption, not
            an invoice.
          </p>
        </div>
      </div>

      {/* Credit ledger */}
      <div className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#E6E3DC] space-y-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 border-b border-[#E6E3DC]">
          <div className="flex items-center space-x-2">
            <CreditCard className="w-4 h-4 text-[#0F5C48]" />
            <h3 className="font-bold text-sm text-[#15171A]">Recent credit ledger</h3>
          </div>
          <span className="text-[11px] text-[#5F646D] font-mono">
            {wallet ? `${wallet.transactions.length} entries` : 'workspace scoped'}
          </span>
        </div>
        {walletLoading && !wallet && <p className="text-xs text-[#5F646D]">Loading the ledger…</p>}
        {wallet && wallet.transactions.length === 0 && (
          <p className="text-xs text-[#5F646D]">
            No credit movements in this workspace yet. A top-up in this deployment is recorded as simulated; there is
            no live card capture behind it.
          </p>
        )}
        <div className="space-y-1.5 max-h-64 overflow-y-auto">
          {wallet?.transactions.map((txn) => (
            <div
              key={txn.id}
              className="p-2.5 rounded-lg bg-[#F1EFEA] border border-[#E6E3DC] text-xs flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <span className="text-[#2A2E34] font-semibold block truncate">{txn.reason}</span>
                <span className="text-[10px] text-[#5F646D] block font-mono">
                  {txn.reference_type ?? 'ledger'}
                  {txn.created_at ? ` · ${new Date(txn.created_at).toLocaleString()}` : ''}
                </span>
              </div>
              <div className="text-right shrink-0">
                <span
                  className={`font-mono font-bold block ${
                    txn.kind === 'credit' ? 'text-[#0F5C48]' : 'text-[#B4362B]'
                  }`}
                >
                  {txn.kind === 'credit' ? '+' : '−'}
                  {txn.amount}
                </span>
                <span className="text-[10px] text-[#5F646D] font-mono">balance {txn.balance_after}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Simulation banner */}
      <div className="p-4 rounded-2xl bg-[#FCF2E2] border border-[#EBD3A8] text-xs text-[#8A5200] flex items-start space-x-2">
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
          <div className="p-6 rounded-3xl bg-[#FFFFFF] border border-[#E6E3DC] space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E6E3DC]">
              <div className="flex items-center space-x-2">
                <BarChart3 className="w-5 h-5 text-[#0F5C48]" />
                <h3 className="font-bold text-base text-[#15171A] font-display">Modelled revenue streams</h3>
              </div>
              <span className="text-xs text-[#5F646D] font-mono">6 assumptions</span>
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
          <div className="p-6 rounded-3xl bg-[#FFFFFF] border border-[#E6E3DC] space-y-4 shadow-xl">
            <div className="flex items-center space-x-2 pb-3 border-b border-[#E6E3DC]">
              <TrendingUp className="w-5 h-5 text-[#0F5C48]" />
              <h3 className="font-bold text-base text-[#15171A] font-display">Model assumptions</h3>
            </div>
            <p className="text-xs text-[#5F646D]">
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

            <div className="p-4 rounded-2xl bg-[#F1EFEA] border border-[#0F5C48]/30 space-y-2 mt-4">
              <span className="text-[11px] font-bold text-[#0F5C48] uppercase tracking-wider block font-mono">
                Model output
              </span>
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#5F646D]">Modelled gross:</span>
                <span className="font-bold text-[#15171A] font-mono">
                  ₹ {(totalMonthlyGross / 100000).toFixed(2)} L
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#5F646D]">Assumed cost of delivery:</span>
                <span className="text-[#B4362B] font-mono">
                  − ₹ {((totalMonthlyGross * (1 - ASSUMED_MARGIN_PCT / 100)) / 100000).toFixed(2)} L
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-[#E6E3DC] text-sm font-extrabold">
                <span className="text-[#0F5C48]">Modelled margin:</span>
                <span className="text-[#0B4738] font-mono">
                  ₹ {(monthlyMargin / 100000).toFixed(2)} L
                </span>
              </div>
              <p className="text-[10px] text-[#5F646D] pt-2 border-t border-[#E6E3DC]">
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
  <div className="p-4 rounded-3xl bg-[#FFFFFF] border border-[#E6E3DC] shadow-xl">
    <span className="text-[11px] uppercase font-bold text-[#5F646D] tracking-wider block">{label}</span>
    <div
      className={`text-2xl font-black font-mono mt-1 ${
        tone === 'gold' ? 'text-[#0F5C48]' : tone === 'emerald' ? 'text-[#0F5C48]' : 'text-[#15171A]'
      }`}
    >
      {value}
    </div>
    <span className="text-[11px] text-[#5F646D] block mt-1 font-mono">{hint}</span>
  </div>
);

const TONES: Record<string, string> = {
  gold: 'bg-[#0F5C48]/10 text-[#0F5C48]',
  blue: 'bg-[#E6F4F1] text-[#0F766E]',
  emerald: 'bg-[#E3F0EB] text-[#0F5C48]',
  purple: 'bg-[#E6F4F1] text-[#0F766E]',
  amber: 'bg-[#FCF2E2] text-[#9A5B00]',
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
  <div className="p-4 rounded-2xl bg-[#F1EFEA] border border-[#E6E3DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div className="flex items-start space-x-3.5">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TONES[tone]}`}>{icon}</div>
      <div>
        <h4 className="font-bold text-sm text-[#15171A] flex flex-wrap items-center gap-2">
          <span>{title}</span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-[#F1EFEA] text-[#3D4148] font-mono border border-[#E6E3DC]">
            {badge}
          </span>
        </h4>
        <p className="text-xs text-[#5F646D]">{description}</p>
      </div>
    </div>
    <div className="text-right shrink-0">
      <span className="text-base font-extrabold text-[#15171A] font-mono block">{value}</span>
      <span className="text-[11px] text-[#5F646D] font-mono">{meta}</span>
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
    <div className="flex justify-between text-[#3D4148] mb-1 text-xs">
      <span>{label}</span>
      <strong className="text-[#0B4738] font-mono">{value}</strong>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={raw}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-[#0F5C48] cursor-pointer"
    />
  </div>
);
