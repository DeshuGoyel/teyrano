import React, { useEffect, useRef, useState } from 'react';
import { useApp, NavTab } from '../../context/AppContext';
import { IS_MOCK } from '../../services/apiClient';
import { isViewEnabled } from '../../lib/labs';
import { currentTheme, toggleTheme, type Theme } from '../../lib/theme';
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
  Moon,
  Sun,
  LogOut,
  Stamp,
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
    logout,
    teyranoRole,
    setTeyranoRole,
    selectedHub,
    setSelectedHub,
    setSelectedCurrency,
    activeTab,
    setActiveTab,
    toast,
    showToast,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleSwitcherOpen, setRoleSwitcherOpen] = useState(false);
  const [hubSwitcherOpen, setHubSwitcherOpen] = useState(false);
  const [showAdvancedTools, setShowAdvancedTools] = useState(false);

  // The theme is owned by the document (src/lib/theme.ts paints it on <html>
  // before this mounts); the toggle only mirrors that state for aria-pressed and
  // the icon, so the button label and the actual skin can never drift apart.
  const [theme, setTheme] = useState<Theme>(() => currentTheme());
  const onToggleTheme = () => setTheme(toggleTheme());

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
    id: 'buyer', label: 'Home Buyer', badge: 'Buyer', desc: 'Explore verified homes, 7 checks & escrow',
  };
  const roles: { id: TeyranoRole; label: string; badge: string; desc: string }[] = [
    DEFAULT_ROLE,
    { id: 'seller', label: 'Property Owner', badge: 'Owner', desc: 'Submit property & review viewing/offer requests' },
    { id: 'agent', label: 'Broker / Agent', badge: 'Agent CRM', desc: 'Manage client pipeline & deal rooms' },
    ...(user?.is_admin
      ? [{ id: 'admin' as TeyranoRole, label: 'Platform Admin', badge: 'Admin', desc: 'Platform governance & moderation' }]
      : []),
  ];

  const getNavSections = (role: TeyranoRole): NavSectionDef[] => {
    const itemProfile: NavItemDef = { id: 'profile', label: 'Profile & Account', icon: UserRound };
    const itemNotifications: NavItemDef = { id: 'notifications', label: 'Notifications', icon: Handshake };
    const itemOwnerIntake: NavItemDef = { id: 'owner-intake', label: 'Owner / Agent Onboarding', icon: Handshake, tag: 'Drafts' };
    const itemListingRequests: NavItemDef = { id: 'listing-requests', label: 'Viewing Requests & Reports', icon: Handshake, tag: 'Requests' };
    const itemProperties: NavItemDef = { id: 'properties', label: 'Property Catalogue', icon: Building2, tag: IS_MOCK ? 'Demo' : 'Live', tagCaution: IS_MOCK };
    const itemAiAgent: NavItemDef = { id: 'ai-agent', label: 'Agent Console', icon: Bot, tag: 'Chat', highlight: true };
    const itemCrm: NavItemDef = { id: 'crm', label: 'Broker OS & CRM', icon: Kanban, tag: 'Pipeline' };
    const itemDealRoom: NavItemDef = { id: 'deal-room', label: 'Deal Room & Milestones', icon: Handshake, tag: 'Escrow' };
    const itemMonetization: NavItemDef = { id: 'monetization', label: 'Wallet & Plans', icon: DollarSign, tag: 'Wallet', isPrimary: true };
    const itemInvest: NavItemDef = { id: 'invest', label: 'Cross-Border Desk', icon: TrendingUp, tag: 'FX & Exposure' };
    const itemPoA: NavItemDef = { id: 'poa-attestation', label: 'Remote PoA Desk', icon: Stamp, tag: 'NRI Legal' };
    const itemFamilyRoom: NavItemDef = { id: 'family-room', label: 'Family Decision Room', icon: Users2, tag: 'Compare' };
    const itemSafetyDesk: NavItemDef = { id: 'safety-desk', label: 'Trust & Safety Desk', icon: ShieldCheck, tag: 'Verification' };
    const itemDashboard: NavItemDef = { id: 'dashboard', label: 'Intelligence Telemetry', icon: LayoutDashboard };
    const itemReports: NavItemDef = { id: 'reports', label: 'Valuation & Legal Reports', icon: FileText };
    const itemLibrary: NavItemDef = { id: 'library', label: 'Verification Vault', icon: FolderGit2 };
    const itemAutomations: NavItemDef = { id: 'automations', label: 'Workflow Automations', icon: Workflow, tag: 'n8n' };
    const itemMemory: NavItemDef = { id: 'memory', label: 'Memory & Consent', icon: Brain, tag: 'Privacy' };
    const itemSettings: NavItemDef = { id: 'settings', label: 'Compliance & Settings', icon: Settings };

    if (role === 'admin') {
      return [
        {
          title: 'PLATFORM GOVERNANCE',
          items: [{ ...itemSettings, highlight: true }, itemProperties, itemCrm, itemDealRoom],
        },
        {
          title: 'INTELLIGENCE & AUDIT',
          items: [itemDashboard, itemSafetyDesk, itemReports],
        },
        {
          title: 'OPERATIONS & VAULT',
          items: [itemAutomations, itemLibrary, itemMemory],
        },
        {
          title: 'ACCOUNT',
          items: [itemProfile, itemNotifications],
        },
      ];
    }

    if (role === 'agent') {
      return [
        {
          title: 'BROKER OS & PIPELINE',
          items: [
            { ...itemCrm, highlight: true },
            itemDealRoom,
            itemOwnerIntake,
            itemListingRequests,
            itemProperties,
          ],
        },
        {
          title: 'CLOSING & ADVISORY',
          items: [
            itemSafetyDesk,
            itemAiAgent,
            itemDashboard,
          ],
        },
        {
          title: 'REVENUE & WORKSPACE',
          items: [
            { ...itemMonetization, isPrimary: true },
            itemReports,
            itemSettings,
          ],
        },
        {
          title: 'ACCOUNT',
          items: [itemProfile, itemNotifications],
        },
      ];
    }

    if (role === 'seller' || role === 'builder') {
      return [
        {
          title: 'PROPERTY OWNER DESK',
          items: [
            { ...itemProperties, highlight: true },
            itemOwnerIntake,
            itemDealRoom,
            itemLibrary,
            itemSafetyDesk,
          ],
        },
        {
          title: 'TOOLS & PLANS',
          items: [
            itemAiAgent,
            itemMonetization,
          ],
        },
        {
          title: 'ACCOUNT',
          items: [itemProfile, itemNotifications],
        },
      ];
    }

    // Default: buyer, investor, and standard visitors
    return [
      {
        title: 'HOME BUYER DISCOVERY',
        items: [
          { ...itemProperties, highlight: true },
          itemFamilyRoom,
          itemDealRoom,
          itemSafetyDesk,
          itemInvest,
          itemPoA,
        ],
      },
      {
        title: 'ADVISORY & REPORTS',
        items: [
          itemAiAgent,
          itemReports,
          itemMonetization,
        ],
      },
      {
        title: 'WORKSPACE & TOOLS',
        items: [
          itemCrm,
          itemDashboard,
          itemLibrary,
          itemAutomations,
          itemMemory,
          itemSettings,
        ],
      },
      {
        title: 'ACCOUNT',
        items: [itemProfile, itemNotifications],
      },
    ];
  };

  const navSections: NavSectionDef[] = getNavSections(teyranoRole);

  // R1: views whose labs module is off are absent from the nav, not dimmed - a
  // greyed entry still advertises a capability this build does not ship.
  // Sections emptied by the filter lose their heading too.
  const visibleSections = navSections
    .map((section) => ({ ...section, items: section.items.filter((item) => isViewEnabled(item.id)) }))
    .filter((section) => section.items.length > 0);

  const currentRole = roles.find((r) => r.id === teyranoRole) ?? DEFAULT_ROLE;
  const currentHub = hubs.find((h) => h.id === selectedHub) ?? DEFAULT_HUB;

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#1D1F1E] flex flex-col md:flex-row antialiased font-sans selection:bg-[#0E7A55]/30 selection:text-[#0A6346]">
      {/* Toast Notification Banner */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 max-w-sm px-4 py-3 rounded-xl border shadow-lg bg-[#FFFFFF] border-[#0E7A55]/30 flex items-center space-x-3 transition-all animate-in fade-in slide-in-from-top-4">
          <div
            className={`w-2.5 h-2.5 rounded-full ${
              toast.type === 'error'
                ? 'bg-[#F3D3CE]'
                : toast.type === 'info'
                ? 'bg-[#0E7A55]'
                : 'bg-[#E5F3EC]'
            }`}
          />
          <span className="text-sm font-medium text-[#4A4F4C]">{toast.message}</span>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-72 border-r border-[#E8E6E1] bg-[#FFFFFF] h-screen sticky top-0 shrink-0 select-none">
        {/* Brand Header */}
        <div className="p-5 border-b border-[#E8E6E1] bg-[#FFFFFF]">
          <a href="/" className="flex items-center space-x-2.5">
            <TeyranoMark size={36} />
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-[15px] font-extrabold tracking-[-0.03em] text-[#1D1F1E]">Teyrano</h1>
                <span className="rounded bg-[#E5F3EC] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.08em] text-[#0A6346]">
                  {teyranoRole === 'agent'
                    ? 'Broker CRM'
                    : teyranoRole === 'admin'
                    ? 'Admin'
                    : teyranoRole === 'seller' || teyranoRole === 'builder'
                    ? 'Owner Desk'
                    : 'Buyer Portal'}
                </span>
              </div>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-[#5C615D]">
                {teyranoRole === 'agent'
                  ? 'Agent Pipeline & Deals'
                  : teyranoRole === 'admin'
                  ? 'Governance & Moderation'
                  : teyranoRole === 'seller' || teyranoRole === 'builder'
                  ? 'Property Passports'
                  : 'Verified Home Journey'}
              </p>
            </div>
          </a>
          {teyranoRole === 'agent' ? (
            <button
              type="button"
              onClick={() => setActiveTab('crm')}
              className="mt-3 inline-flex w-full items-center justify-center space-x-1.5 rounded-lg bg-[#0E7A55] px-3 py-2 text-[12px] font-bold text-[#E6FBF3] transition-colors hover:bg-[#0A6346]"
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Open CRM Pipeline</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('properties')}
              className="mt-3 inline-flex w-full items-center justify-center space-x-1.5 rounded-lg border border-[#D4D0C7] bg-[#FFFFFF] px-3 py-2 text-[12px] font-bold text-[#0A6346] transition-colors hover:border-[#0E7A55]/50 hover:bg-[#E5F3EC]/50"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Explore Verified Homes</span>
            </button>
          )}
          <a
            href="/browse.html"
            title="Open Teyrano's public buyer catalogue and buyer tools"
            className="mt-2 inline-flex w-full items-center justify-center rounded-lg border border-[#D4D0C7] px-3 py-1.5 text-[11px] font-semibold text-[#0A6346] transition-colors hover:border-[#0E7A55]/50 hover:bg-[#E5F3EC]/30"
          >
            Open public catalogue ↗
          </a>
        </div>

        {/* Global Hub & Currency Bar */}
        <div className="px-4 py-3 border-b border-[#E8E6E1] bg-[#F7F6F3]">
          <div className="relative">
            <button
              onClick={() => {
                setHubSwitcherOpen(!hubSwitcherOpen);
                setRoleSwitcherOpen(false);
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#D4D0C7] hover:border-[#0E7A55]/40 text-xs transition-colors"
            >
              <div className="flex items-center space-x-2 truncate">
                <span className="font-mono text-[10px] font-semibold text-[#4A4F4C] bg-[#E8E6E1] px-1.5 py-0.5 rounded">
                  {currentHub.code}
                </span>
                <span className="font-medium text-[#4A4F4C] truncate">{currentHub.label}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="font-mono text-[11px] font-semibold text-[#0A6346] bg-[#0E7A55]/10 px-1.5 py-0.5 rounded">
                  {currentHub.currency}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#5C615D]" />
              </div>
            </button>

            {hubSwitcherOpen && (
              <div className="absolute top-full left-0 w-full mt-1.5 p-1.5 bg-[#FFFFFF] border border-[#D4D0C7] rounded-xl shadow-lg z-50 space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5C615D] px-2 py-1 block">Market label</span>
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
                        ? 'bg-[#E5F3EC] text-[#0A6346] font-semibold'
                        : 'text-[#4A4F4C] hover:bg-[#F7F6F3]'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <span className="w-6 font-mono text-[10px] text-[#5C615D]">{h.code}</span>
                      <span>{h.label}</span>
                    </div>
                    <span className="font-mono text-[10px] text-[#0E7A55]">{h.currency} ({h.symbol})</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto custom-scrollbar">
          {visibleSections.map((section, sIdx) => {
            const isSecondarySection =
              section.title === 'ADVISORY & REPORTS' || section.title === 'WORKSPACE & TOOLS';
            const hasActiveItem = section.items.some((i) => i.id === activeTab);
            if (isSecondarySection && !showAdvancedTools && !hasActiveItem) {
              return null;
            }
            return (
            <div key={sIdx} className="space-y-1">
              <span className="px-3 block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5C615D]">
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
                        ? 'bg-[#E5F3EC] font-semibold text-[#0A6346]'
                        : item.isPrimary
                        ? 'font-medium text-[#0A6346] hover:bg-[#F7F6F3]'
                        : 'font-medium text-[#5C615D] hover:bg-[#F7F6F3] hover:text-[#4A4F4C]'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-[#0E7A55]" />
                    )}
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive
                          ? 'text-[#0E7A55]'
                          : item.isPrimary
                          ? 'text-[#0E7A55]'
                          : 'text-[#5C615D] group-hover:text-[#4A4F4C]'
                      }`}
                    />
                    <span className="flex-1 text-left truncate">{item.label}</span>
                    {item.tag && (
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-medium ${
                          item.tagCaution
                            ? 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                            : isActive
                            ? 'bg-[#FFFFFF] text-[#0E7A55]'
                            : item.isPrimary
                            ? 'bg-[#E5F3EC] text-[#0A6346]'
                            : 'bg-[#F7F6F3] text-[#5C615D]'
                        }`}
                      >
                        {item.tag}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            );
          })}
          {visibleSections.some(
            (s) => s.title === 'ADVISORY & REPORTS' || s.title === 'WORKSPACE & TOOLS',
          ) && (
            <button
              type="button"
              data-testid="toggle-advanced-nav-btn"
              onClick={() => setShowAdvancedTools((prev) => !prev)}
              className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg border border-dashed border-[#D4D0C7] text-[11px] font-semibold text-[#5C615D] hover:text-[#1D1F1E] hover:bg-[#F7F6F3] transition-colors"
            >
              <span>{showAdvancedTools ? 'Hide Advanced Tools' : 'Advanced & Workspace Tools'}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAdvancedTools ? 'rotate-180' : ''}`} />
            </button>
          )}
        </nav>

        {/* Footer Role Switcher */}
        <div className="p-3 border-t border-[#E8E6E1] bg-[#FFFFFF] space-y-2">
          {/* User Account Info & Quick Sign Out */}
          {user && (
            <div className="p-2 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] flex items-center justify-between gap-1.5">
              <div className="flex items-center space-x-2 min-w-0">
                <div className="w-7 h-7 rounded-full bg-[#0E7A55] text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                  {user.name?.slice(0, 2).toUpperCase() || 'TY'}
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-[#1D1F1E] truncate block leading-tight">
                    {user.name || user.email?.split('@')[0]}
                  </span>
                  <span className="text-[10px] text-[#5C615D] truncate block font-mono">
                    {user.email}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Quick sign out"
                aria-label="Quick sign out"
                className="shrink-0 p-1.5 text-[#5C615D] hover:text-[#1D1F1E] hover:bg-[#E8E6E1] rounded-lg transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="relative">
            <button
              onClick={() => {
                setRoleSwitcherOpen(!roleSwitcherOpen);
                setHubSwitcherOpen(false);
              }}
              aria-label="Change workspace portal"
              aria-haspopup="true"
              aria-expanded={roleSwitcherOpen}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#D4D0C7] hover:border-[#0E7A55]/50 text-xs transition-colors"
            >
              <div className="flex items-center space-x-2 truncate">
                <span className="w-2 h-2 rounded-full bg-[#0E7A55]" />
                <div className="text-left truncate">
                  <span className="text-[10px] uppercase tracking-wider text-[#5C615D] block leading-tight">Active Portal</span>
                  <span className="font-semibold text-[#4A4F4C] truncate block">{currentRole.label}</span>
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#5C615D] shrink-0 ml-1" />
            </button>

            {roleSwitcherOpen && (
              <div className="absolute bottom-full left-0 w-full mb-1.5 p-1.5 bg-[#FFFFFF] border border-[#D4D0C7] rounded-xl shadow-lg z-50 space-y-1 max-h-72 overflow-y-auto">
                <div className="px-2 py-1 border-b border-[#E8E6E1]">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#1D1F1E] block">Switch Workspace Portal</span>
                  <span className="text-[9px] text-[#5C615D] block">Switch between Buyer, Broker CRM &amp; Owner portals</span>
                </div>
                {roles.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      setTeyranoRole(r.id);
                      if (r.id === 'agent') {
                        setActiveTab('crm');
                      } else if (r.id === 'admin') {
                        setActiveTab('settings');
                      } else if (r.id === 'buyer' || r.id === 'investor') {
                        setActiveTab('properties');
                      } else if (r.id === 'seller' || r.id === 'builder') {
                        setActiveTab('properties');
                      }
                      setRoleSwitcherOpen(false);
                      showToast(`Switched workspace portal to: ${r.label}`, 'info');
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors flex items-center justify-between ${
                      teyranoRole === r.id
                        ? 'bg-[#E5F3EC] text-[#0A6346] font-semibold'
                        : 'text-[#4A4F4C] hover:bg-[#F7F6F3]'
                    }`}
                  >
                    <div>
                      <span className="font-medium block">{r.label}</span>
                      <span className="text-[10px] text-[#5C615D] block">{r.desc}</span>
                    </div>
                    {teyranoRole === r.id && <Check className="w-3.5 h-3.5 text-[#0E7A55]" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-pressed={theme === 'dark'}
            className="w-full flex items-center justify-center space-x-2 rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#4A4F4C] transition-colors hover:border-[#0E7A55]/50 hover:text-[#1D1F1E]"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-[#0E7A55]" /> : <Moon className="w-3.5 h-3.5 text-[#5C615D]" />}
            <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </button>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Navbar Header. The demo-data label sits inside this sticky wrapper so it
            cannot be scrolled past, and shows on mobile without a second banner. */}
        <div className="sticky top-0 z-30">
        {IS_MOCK && (
          <div className="flex items-center space-x-2 px-4 py-2 bg-[#FDF2E2] border-b border-[#EBD3A8] text-[#8A5200] text-[11px] font-semibold">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              Demo data — <span className="font-mono">VITE_USE_MOCK=true</span>. Any request the API cannot answer is
              filled from bundled fixtures, so a property, lead, deal or balance on this screen may be invented rather
              than fetched.
            </span>
          </div>
        )}
        <header className="bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#E8E6E1] px-4 py-3 flex items-center justify-between">
          {/* Mobile Brand & Hamburger */}
          <div className="flex items-center space-x-3">
            <button
              ref={menuButtonRef}
              onClick={openMobileMenu}
              aria-label="Open navigation"
              aria-haspopup="dialog"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className="md:hidden p-2 rounded-xl text-[#5C615D] hover:text-[#1D1F1E] bg-[#FFFFFF] border border-[#D4D0C7]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-2 md:hidden">
              <TeyranoMark size={24} />
              <span className="text-sm font-extrabold tracking-[-0.02em] text-[#1D1F1E]">Teyrano</span>
            </div>
            {/* Desktop Interactive Stage Pill Bar */}
            <div className="hidden md:flex items-center space-x-1.5 bg-[#F7F6F3] p-1 rounded-xl border border-[#E8E6E1]">
              {(
                [
                  { id: 'properties' as NavTab, label: '1. Explore' },
                  { id: 'family-room' as NavTab, label: '2. Compare' },
                  { id: 'deal-room' as NavTab, label: '3. Deal Room' },
                  { id: 'safety-desk' as NavTab, label: '4. Trust & Checks' },
                ]
              )
                .filter((step) => isViewEnabled(step.id))
                .map((step) => {
                  const isCurrent = activeTab === step.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setActiveTab(step.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                        isCurrent
                          ? 'bg-[#FFFFFF] text-[#0A6346] shadow-sm border border-[#D4D0C7]'
                          : 'text-[#5C615D] hover:text-[#1D1F1E]'
                      }`}
                    >
                      {step.label}
                    </button>
                  );
                })}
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
                className="flex items-center space-x-1.5 rounded-lg bg-[#0E7A55] px-3 py-1.5 text-xs font-semibold text-[#E6FBF3] transition-colors duration-150 hover:bg-[#0A6346]"
              >
                <DollarSign className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Wallet &amp; Plans</span>
                <span className="sm:hidden">Wallet</span>
              </button>
            )}

            {/* Exit to public website */}
            <a
              href="/"
              aria-label="Exit to public website"
              className="hidden sm:inline-flex items-center space-x-1.5 rounded-lg border border-[#E8E6E1] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#4A4F4C] transition-colors duration-150 hover:bg-[#F7F6F3] hover:text-[#1D1F1E]"
            >
              <span>← Public Site</span>
            </a>

            {/* Assistant Quick Trigger */}
            <button
              onClick={() => setActiveTab('ai-agent')}
              aria-label="Ask the assistant"
              className="flex items-center space-x-1.5 rounded-lg border border-[#E8E6E1] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#4A4F4C] transition-colors duration-150 hover:bg-[#F7F6F3] hover:text-[#1D1F1E]"
            >
              <Bot className="w-3.5 h-3.5 text-[#0E7A55]" />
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
                  ? 'border-[#0E7A55] bg-[#0E7A55] text-[#E6FBF3]'
                  : 'border-[#E8E6E1] bg-[#E5F3EC] text-[#0A6346] hover:border-[#0E7A55]/50'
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
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-lg border-t border-[#E8E6E1] px-3 py-1.5 flex items-center justify-around">
        {(teyranoRole === 'admin'
          ? [
              { id: 'settings' as NavTab, label: 'Admin', icon: Settings, highlight: true },
              { id: 'properties' as NavTab, label: 'Catalogue', icon: Building2 },
              { id: 'crm' as NavTab, label: 'CRM', icon: Kanban },
              { id: 'deal-room' as NavTab, label: 'Escrow', icon: Handshake },
              { id: 'dashboard' as NavTab, label: 'Audit', icon: LayoutDashboard },
            ]
          : teyranoRole === 'agent'
          ? [
              { id: 'crm' as NavTab, label: 'CRM', icon: Kanban, highlight: true },
              { id: 'properties' as NavTab, label: 'Catalogue', icon: Building2 },
              { id: 'deal-room' as NavTab, label: 'Deals', icon: Handshake },
              { id: 'ai-agent' as NavTab, label: 'Assistant', icon: Bot },
              { id: 'monetization' as NavTab, label: 'Wallet', icon: DollarSign, isPrimary: true },
            ]
          : teyranoRole === 'seller' || teyranoRole === 'builder'
          ? [
              { id: 'properties' as NavTab, label: 'My Homes', icon: Building2, highlight: true },
              { id: 'deal-room' as NavTab, label: 'Deals', icon: Handshake },
              { id: 'library' as NavTab, label: 'Vault', icon: FolderGit2 },
              { id: 'ai-agent' as NavTab, label: 'Assistant', icon: Bot },
              { id: 'monetization' as NavTab, label: 'Wallet', icon: DollarSign, isPrimary: true },
            ]
          : [
              { id: 'properties' as NavTab, label: 'Catalogue', icon: Building2, highlight: true },
              { id: 'family-room' as NavTab, label: 'Family', icon: Users2 },
              { id: 'deal-room' as NavTab, label: 'Deals', icon: Handshake },
              { id: 'ai-agent' as NavTab, label: 'Assistant', icon: Bot },
              { id: 'monetization' as NavTab, label: 'Wallet', icon: DollarSign, isPrimary: true },
            ]
        )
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
                isActive ? 'text-[#0E7A55]' : 'text-[#5C615D] hover:text-[#4A4F4C]'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
                {tab.highlight && (
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-[#0E7A55]" />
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
          className="md:hidden fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex flex-col justify-end outline-none"
          // The dimmed area is part of the dialog element, so only a tap that lands on
          // the backdrop itself (not on the sheet inside it) counts as "dismiss".
          onClick={(e) => {
            if (e.target === e.currentTarget) closeMobileMenu();
          }}
        >
          <div className="bg-[#FFFFFF] border-t border-[#D4D0C7] rounded-t-3xl max-h-[85vh] overflow-y-auto p-5 pb-8 animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <TeyranoMark size={26} />
                <h3 className="text-sm font-extrabold tracking-[-0.02em] text-[#1D1F1E]">Teyrano</h3>
                <span className="rounded bg-[#E5F3EC] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.08em] text-[#0A6346]">
                  {teyranoRole === 'agent'
                    ? 'Broker CRM'
                    : teyranoRole === 'admin'
                    ? 'Admin'
                    : teyranoRole === 'seller' || teyranoRole === 'builder'
                    ? 'Owner Desk'
                    : 'Buyer Portal'}
                </span>
              </div>
              <button
                onClick={closeMobileMenu}
                aria-label="Close navigation"
                className="p-1.5 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile Appearance Toggle */}
            <div className="py-3 border-b border-[#E8E6E1] flex items-center justify-between">
              <span className="text-[10px] font-bold text-[#5C615D] uppercase tracking-wider">Appearance</span>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                aria-pressed={theme === 'dark'}
                className="flex items-center space-x-1.5 rounded-lg border border-[#D4D0C7] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#4A4F4C] transition-colors hover:border-[#0E7A55]/50"
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-[#0E7A55]" /> : <Moon className="w-3.5 h-3.5 text-[#5C615D]" />}
                <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            </div>

            {/* Mobile Hub Switcher */}
            <div className="py-3 border-b border-[#E8E6E1]">
              <span className="text-[10px] font-bold text-[#5C615D] uppercase tracking-wider block mb-2">Market label</span>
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
                        ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346]'
                        : 'bg-[#FFFFFF] border-[#D4D0C7] text-[#4A4F4C]'
                    }`}
                  >
                    <span className="block font-mono text-[11px] font-semibold text-[#5C615D]">{h.code}</span>
                    <span className="block text-[10px] truncate">{h.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Navigation Grid */}
            <div className="py-3 space-y-4">
              {visibleSections.map((sec, sIdx) => (
                <div key={sIdx} className="space-y-1.5">
                  <span className="text-[10px] font-bold text-[#5C615D] uppercase tracking-wider block">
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
                              ? 'bg-[#E5F3EC] font-semibold text-[#0A6346]'
                              : 'font-medium text-[#5C615D]'
                          }`}
                        >
                          {isActive && (
                            <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-[#0E7A55]" />
                          )}
                          <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#0E7A55]' : 'text-[#5C615D]'}`} />
                          <span className="flex-1 min-w-0 truncate">{item.label}</span>
                          {/* The same tag the sidebar shows. "Demo" is the one that
                              matters: a phone user who never sees it is not told the
                              catalogue is fixtures. */}
                          {item.tag && (
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-medium ${
                                item.tagCaution
                                  ? 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                                  : isActive
                                  ? 'bg-[#E5F3EC] text-[#0A6346]'
                                  : 'bg-[#F7F6F3] text-[#5C615D]'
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
            <div className="pt-3 border-t border-[#E8E6E1]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-[#5C615D] uppercase tracking-wider block">Switch Workspace Portal</span>
                {user && (
                  <button
                    type="button"
                    onClick={() => {
                      closeMobileMenu();
                      logout();
                    }}
                    className="text-xs font-semibold text-[#5C615D] hover:text-[#1D1F1E] hover:underline"
                  >
                    Sign out
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {roles.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      setTeyranoRole(r.id);
                      if (r.id === 'agent') {
                        setActiveTab('crm');
                      } else if (r.id === 'admin') {
                        setActiveTab('settings');
                      } else if (r.id === 'buyer' || r.id === 'investor') {
                        setActiveTab('properties');
                      } else if (r.id === 'seller' || r.id === 'builder') {
                        setActiveTab('properties');
                      }
                      closeMobileMenu();
                      showToast(`Switched workspace view to: ${r.label}`, 'info');
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs text-left font-medium transition-all ${
                      teyranoRole === r.id
                        ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346]'
                        : 'bg-[#FFFFFF] border-[#D4D0C7] text-[#5C615D]'
                    }`}
                  >
                    <span className="block font-semibold">{r.label}</span>
                    <span className="block text-[9px] text-[#5C615D] truncate">{r.desc}</span>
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
