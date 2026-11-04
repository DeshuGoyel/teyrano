import React, { useEffect, useRef, useState } from 'react';
import { useApp, NavTab } from '../../context/AppContext';
import { IS_MOCK } from '../../services/apiClient';
import { isViewEnabled } from '../../lib/labs';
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
  Check,
  Brain,
  Workflow,
  AlertTriangle,
  UserRound,
} from 'lucide-react';

interface AppShellProps {
  children: React.ReactNode;
}

interface NavItemDef {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  tag?: string;
  // A cautionary tag ("Demo") must not wear the positive green pill, or it reads as
  // a verified/live badge exactly when the opposite is true.
  tagCaution?: boolean;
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
    setSelectedCurrency,
    activeTab,
    setActiveTab,
    toast,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleSwitcherOpen, setRoleSwitcherOpen] = useState(false);
  const [hubSwitcherOpen, setHubSwitcherOpen] = useState(false);

  // Below `md:` the drawer is the only route to nine of the fourteen nav views, so it
  // is treated as a modal: focus moves in when it opens, Tab cannot walk past its
  // edges into content the overlay claims to hide, and it goes back to the button
  // that opened it. A `role="dialog"` that lets focus escape is a lie to a screen
  // reader, which is why the trap ships with the role.
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const openMobileMenu = () => setMobileMenuOpen(true);

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    menuButtonRef.current?.focus();
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    // After the commit that mounted the drawer, so focus does not have to race it.
    drawerRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMobileMenu();
        return;
      }
      if (e.key !== 'Tab') return;
      const focusable = Array.from(
        drawerRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? [],
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === drawerRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const DEFAULT_HUB: { id: GlobalHub; label: string; code: string; currency: CurrencyCode; symbol: string } = {
    id: 'all', label: 'All markets', code: 'ALL', currency: 'INR', symbol: '₹',
  };
  const hubs: { id: GlobalHub; label: string; code: string; currency: CurrencyCode; symbol: string }[] = [
    DEFAULT_HUB,
    { id: 'india', label: 'India', code: 'IN', currency: 'INR', symbol: '₹' },
    { id: 'uae', label: 'UAE', code: 'AE', currency: 'AED', symbol: 'د.إ' },
    { id: 'uk', label: 'United Kingdom', code: 'GB', currency: 'GBP', symbol: '£' },
    { id: 'usa', label: 'United States', code: 'US', currency: 'USD', symbol: '$' },
    { id: 'singapore', label: 'Singapore', code: 'SG', currency: 'SGD', symbol: 'S$' },
  ];

  // Labels only — no view here changes what the server lets you do.
  const DEFAULT_ROLE: { id: TeyranoRole; label: string; badge: string; desc: string } = {
    id: 'agent', label: 'Broker / Realtor', badge: 'Agent CRM', desc: 'Working leads in the CRM',
  };
  const roles: { id: TeyranoRole; label: string; badge: string; desc: string }[] = [
    { id: 'buyer', label: 'Buyer / Explorer', badge: 'Buyer', desc: 'Searching and comparing homes' },
    { id: 'seller', label: 'Property Owner', badge: 'Seller', desc: 'Listing a property for sale' },
    DEFAULT_ROLE,
    { id: 'builder', label: 'Developer', badge: 'Builder', desc: 'Reviewing catalogue inventory' },
    { id: 'lawyer', label: 'Conveyancer', badge: 'Lawyer', desc: 'Reading documents and reports' },
    { id: 'lender', label: 'Mortgage Desk', badge: 'Banker', desc: "Reviewing a buyer's file" },
    { id: 'investor', label: 'NRI / Cross-Border Buyer', badge: 'Investor', desc: 'Comparing markets and currencies' },
  ];

  const navSections: NavSectionDef[] = [
    {
      title: 'ACCOUNT',
      items: [{ id: 'profile', label: 'Profile & Account', icon: UserRound }],
    },
    {
      title: 'DISCOVERY & MATCHING',
      items: [
        // In demo mode the catalogue is fixtures, so the entry point must not claim
        // the data is live.
        { id: 'properties', label: 'Property Catalogue', icon: Building2, tag: IS_MOCK ? 'Demo' : 'Live', tagCaution: IS_MOCK },
        // This surface answers from keyword-matched templates, so the entry point does
        // not lead with "AI"; the view states its own provenance on screen.
        { id: 'ai-agent', label: 'Agent Console', icon: Bot, tag: 'Chat', highlight: true },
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
        { id: 'automations', label: 'Workflow Automations', icon: Workflow, tag: 'n8n' },
        { id: 'memory', label: 'Memory & Consent', icon: Brain, tag: 'Privacy' },
        { id: 'settings', label: 'Compliance & Settings', icon: Settings },
      ],
    },
  ];

  // R1: views whose labs module is off are absent from the nav, not dimmed - a
  // greyed entry still advertises a capability this build does not ship.
  // Sections emptied by the filter lose their heading too.
  const visibleSections = navSections
    .map((section) => ({ ...section, items: section.items.filter((item) => isViewEnabled(item.id)) }))
    .filter((section) => section.items.length > 0);

  const currentRole = roles.find((r) => r.id === teyranoRole) ?? DEFAULT_ROLE;
  const currentHub = hubs.find((h) => h.id === selectedHub) ?? DEFAULT_HUB;

  return (
    <div className="min-h-screen bg-[#F6F5F2] text-[#15171A] flex flex-col md:flex-row antialiased font-sans selection:bg-[#0F5C48]/30 selection:text-[#0B4738]">
      {/* Toast Notification Banner */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 max-w-sm px-4 py-3 rounded-xl border shadow-lg bg-[#FFFFFF] border-[#0F5C48]/30 flex items-center space-x-3 transition-all animate-in fade-in slide-in-from-top-4">
          <div
            className={`w-2.5 h-2.5 rounded-full ${
              toast.type === 'error'
                ? 'bg-[#F3D3CE]'
                : toast.type === 'info'
                ? 'bg-[#0F5C48]'
                : 'bg-[#E3F0EB]'
            }`}
          />
          <span className="text-sm font-medium text-[#2A2E34]">{toast.message}</span>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-72 border-r border-[#E6E3DC] bg-[#FFFFFF] h-screen sticky top-0 shrink-0 select-none">
        {/* Brand Header */}
        <div className="p-5 border-b border-[#E6E3DC] bg-[#FFFFFF]">
          <a href="/" className="flex items-center space-x-2.5">
            <TeyranoMark size={36} />
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-[15px] font-extrabold tracking-[-0.03em] text-[#15171A]">Teyrano</h1>
                <span className="rounded bg-[#E3F0EB] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.08em] text-[#0B4738]">
                  Console
                </span>
              </div>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-[#5F646D]">Property OS</p>
            </div>
          </a>
          <a
            href="/browse.html"
            title="Open the Teyrano buyer app - sample data, no live listings"
            className="mt-3 inline-flex w-full items-center justify-center rounded-lg border border-[#D4D0C7] px-3 py-2 text-[12px] font-bold text-[#0B4738] transition-colors hover:border-[#0F5C48]/50"
          >
            Open the buyer app
          </a>
        </div>

        {/* Global Hub & Currency Bar */}
        <div className="px-4 py-3 border-b border-[#E6E3DC] bg-[#F6F5F2]">
          <div className="relative">
            <button
              onClick={() => {
                setHubSwitcherOpen(!hubSwitcherOpen);
                setRoleSwitcherOpen(false);
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#D4D0C7] hover:border-[#0F5C48]/40 text-xs transition-colors"
            >
              <div className="flex items-center space-x-2 truncate">
                <span className="font-mono text-[10px] font-semibold text-[#3D4148] bg-[#E6E3DC] px-1.5 py-0.5 rounded">
                  {currentHub.code}
                </span>
                <span className="font-medium text-[#2A2E34] truncate">{currentHub.label}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="font-mono text-[11px] font-semibold text-[#0F5C48] bg-[#0F5C48]/10 px-1.5 py-0.5 rounded">
                  {currentHub.currency}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#5F646D]" />
              </div>
            </button>

            {hubSwitcherOpen && (
              <div className="absolute top-full left-0 w-full mt-1.5 p-1.5 bg-[#FFFFFF] border border-[#D4D0C7] rounded-xl shadow-lg z-50 space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5F646D] px-2 py-1 block">Market label</span>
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
                        ? 'bg-[#E3F0EB] text-[#0B4738] font-semibold'
                        : 'text-[#3D4148] hover:bg-[#F1EFEA]'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <span className="w-6 font-mono text-[10px] text-[#5F646D]">{h.code}</span>
                      <span>{h.label}</span>
                    </div>
                    <span className="font-mono text-[10px] text-[#0F5C48]">{h.currency} ({h.symbol})</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto custom-scrollbar">
          {visibleSections.map((section, sIdx) => (
            <div key={sIdx} className="space-y-1">
              <span className="px-3 block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5F646D]">
                {section.title}
              </span>
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`relative w-full flex items-center space-x-3 rounded-lg px-3 py-2 text-xs transition-colors duration-150 group ${
                      isActive
                        ? 'bg-[#E3F0EB] font-semibold text-[#0B4738]'
                        : item.isPrimary
                        ? 'font-medium text-[#0B4738] hover:bg-[#F1EFEA]'
                        : 'font-medium text-[#5F646D] hover:bg-[#F1EFEA] hover:text-[#2A2E34]'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-[#0F5C48]" />
                    )}
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive
                          ? 'text-[#0F5C48]'
                          : item.isPrimary
                          ? 'text-[#0F5C48]'
                          : 'text-[#5F646D] group-hover:text-[#3D4148]'
                      }`}
                    />
                    <span className="flex-1 text-left truncate">{item.label}</span>
                    {item.tag && (
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-medium ${
                          item.tagCaution
                            ? 'bg-[#FCF2E2] text-[#8A5200] border border-[#EBD3A8]'
                            : isActive
                            ? 'bg-[#FFFFFF] text-[#0F5C48]'
                            : item.isPrimary
                            ? 'bg-[#E3F0EB] text-[#0B4738]'
                            : 'bg-[#F1EFEA] text-[#5F646D]'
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
        <div className="p-3 border-t border-[#E6E3DC] bg-[#FFFFFF]">
          <div className="relative">
            <button
              onClick={() => {
                setRoleSwitcherOpen(!roleSwitcherOpen);
                setHubSwitcherOpen(false);
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#D4D0C7] hover:border-[#0F5C48]/50 text-xs transition-colors"
            >
              <div className="flex items-center space-x-2 truncate">
                <span className="w-2 h-2 rounded-full bg-[#0F5C48]" />
                <div className="text-left truncate">
                  <span className="text-[10px] uppercase tracking-wider text-[#5F646D] block leading-tight">View as</span>
                  <span className="font-semibold text-[#2A2E34] truncate block">{currentRole.label}</span>
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#5F646D] shrink-0 ml-1" />
            </button>

            {roleSwitcherOpen && (
              <div className="absolute bottom-full left-0 w-full mb-1.5 p-1.5 bg-[#FFFFFF] border border-[#D4D0C7] rounded-xl shadow-lg z-50 space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5F646D] px-2 py-1 block">View as — label only</span>
                {roles.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      setTeyranoRole(r.id);
                      setRoleSwitcherOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors flex items-center justify-between ${
                      teyranoRole === r.id
                        ? 'bg-[#E3F0EB] text-[#0B4738] font-semibold'
                        : 'text-[#3D4148] hover:bg-[#F1EFEA]'
                    }`}
                  >
                    <div>
                      <span className="font-medium block">{r.label}</span>
                      <span className="text-[10px] text-[#5F646D] block">{r.desc}</span>
                    </div>
                    {teyranoRole === r.id && <Check className="w-3.5 h-3.5 text-[#0F5C48]" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Navbar Header. The demo-data label sits inside this sticky wrapper so it
            cannot be scrolled past, and shows on mobile without a second banner. */}
        <div className="sticky top-0 z-30">
        {IS_MOCK && (
          <div className="flex items-center space-x-2 px-4 py-2 bg-[#FCF2E2] border-b border-[#EBD3A8] text-[#8A5200] text-[11px] font-semibold">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              Demo data — <span className="font-mono">VITE_USE_MOCK=true</span>. Any request the API cannot answer is
              filled from bundled fixtures, so a property, lead, deal or balance on this screen may be invented rather
              than fetched.
            </span>
          </div>
        )}
        <header className="bg-[#F6F5F2]/95 backdrop-blur-md border-b border-[#E6E3DC] px-4 py-3 flex items-center justify-between">
          {/* Mobile Brand & Hamburger */}
          <div className="flex items-center space-x-3">
            <button
              ref={menuButtonRef}
              onClick={openMobileMenu}
              aria-label="Open navigation"
              aria-haspopup="dialog"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className="md:hidden p-2 rounded-xl text-[#5F646D] hover:text-[#15171A] bg-[#FFFFFF] border border-[#D4D0C7]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-2 md:hidden">
              <TeyranoMark size={24} />
              <span className="text-sm font-extrabold tracking-[-0.02em] text-[#15171A]">Teyrano</span>
            </div>
            {/* Desktop Path Breadcrumb */}
            <div className="hidden md:flex items-center space-x-2 text-xs text-[#5F646D]">
              <span className="text-[#5F646D]">Market label:</span>
              <span className="font-medium text-[#2A2E34]">{currentHub.label}</span>
              <span>/</span>
              <span className="text-[#5F646D]">Viewing as:</span>
              <span className="font-semibold text-[#0F5C48]">{currentRole.label}</span>
            </div>
          </div>

          {/* Top Quick Action Bar */}
          <div className="flex items-center space-x-2.5">
            {/* One filled action: the wallet. Everything else is secondary. The
                wallet view is gated behind the frontend-only 'capital' module, so
                the quick action hides with it - it would otherwise deep-link to a
                "not enabled" screen. */}
            {isViewEnabled('monetization') && (
              <button
                onClick={() => setActiveTab('monetization')}
                aria-label="Wallet & Plans"
                className="flex items-center space-x-1.5 rounded-lg bg-[#0F5C48] px-3 py-1.5 text-xs font-semibold text-[#E6FBF3] transition-colors duration-150 hover:bg-[#0B4738]"
              >
                <DollarSign className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Wallet &amp; Plans</span>
                <span className="sm:hidden">Wallet</span>
              </button>
            )}

            {/* Assistant Quick Trigger */}
            <button
              onClick={() => setActiveTab('ai-agent')}
              aria-label="Ask the assistant"
              className="flex items-center space-x-1.5 rounded-lg border border-[#E6E3DC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#3D4148] transition-colors duration-150 hover:bg-[#F1EFEA] hover:text-[#15171A]"
            >
              <Bot className="w-3.5 h-3.5 text-[#0F5C48]" />
              <span className="hidden sm:inline">Ask assistant</span>
            </button>

            {/* Profile Avatar - opens the Profile & Account hub (S: profile). */}
            <button
              onClick={() => setActiveTab('profile')}
              aria-label="Profile & Account"
              aria-current={activeTab === 'profile' ? 'page' : undefined}
              title="Profile & Account"
              className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold transition-colors ${
                activeTab === 'profile'
                  ? 'border-[#0F5C48] bg-[#0F5C48] text-[#E6FBF3]'
                  : 'border-[#E6E3DC] bg-[#E3F0EB] text-[#0B4738] hover:border-[#0F5C48]/50'
              }`}
            >
              {user?.name?.slice(0, 2).toUpperCase() || 'TY'}
            </button>
          </div>
        </header>
        </div>

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full pb-24 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (<768px, fixed bottom) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F6F5F2]/95 backdrop-blur-lg border-t border-[#E6E3DC] px-3 py-1.5 flex items-center justify-around">
        {[
          { id: 'properties' as NavTab, label: 'Catalogue', icon: Building2 },
          { id: 'ai-agent' as NavTab, label: 'Assistant', icon: Bot, highlight: true },
          { id: 'crm' as NavTab, label: 'CRM', icon: Kanban },
          { id: 'deal-room' as NavTab, label: 'Deals', icon: Handshake },
          { id: 'monetization' as NavTab, label: 'Wallet', icon: DollarSign, isPrimary: true },
        ]
          // Same gate as the sidebar: a tab that opens a disabled module is not shown.
          .filter((tab) => isViewEnabled(tab.id))
          .map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all ${
                isActive ? 'text-[#0F5C48]' : 'text-[#5F646D] hover:text-[#2A2E34]'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
                {tab.highlight && (
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-[#0F5C48]" />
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
        <div
          id="mobile-nav-drawer"
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Console navigation"
          tabIndex={-1}
          className="md:hidden fixed inset-0 z-50 bg-[#15171A]/40 backdrop-blur-sm flex flex-col justify-end outline-none"
          // The dimmed area is part of the dialog element, so only a tap that lands on
          // the backdrop itself (not on the sheet inside it) counts as "dismiss".
          onClick={(e) => {
            if (e.target === e.currentTarget) closeMobileMenu();
          }}
        >
          <div className="bg-[#FFFFFF] border-t border-[#D4D0C7] rounded-t-3xl max-h-[85vh] overflow-y-auto p-5 pb-8 animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6E3DC]">
              <div className="flex items-center space-x-2">
                <TeyranoMark size={26} />
                <h3 className="text-sm font-extrabold tracking-[-0.02em] text-[#15171A]">Teyrano</h3>
                <span className="rounded bg-[#E3F0EB] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.08em] text-[#0B4738]">
                  Console
                </span>
              </div>
              <button
                onClick={closeMobileMenu}
                aria-label="Close navigation"
                className="p-1.5 rounded-lg bg-[#F1EFEA] text-[#5F646D] hover:text-[#15171A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile Hub Switcher */}
            <div className="py-3 border-b border-[#E6E3DC]">
              <span className="text-[10px] font-bold text-[#5F646D] uppercase tracking-wider block mb-2">Market label</span>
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
                        ? 'bg-[#E3F0EB] border-[#0F5C48] text-[#0B4738]'
                        : 'bg-[#FFFFFF] border-[#D4D0C7] text-[#3D4148]'
                    }`}
                  >
                    <span className="block font-mono text-[11px] font-semibold text-[#5F646D]">{h.code}</span>
                    <span className="block text-[10px] truncate">{h.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Navigation Grid */}
            <div className="py-3 space-y-4">
              {visibleSections.map((sec, sIdx) => (
                <div key={sIdx} className="space-y-1.5">
                  <span className="text-[10px] font-bold text-[#5F646D] uppercase tracking-wider block">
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
                            closeMobileMenu();
                          }}
                          className={`relative flex items-center space-x-2 rounded-lg px-2.5 py-2 text-xs text-left transition-colors duration-150 ${
                            isActive
                              ? 'bg-[#E3F0EB] font-semibold text-[#0B4738]'
                              : 'font-medium text-[#5F646D]'
                          }`}
                        >
                          {isActive && (
                            <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-[#0F5C48]" />
                          )}
                          <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#0F5C48]' : 'text-[#5F646D]'}`} />
                          <span className="flex-1 min-w-0 truncate">{item.label}</span>
                          {/* The same tag the sidebar shows. "Demo" is the one that
                              matters: a phone user who never sees it is not told the
                              catalogue is fixtures. */}
                          {item.tag && (
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-medium ${
                                item.tagCaution
                                  ? 'bg-[#FCF2E2] text-[#8A5200] border border-[#EBD3A8]'
                                  : isActive
                                  ? 'bg-[#E3F0EB] text-[#0B4738]'
                                  : 'bg-[#F1EFEA] text-[#5F646D]'
                              }`}
                            >
                              {item.tag}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Mobile Role Switcher */}
            <div className="pt-3 border-t border-[#E6E3DC]">
              <span className="text-[10px] font-bold text-[#5F646D] uppercase tracking-wider block mb-2">View as — label only</span>
              <div className="grid grid-cols-2 gap-2">
                {roles.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      setTeyranoRole(r.id);
                      closeMobileMenu();
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs text-left font-medium transition-all ${
                      teyranoRole === r.id
                        ? 'bg-[#E3F0EB] border-[#0F5C48] text-[#0B4738]'
                        : 'bg-[#FFFFFF] border-[#D4D0C7] text-[#5F646D]'
                    }`}
                  >
                    <span className="block font-semibold">{r.label}</span>
                    <span className="block text-[9px] text-[#5F646D] truncate">{r.desc}</span>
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
