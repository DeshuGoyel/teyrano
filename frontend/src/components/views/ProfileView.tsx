import React, { useState } from 'react';
import { useApp, NavTab } from '../../context/AppContext';
import { IS_MOCK } from '../../services/apiClient';
import { CurrencyCode, GlobalHub, TeyranoRole } from '../../types/propertyOS';
import {
  Building2,
  Brain,
  Check,
  FolderGit2,
  FileText,
  Handshake,
  Kanban,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  TrendingUp,
  UserRound,
  Users2,
  Workflow,
  DollarSign,
  Bot,
  Settings,
  Loader2,
} from 'lucide-react';
import { errorMessage } from '../../lib/errors';

// The "view as" labels mirror the sidebar switcher exactly. They are a display
// choice only - nothing here changes what the server lets the account do, and the
// copy says so rather than implying a permission change.
const DEFAULT_ROLE: { id: TeyranoRole; label: string; desc: string } = {
  id: 'agent', label: 'Broker / Realtor', desc: 'Working leads in the CRM',
};
const ROLES: { id: TeyranoRole; label: string; desc: string }[] = [
  { id: 'buyer', label: 'Buyer / Explorer', desc: 'Searching and comparing homes' },
  { id: 'seller', label: 'Property Owner', desc: 'Listing a property for sale' },
  DEFAULT_ROLE,
  { id: 'builder', label: 'Developer', desc: 'Reviewing catalogue inventory' },
  { id: 'lawyer', label: 'Conveyancer', desc: 'Reading documents and reports' },
  { id: 'lender', label: 'Mortgage Desk', desc: "Reviewing a buyer's file" },
  { id: 'investor', label: 'NRI / Cross-Border Buyer', desc: 'Comparing markets and currencies' },
];

const DEFAULT_HUB: { id: GlobalHub; label: string; code: string; currency: CurrencyCode } = {
  id: 'all', label: 'All markets', code: 'ALL', currency: 'INR',
};
const HUBS: { id: GlobalHub; label: string; code: string; currency: CurrencyCode }[] = [
  DEFAULT_HUB,
  { id: 'india', label: 'India', code: 'IN', currency: 'INR' },
  { id: 'uae', label: 'UAE', code: 'AE', currency: 'AED' },
  { id: 'uk', label: 'United Kingdom', code: 'GB', currency: 'GBP' },
  { id: 'usa', label: 'United States', code: 'US', currency: 'USD' },
  { id: 'singapore', label: 'Singapore', code: 'SG', currency: 'SGD' },
];

// Every management surface, reachable from here. Each tile only calls setActiveTab
// on a route that already exists in the shell, so a tile is never a dead link.
const SHORTCUTS: { id: NavTab; label: string; hint: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'properties', label: 'Property Catalogue', hint: 'Browse and match homes', icon: Building2 },
  { id: 'crm', label: 'Broker OS & CRM', hint: 'Leads and pipeline', icon: Kanban },
  { id: 'deal-room', label: 'Deal Room & Milestones', hint: 'Workspace records and documents', icon: Handshake },
  { id: 'monetization', label: 'Wallet & Plans', hint: 'Balance and credits', icon: DollarSign },
  { id: 'safety-desk', label: 'Trust & Safety Desk', hint: 'Verification and evidence', icon: ShieldCheck },
  { id: 'family-room', label: 'Family Decision Room', hint: 'Shared shortlists', icon: Users2 },
  { id: 'invest', label: 'Cross-Border Desk', hint: 'FX and exposure', icon: TrendingUp },
  { id: 'library', label: 'Verification Vault', hint: 'Documents and checks', icon: FolderGit2 },
  { id: 'reports', label: 'Valuation & Legal', hint: 'Generated reports', icon: FileText },
  { id: 'memory', label: 'Memory & Consent', hint: 'What is remembered', icon: Brain },
  { id: 'automations', label: 'Workflow Automations', hint: 'n8n integrations', icon: Workflow },
  { id: 'dashboard', label: 'Intelligence Telemetry', hint: 'Workspace signals', icon: LayoutDashboard },
  { id: 'ai-agent', label: 'Agent Console', hint: 'Ask the assistant', icon: Bot },
  { id: 'settings', label: 'Compliance & Settings', hint: 'Members, plan, health', icon: Settings },
];

