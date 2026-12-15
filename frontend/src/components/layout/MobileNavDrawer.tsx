import React from 'react';
import { Moon, Sun, X } from 'lucide-react';
import { NavTab } from '../../context/AppContext';
import { isViewEnabled } from '../../lib/labs';
import { Theme } from '../../lib/theme';
import { TeyranoRole, GlobalHub, CurrencyCode } from '../../types/propertyOS';
import { User } from '../../types/api';
import { TeyranoMark } from '../brand/TeyranoMark';
import {
  getMobileBottomTabs,
  HubDef,
  NavSectionDef,
  RoleDef,
} from './appShellConfig';

interface MobileNavDrawerProps {
  teyranoRole: TeyranoRole;
  setTeyranoRole: (role: TeyranoRole) => void;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  mobileMenuOpen: boolean;
  closeMobileMenu: () => void;
  drawerRef: React.RefObject<HTMLDivElement>;
  theme: Theme;
  onToggleTheme: () => void;
  hubs: HubDef[];
  selectedHub: GlobalHub;
  setSelectedHub: (hub: GlobalHub) => void;
  setSelectedCurrency: (currency: CurrencyCode) => void;
  visibleSections: NavSectionDef[];
  user: User | null;
  logout: () => void;
  roles: RoleDef[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

/**
 * Mobile bottom navigation bar and accessible slide-up full navigation drawer (<768px).
 */
export const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({
  teyranoRole,
  setTeyranoRole,
  activeTab,
  setActiveTab,
  mobileMenuOpen,
  closeMobileMenu,
  drawerRef,
  theme,
  onToggleTheme,
  hubs,
  selectedHub,
  setSelectedHub,
  setSelectedCurrency,
  visibleSections,
  user,
  logout,
  roles,
  showToast,
}) => (
  <>
    {/* Mobile Bottom Navigation (<768px, fixed bottom) */}
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-lg border-t border-[#E8E6E1] px-3 py-1.5 flex items-center justify-around">
      {getMobileBottomTabs(teyranoRole)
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
  </>
);
