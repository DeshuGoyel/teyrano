import React, { useState } from 'react';
import { useApp, NavTab } from '../../context/AppContext';
import { AureliaRole, GlobalHub, CurrencyCode } from '../../types/propertyOS';
import {
  LayoutDashboard,
  FolderGit2,
  FileText,
  Settings,
  ChevronDown,
  Menu,
  X,
  Sparkles,
  Building2,
  Bot,
  Kanban,
  Handshake,
  DollarSign,
  Users2,
  ShieldCheck,
  TrendingUp,
  Globe2,
  Check,
  BadgePercent,
  Lock,
} from 'lucide-react';

interface AppShellProps {
  children: React.ReactNode;
}

interface NavItemDef {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  tag?: string;
  highlight?: boolean;
  isGold?: boolean;
}

interface NavSectionDef {
  title: string;
  items: NavItemDef[];
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    user,
    aureliaRole,
    setAureliaRole,
    selectedHub,
    setSelectedHub,
    selectedCurrency,
    setSelectedCurrency,
    activeTab,
    setActiveTab,
    toast,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleSwitcherOpen, setRoleSwitcherOpen] = useState(false);
  const [hubSwitcherOpen, setHubSwitcherOpen] = useState(false);

  const hubs: { id: GlobalHub; label: string; flag: string; currency: CurrencyCode; symbol: string }[] = [
    { id: 'all', label: 'All 60+ Cities', flag: '🌐', currency: 'INR', symbol: '₹' },
    { id: 'india', label: 'India (Tier 1/2/3)', flag: '🇮🇳', currency: 'INR', symbol: '₹' },
    { id: 'uae', label: 'UAE (Dubai / AD)', flag: '🇦🇪', currency: 'AED', symbol: 'د.إ' },
    { id: 'uk', label: 'UK (London / Reg)', flag: '🇬🇧', currency: 'GBP', symbol: '£' },
    { id: 'usa', label: 'USA (NYC / Miami)', flag: '🇺🇸', currency: 'USD', symbol: '$' },
    { id: 'singapore', label: 'Singapore (Core)', flag: '🇸🇬', currency: 'SGD', symbol: 'S$' },
  ];

  const roles: { id: AureliaRole; label: string; badge: string; desc: string }[] = [
    { id: 'buyer', label: 'Buyer / Explorer', badge: 'Buyer', desc: 'Search, AI match & family room' },
    { id: 'seller', label: 'Property Owner', badge: 'Seller', desc: 'Direct listing, AVM & verification' },
    { id: 'agent', label: 'Broker / Realtor', badge: 'Agent CRM', desc: 'Lead pipeline, co-broking & MLS' },
    { id: 'builder', label: 'Developer', badge: 'Builder', desc: 'Inventory master & launch tracker' },
    { id: 'lawyer', label: 'Conveyancer', badge: 'Lawyer', desc: 'Title deed audit & search reports' },
    { id: 'lender', label: 'Mortgage Bank', badge: 'Banker', desc: 'Pre-approvals & DSA origination' },
    { id: 'investor', label: 'NRI & SPV Investor', badge: 'Investor', desc: 'Commercial yields & fractional' },
  ];

  const navSections: NavSectionDef[] = [
    {
      title: 'DISCOVERY & MATCHING',
      items: [
        { id: 'properties', label: 'Property Catalogue', icon: Building2, tag: '60+ Cities' },
        { id: 'ai-agent', label: 'Autonomous AI Agent', icon: Bot, tag: 'Voice / Chat', highlight: true },
      ],
    },
    {
      title: 'TRANSACTION & BROKER OS',
      items: [
        { id: 'crm', label: 'Broker OS & CRM', icon: Kanban, tag: 'Pipeline' },
        { id: 'deal-room', label: 'Deal Room & Escrow', icon: Handshake, tag: '6 Stages' },
      ],
    },
    {
      title: 'MONETIZATION & CAPITAL',
      items: [
        { id: 'monetization', label: 'Monetization Engine', icon: DollarSign, tag: 'Money Model', isGold: true },
        { id: 'invest', label: 'Institutional SPV & NRI', icon: TrendingUp, tag: 'High Yield' },
      ],
    },
    {
      title: 'FAMILY & TRUST SAFETY',
      items: [
        { id: 'family-room', label: 'Family Decision Room', icon: Users2, tag: 'Consensus' },
        { id: 'safety-desk', label: 'Trust, Safety & DPDP', icon: ShieldCheck, tag: '5-Tier' },
      ],
    },
    {
      title: 'TELEMETRY & SETTINGS',
      items: [
        { id: 'dashboard', label: 'Intelligence Telemetry', icon: LayoutDashboard },
        { id: 'reports', label: 'Valuation & Legal Reports', icon: FileText },
        { id: 'library', label: 'Verification Vault', icon: FolderGit2 },
        { id: 'settings', label: 'Compliance & Settings', icon: Settings },
      ],
    },
  ];

  const currentRole = roles.find((r) => r.id === aureliaRole) || roles[2];
  const currentHub = hubs.find((h) => h.id === selectedHub) || hubs[0];

  return (
    <div className="min-h-screen bg-[#090C10] text-slate-100 flex flex-col md:flex-row antialiased font-sans selection:bg-[#D4AF37]/30 selection:text-[#FFF5CC]">
      {/* Toast Notification Banner */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 max-w-sm px-4 py-3 rounded-xl border shadow-2xl bg-[#111722] border-[#D4AF37]/30 flex items-center space-x-3 transition-all animate-in fade-in slide-in-from-top-4">
          <div
            className={`w-2.5 h-2.5 rounded-full ${
              toast.type === 'error'
                ? 'bg-rose-500'
                : toast.type === 'info'
                ? 'bg-[#D4AF37]'
                : 'bg-emerald-400'
            }`}
          />
          <span className="text-sm font-medium text-slate-200">{toast.message}</span>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-72 border-r border-[#1F2737] bg-[#0C1017] h-screen sticky top-0 shrink-0 select-none">
        {/* Brand Header */}
        <div className="p-5 border-b border-[#1F2737] bg-[#0B0E15]">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#B38728] via-[#FBF5B7] to-[#AA771C] flex items-center justify-center shadow-lg shadow-[#D4AF37]/20 border border-[#D4AF37]/40">
              <span className="font-serif font-black text-black text-xl leading-none">A</span>
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <h1 className="font-serif text-lg tracking-[0.2em] font-semibold text-transparent bg-clip-text bg-gradient-to-r from-[#F7E7B4] via-[#D4AF37] to-[#AA771C]">
                  AURELIA
                </h1>
                <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-[#D4AF37]/15 text-[#E6CA65] border border-[#D4AF37]/30">
                  OS
                </span>
              </div>
              <p className="text-[10px] uppercase tracking-wider text-slate-400 mt-0.5">Autonomous AI Brokerage</p>
            </div>
          </div>
        </div>

        {/* Global Hub & Currency Bar */}
        <div className="px-4 py-3 border-b border-[#1F2737] bg-[#0E131E]/60">
          <div className="relative">
            <button
              onClick={() => {
                setHubSwitcherOpen(!hubSwitcherOpen);
                setRoleSwitcherOpen(false);
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#141B29] border border-[#263147] hover:border-[#D4AF37]/40 text-xs transition-colors"
            >
              <div className="flex items-center space-x-2 truncate">
                <span className="text-base leading-none">{currentHub.flag}</span>
                <span className="font-medium text-slate-200 truncate">{currentHub.label}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="font-mono text-[11px] font-semibold text-[#D4AF37] bg-[#D4AF37]/10 px-1.5 py-0.5 rounded">
                  {currentHub.currency}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </div>
            </button>

            {hubSwitcherOpen && (
              <div className="absolute top-full left-0 w-full mt-1.5 p-1.5 bg-[#141C2B] border border-[#2D3A54] rounded-xl shadow-2xl z-50 space-y-1">
                <span className="text-[10px] font-semibold uppercase text-slate-400 px-2 py-1 block">Select Market Hub</span>
                {hubs.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => {
                      setSelectedHub(h.id);
                      setSelectedCurrency(h.currency);
                      setHubSwitcherOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors ${
                      selectedHub === h.id
                        ? 'bg-[#D4AF37]/20 text-[#FFF5CC] font-semibold border border-[#D4AF37]/40'
                        : 'text-slate-300 hover:bg-[#1C2538]'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <span>{h.flag}</span>
                      <span>{h.label}</span>
                    </div>
                    <span className="font-mono text-[10px] text-[#D4AF37]">{h.currency} ({h.symbol})</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto custom-scrollbar">
          {navSections.map((section, sIdx) => (
            <div key={sIdx} className="space-y-1">
              <span className="text-[10px] font-bold tracking-widest text-slate-400 px-3 uppercase block">
                {section.title}
              </span>
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium transition-all group ${
                      isActive
                        ? item.isGold
                          ? 'bg-gradient-to-r from-[#946F1A] to-[#D4AF37] text-black font-bold shadow-lg shadow-[#D4AF37]/20'
                          : 'bg-[#1C2538] text-white border border-[#303E5C]'
                        : item.isGold
                        ? 'text-[#E6CA65] hover:bg-[#1E1A11] border border-[#D4AF37]/30'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-[#141C2A]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive
                          ? item.isGold
                            ? 'text-black'
                            : 'text-[#D4AF37]'
                          : item.isGold
                          ? 'text-[#D4AF37]'
                          : 'text-slate-400 group-hover:text-slate-200'
                      }`}
                    />
                    <span className="flex-1 text-left truncate">{item.label}</span>
                    {item.tag && (
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-medium ${
                          isActive && item.isGold
                            ? 'bg-black/20 text-black'
                            : item.isGold
                            ? 'bg-[#D4AF37]/20 text-[#E6CA65]'
                            : 'bg-[#1F293D] text-slate-400'
                        }`}
                      >
                        {item.tag}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer Role Switcher */}
        <div className="p-3 border-t border-[#1F2737] bg-[#0B0E15]">
          <div className="relative">
            <button
              onClick={() => {
                setRoleSwitcherOpen(!roleSwitcherOpen);
                setHubSwitcherOpen(false);
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#141B29] border border-[#27334A] hover:border-[#D4AF37]/50 text-xs transition-colors"
            >
              <div className="flex items-center space-x-2 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <div className="text-left truncate">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block leading-tight">Role Persona</span>
                  <span className="font-semibold text-slate-200 truncate block">{currentRole.label}</span>
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
            </button>

            {roleSwitcherOpen && (
              <div className="absolute bottom-full left-0 w-full mb-1.5 p-1.5 bg-[#141C2B] border border-[#2D3A54] rounded-xl shadow-2xl z-50 space-y-1">
                <span className="text-[10px] font-semibold uppercase text-slate-400 px-2 py-1 block">Toggle Workspace Role</span>
                {roles.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      setAureliaRole(r.id);
                      setRoleSwitcherOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors flex items-center justify-between ${
                      aureliaRole === r.id
                        ? 'bg-[#D4AF37]/20 text-[#FFF5CC] font-semibold border border-[#D4AF37]/40'
                        : 'text-slate-300 hover:bg-[#1C2538]'
                    }`}
                  >
                    <div>
                      <span className="font-medium block">{r.label}</span>
                      <span className="text-[10px] text-slate-400 block">{r.desc}</span>
                    </div>
                    {aureliaRole === r.id && <Check className="w-3.5 h-3.5 text-[#D4AF37]" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Navbar Header */}
        <header className="sticky top-0 z-30 bg-[#0C1017]/95 backdrop-blur-md border-b border-[#1F2737] px-4 py-3 flex items-center justify-between">
          {/* Mobile Brand & Hamburger */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl text-slate-400 hover:text-white bg-[#141B29] border border-[#27334A]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-2 md:hidden">
              <span className="font-serif font-bold text-base tracking-widest text-[#D4AF37]">AURELIA</span>
              <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-[#D4AF37]/20 text-[#E6CA65] border border-[#D4AF37]/30">OS</span>
            </div>
            {/* Desktop Path Breadcrumb */}
            <div className="hidden md:flex items-center space-x-2 text-xs text-slate-400">
              <span className="text-slate-400">Hub:</span>
              <span className="font-medium text-slate-200">{currentHub.flag} {currentHub.label}</span>
              <span>/</span>
              <span className="text-slate-400">Role:</span>
              <span className="font-semibold text-[#D4AF37]">{currentRole.label}</span>
            </div>
          </div>

          {/* Top Quick Action Bar */}
          <div className="flex items-center space-x-2.5">
            {/* Direct Money Model CTA */}
            <button
              onClick={() => setActiveTab('monetization')}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#946F1A]/40 to-[#D4AF37]/20 hover:from-[#946F1A]/60 hover:to-[#D4AF37]/40 border border-[#D4AF37]/50 text-xs font-semibold text-[#FFF5CC] shadow-sm transition-all"
            >
              <DollarSign className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span className="hidden sm:inline">Monetization Engine</span>
              <span className="sm:hidden">P&L</span>
            </button>

            {/* AI Agent Quick Trigger */}
            <button
              onClick={() => setActiveTab('ai-agent')}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-xs font-semibold text-indigo-200 transition-all"
            >
              <Bot className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden sm:inline">Ask AI Agent</span>
            </button>

            {/* Profile Avatar */}
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#B38728] to-[#AA771C] flex items-center justify-center font-bold text-xs text-black border border-[#D4AF37]/40">
              {user?.name?.slice(0, 2).toUpperCase() || 'AU'}
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full pb-24 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (<768px, fixed bottom) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0C1017]/95 backdrop-blur-lg border-t border-[#1F2737] px-3 py-1.5 flex items-center justify-around">
        {[
          { id: 'properties' as NavTab, label: 'Catalogue', icon: Building2 },
          { id: 'ai-agent' as NavTab, label: 'AI Agent', icon: Bot, highlight: true },
          { id: 'crm' as NavTab, label: 'CRM', icon: Kanban },
          { id: 'deal-room' as NavTab, label: 'Deals', icon: Handshake },
          { id: 'monetization' as NavTab, label: 'Money Model', icon: DollarSign, isGold: true },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all ${
                isActive
                  ? tab.isGold
                    ? 'text-[#D4AF37]'
                    : 'text-indigo-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
                {tab.highlight && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#D4AF37] animate-ping" />
                )}
              </div>
              <span className={`text-[10px] mt-1 font-medium ${isActive ? 'font-bold' : ''}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Slide-Up Full Drawer (<768px) */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col justify-end">
          <div className="bg-[#101623] border-t border-[#263147] rounded-t-3xl max-h-[85vh] overflow-y-auto p-5 pb-8 animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-[#1F2737]">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                <h3 className="font-serif tracking-widest text-[#D4AF37] text-sm font-semibold">AURELIA WORKSPACE</h3>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg bg-[#182030] text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile Hub Switcher */}
            <div className="py-3 border-b border-[#1F2737]">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Global Hub</span>
              <div className="grid grid-cols-3 gap-2">
                {hubs.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => {
                      setSelectedHub(h.id);
                      setSelectedCurrency(h.currency);
                    }}
                    className={`p-2 rounded-xl border text-center text-xs font-medium transition-all ${
                      selectedHub === h.id
                        ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#FFF5CC]'
                        : 'bg-[#141B29] border-[#263147] text-slate-300'
                    }`}
                  >
                    <span className="block text-base">{h.flag}</span>
                    <span className="block text-[10px] truncate">{h.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Navigation Grid */}
            <div className="py-3 space-y-4">
              {navSections.map((sec, sIdx) => (
                <div key={sIdx} className="space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    {sec.title}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {sec.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveTab(item.id);
                            setMobileMenuOpen(false);
                          }}
                          className={`flex items-center space-x-2 p-2.5 rounded-xl border text-xs font-medium text-left transition-all ${
                            isActive
                              ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#FFF5CC]'
                              : 'bg-[#141B29] border-[#263147] text-slate-300'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0 text-[#D4AF37]" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Mobile Role Switcher */}
            <div className="pt-3 border-t border-[#1F2737]">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Active Persona Role</span>
              <div className="grid grid-cols-2 gap-2">
                {roles.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      setAureliaRole(r.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs text-left font-medium transition-all ${
                      aureliaRole === r.id
                        ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#FFF5CC]'
                        : 'bg-[#141B29] border-[#263147] text-slate-400'
                    }`}
                  >
                    <span className="block font-semibold">{r.label}</span>
                    <span className="block text-[9px] text-slate-400 truncate">{r.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