export const ProfileView: React.FC = () => {
  const {
    user,
    role,
    teyranoRole,
    setTeyranoRole,
    selectedHub,
    setSelectedHub,
    setSelectedCurrency,
    workspaces,
    currentWorkspace,
    setCurrentWorkspace,
    setActiveTab,
    logout,
    initialized,
    updateProfile,
    showToast,
  } = useApp();

  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [phoneDraft, setPhoneDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // The hub reads its identity from the session, not its own fetch. Before the
  // initial session-restore finishes there is genuinely nothing to show, so we
  // say so with a loading state rather than painting dashes as if they were data.
  if (!initialized) {
    return (
      <div className="flex items-center space-x-3 p-8 text-[#5C615D] text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-[#0E7A55]" />
        <span>Loading your account…</span>
      </div>
    );
  }

  // Session restore completed but there is no authenticated user (signed out, or
  // the token was rejected). This is not a data error - it is an unauthenticated
  // state - and we name it as such instead of rendering an empty identity card.
  if (!user) {
    return (
      <div className="space-y-2 p-6 rounded-2xl bg-[#FBE9E6] border border-[#EBBDB6]">
        <h2 className="text-base font-bold text-[#C03A2B] flex items-center space-x-2">
          <UserRound className="w-5 h-5" />
          <span>Not signed in</span>
        </h2>
        <p className="text-xs text-[#8A3A2E] max-w-2xl">
          There is no authenticated session to manage yet, so this hub has nothing to show. This is not an error
          in your data - sign in from the public site to reach your workspace, preferences and controls.
        </p>
      </div>
    );
  }

  const initials = (user?.name || user?.email || 'TY').slice(0, 2).toUpperCase();
  const currentRole = ROLES.find((r) => r.id === teyranoRole) ?? DEFAULT_ROLE;
  const currentHub = HUBS.find((h) => h.id === selectedHub) ?? DEFAULT_HUB;

  const memberSince = user?.created_at ? new Date(user.created_at).toLocaleDateString() : '—';

  // Editing targets the real PATCH /auth/me, which accepts name and phone only.
  // Email is sign-in identity and the backend will not change it here, so the
  // form never offers an email field that would silently do nothing.
  const startEdit = () => {
    setNameDraft(user.name ?? '');
    setPhoneDraft(user.phone ?? '');
    setProfileError(null);
    setEditing(true);
  };

  const saveProfile = async () => {
    const nextName = nameDraft.trim();
    const nextPhone = phoneDraft.trim();
    if (nextName.length < 2) {
      setProfileError('Name must be at least 2 characters.');
      return;
    }
    if (nextPhone && nextPhone.length < 5) {
      setProfileError('Phone must be at least 5 characters, or leave it blank.');
      return;
    }
    setSaving(true);
    setProfileError(null);
    try {
      await updateProfile({ name: nextName, phone: nextPhone || undefined });
      setEditing(false);
      showToast('Profile updated', 'success');
    } catch (e) {
      setProfileError(errorMessage(e, 'Could not save your profile. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h2 className="text-xl font-bold text-[#1D1F1E] tracking-tight flex items-center space-x-2">
          <UserRound className="w-5 h-5 text-[#0E7A55]" />
          <span>Profile &amp; Account</span>
        </h2>
        <p className="text-xs text-[#5C615D] mt-1 max-w-2xl">
          Your signed-in identity, the workspace it belongs to, your view preferences, and a single place to reach
          every part of the console. Everything shown here is read from your live session — nothing on this page is a
          placeholder.
        </p>
      </div>

      {IS_MOCK && (
        <div className="p-3 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-xs text-[#8A5200]">
          Demo mode is on, so the identity and workspaces below may come from bundled fixtures rather than the API.
        </div>
      )}

      {/* Identity */}
      <section className="p-5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md">
        <div className="flex items-start space-x-4">
          <div className="w-14 h-14 shrink-0 rounded-2xl bg-[#E5F3EC] border border-[#AFD5C6] flex items-center justify-center text-lg font-bold text-[#0A6346]">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-[#1D1F1E] truncate">{user.name || 'Signed in'}</h3>
              {user.is_admin ? (
                <span className="rounded-full border border-[#AFD5C6] bg-[#E5F3EC] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0A6346]">
                  Platform admin
                </span>
              ) : null}
            </div>
            <p className="text-xs text-[#5C615D] mt-0.5 truncate">{user.email || '—'}</p>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] sm:grid-cols-3">
              <div>
                <dt className="text-[#5C615D] uppercase tracking-wider font-semibold">Account ID</dt>
                <dd className="font-mono text-[#4A4F4C] mt-0.5 truncate">{user.id || '—'}</dd>
              </div>
              <div>
                <dt className="text-[#5C615D] uppercase tracking-wider font-semibold">Member since</dt>
                <dd className="font-mono text-[#4A4F4C] mt-0.5">{memberSince}</dd>
              </div>
              <div>
                <dt className="text-[#5C615D] uppercase tracking-wider font-semibold">Phone</dt>
                <dd className="font-mono text-[#4A4F4C] mt-0.5 truncate">{user.phone || '—'}</dd>
              </div>
            </dl>
          </div>
          {!editing && (
            <button
              type="button"
              onClick={startEdit}
              className="shrink-0 rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#4A4F4C] hover:bg-[#F7F6F3]"
            >
              Edit
            </button>
          )}
        </div>

        {editing && (
          <div className="mt-4 space-y-3 border-t border-[#E8E6E1] pt-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-[11px] text-[#5C615D]">
                <span className="uppercase tracking-wider font-semibold">Name</span>
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  maxLength={100}
                  className="mt-1 w-full rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]/40"
                />
              </label>
              <label className="block text-[11px] text-[#5C615D]">
                <span className="uppercase tracking-wider font-semibold">Phone (optional)</span>
                <input
                  type="tel"
                  value={phoneDraft}
                  onChange={(e) => setPhoneDraft(e.target.value)}
                  maxLength={32}
                  className="mt-1 w-full rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]/40"
                />
              </label>
            </div>
            {profileError && (
              <p className="text-[11px] text-[#C03A2B]" role="alert">{profileError}</p>
            )}
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={saveProfile}
                disabled={saving}
                className="rounded-xl bg-[#0E7A55] px-4 py-2 text-xs font-bold text-[#E6FBF3] hover:bg-[#0A6346] disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save changes'}
              </button>
              <button
                type="button"
                onClick={() => { setEditing(false); setProfileError(null); }}
                disabled={saving}
                className="rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#4A4F4C] hover:bg-[#F7F6F3] disabled:opacity-60"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <p className="mt-4 text-[11px] text-[#5C615D] border-t border-[#E8E6E1] pt-3">
          Your name and phone save to your account through the secure profile endpoint. Email is your sign-in
          identity and can’t be changed here. Use the data controls below to export or delete your information.
        </p>
      </section>

      {/* Workspace / tenant */}
      <section className="p-5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
          <h3 className="font-semibold text-sm text-[#4A4F4C] flex items-center space-x-2">
            <Users2 className="w-4 h-4 text-[#0E7A55]" />
            <span>Workspace</span>
          </h3>
          <span className="text-[10px] uppercase tracking-wider text-[#5C615D] font-mono">
            your role: {role}
          </span>
        </div>

        {workspaces.length === 0 && (
          <p className="text-xs text-[#5C615D]">
            This account is not a member of any workspace yet. Create one from Compliance &amp; Settings to use
            tenant-scoped surfaces.
          </p>
        )}

        {workspaces.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] text-[#5C615D]">
              {currentWorkspace
                ? `You are managing as "${currentWorkspace.name}". Switching here re-points every tenant-scoped surface (wallet, verifications, documents).`
                : 'No workspace is active for this session.'}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {workspaces.map((ws) => {
                const isActive = currentWorkspace?.id === ws.id;
                return (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => setCurrentWorkspace(ws)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                      isActive
                        ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346] font-semibold'
                        : 'bg-[#FFFFFF] border-[#D4D0C7] text-[#4A4F4C] hover:bg-[#F7F6F3]'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{ws.name}</span>
                      <span className="block text-[10px] text-[#5C615D] font-mono">plan: {ws.plan}</span>
                    </span>
                    {isActive && <Check className="w-4 h-4 shrink-0 text-[#0E7A55]" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Preferences: view-as label + market label */}
      <section className="p-5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md space-y-4">
        <h3 className="font-semibold text-sm text-[#4A4F4C]">View preferences</h3>

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] text-[#5C615D] uppercase tracking-wider font-semibold">View as</span>
            <span className="text-[10px] text-[#5C615D]">label only — does not change server permissions</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {ROLES.map((r) => {
              const isActive = teyranoRole === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setTeyranoRole(r.id)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                    isActive
                      ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346] font-semibold'
                      : 'bg-[#FFFFFF] border-[#D4D0C7] text-[#4A4F4C] hover:bg-[#F7F6F3]'
                  }`}
                >
                  <span className="block">{r.label}</span>
                  <span className="block text-[10px] text-[#5C615D] truncate">{r.desc}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-[#5C615D]">
            Currently viewing the console as <span className="font-semibold text-[#0A6346]">{currentRole.label}</span>.
          </p>
        </div>

        <div className="border-t border-[#E8E6E1] pt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] text-[#5C615D] uppercase tracking-wider font-semibold">Market label &amp; currency</span>
            <span className="text-[10px] text-[#5C615D]">display preference</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {HUBS.map((h) => {
              const isActive = selectedHub === h.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    setSelectedHub(h.id);
                    setSelectedCurrency(h.currency);
                  }}
                  className={`rounded-xl border px-2 py-2 text-center text-xs transition-colors ${
                    isActive
                      ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346] font-semibold'
                      : 'bg-[#FFFFFF] border-[#D4D0C7] text-[#4A4F4C] hover:bg-[#F7F6F3]'
                  }`}
                >
                  <span className="block font-mono text-[10px] text-[#5C615D]">{h.code}</span>
                  <span className="block truncate">{h.label}</span>
                  <span className="block text-[10px] text-[#0E7A55] font-mono">{h.currency}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-[#5C615D]">
            Showing <span className="font-semibold text-[#0A6346]">{currentHub.label}</span> ({currentHub.currency}).
          </p>
        </div>
      </section>

      {/* Manage everything */}
      <section className="p-5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md space-y-3">
        <h3 className="font-semibold text-sm text-[#4A4F4C]">Manage everything</h3>
        <p className="text-[11px] text-[#5C615D] -mt-1">Every part of the console, one tap away.</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {SHORTCUTS.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveTab(s.id)}
                className="flex items-center space-x-3 rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] px-3 py-2.5 text-left transition-colors hover:border-[#0E7A55]/40 hover:bg-[#F7F6F3]"
              >
                <span className="w-8 h-8 shrink-0 rounded-lg bg-[#E5F3EC] flex items-center justify-center">
                  <Icon className="w-4 h-4 text-[#0E7A55]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-[#4A4F4C] truncate">{s.label}</span>
                  <span className="block text-[10px] text-[#5C615D] truncate">{s.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Session */}
      <section className="p-5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center space-x-3">
          <a
            href="/"
            className="px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#D4D0C7] text-xs font-semibold text-[#4A4F4C] hover:bg-[#F7F6F3]"
          >
            View public site
          </a>
          <a
            href="/map.html"
            className="px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#D4D0C7] text-xs font-semibold text-[#4A4F4C] hover:bg-[#F7F6F3]"
          >
            Live market map
          </a>
        </div>

        {confirmSignOut ? (
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={logout}
              className="px-3 py-2 rounded-xl bg-[#F3D3CE] text-[#1D1F1E] text-xs font-bold hover:bg-[#EBBDB6]"
            >
              Confirm sign out
            </button>
            <button
              type="button"
              onClick={() => setConfirmSignOut(false)}
              className="px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#D4D0C7] text-xs font-semibold text-[#4A4F4C]"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmSignOut(true)}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#D4D0C7] text-xs font-semibold text-[#C03A2B] hover:bg-[#FBE9E6]"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        )}
      </section>
    </div>
  );
};
