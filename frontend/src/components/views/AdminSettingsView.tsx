import { ListingIssueReviewPanel } from './ListingIssueReviewPanel';
import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import {
  AuditLogResponse,
  FoundingApplication,
  HealthStatus,
  Role,
  UsageStats,
  WorkspaceMember,
  WorkspaceStats,
  ListingReport,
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
  ShieldAlert,
} from 'lucide-react';
import { errorMessage } from '../../lib/errors';
import { AgentLicenseReviewPanel } from './AgentLicenseReviewPanel';
import { PublicationReviewPanel } from './PublicationReviewPanel';
import { TaxRulesPanel } from './TaxRulesPanel';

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
  owner: 'bg-[#E6F4F1] text-[#0F766E] border-[#B9D9D4]',
  editor: 'bg-[#E6F4F1] text-[#0F766E] border-[#B9D9D4]',
  viewer: 'bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]',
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

  // Public founding-seat applications are inbound leads, not tenant rows, so
  // they read on the same platform-admin privilege but carry their own honest
  // loading / empty / error state.
  const [applications, setApplications] = useState<FoundingApplication[] | null>(null);
  const [appsError, setAppsError] = useState<string | null>(null);

  // Listing moderation queue (Slice C) — reports from buyers with anti-griefing protection
  const [reports, setReports] = useState<ListingReport[] | null>(null);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportFilter, setReportFilter] = useState<'all' | 'pending' | 'resolved' | 'dismissed'>('all');
  const [busyReportId, setBusyReportId] = useState<string | null>(null);
  const [reportNotes, setReportNotes] = useState<Record<string, string>>({});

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
    } catch (err) {
      // Surface the failure instead of rendering invented numbers.
      setLoadError(errorMessage(err, 'Could not load workspace administration data'));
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
    } catch (err) {
      setHealth(null);
      setHealthError(errorMessage(err, 'Health probe failed'));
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
      setApplications(null);
      setAppsError(null);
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
      } catch (err) {
        if (cancelled) return;
        setUsage(null);
        setAuditLogs([]);
        setAdminError(errorMessage(err, 'Could not load platform administration data'));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isPlatformAdmin]);

  const loadReports = useCallback(async () => {
    if (!isPlatformAdmin) return;
    setReportsLoading(true);
    try {
      const data = await api.getModerationReports();
      setReports(data);
      setReportsError(null);
    } catch (err) {
      setReportsError(errorMessage(err, 'Could not load listing moderation reports'));
    } finally {
      setReportsLoading(false);
    }
  }, [isPlatformAdmin]);

  useEffect(() => {
    if (isPlatformAdmin) {
      loadReports();
    }
  }, [isPlatformAdmin, loadReports]);

  const handleUpdateReport = async (reportId: string, status: 'reviewed' | 'resolved' | 'dismissed') => {
    setBusyReportId(reportId);
    try {
      const note = reportNotes[reportId] || undefined;
      const updated = await api.reviewModerationReport(reportId, {
        status,
        admin_notes: note,
        action_taken: `Report marked as ${status} by admin`,
      });
      setReports((prev) => (prev ? prev.map((r) => (r.id === reportId ? updated : r)) : null));
      showToast(`Report updated to ${status}`, 'success');
    } catch (err) {
      showToast(errorMessage(err, 'Failed to update moderation report'), 'error');
    } finally {
      setBusyReportId(null);
    }
  };

  useEffect(() => {
    if (!isPlatformAdmin) return;
    let cancelled = false;
    (async () => {
      try {
        const apps = await api.getFoundingApplications();
        if (cancelled) return;
        setApplications(apps);
        setAppsError(null);
      } catch (err) {
        if (cancelled) return;
        setApplications(null);
        setAppsError(errorMessage(err, 'Could not load founding applications'));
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
    } catch (err) {
      showToast(errorMessage(err, 'Failed to add member'), 'error');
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
    } catch (err) {
      showToast(errorMessage(err, 'Could not change this member role'), 'error');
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
    } catch (err) {
      showToast(errorMessage(err, 'Could not remove this member'), 'error');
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
    ? 'text-[#0E7A55] border-[#AFD5C6] bg-[#E5F3EC]'
    : health
    ? 'text-[#C03A2B] border-[#E7BDB7] bg-[#FBE9E6]'
    : 'text-[#5C615D] border-[#E8E6E1] bg-[#F7F6F3]';

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1D1F1E] tracking-tight flex items-center space-x-2">
            <Settings className="w-5 h-5 text-[#0E7A55]" />
            <span>Workspace Settings & Administration</span>
          </h2>
          <p className="text-xs text-[#5C615D] mt-1 max-w-2xl">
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
            className="px-3 py-1.5 rounded-xl bg-[#F7F6F3] hover:bg-[#F7F6F3] text-[#4A4F4C] text-xs font-semibold flex items-center space-x-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {!currentWorkspace && (
        <div className="p-4 rounded-2xl bg-[#FDF2E2] border border-[#EBD3A8] text-xs text-[#8A5200] flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Create or join a workspace before administering team members.</span>
        </div>
      )}

      {loadError && (
        <div className="p-4 rounded-2xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B] flex items-start justify-between gap-3">
          <div className="flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={loadWorkspaceData}
            className="shrink-0 px-2.5 py-1 rounded-lg bg-[#FBE9E6] border border-[#E7BDB7] text-[#8E2A21] font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Workspace telemetry — real, tenant-scoped counters */}
      <div className="p-5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-[#0E7A55]" />
            <h3 className="font-semibold text-sm text-[#4A4F4C]">Workspace Usage</h3>
          </div>
          <span className="text-[11px] text-[#5C615D] font-mono">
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
        <p className="text-[11px] text-[#5C615D]">
          Documents, chunks and messages are counted for this workspace only. A missing value shows as a dash while
          loading; it is never substituted with a placeholder number.
        </p>
      </div>

      {/* Team members and roles */}
      <div className="p-5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
          <div className="flex items-center space-x-2">
            <Users className="w-4 h-4 text-[#0F766E]" />
            <h3 className="font-semibold text-sm text-[#4A4F4C]">Team Members & Permissions</h3>
          </div>
          <span className="text-[11px] text-[#5C615D] font-mono">
            Plan: {currentWorkspace?.plan ?? '—'}
          </span>
        </div>

        {!isOwner && (
          <div className="p-3 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-xs text-[#8A5200] flex items-center space-x-2">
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
              className="flex-1 px-3.5 py-2 bg-[#FFFFFF] border border-[#E8E6E1] rounded-xl text-xs text-[#4A4F4C] focus:border-[#0E7A55]"
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as Role)}
              className="px-3 py-2 bg-[#FFFFFF] border border-[#E8E6E1] rounded-xl text-xs text-[#4A4F4C] focus:border-[#0E7A55]"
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
              className="px-4 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center space-x-1.5 shadow-md shadow-[#0E7A55]/10"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isInviting ? 'Adding…' : 'Add Member'}</span>
            </button>
          </form>
        )}
        {isOwner && (
          <p className="text-[11px] text-[#5C615D]">
            Adding a member attaches an <em>existing</em> account by email. No invitation email is delivered — the
            person must already have signed up.
          </p>
        )}

        <div className="space-y-2">
          {loading && members.length === 0 && (
            <p className="text-xs text-[#5C615D] py-2">Loading members…</p>
          )}
          {!loading && members.length === 0 && !loadError && (
            <p className="text-xs text-[#5C615D] py-2">This workspace has no members yet.</p>
          )}
          {members.map((member) => {
            const isSelf = member.user_id === user?.id;
            const busy = busyUserId === member.user_id;
            return (
              <div
                key={member.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-xs"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-7 h-7 rounded-full bg-[#F7F6F3] flex items-center justify-center font-bold text-[10px] text-[#4A4F4C]">
                    {member.user?.name ? member.user.name.slice(0, 2).toUpperCase() : 'MB'}
                  </div>
                  <div>
                    <span className="font-semibold text-[#4A4F4C] flex items-center space-x-1.5">
                      <span>{displayName(member)}</span>
                      {isSelf && <span className="text-[10px] text-[#0E7A55] font-mono">you</span>}
                    </span>
                    <span className="text-[10px] text-[#5C615D] block">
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
                      className={`text-[10px] uppercase font-bold px-2.5 py-1 rounded-lg border bg-[#F7F6F3] ${ROLE_STYLES[member.role]}`}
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
                          className="px-2 py-1 rounded-lg bg-[#F3D3CE] hover:bg-[#F3D3CE] text-[#1D1F1E] text-[10px] font-bold disabled:opacity-50"
                        >
                          {busy ? 'Removing…' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRemove(null)}
                          className="px-2 py-1 rounded-lg bg-[#F7F6F3] text-[#4A4F4C] text-[10px] font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRemove(member.user_id)}
                        className="p-1.5 rounded-lg bg-[#F7F6F3] hover:bg-[#F3D3CE] text-[#5C615D] hover:text-[#C03A2B] border border-[#E8E6E1] hover:border-[#E7BDB7]"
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
          <p className="text-[11px] text-[#5C615D]">
            Changing a role takes effect on the member's very next API call — permissions are checked server-side, so
            this is not a display-only setting.
          </p>
        )}
      </div>

      {/* Billing entitlement */}
      <div className="p-5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md space-y-3">
        <div className="flex items-center space-x-2">
          <Crown className="w-4 h-4 text-[#0E7A55]" />
          <h3 className="font-semibold text-sm text-[#4A4F4C]">Billing Plan</h3>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1]">
          <div>
            <span className="text-sm font-bold text-[#1D1F1E] capitalize">
              {currentWorkspace?.plan ?? 'No workspace'}
            </span>
            <p className="text-[11px] text-[#5C615D] mt-0.5">
              Plan is a billing entitlement. Changes are applied by a platform administrator, not from this screen.
            </p>
          </div>
          <span className="text-[11px] text-[#5C615D] font-mono">
            workspace {currentWorkspace?.id.slice(0, 8) ?? '—'}
          </span>
        </div>
      </div>

      {/* Platform administration — only for accounts that can actually read it */}
      <div className="p-5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
          <div className="flex items-center space-x-2">
            <Shield className="w-4 h-4 text-[#0E7A55]" />
            <h3 className="font-semibold text-sm text-[#4A4F4C]">Platform Administration</h3>
          </div>
          <span className="text-[11px] text-[#5C615D] font-mono">all tenants · admin only</span>
        </div>

        {!isPlatformAdmin && (
          <p className="text-xs text-[#5C615D]">
            Cross-tenant metrics and the platform audit trail are restricted to platform administrators. Your own
            workspace numbers are shown above.
          </p>
        )}

        {isPlatformAdmin && adminError && (
          <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B] flex items-center space-x-2">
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
                <h4 className="text-xs font-semibold text-[#4A4F4C]">Audit trail</h4>
                <span className="text-[11px] text-[#5C615D] font-mono">
                  {auditLogs.length} most recent
                </span>
              </div>
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {auditLogs.length === 0 && (
                  <p className="text-xs text-[#5C615D] py-2">No audit events recorded yet.</p>
                )}
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-lg bg-[#FFFFFF] border border-[#E8E6E1] text-xs flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[#0A6346] font-semibold block truncate">{log.action}</span>
                      <span className="text-[10px] text-[#5C615D] block">
                        {log.entity}
                        {log.user_id ? ` · user ${log.user_id.slice(0, 8)}` : ' · system'}
                        {log.ip ? ` · ${log.ip}` : ''}
                      </span>
                    </div>
                    <span className="text-[10px] text-[#5C615D] font-mono shrink-0">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {isPlatformAdmin && <AgentLicenseReviewPanel />}
        {isPlatformAdmin && <PublicationReviewPanel />}
        {isPlatformAdmin && <ListingIssueReviewPanel />}
        {isPlatformAdmin && <TaxRulesPanel />}
      </div>

      {/* Founding-seat applications - the public funnel, admin-only, real rows */}
      {isPlatformAdmin && (
        <div className="p-5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
            <div className="flex items-center space-x-2">
              <UserPlus className="w-4 h-4 text-[#0E7A55]" />
              <h3 className="font-semibold text-sm text-[#4A4F4C]">Founding applications</h3>
            </div>
            <span className="text-[11px] text-[#5C615D] font-mono">
              {applications ? `${applications.length} received` : 'admin only'}
            </span>
          </div>

          {appsError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B] flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{appsError}</span>
            </div>
          )}

          {!appsError && applications === null && (
            <p className="text-xs text-[#5C615D]">Loading founding applications…</p>
          )}

          {!appsError && applications !== null && applications.length === 0 && (
            <p className="text-xs text-[#5C615D] py-2">
              No applications have been received yet. They arrive here from the public
              Founding 50 form.
            </p>
          )}

          {!appsError && applications !== null && applications.length > 0 && (
            <div className="space-y-1.5 max-h-80 overflow-y-auto">
              {applications.map((a) => (
                <div
                  key={a.id}
                  className="p-2.5 rounded-lg bg-[#FFFFFF] border border-[#E8E6E1] text-xs flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-[#1D1F1E] block truncate">
                      {a.full_name}
                      {a.agency ? <span className="text-[#5C615D] font-normal"> · {a.agency}</span> : null}
                    </span>
                    <span className="text-[10px] text-[#5C615D] block">
                      {a.email} · {a.phone}
                    </span>
                    <span className="text-[10px] text-[#5C615D] block">
                      {a.city}, {a.country_code} · plan {a.plan}
                      {a.rera_id ? ` · ${a.rera_id}` : ''}
                    </span>
                    {a.notes && (
                      <span className="text-[10px] text-[#4A4F4C] block mt-1 whitespace-pre-line">{a.notes}</span>
                    )}
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[#0A6346] block">{a.status}</span>
                    <span className="text-[10px] text-[#5C615D] font-mono">
                      {new Date(a.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Listing Moderation Queue — Slice C Anti-Griefing Safe Moderation */}
      {isPlatformAdmin && (
        <div className="p-5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#E8E6E1] gap-2">
            <div className="flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 text-[#C03A2B]" />
              <div>
                <h3 className="font-semibold text-sm text-[#1D1F1E]">Listing Moderation & Safety Queue</h3>
                <span className="text-[10px] text-[#5C615D]">Buyer issue reports requiring platform review</span>
              </div>
            </div>
            <div className="flex items-center space-x-1.5">
              {(['all', 'pending', 'resolved', 'dismissed'] as const).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setReportFilter(filter)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                    reportFilter === filter
                      ? 'bg-[#0E7A55] text-white shadow-sm'
                      : 'bg-white border border-[#D4D0C7] text-[#5C615D] hover:text-[#1D1F1E]'
                  }`}
                >
                  {filter}
                </button>
              ))}
              <button
                type="button"
                onClick={loadReports}
                disabled={reportsLoading}
                className="p-1.5 rounded-lg border border-[#D4D0C7] bg-white text-[#5C615D] hover:text-[#0E7A55]"
                title="Refresh reports"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${reportsLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#E5F3EC]/50 border border-[#AFD5C6] text-[11px] text-[#0A6346] flex items-center space-x-2">
            <Shield className="w-4 h-4 shrink-0 text-[#0E7A55]" />
            <span>
              <strong>Anti-Griefing Guard Active:</strong> Submitting a report queues it for human review; it NEVER automatically hides or delists a property.
            </span>
          </div>

          {reportsError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B] flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{reportsError}</span>
            </div>
          )}

          {!reportsError && reports === null && (
            <p className="text-xs text-[#5C615D]">Loading moderation queue…</p>
          )}

          {!reportsError && reports !== null && reports.length === 0 && (
            <p className="text-xs text-[#5C615D] py-2">No listing reports in the queue. All clear!</p>
          )}

          {!reportsError && reports !== null && reports.length > 0 && (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {reports
                .filter((r) => reportFilter === 'all' || r.status === reportFilter)
                .map((r) => (
                  <div
                    key={r.id}
                    className="p-3.5 rounded-xl bg-white border border-[#E8E6E1] space-y-2 shadow-sm text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-[10px] bg-[#F7F6F3] px-1.5 py-0.5 rounded border border-[#E8E6E1] font-bold text-[#4A4F4C]">
                            Listing: {r.listing_id.slice(0, 12)}…
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#FBE9E6] text-[#C03A2B] border border-[#E7BDB7]">
                            {r.reason_category.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-[#1D1F1E] font-medium mt-1">{r.details}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            r.status === 'pending'
                              ? 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                              : r.status === 'resolved'
                              ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                              : 'bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]'
                          }`}
                        >
                          {r.status}
                        </span>
                        <span className="text-[10px] text-[#5C615D] block mt-0.5 font-mono">
                          {new Date(r.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {r.admin_notes && (
                      <div className="p-2 rounded-lg bg-[#F7F6F3] text-[11px] text-[#4A4F4C] border border-[#E8E6E1]">
                        <span className="font-bold block text-[10px] uppercase text-[#5C615D]">Admin Notes:</span>
                        {r.admin_notes}
                      </div>
                    )}

                    {r.status === 'pending' && (
                      <div className="pt-2 border-t border-[#E8E6E1] flex flex-wrap items-center justify-between gap-2">
                        <input
                          type="text"
                          placeholder="Add admin note..."
                          value={reportNotes[r.id] || ''}
                          onChange={(e) => setReportNotes((prev) => ({ ...prev, [r.id]: e.target.value }))}
                          className="flex-1 min-w-[180px] text-xs px-2.5 py-1 rounded-lg border border-[#D4D0C7] bg-[#F7F6F3] text-[#1D1F1E]"
                        />
                        <div className="flex items-center space-x-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleUpdateReport(r.id, 'resolved')}
                            disabled={busyReportId === r.id}
                            className="px-2.5 py-1 rounded-lg bg-[#0E7A55] text-white text-[11px] font-bold hover:bg-[#0A6346] disabled:opacity-50"
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateReport(r.id, 'dismissed')}
                            disabled={busyReportId === r.id}
                            className="px-2.5 py-1 rounded-lg bg-[#F7F6F3] border border-[#D4D0C7] text-[#5C615D] text-[11px] font-semibold hover:text-[#1D1F1E] disabled:opacity-50"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Runtime health — the probe either answered or it did not */}
      <div className="p-5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
          <div className="flex items-center space-x-2">
            <Server className="w-4 h-4 text-[#0E7A55]" />
            <h3 className="font-semibold text-sm text-[#4A4F4C]">Runtime Health</h3>
          </div>
          <span className="text-[11px] text-[#5C615D] font-mono">
            {health ? new Date(health.timestamp).toLocaleTimeString() : 'no probe yet'}
          </span>
        </div>
        {healthError && (
          <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B] flex items-center space-x-2">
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
          <p className="text-[11px] text-[#5C615D]">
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
  <div className="p-3 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1]">
    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">{label}</span>
    <span
      className={`text-xl font-bold mt-1 block font-mono ${
        tone === 'danger' && value ? 'text-[#C03A2B]' : 'text-[#1D1F1E]'
      }`}
    >
      {value === undefined ? '—' : value}
    </span>
    {hint && <span className="text-[10px] text-[#5C615D] block mt-0.5">{hint}</span>}
  </div>
);

const HealthRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  ok: boolean;
  neutral?: boolean;
}> = ({ icon, label, value, ok, neutral }) => (
  <div className="p-3 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-1">
    <span className="text-[10px] text-[#5C615D] uppercase font-semibold flex items-center space-x-1.5">
      {icon}
      <span>{label}</span>
    </span>
    <span
      className={`text-xs font-mono font-semibold flex items-center space-x-1.5 ${
        neutral ? 'text-[#5C615D]' : ok ? 'text-[#0E7A55]' : 'text-[#C03A2B]'
      }`}
    >
      {!neutral && (ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />)}
      <span>{value}</span>
    </span>
  </div>
);
