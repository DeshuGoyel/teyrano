import React, { useState } from 'react';
import { useApp, NavTab } from '../../context/AppContext';
import { TeyranoRole, GlobalHub, CurrencyCode } from '../../types/propertyOS';
import { TeyranoMark } from '../brand/TeyranoMark';
import {
  LayoutDashboard,
  FolderGit2,
  FileText,
  Settings,
  ChevronDown,
  Menu,
  X,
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
  isPrimary?: boolean;
}

interface NavSectionDef {
  title: string;
  items: NavItemDef[];
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const {
    user,
    teyranoRole,
    setTeyranoRole,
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

  const hubs: { id: GlobalHub; label: string; code: string; currency: CurrencyCode; symbol: string }[] = [
    { id: 'all', label: 'All markets', code: 'ALL', currency: 'INR', symbol: '₹' },
    { id: 'india', label: 'India', code: 'IN', currency: 'INR', symbol: '₹' },
    { id: 'uae', label: 'UAE', code: 'AE', currency: 'AED', symbol: 'د.إ' },
    { id: 'uk', label: 'United Kingdom', code: 'GB', currency: 'GBP', symbol: '£' },
    { id: 'usa', label: 'United States', code: 'US', currency: 'USD', symbol: '$' },
    { id: 'singapore', label: 'Singapore', code: 'SG', currency: 'SGD', symbol: 'S$' },
  ];

  // Labels only — no view here changes what the server lets you do.
  const roles: { id: TeyranoRole; label: string; badge: string; desc: string }[] = [
    { id: 'buyer', label: 'Buyer / Explorer', badge: 'Buyer', desc: 'Searching and comparing homes' },
    { id: 'seller', label: 'Property Owner', badge: 'Seller', desc: 'Listing a property for sale' },
    { id: 'agent', label: 'Broker / Realtor', badge: 'Agent CRM', desc: 'Working leads in the CRM' },
    { id: 'builder', label: 'Developer', badge: 'Builder', desc: 'Reviewing catalogue inventory' },
    { id: 'lawyer', label: 'Conveyancer', badge: 'Lawyer', desc: 'Reading documents and reports' },
    { id: 'lender', label: 'Mortgage Desk', badge: 'Banker', desc: "Reviewing a buyer's file" },
    { id: 'investor', label: 'NRI / Cross-Border Buyer', badge: 'Investor', desc: 'Comparing markets and currencies' },
  ];

  const navSections: NavSectionDef[] = [
    {
      title: 'DISCOVERY & MATCHING',
      items: [
        { id: 'properties', label: 'Property Catalogue', icon: Building2, tag: 'Live' },
        { id: 'ai-agent', label: 'AI Agent Console', icon: Bot, tag: 'Chat', highlight: true },
      ],
    },
    {
      title: 'TRANSACTION & BROKER OS',
      items: [
        { id: 'crm', label: 'Broker OS & CRM', icon: Kanban, tag: 'Pipeline' },
        { id: 'deal-room', label: 'Deal Room & Escrow', icon: Handshake, tag: 'Escrow' },
      ],
    },
    {
      title: 'MONETIZATION & CAPITAL',
      items: [
        { id: 'monetization', label: 'Wallet & Plans', icon: DollarSign, tag: 'Wallet', isPrimary: true },
        { id: 'invest', label: 'Cross-Border Desk', icon: TrendingUp, tag: 'FX & Exposure' },
      ],
    },
    {
      title: 'FAMILY & TRUST SAFETY',
      items: [
        { id: 'family-room', label: 'Family Decision Room', icon: Users2, tag: 'Compare' },
        { id: 'safety-desk', label: 'Trust & Safety Desk', icon: ShieldCheck, tag: 'Verification' },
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

  const currentRole = roles.find((r) => r.id === teyranoRole) || roles[2];
  const currentHub = hubs.find((h) => h.id === selectedHub) || hubs[0];

  return (
    <div className="min-h-screen bg-[#0E1110] text-zinc-100 flex flex-col md:flex-row antialiased font-sans selection:bg-[#3FBF94]/30 selection:text-[#E6FBF3]">
      {/* Toast Notification Banner */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 max-w-sm px-4 py-3 rounded-xl border shadow-2xl bg-[#161A19] border-[#3FBF94]/30 flex items-center space-x-3 transition-all animate-in fade-in slide-in-from-top-4">
          <div
            className={`w-2.5 h-2.5 rounded-full ${
              toast.type === 'error'
                ? 'bg-rose-500'
                : toast.type === 'info'
                ? 'bg-[#3FBF94]'
                : 'bg-emerald-400'
            }`}
          />
          <span className="text-sm font-medium text-zinc-200">{toast.message}</span>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-72 border-r border-[#22302B] bg-[#0E1110] h-screen sticky top-0 shrink-0 select-none">
        {/* Brand Header */}
        <div className="p-5 border-b border-[#22302B] bg-[#0E1110]">
          <a href="/" className="flex items-center space-x-2.5">
            <TeyranoMark size={36} />
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-[15px] font-extrabold tracking-[-0.03em] text-[#EEF1EF]">Teyrano</h1>
                <span className="rounded bg-[#16302A] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.08em] text-[#7FE0BF]">
                  Console
                </span>
              </div>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-zinc-500">Property OS</p>
            </div>
          </a>
        </div>

        {/* Global Hub & Currency Bar */}
        <div className="px-4 py-3 border-b border-[#22302B] bg-[#121615]/60">
          <div className="relative">
            <button
              onClick={() => {
                setHubSwitcherOpen(!hubSwitcherOpen);
                setRoleSwitcherOpen(false);
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#1A201E] border border-[#34403B] hover:border-[#3FBF94]/40 text-xs transition-colors"
            >
              <div className="flex items-center space-x-2 truncate">
                <span className="font-mono text-[10px] font-semibold text-zinc-300 bg-[#22302B] px-1.5 py-0.5 rounded">
                  {currentHub.code}
                </span>
                <span className="font-medium text-zinc-200 truncate">{currentHub.label}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="font-mono text-[11px] font-semibold text-[#3FBF94] bg-[#3FBF94]/10 px-1.5 py-0.5 rounded">
                  {currentHub.currency}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </div>
            </button>

            {hubSwitcherOpen && (
              <div className="absolute top-full left-0 w-full mt-1.5 p-1.5 bg-[#1A201E] border border-[#3A4A44] rounded-xl shadow-2xl z-50 space-y-1">
                <span className="text-[10px] font-semibold uppercase text-zinc-400 px-2 py-1 block">Select Market Hub</span>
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
                        ? 'bg-[#3FBF94]/20 text-[#E6FBF3] font-semibold border border-[#3FBF94]/40'
                        : 'text-zinc-300 hover:bg-[#22302B]'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <span className="w-6 font-mono text-[10px] text-zinc-400">{h.code}</span>
                      <span>{h.label}</span>
                    </div>
                    <span className="font-mono text-[10px] text-[#3FBF94]">{h.currency} ({h.symbol})</span>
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
              <span className="text-[10px] font-bold tracking-widest text-zinc-400 px-3 uppercase block">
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
                        ? item.isPrimary
                          ? 'bg-gradient-to-r from-[#0F5C48] to-[#3FBF94] text-black font-bold shadow-lg shadow-[#3FBF94]/20'
                          : 'bg-[#22302B] text-white border border-[#3A4A44]'
                        : item.isPrimary
                        ? 'text-[#7FE0BF] hover:bg-[#16302A] border border-[#3FBF94]/30'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-[#1A201E]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive
                          ? item.isPrimary
                            ? 'text-black'
                            : 'text-[#3FBF94]'
                          : item.isPrimary
                          ? 'text-[#3FBF94]'
                          : 'text-zinc-400 group-hover:text-zinc-200'
                      }`}
                    />
                    <span className="flex-1 text-left truncate">{item.label}</span>
                    {item.tag && (
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-medium ${
                          isActive && item.isPrimary
                            ? 'bg-black/20 text-black'
                            : item.isPrimary
                            ? 'bg-[#3FBF94]/20 text-[#7FE0BF]'
                            : 'bg-[#262D2A] text-zinc-400'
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
        <div className="p-3 border-t border-[#22302B] bg-[#0E1110]">
          <div className="relative">
            <button
              onClick={() => {
                setRoleSwitcherOpen(!roleSwitcherOpen);
                setHubSwitcherOpen(false);
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#1A201E] border border-[#34403B] hover:border-[#3FBF94]/50 text-xs transition-colors"
            >
              <div className="flex items-center space-x-2 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <div className="text-left truncate">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-400 block leading-tight">Role Persona</span>
                  <span className="font-semibold text-zinc-200 truncate block">{currentRole.label}</span>
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0 ml-1" />
            </button>

            {roleSwitcherOpen && (
              <div className="absolute bottom-full left-0 w-full mb-1.5 p-1.5 bg-[#1A201E] border border-[#3A4A44] rounded-xl shadow-2xl z-50 space-y-1">
                <span className="text-[10px] font-semibold uppercase text-zinc-400 px-2 py-1 block">Toggle Workspace Role</span>
                {roles.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      setTeyranoRole(r.id);
                      setRoleSwitcherOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors flex items-center justify-between ${
                      teyranoRole === r.id
                        ? 'bg-[#3FBF94]/20 text-[#E6FBF3] font-semibold border border-[#3FBF94]/40'
                        : 'text-zinc-300 hover:bg-[#22302B]'
                    }`}
                  >
                    <div>
                      <span className="font-medium block">{r.label}</span>
                      <span className="text-[10px] text-zinc-400 block">{r.desc}</span>
                    </div>
                    {teyranoRole === r.id && <Check className="w-3.5 h-3.5 text-[#3FBF94]" />}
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
        <header className="sticky top-0 z-30 bg-[#0E1110]/95 backdrop-blur-md border-b border-[#22302B] px-4 py-3 flex items-center justify-between">
          {/* Mobile Brand & Hamburger */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl text-zinc-400 hover:text-white bg-[#1A201E] border border-[#34403B]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-2 md:hidden">
              <TeyranoMark size={24} />
              <span className="text-sm font-extrabold tracking-[-0.02em] text-[#EEF1EF]">Teyrano</span>
            </div>
            {/* Desktop Path Breadcrumb */}
            <div className="hidden md:flex items-center space-x-2 text-xs text-zinc-400">
              <span className="text-zinc-400">Market label:</span>
              <span className="font-medium text-zinc-200">{currentHub.label}</span>
              <span>/</span>
              <span className="text-zinc-400">Viewing as:</span>
              <span className="font-semibold text-[#3FBF94]">{currentRole.label}</span>
            </div>
          </div>

          {/* Top Quick Action Bar */}
          <div className="flex items-center space-x-2.5">
            {/* Direct Money Model CTA */}
            <button
              onClick={() => setActiveTab('monetization')}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#0F5C48]/40 to-[#3FBF94]/20 hover:from-[#0F5C48]/60 hover:to-[#3FBF94]/40 border border-[#3FBF94]/50 text-xs font-semibold text-[#E6FBF3] shadow-sm transition-all"
            >
              <DollarSign className="w-3.5 h-3.5 text-[#3FBF94]" />
              <span className="hidden sm:inline">Monetization Engine</span>
              <span className="sm:hidden">P&L</span>
            </button>

            {/* AI Agent Quick Trigger */}
            <button
              onClick={() => setActiveTab('ai-agent')}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-500/40 text-xs font-semibold text-emerald-200 transition-all"
            >
              <Bot className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Ask AI Agent</span>
            </button>

            {/* Profile Avatar */}
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#1E7F62] to-[#14795C] flex items-center justify-center font-bold text-xs text-black border border-[#3FBF94]/40">
              {user?.name?.slice(0, 2).toUpperCase() || 'TY'}
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full pb-24 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (<768px, fixed bottom) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0E1110]/95 backdrop-blur-lg border-t border-[#22302B] px-3 py-1.5 flex items-center justify-around">
        {[
          { id: 'properties' as NavTab, label: 'Catalogue', icon: Building2 },
          { id: 'ai-agent' as NavTab, label: 'AI Agent', icon: Bot, highlight: true },
          { id: 'crm' as NavTab, label: 'CRM', icon: Kanban },
          { id: 'deal-room' as NavTab, label: 'Deals', icon: Handshake },
          { id: 'monetization' as NavTab, label: 'Wallet', icon: DollarSign, isPrimary: true },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all ${
                isActive
                  ? tab.isPrimary
                    ? 'text-[#3FBF94]'
                    : 'text-emerald-400'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
                {tab.highlight && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#3FBF94] animate-ping" />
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
          <div className="bg-[#161A19] border-t border-[#34403B] rounded-t-3xl max-h-[85vh] overflow-y-auto p-5 pb-8 animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-[#22302B]">
              <div className="flex items-center space-x-2">
                <TeyranoMark size={26} />
                <h3 className="text-sm font-extrabold tracking-[-0.02em] text-[#EEF1EF]">Teyrano Workspace</h3>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg bg-[#1D2321] text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile Hub Switcher */}
            <div className="py-3 border-b border-[#22302B]">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-2">Market label</span>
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
                        ? 'bg-[#3FBF94]/20 border-[#3FBF94] text-[#E6FBF3]'
                        : 'bg-[#1A201E] border-[#34403B] text-zinc-300'
                    }`}
                  >
                    <span className="block font-mono text-[11px] font-semibold text-zinc-400">{h.code}</span>
                    <span className="block text-[10px] truncate">{h.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Navigation Grid */}
            <div className="py-3 space-y-4">
              {navSections.map((sec, sIdx) => (
                <div key={sIdx} className="space-y-1.5">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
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
                              ? 'bg-[#3FBF94]/20 border-[#3FBF94] text-[#E6FBF3]'
                              : 'bg-[#1A201E] border-[#34403B] text-zinc-300'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0 text-[#3FBF94]" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Mobile Role Switcher */}
            <div className="pt-3 border-t border-[#22302B]">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-2">View as — label only</span>
              <div className="grid grid-cols-2 gap-2">
                {roles.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      setTeyranoRole(r.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs text-left font-medium transition-all ${
                      teyranoRole === r.id
                        ? 'bg-[#3FBF94]/20 border-[#3FBF94] text-[#E6FBF3]'
                        : 'bg-[#1A201E] border-[#34403B] text-zinc-400'
                    }`}
                  >
                    <span className="block font-semibold">{r.label}</span>
                    <span className="block text-[9px] text-zinc-400 truncate">{r.desc}</span>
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
