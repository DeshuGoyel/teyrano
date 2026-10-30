import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import {
  AuditLogResponse,
  HealthStatus,
  Role,
  UsageStats,
  WorkspaceMember,
  WorkspaceStats,
} from '../../types/api';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Crown,
  Database,
  HardDrive,
  Lock,
  RefreshCw,
  Server,
  Settings,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: 'owner', label: 'Owner' },
  { value: 'editor', label: 'Editor' },
  { value: 'viewer', label: 'Viewer' },
];

const ROLE_HINT: Record<Role, string> = {
  owner: 'Full control, including members and billing',
  editor: 'Upload, chat, tasks and reports',
  viewer: 'Read-only search and chat history',
};

const ROLE_STYLES: Record<Role, string> = {
  owner: 'bg-purple-500/10 text-purple-300 border-purple-500/30',
  editor: 'bg-blue-500/10 text-blue-300 border-blue-500/30',
  viewer: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
};

export const AdminSettingsView: React.FC = () => {
  const { currentWorkspace, role, user, showToast } = useApp();

  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [stats, setStats] = useState<WorkspaceStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);

  // Platform-wide data is a different animal from workspace telemetry: it spans
  // every tenant and the API only answers a platform administrator. We ask for
  // it only when this signed-in user actually holds that flag.
  const [usage, setUsage] = useState<UsageStats | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogResponse[]>([]);
  const [adminError, setAdminError] = useState<string | null>(null);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Role>('editor');
  const [isInviting, setIsInviting] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  const isOwner = role === 'owner';
  const isPlatformAdmin = Boolean(user?.is_admin);

  const loadWorkspaceData = useCallback(async () => {
    if (!currentWorkspace) {
      setMembers([]);
      setStats(null);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const [memberList, workspaceStats] = await Promise.all([
        api.getMembers(currentWorkspace.id),
        api.getWorkspaceStats(currentWorkspace.id),
      ]);
      setMembers(memberList);
      setStats(workspaceStats);
    } catch (err: any) {
      // Surface the failure instead of rendering invented numbers.
      setLoadError(err?.message || 'Could not load workspace administration data');
      setMembers([]);
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, [currentWorkspace]);

  const loadHealth = useCallback(async () => {
    try {
      setHealth(await api.getHealth());
      setHealthError(null);
    } catch (err: any) {
      setHealth(null);
      setHealthError(err?.message || 'Health probe failed');
    }
  }, []);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  useEffect(() => {
    if (!isPlatformAdmin) {
      setUsage(null);
      setAuditLogs([]);
      setAdminError(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const [metrics, logs] = await Promise.all([api.getUsageStats(), api.getAuditLogs()]);
        if (cancelled) return;
        setUsage(metrics);
        setAuditLogs(logs);
        setAdminError(null);
      } catch (err: any) {
        if (cancelled) return;
        setUsage(null);
        setAuditLogs([]);
        setAdminError(err?.message || 'Could not load platform administration data');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isPlatformAdmin]);

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !currentWorkspace) return;
    if (!isOwner) {
      showToast('Only workspace Owners can add members', 'error');
      return;
    }
    try {
      setIsInviting(true);
      const created = await api.addMember(currentWorkspace.id, inviteEmail.trim(), inviteRole);
      setMembers((prev) => [...prev, created]);
      showToast(`${inviteEmail.trim()} added as ${inviteRole}`, 'success');
      setInviteEmail('');
    } catch (err: any) {
      showToast(err?.message || 'Failed to add member', 'error');
    } finally {
      setIsInviting(false);
    }
  };

  const handleRoleChange = async (member: WorkspaceMember, nextRole: Role) => {
    if (!currentWorkspace) return;
    setBusyUserId(member.user_id);
    try {
      const updated = await api.updateMemberRole(currentWorkspace.id, member.user_id, nextRole);
      setMembers((prev) =>
        prev.map((m) => (m.user_id === member.user_id ? { ...m, role: updated.role } : m)),
      );
      showToast(`${displayName(member)} is now ${ROLE_OPTIONS.find((r) => r.value === nextRole)?.label}`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not change this member role', 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRemoveMember = async (member: WorkspaceMember) => {
    if (!currentWorkspace) return;
    setBusyUserId(member.user_id);
    try {
      await api.removeMember(currentWorkspace.id, member.user_id);
      setMembers((prev) => prev.filter((m) => m.user_id !== member.user_id));
      showToast(`${displayName(member)} removed from this workspace`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not remove this member', 'error');
    } finally {
      setBusyUserId(null);
      setConfirmRemove(null);
    }
  };

  const healthLabel = healthError
    ? 'Unreachable'
    : health
    ? health.status === 'healthy'
      ? 'Operational'
      : 'Degraded'
    : 'Checking…';
  const healthTone = health?.status === 'healthy'
    ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
    : health
    ? 'text-rose-300 border-rose-500/30 bg-rose-500/10'
    : 'text-slate-400 border-slate-700 bg-slate-800/60';

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <Settings className="w-5 h-5 text-indigo-400" />
            <span>Workspace Settings & Administration</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            {currentWorkspace
              ? `Managing "${currentWorkspace.name}". Every number on this page is read from this workspace's own records.`
              : 'No workspace is attached to this session yet.'}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold ${healthTone}`}>
            {healthLabel}
          </span>
          <button
            type="button"
            onClick={() => {
              loadWorkspaceData();
              loadHealth();
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center space-x-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {!currentWorkspace && (
        <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/20 text-xs text-amber-300 flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Create or join a workspace before administering team members.</span>
        </div>
      )}

      {loadError && (
        <div className="p-4 rounded-2xl bg-rose-950/20 border border-rose-500/30 text-xs text-rose-300 flex items-start justify-between gap-3">
          <div className="flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={loadWorkspaceData}
            className="shrink-0 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-200 font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Workspace telemetry — real, tenant-scoped counters */}
      <div className="p-5 rounded-2xl bg-[#1A2234] border border-slate-800 shadow-md space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-indigo-400" />
            <h3 className="font-semibold text-sm text-slate-200">Workspace Usage</h3>
          </div>
          <span className="text-[11px] text-slate-500 font-mono">
            {stats ? `${stats.workspace_id.slice(0, 8)} · plan ${stats.plan}` : 'this tenant only'}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Metric label="Members" value={stats?.member_count} />
          <Metric label="Documents" value={stats?.document_count} />
          <Metric label="Indexed" value={stats?.indexed_document_count} />
          <Metric label="Chunks" value={stats?.chunk_count} />
          <Metric label="Chat sessions" value={stats?.chat_session_count} />
          <Metric label="Messages" value={stats?.message_count} />
          <Metric label="Open tasks" value={stats?.open_task_count} hint={stats ? `of ${stats.task_count} total` : undefined} />
          <Metric label="Reports" value={stats?.report_count} />
        </div>
        <p className="text-[11px] text-slate-500">
          Documents, chunks and messages are counted for this workspace only. A missing value shows as a dash while
          loading; it is never substituted with a placeholder number.
        </p>
      </div>

      {/* Team members and roles */}
      <div className="p-5 rounded-2xl bg-[#1A2234] border border-slate-800 shadow-md space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Users className="w-4 h-4 text-purple-400" />
            <h3 className="font-semibold text-sm text-slate-200">Team Members & Permissions</h3>
          </div>
          <span className="text-[11px] text-slate-500 font-mono">
            Plan: {currentWorkspace?.plan ?? '—'}
          </span>
        </div>

        {!isOwner && (
          <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/20 text-xs text-amber-300 flex items-center space-x-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              You are signed in as {role.toUpperCase()}. Roles are enforced by the API; changing members and roles
              requires the Owner role.
            </span>
          </div>
        )}

        {isOwner && (
          <form onSubmit={handleInviteMember} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="email"
              required
              placeholder="teammate@company.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="flex-1 px-3.5 py-2 bg-[#131926] border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as Role)}
              className="px-3 py-2 bg-[#131926] border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              {ROLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={isInviting || !inviteEmail}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center space-x-1.5 shadow-md shadow-indigo-600/20"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isInviting ? 'Adding…' : 'Add Member'}</span>
            </button>
          </form>
        )}
        {isOwner && (
          <p className="text-[11px] text-slate-500">
            Adding a member attaches an <em>existing</em> account by email. No invitation email is delivered — the
            person must already have signed up.
          </p>
        )}

        <div className="space-y-2">
          {loading && members.length === 0 && (
            <p className="text-xs text-slate-500 py-2">Loading members…</p>
          )}
          {!loading && members.length === 0 && !loadError && (
            <p className="text-xs text-slate-500 py-2">This workspace has no members yet.</p>
          )}
          {members.map((member) => {
            const isSelf = member.user_id === user?.id;
            const busy = busyUserId === member.user_id;
            return (
              <div
                key={member.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-[#131926] border border-slate-800/80 text-xs"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[10px] text-slate-300">
                    {member.user?.name ? member.user.name.slice(0, 2).toUpperCase() : 'MB'}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-200 flex items-center space-x-1.5">
                      <span>{displayName(member)}</span>
                      {isSelf && <span className="text-[10px] text-indigo-400 font-mono">you</span>}
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      {member.user?.email || member.user_id}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {isOwner && !isSelf ? (
                    <select
                      value={member.role}
                      disabled={busy}
                      onChange={(e) => handleRoleChange(member, e.target.value as Role)}
                      className={`text-[10px] uppercase font-bold px-2.5 py-1 rounded-lg border bg-[#0E131F] ${ROLE_STYLES[member.role]}`}
                      title={ROLE_HINT[member.role]}
                    >
                      {ROLE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span
                      className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full border ${ROLE_STYLES[member.role]}`}
                    >
                      {member.role}
                    </span>
                  )}

                  {isOwner && !isSelf && (
                    confirmRemove === member.user_id ? (
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRemoveMember(member)}
                          className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold disabled:opacity-50"
                        >
                          {busy ? 'Removing…' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRemove(null)}
                          className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRemove(member.user_id)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-300 border border-slate-700 hover:border-rose-500/40"
                        title="Remove from workspace"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {isOwner && (
          <p className="text-[11px] text-slate-500">
            Changing a role takes effect on the member's very next API call — permissions are checked server-side, so
            this is not a display-only setting.
          </p>
        )}
      </div>

      {/* Billing entitlement */}
      <div className="p-5 rounded-2xl bg-[#1A2234] border border-slate-800 shadow-md space-y-3">
        <div className="flex items-center space-x-2">
          <Crown className="w-4 h-4 text-[#D4AF37]" />
          <h3 className="font-semibold text-sm text-slate-200">Billing Plan</h3>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 rounded-xl bg-[#131926] border border-slate-800">
          <div>
            <span className="text-sm font-bold text-white capitalize">
              {currentWorkspace?.plan ?? 'No workspace'}
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Plan is a billing entitlement. Changes are applied by a platform administrator, not from this screen.
            </p>
          </div>
          <span className="text-[11px] text-slate-500 font-mono">
            workspace {currentWorkspace?.id.slice(0, 8) ?? '—'}
          </span>
        </div>
      </div>

      {/* Platform administration — only for accounts that can actually read it */}
      <div className="p-5 rounded-2xl bg-[#1A2234] border border-slate-800 shadow-md space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Shield className="w-4 h-4 text-emerald-400" />
            <h3 className="font-semibold text-sm text-slate-200">Platform Administration</h3>
          </div>
          <span className="text-[11px] text-slate-500 font-mono">all tenants · admin only</span>
        </div>

        {!isPlatformAdmin && (
          <p className="text-xs text-slate-400">
            Cross-tenant metrics and the platform audit trail are restricted to platform administrators. Your own
            workspace numbers are shown above.
          </p>
        )}

        {isPlatformAdmin && adminError && (
          <div className="p-3 rounded-xl bg-rose-950/20 border border-rose-500/30 text-xs text-rose-300 flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{adminError}</span>
          </div>
        )}

        {isPlatformAdmin && !adminError && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              <Metric label="Workspaces" value={usage?.workspace_count} />
              <Metric label="Users" value={usage?.user_count} />
              <Metric label="Documents" value={usage?.document_count} />
              <Metric label="Indexed chunks" value={usage?.indexed_chunk_count} />
              <Metric label="Chat sessions" value={usage?.chat_session_count} />
              <Metric label="Failed jobs" value={usage?.failed_job_count} tone="danger" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-300">Audit trail</h4>
                <span className="text-[11px] text-slate-500 font-mono">
                  {auditLogs.length} most recent
                </span>
              </div>
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {auditLogs.length === 0 && (
                  <p className="text-xs text-slate-500 py-2">No audit events recorded yet.</p>
                )}
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-lg bg-[#131926] border border-slate-800/80 text-xs flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-indigo-300 font-semibold block truncate">{log.action}</span>
                      <span className="text-[10px] text-slate-500 block">
                        {log.entity}
                        {log.user_id ? ` · user ${log.user_id.slice(0, 8)}` : ' · system'}
                        {log.ip ? ` · ${log.ip}` : ''}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono shrink-0">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Runtime health — the probe either answered or it did not */}
      <div className="p-5 rounded-2xl bg-[#1A2234] border border-slate-800 shadow-md space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Server className="w-4 h-4 text-indigo-400" />
            <h3 className="font-semibold text-sm text-slate-200">Runtime Health</h3>
          </div>
          <span className="text-[11px] text-slate-500 font-mono">
            {health ? new Date(health.timestamp).toLocaleTimeString() : 'no probe yet'}
          </span>
        </div>
        {healthError && (
          <div className="p-3 rounded-xl bg-rose-950/20 border border-rose-500/30 text-xs text-rose-300 flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{healthError}</span>
          </div>
        )}
        {health && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <HealthRow
              icon={<Database className="w-3.5 h-3.5" />}
              label="Database"
              value={health.database}
              ok={health.database === 'connected'}
            />
            <HealthRow
              icon={<HardDrive className="w-3.5 h-3.5" />}
              label="Object storage"
              value={health.storage}
              ok
            />
            <HealthRow
              icon={<Activity className="w-3.5 h-3.5" />}
              label="Cache / queue"
              value={health.redis}
              ok={false}
              neutral
            />
          </div>
        )}
        {health && (
          <p className="text-[11px] text-slate-500">
            Environment: <span className="font-mono">{health.environment}</span>. A component reported as
            &quot;not_configured&quot; is genuinely absent in this deployment, not silently substituted.
          </p>
        )}
      </div>
    </div>
  );
};

const displayName = (member: WorkspaceMember) => member.user?.name || member.user?.email || member.user_id;

const Metric: React.FC<{ label: string; value?: number; hint?: string; tone?: 'default' | 'danger' }> = ({
  label,
  value,
  hint,
  tone = 'default',
}) => (
  <div className="p-3 rounded-xl bg-[#131926] border border-slate-800">
    <span className="text-[10px] text-slate-400 uppercase font-semibold block">{label}</span>
    <span
      className={`text-xl font-bold mt-1 block font-mono ${
        tone === 'danger' && value ? 'text-rose-400' : 'text-white'
      }`}
    >
      {value === undefined ? '—' : value}
    </span>
    {hint && <span className="text-[10px] text-slate-500 block mt-0.5">{hint}</span>}
  </div>
);

const HealthRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  ok: boolean;
  neutral?: boolean;
}> = ({ icon, label, value, ok, neutral }) => (
  <div className="p-3 rounded-xl bg-[#131926] border border-slate-800 space-y-1">
    <span className="text-[10px] text-slate-400 uppercase font-semibold flex items-center space-x-1.5">
      {icon}
      <span>{label}</span>
    </span>
    <span
      className={`text-xs font-mono font-semibold flex items-center space-x-1.5 ${
        neutral ? 'text-slate-400' : ok ? 'text-emerald-400' : 'text-rose-300'
      }`}
    >
      {!neutral && (ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />)}
      <span>{value}</span>
    </span>
  </div>
);
