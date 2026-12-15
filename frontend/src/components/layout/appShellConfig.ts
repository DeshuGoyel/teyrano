import React from 'react';
import { NavTab } from '../../context/AppContext';
import { IS_MOCK } from '../../services/apiClient';
import { TeyranoRole, GlobalHub, CurrencyCode } from '../../types/propertyOS';
import {
  LayoutDashboard,
  FolderGit2,
  FileText,
  Settings,
  Building2,
  Bot,
  Kanban,
  Handshake,
  DollarSign,
  Users2,
  ShieldCheck,
  TrendingUp,
  Brain,
  Workflow,
  UserRound,
  Stamp,
} from 'lucide-react';

export interface NavItemDef {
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

export interface NavSectionDef {
  title: string;
  items: NavItemDef[];
}

export interface HubDef {
  id: GlobalHub;
  label: string;
  code: string;
  currency: CurrencyCode;
  symbol: string;
}

export interface RoleDef {
  id: TeyranoRole;
  label: string;
  badge: string;
  desc: string;
}

export const DEFAULT_HUB: HubDef = {
  id: 'all', label: 'All markets', code: 'ALL', currency: 'INR', symbol: '₹',
};

export const HUBS: HubDef[] = [
  DEFAULT_HUB,
  { id: 'india', label: 'India', code: 'IN', currency: 'INR', symbol: '₹' },
  { id: 'uae', label: 'UAE', code: 'AE', currency: 'AED', symbol: 'د.إ' },
  { id: 'uk', label: 'United Kingdom', code: 'GB', currency: 'GBP', symbol: '£' },
  { id: 'usa', label: 'United States', code: 'US', currency: 'USD', symbol: '$' },
  { id: 'singapore', label: 'Singapore', code: 'SG', currency: 'SGD', symbol: 'S$' },
];

// Labels only — no view here changes what the server lets you do.
export const DEFAULT_ROLE: RoleDef = {
  id: 'buyer', label: 'Home Buyer', badge: 'Buyer', desc: 'Explore verified homes, 7 checks & escrow',
};

export function getRoles(isAdmin?: boolean): RoleDef[] {
  return [
    DEFAULT_ROLE,
    { id: 'seller', label: 'Property Owner', badge: 'Owner', desc: 'Submit property & review viewing/offer requests' },
    { id: 'agent', label: 'Broker / Agent', badge: 'Agent CRM', desc: 'Manage client pipeline & deal rooms' },
    ...(isAdmin
      ? [{ id: 'admin' as TeyranoRole, label: 'Platform Admin', badge: 'Admin', desc: 'Platform governance & moderation' }]
      : []),
  ];
}

export function getNavSections(role: TeyranoRole): NavSectionDef[] {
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
        items: [
          { ...itemSettings, highlight: true },
          itemOwnerIntake,
          itemListingRequests,
          itemProperties,
          itemCrm,
          itemDealRoom,
        ],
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
          itemListingRequests,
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
}

export function getMobileBottomTabs(role: TeyranoRole): NavItemDef[] {
  if (role === 'admin') {
    return [
      { id: 'settings', label: 'Admin', icon: Settings, highlight: true },
      { id: 'properties', label: 'Catalogue', icon: Building2 },
      { id: 'crm', label: 'CRM', icon: Kanban },
      { id: 'deal-room', label: 'Escrow', icon: Handshake },
      { id: 'dashboard', label: 'Audit', icon: LayoutDashboard },
    ];
  }
  if (role === 'agent') {
    return [
      { id: 'crm', label: 'CRM', icon: Kanban, highlight: true },
      { id: 'properties', label: 'Catalogue', icon: Building2 },
      { id: 'deal-room', label: 'Deals', icon: Handshake },
      { id: 'ai-agent', label: 'Assistant', icon: Bot },
      { id: 'monetization', label: 'Wallet', icon: DollarSign, isPrimary: true },
    ];
  }
  if (role === 'seller' || role === 'builder') {
    return [
      { id: 'properties', label: 'My Homes', icon: Building2, highlight: true },
      { id: 'deal-room', label: 'Deals', icon: Handshake },
      { id: 'library', label: 'Vault', icon: FolderGit2 },
      { id: 'ai-agent', label: 'Assistant', icon: Bot },
      { id: 'monetization', label: 'Wallet', icon: DollarSign, isPrimary: true },
    ];
  }
  return [
    { id: 'properties', label: 'Catalogue', icon: Building2, highlight: true },
    { id: 'family-room', label: 'Family', icon: Users2 },
    { id: 'deal-room', label: 'Deals', icon: Handshake },
    { id: 'ai-agent', label: 'Assistant', icon: Bot },
    { id: 'monetization', label: 'Wallet', icon: DollarSign, isPrimary: true },
  ];
}
