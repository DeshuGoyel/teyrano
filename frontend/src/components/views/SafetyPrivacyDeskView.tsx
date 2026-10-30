import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import {
  AuditLogResponse,
  MemoryItem,
  ReportItem,
  TaskItem,
  VerificationQueue,
  VerificationQueueItem,
  WorkspaceStats,
} from '../../types/api';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCheck2,
  FileText,
  Fingerprint,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';

type Tab = 'verification' | 'privacy' | 'activity';

interface ActivityItem {
  id: string;
  kind: string;
  label: string;
  detail?: string;
  at: string;
}

// The backend stores seven canonical slots (check_1 … check_7) but does not
// pin a fixed meaning to each number, so we label them neutrally and show the
// registry source / reference the auditor actually recorded.
const BADGE_KEYS = ['check_1', 'check_2', 'check_3', 'check_4', 'check_5', 'check_6', 'check_7'];
const badgeLabel = (key: string) => `Registry check ${key.split('_')[1]}`;

export const SafetyPrivacyDeskView: React.FC = () => {
  const { currentWorkspace, user, showToast } = useApp();
  const [activeTab, setActiveTab] = useState<Tab>('verification');

  // Verification ledger (real, workspace-scoped)
  const [queue, setQueue] = useState<VerificationQueue | null>(null);
  const [queueLoading, setQueueLoading] = useState(false);
  const [queueError, setQueueError] = useState<string | null>(null);
  const [certificate, setCertificate] = useState<any | null>(null);
  const [certProperty, setCertProperty] = useState<string | null>(null);
  const [certError, setCertError] = useState<string | null>(null);

  // Consent ledger (the caller's own memory records)
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [memoryError, setMemoryError] = useState<string | null>(null);
  const [memoryBusyId, setMemoryBusyId] = useState<string | null>(null);
  const [stats, setStats] = useState<WorkspaceStats | null>(null);

  // Derived activity
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [activityError, setActivityError] = useState<string | null>(null);
  const [activityLoading, setActivityLoading] = useState(false);

  // Platform audit trail (admin only)
  const [auditLogs, setAuditLogs] = useState<AuditLogResponse[]>([]);
  const [auditError, setAuditError] = useState<string | null>(null);

  const [exportBusy, setExportBusy] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const isPlatformAdmin = Boolean(user?.is_admin);

  const loadVerification = useCallback(async () => {
    if (!currentWorkspace) return;
    setQueueLoading(true);
    setQueueError(null);
    try {
      setQueue(await api.getVerificationQueue());
    } catch (err: any) {
      setQueue(null);
      setQueueError(err?.message || 'Could not load the verification ledger');
    } finally {
      setQueueLoading(false);
    }
  }, [currentWorkspace]);

  const loadPrivacy = useCallback(async () => {
    if (!currentWorkspace) return;
    setMemoryError(null);
    try {
      const [memoriesList, workspaceStats] = await Promise.all([
        api.getMemory(currentWorkspace.id),
        api.getWorkspaceStats(currentWorkspace.id),
      ]);
      // The API already scopes memory to the caller; the belt-and-braces filter
      // keeps another workspace's cache from ever rendering here.
      setMemories(memoriesList.filter((m) => !m.user_id || m.user_id === user?.id));
      setStats(workspaceStats);
    } catch (err: any) {
      setMemoryError(err?.message || 'Could not load your memory records');
      setMemories([]);
      setStats(null);
    }
  }, [currentWorkspace, user?.id]);

  const loadActivity = useCallback(async () => {
    if (!currentWorkspace) return;
    setActivityLoading(true);
    setActivityError(null);
    try {
      const [documents, tasks, reports, memoryItems] = await Promise.all([
        api.getDocuments(currentWorkspace.id),
        api.getTasks(currentWorkspace.id),
        api.getReports(currentWorkspace.id),
        api.getMemory(currentWorkspace.id),
      ]);
      const items: ActivityItem[] = [
        ...documents.map((d) => ({
          id: `doc-${d.id}`,
          kind: 'document',
          label: d.title,
          detail: `${d.type.toUpperCase()} · ${d.status}`,
          at: d.created_at,
        })),
        ...tasks.map((t: TaskItem) => ({
          id: `task-${t.id}`,
          kind: 'task',
          label: t.title,
          detail: t.status,
          at: t.created_at,
        })),
        ...reports.map((r: ReportItem) => ({
          id: `report-${r.id}`,
          kind: 'report',
          label: `${r.type} report`,
          detail: r.format,
          at: r.created_at,
        })),
        ...memoryItems.map((m) => ({
          id: `mem-${m.id}`,
          kind: 'memory',
          label: m.key,
          detail: m.consent ? 'consented' : 'consent revoked',
          at: m.updated_at,
        })),
      ];
      items.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
      setActivity(items.slice(0, 40));
    } catch (err: any) {
      setActivity([]);
      setActivityError(err?.message || 'Could not build the workspace activity view');
    } finally {
      setActivityLoading(false);
    }
  }, [currentWorkspace]);

  useEffect(() => {
    loadVerification();
    loadPrivacy();
    loadActivity();
  }, [loadVerification, loadPrivacy, loadActivity]);

  useEffect(() => {
    if (!isPlatformAdmin) {
      setAuditLogs([]);
      setAuditError(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const logs = await api.getAuditLogs();
        if (!cancelled) {
          setAuditLogs(logs);
          setAuditError(null);
        }
      } catch (err: any) {
        if (!cancelled) {
          setAuditLogs([]);
          setAuditError(err?.message || 'Could not load the platform audit trail');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isPlatformAdmin]);

  const openCertificate = async (item: VerificationQueueItem) => {
    setCertProperty(item.property_id);
    setCertificate(null);
    setCertError(null);
    try {
      setCertificate(await api.getVerificationCertificate(item.property_id));
    } catch (err: any) {
      setCertError(err?.message || 'No verification certificate exists for this property yet');
    }
  };

  const toggleConsent = async (memory: MemoryItem) => {
    setMemoryBusyId(memory.id);
    try {
      const updated = await api.updateMemory(memory.id, { consent: !memory.consent });
      setMemories((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      showToast(
        updated.consent
          ? `Consent granted for "${updated.key}" — it can ground AI answers again`
          : `Consent revoked for "${updated.key}" — excluded from AI grounding immediately`,
        'success',
      );
    } catch (err: any) {
      showToast(err?.message || 'Could not update consent for this record', 'error');
    } finally {
      setMemoryBusyId(null);
    }
  };

  const handleExport = async () => {
    if (!currentWorkspace) return;
    setExportBusy(true);
    setExportError(null);
    try {
      const [documents, memoryItems, tasks, reports] = await Promise.all([
        api.getDocuments(currentWorkspace.id),
        api.getMemory(currentWorkspace.id),
        api.getTasks(currentWorkspace.id),
        api.getReports(currentWorkspace.id),
      ]);
      const payload = {
        generated_at: new Date().toISOString(),
        workspace: { id: currentWorkspace.id, name: currentWorkspace.name, plan: currentWorkspace.plan },
        exported_by: user?.email ?? null,
        documents: documents.map((d) => ({
          id: d.id,
          title: d.title,
          type: d.type,
          status: d.status,
          created_at: d.created_at,
        })),
        memory: memoryItems,
        tasks,
        reports,
        scope_note:
          'This file contains the records the API returns to your account in this workspace. Chat messages, audit records and other members\' private data are not included.',
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `workspace-${currentWorkspace.id.slice(0, 8)}-export.json`;
      link.click();
      URL.revokeObjectURL(url);
      showToast('Workspace export downloaded', 'success');
    } catch (err: any) {
      setExportError(err?.message || 'Export failed');
      showToast(err?.message || 'Export failed', 'error');
    } finally {
      setExportBusy(false);
    }
  };

  const queueItems = queue?.items ?? [];
  const pendingBadges = useMemo(
    () => queueItems.filter((item) => item.passed_checks < item.total_checks),
    [queueItems],
  );
  const consentedCount = memories.filter((m) => m.consent).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 uppercase tracking-wider font-mono">
              Trust & Safety
            </span>
            <span className="text-xs text-slate-400">Verification ledger · consent control · activity</span>
          </div>
          <h2 className="text-2xl font-bold font-display tracking-tight text-white mt-1">
            Safety Desk & Privacy Centre
          </h2>
          <p className="text-xs text-slate-400 max-w-3xl">
            Property verification badges are earned one audited check at a time and stored in this workspace's ledger.
            Nothing here is pre-filled, and a property with no audited checks honestly reports zero.
          </p>
        </div>

        <div className="bg-[#161D2B] p-1.5 rounded-2xl border border-slate-800 flex items-center space-x-1">
          <TabButton active={activeTab === 'verification'} onClick={() => setActiveTab('verification')}>
            Verification ({queue ? queueItems.length : '—'})
          </TabButton>
          <TabButton active={activeTab === 'privacy'} onClick={() => setActiveTab('privacy')}>
            Privacy & Consent
          </TabButton>
          <TabButton active={activeTab === 'activity'} onClick={() => setActiveTab('activity')}>
            Activity
          </TabButton>
        </div>
      </div>

      {!currentWorkspace && (
        <Banner tone="warn">Join a workspace to see its verification ledger and your stored preferences.</Banner>
      )}

      {/* ---------------------------- verification ---------------------------- */}
      {activeTab === 'verification' && (
        <div className="space-y-4">
          <div className="p-5 rounded-3xl bg-[#101520] border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <ShieldAlert className="w-5 h-5 text-rose-400" />
                <h3 className="font-bold text-base text-white font-display">Verification Queue</h3>
              </div>
              <div className="flex items-center space-x-3">
                <span className="text-xs text-slate-400 font-mono">
                  {queue ? `${pendingBadges.length} with open checks` : '—'}
                </span>
                <button
                  type="button"
                  onClick={loadVerification}
                  className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold flex items-center space-x-1"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${queueLoading ? 'animate-spin' : ''}`} />
                  <span>Reload</span>
                </button>
              </div>
            </div>

            {queueError && <Banner tone="error">{queueError}</Banner>}

            {!queueError && queueLoading && queueItems.length === 0 && (
              <p className="text-xs text-slate-500">Loading this workspace's verification ledger…</p>
            )}

            {!queueError && !queueLoading && queueItems.length === 0 && (
              <div className="p-4 rounded-2xl bg-[#161D2B] border border-slate-800 text-xs text-slate-400">
                No verification records exist for this workspace yet. A record appears the first time an auditor
                uploads evidence or signs off a badge — there is no seeded or default ledger.
              </div>
            )}

            <div className="space-y-3">
              {queueItems.map((item) => {
                const pct = Math.round((item.passed_checks / Math.max(item.total_checks, 1)) * 100);
                return (
                  <div
                    key={item.property_id}
                    className="p-4 rounded-2xl bg-[#161D2B] border border-slate-800 hover:border-rose-500/40 transition-colors space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono border ${
                            item.status === 'fully_verified'
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                              : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          }`}
                        >
                          {item.status.replace('_', ' ')}
                        </span>
                        <h4 className="font-bold text-sm text-white">{item.property_title}</h4>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono">{item.city}</span>
                    </div>

                    <div className="flex items-center space-x-3">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full ${pct === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono shrink-0">
                        {item.passed_checks}/{item.total_checks} checks
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-800">
                      <span className="text-[11px] text-slate-500">
                        {item.document_count} evidence file{item.document_count === 1 ? '' : 's'} sealed in the vault
                      </span>
                      <button
                        type="button"
                        onClick={() => openCertificate(item)}
                        className="py-1 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold self-start"
                      >
                        View certificate
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {certProperty && (
            <div className="p-5 rounded-3xl bg-[#101520] border border-slate-800 space-y-3 shadow-xl">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <Fingerprint className="w-4 h-4 text-emerald-400" />
                  <h3 className="font-bold text-sm text-white">Verification certificate</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCertProperty(null);
                    setCertificate(null);
                    setCertError(null);
                  }}
                  className="text-[11px] text-slate-400 hover:text-slate-200"
                >
                  Close
                </button>
              </div>

              {certError && <Banner tone="error">{certError}</Banner>}

              {certificate && (
                <>
                  <p className="text-xs text-slate-400">
                    {certificate.property_title} · {certificate.city} — {certificate.overall_score} of{' '}
                    {BADGE_KEYS.length} canonical checks passed.{' '}
                    {certificate.is_fully_verified ? 'Fully verified.' : 'Not fully verified.'}
                  </p>
                  <div className="space-y-1.5">
                    {BADGE_KEYS.map((key) => {
                      const check = certificate.checks?.[key];
                      return (
                        <div
                          key={key}
                          className="flex items-start justify-between gap-3 p-2.5 rounded-lg bg-[#161D2B] border border-slate-800 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="text-slate-200 font-semibold block">{badgeLabel(key)}</span>
                            <span className="text-[10px] text-slate-500 block truncate">
                              {check
                                ? `${check.source} · ${check.ref} · auditor ${check.auditor}`
                                : 'Not audited'}
                            </span>
                          </div>
                          {check?.passed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-slate-600 shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono break-all">
                    Seal {certificate.cryptographic_seal} · issued {new Date(certificate.issued_at).toLocaleString()}
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* ------------------------------ privacy ------------------------------ */}
      {activeTab === 'privacy' && (
        <div className="space-y-4">
          <div className="p-6 rounded-3xl bg-[#101520] border border-slate-800 space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Lock className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-base text-white font-display">Your stored preferences</h3>
              </div>
              <button
                type="button"
                onClick={handleExport}
                disabled={exportBusy || !currentWorkspace}
                className="text-xs py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold flex items-center space-x-1 shadow-md"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exportBusy ? 'Preparing…' : 'Export my data (JSON)'}</span>
              </button>
            </div>

            <p className="text-xs text-slate-400">
              The AI grounds answers only on memory records where you have granted consent. Revoking consent takes
              effect on your next question; the record itself is kept until you delete it. Only your own records are
              listed here.
            </p>

            {exportError && <Banner tone="error">{exportError}</Banner>}
            {memoryError && <Banner tone="error">{memoryError}</Banner>}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <MiniStat label="Your records" value={memories.length} />
              <MiniStat label="Consented" value={consentedCount} />
              <MiniStat label="Workspace documents" value={stats?.document_count} />
              <MiniStat label="YouTube transcripts" value={stats?.transcript_count} />
            </div>

            <div className="space-y-2">
              {memories.length === 0 && !memoryError && (
                <div className="p-4 rounded-2xl bg-[#161D2B] border border-slate-800 text-xs text-slate-400">
                  You have no stored preferences in this workspace. The assistant works without them.
                </div>
              )}
              {memories.map((memory) => (
                <div
                  key={memory.id}
                  className="p-3.5 bg-[#161D2B] rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <h4 className="font-bold text-slate-200 flex items-center space-x-2">
                      <span className="truncate">{memory.key}</span>
                      {!memory.editable && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400 font-mono">
                          locked
                        </span>
                      )}
                    </h4>
                    <span className="text-[11px] text-slate-400 block truncate">{memory.value}</span>
                    <span className="text-[10px] text-slate-500 block">
                      updated {new Date(memory.updated_at).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        memory.consent
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                          : 'bg-slate-700/40 text-slate-300 border-slate-600'
                      }`}
                    >
                      {memory.consent ? 'Consent granted' : 'Consent revoked'}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleConsent(memory)}
                      disabled={memoryBusyId === memory.id}
                      className={`py-1 px-2.5 rounded-lg border text-[11px] font-semibold disabled:opacity-50 ${
                        memory.consent
                          ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border-rose-500/30'
                          : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      }`}
                    >
                      {memoryBusyId === memory.id
                        ? 'Saving…'
                        : memory.consent
                        ? 'Withdraw consent'
                        : 'Grant consent'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-3xl bg-[#101520] border border-slate-800 space-y-2 shadow-xl">
            <div className="flex items-center space-x-2">
              <Trash2 className="w-4 h-4 text-rose-400" />
              <h3 className="font-bold text-sm text-white">Deletion and erasure</h3>
            </div>
            <p className="text-xs text-slate-400">
              Individual documents can be deleted from the Knowledge Library by an Owner or Editor; deleting a
              document removes its indexed chunks with it. There is no self-service account purge endpoint in this
              deployment — a full erasure request is handled by an operator, and this screen will not pretend
              otherwise.
            </p>
          </div>
        </div>
      )}

      {/* ------------------------------ activity ----------------------------- */}
      {activeTab === 'activity' && (
        <div className="space-y-4">
          <div className="p-6 rounded-3xl bg-[#101520] border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <FileCheck2 className="w-5 h-5 text-purple-400" />
                <h3 className="font-bold text-base text-white font-display">Workspace activity</h3>
              </div>
              <button
                type="button"
                onClick={loadActivity}
                className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold flex items-center space-x-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${activityLoading ? 'animate-spin' : ''}`} />
                <span>Reload</span>
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Derived from the created and updated timestamps of this workspace's records. It is an activity view, not
              a tamper-evident audit chain.
            </p>

            {activityError && <Banner tone="error">{activityError}</Banner>}

            <div className="space-y-1.5 max-h-96 overflow-y-auto">
              {!activityError && !activityLoading && activity.length === 0 && (
                <p className="text-xs text-slate-500 py-2">Nothing has been recorded in this workspace yet.</p>
              )}
              {activity.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-lg bg-[#161D2B] border border-slate-800 text-xs flex items-center justify-between gap-3"
                >
                  <div className="flex items-center space-x-2 min-w-0">
                    {item.kind === 'document' ? (
                      <FileText className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    ) : item.kind === 'report' ? (
                      <FileCheck2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : item.kind === 'memory' ? (
                      <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    )}
                    <span className="text-slate-200 truncate">{item.label}</span>
                    <span className="text-[10px] text-slate-500 font-mono shrink-0">{item.detail}</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono shrink-0">
                    {new Date(item.at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-3xl bg-[#101520] border border-slate-800 space-y-3 shadow-xl">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <h3 className="font-bold text-sm text-white">Platform audit trail</h3>
            </div>
            {!isPlatformAdmin && (
              <p className="text-xs text-slate-400">
                Audit records span every tenant and are readable only by platform administrators. Nothing is shown
                here rather than showing a sample.
              </p>
            )}
            {isPlatformAdmin && auditError && <Banner tone="error">{auditError}</Banner>}
            {isPlatformAdmin && !auditError && (
              <div className="space-y-1.5 max-h-72 overflow-y-auto font-mono text-[11px]">
                {auditLogs.length === 0 && <p className="text-slate-500">No audit events recorded yet.</p>}
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-2 rounded-lg bg-black/40 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <span className="text-slate-300 truncate">
                      {log.action} <span className="text-slate-500">· {log.entity}</span>
                    </span>
                    <span className="text-slate-500 shrink-0">{new Date(log.created_at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const TabButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({
  active,
  onClick,
  children,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`py-1.5 px-3 rounded-xl text-xs font-semibold transition-all ${
      active ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
    }`}
  >
    {children}
  </button>
);

const Banner: React.FC<{ tone: 'error' | 'warn'; children: React.ReactNode }> = ({ tone, children }) => (
  <div
    className={`p-3 rounded-xl border text-xs flex items-start space-x-2 ${
      tone === 'error'
        ? 'bg-rose-950/20 border-rose-500/30 text-rose-300'
        : 'bg-amber-950/20 border-amber-500/20 text-amber-300'
    }`}
  >
    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
    <span>{children}</span>
  </div>
);

const MiniStat: React.FC<{ label: string; value?: number }> = ({ label, value }) => (
  <div className="p-3 rounded-xl bg-[#161D2B] border border-slate-800">
    <span className="text-[10px] text-slate-400 uppercase font-semibold block">{label}</span>
    <span className="text-lg font-bold text-white mt-0.5 block font-mono">
      {value === undefined ? '—' : value}
    </span>
  </div>
);
