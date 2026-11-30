import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { api, IS_MOCK } from '../../services/apiClient';
import {
  AuditLogResponse,
  DeletionStatus,
  ExportJob,
  MemoryItem,
  ReportItem,
  TaskItem,
  VerificationQueue,
  VerificationQueueItem,
  WorkspaceStats,
} from '../../types/api';
import { VerificationCertificate } from '../../types/apiResponses';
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
import { errorMessage } from '../../lib/errors';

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
  const { currentWorkspace, user, showToast, logout } = useApp();
  const [activeTab, setActiveTab] = useState<Tab>('verification');

  // Verification ledger (real, workspace-scoped)
  const [queue, setQueue] = useState<VerificationQueue | null>(null);
  const [queueLoading, setQueueLoading] = useState(false);
  const [queueError, setQueueError] = useState<string | null>(null);
  const [certificate, setCertificate] = useState<VerificationCertificate | null>(null);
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

  // S21 self-service. The export is produced by the API and stored as a file;
  // this screen only ever holds its receipt.
  const [myExports, setMyExports] = useState<ExportJob[]>([]);
  const [exportsError, setExportsError] = useState<string | null>(null);
  const [downloadBusyId, setDownloadBusyId] = useState<string | null>(null);

  // Account deletion: the grace-period request the server is holding, plus the
  // form the member uses to raise one.
  const [deletion, setDeletion] = useState<DeletionStatus | null>(null);
  const [deletionError, setDeletionError] = useState<string | null>(null);
  const [deletionBusy, setDeletionBusy] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteAck, setDeleteAck] = useState(false);
  // The API's own confirmation of an erasure, shown before the session is
  // dropped. It cannot ride on a toast: AppShell renders the toast, and the
  // shell disappears with the session, so an irreversible action would complete
  // with nothing on screen to say it did.
  const [erasureNotice, setErasureNotice] = useState<string | null>(null);

  const isPlatformAdmin = Boolean(user?.is_admin);
  const userId = user?.id ?? null;

  const loadVerification = useCallback(async () => {
    if (!currentWorkspace) return;
    setQueueLoading(true);
    setQueueError(null);
    try {
      setQueue(await api.getVerificationQueue());
    } catch (err) {
      setQueue(null);
      setQueueError(errorMessage(err, 'Could not load the verification ledger'));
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
    } catch (err) {
      setMemoryError(errorMessage(err, 'Could not load your memory records'));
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
    } catch (err) {
      setActivity([]);
      setActivityError(errorMessage(err, 'Could not build the workspace activity view'));
    } finally {
      setActivityLoading(false);
    }
  }, [currentWorkspace]);

  const loadSelfService = useCallback(async () => {
    if (!userId) return;
    // Account-scoped, and never mocked: a fixture export would be invented rows
    // and a mock erasure would claim to have deleted nothing.
    try {
      setMyExports(await api.getExports());
      setExportsError(null);
    } catch (err) {
      setMyExports([]);
      setExportsError(errorMessage(err, 'Could not list your exports'));
    }
    try {
      setDeletion(await api.getDeletionStatus());
      setDeletionError(null);
    } catch (err) {
      setDeletion(null);
      setDeletionError(errorMessage(err, 'Could not read your deletion status'));
    }
  }, [userId]);

  useEffect(() => {
    loadVerification();
    loadPrivacy();
    loadActivity();
  }, [loadVerification, loadPrivacy, loadActivity]);

  useEffect(() => {
    loadSelfService();
  }, [loadSelfService]);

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
      } catch (err) {
        if (!cancelled) {
          setAuditLogs([]);
          setAuditError(errorMessage(err, 'Could not load the platform audit trail'));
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
    } catch (err) {
      setCertError(errorMessage(err, 'No verification certificate exists for this property yet'));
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
    } catch (err) {
      showToast(errorMessage(err, 'Could not update consent for this record'), 'error');
    } finally {
      setMemoryBusyId(null);
    }
  };

  const handleExport = async () => {
    setExportBusy(true);
    setExportError(null);
    try {
      // The API assembles the snapshot from every table that carries this
      // account's rows — including chats, audit history and documents, none of
      // which an in-page fetch could reach — writes it to storage and returns
      // the receipt.
      const job = await api.createExport();
      setMyExports((prev) => [job, ...prev]);
      const rows = Object.values(job.sections || {}).reduce((total, n) => total + n, 0);
      showToast(`Export ready — ${rows} rows. Download it before ${new Date(job.expires_at).toLocaleDateString()}`, 'success');
    } catch (err) {
      setExportError(errorMessage(err, 'The export could not be created'));
    } finally {
      setExportBusy(false);
    }
  };

  const handleDownload = async (job: ExportJob) => {
    setDownloadBusyId(job.id);
    setExportError(null);
    try {
      await api.downloadExport(job.id, job.filename);
    } catch (err) {
      // A 410 here is the retention window doing its job: the file is gone.
      setExportError(errorMessage(err, 'This export is no longer downloadable'));
      await loadSelfService();
    } finally {
      setDownloadBusyId(null);
    }
  };

  const handleRemoveExport = async (job: ExportJob) => {
    setDownloadBusyId(job.id);
    setExportError(null);
    try {
      await api.deleteExport(job.id);
      setMyExports((prev) => prev.filter((row) => row.id !== job.id));
      showToast('Export removed', 'success');
    } catch (err) {
      setExportError(errorMessage(err, 'Could not remove this export'));
    } finally {
      setDownloadBusyId(null);
    }
  };

  const handleRequestDeletion = async () => {
    setDeletionBusy(true);
    setDeletionError(null);
    try {
      await api.requestDeletion(deletePassword, deleteAck, deleteReason.trim() || undefined);
      setDeletePassword('');
      setDeleteReason('');
      setDeleteAck(false);
      await loadSelfService();
      showToast('Deletion scheduled. You can cancel it until the grace period ends.', 'info');
    } catch (err) {
      setDeletionError(errorMessage(err, 'The deletion request was not accepted'));
    } finally {
      setDeletionBusy(false);
    }
  };

  const handleCancelDeletion = async () => {
    if (!deletion?.pending) return;
    setDeletionBusy(true);
    setDeletionError(null);
    try {
      await api.cancelDeletion(deletion.pending.id);
      await loadSelfService();
      showToast('Deletion cancelled — your account stays as it is', 'success');
    } catch (err) {
      setDeletionError(errorMessage(err, 'Could not cancel the deletion request'));
    } finally {
      setDeletionBusy(false);
    }
  };

  const handleExecuteDeletion = async () => {
    if (!deletion?.pending) return;
    setDeletionBusy(true);
    setDeletionError(null);
    try {
      const result = await api.executeDeletion(deletion.pending.id);
      // The server's own words, then the session goes: every remaining call would
      // be refused, so it is dropped here rather than left to fail one request at
      // a time. The delay exists only so the confirmation is readable first.
      setErasureNotice(result.message);
      setDeleteAck(false);
      setDeletePassword('');
      window.setTimeout(() => logout(), 4000);
    } catch (err) {
      setDeletionError(errorMessage(err, 'Erasure was not performed'));
      await loadSelfService();
    } finally {
      setDeletionBusy(false);
    }
  };

  const pendingBadges = useMemo(
    () => (queue?.items ?? []).filter((item) => item.passed_checks < item.total_checks),
    [queue?.items],
  );
  const queueItems = queue?.items ?? [];
  const consentedCount = memories.filter((m) => m.consent).length;
  const exportRows = (job: ExportJob) =>
    Object.values(job.sections || {}).reduce((total, n) => total + (Number(n) || 0), 0);
  const pendingDeletion = deletion?.pending ?? null;
  // The server refuses erasure before the grace period ends; the button only
  // offers what the route would actually accept.
  const eraseAvailable = Boolean(
    pendingDeletion && new Date(pendingDeletion.eligible_at).getTime() <= Date.now(),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FBE9E6] text-[#C03A2B] border border-[#E7BDB7] uppercase tracking-wider font-mono">
              Trust & Safety
            </span>
            <span className="text-xs text-[#5C615D]">Verification ledger · consent control · activity</span>
          </div>
          <h2 className="text-2xl font-extrabold font-display tracking-tight text-[#1D1F1E] mt-1">
            Safety Desk & Privacy Centre
          </h2>
          <p className="text-xs text-[#5C615D] max-w-3xl">
            Property verification badges are earned one audited check at a time and stored in this workspace's ledger.
            Nothing here is pre-filled, and a property with no audited checks honestly reports zero.
          </p>
        </div>

        <div className="bg-[#F7F6F3] p-1.5 rounded-2xl border border-[#E8E6E1] flex items-center space-x-1">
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
          <div className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <ShieldAlert className="w-5 h-5 text-[#C03A2B]" />
                <h3 className="font-bold text-base text-[#1D1F1E] font-display">Verification Queue</h3>
              </div>
              <div className="flex items-center space-x-3">
                <span className="text-xs text-[#5C615D] font-mono">
                  {queue ? `${pendingBadges.length} with open checks` : '—'}
                </span>
                <button
                  type="button"
                  onClick={loadVerification}
                  className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] hover:bg-[#F7F6F3] text-[#4A4F4C] font-semibold flex items-center space-x-1"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${queueLoading ? 'animate-spin' : ''}`} />
                  <span>Reload</span>
                </button>
              </div>
            </div>

            {queueError && <Banner tone="error">{queueError}</Banner>}

            {!queueError && queueLoading && queueItems.length === 0 && (
              <p className="text-xs text-[#5C615D]">Loading this workspace's verification ledger…</p>
            )}

            {!queueError && !queueLoading && queueItems.length === 0 && (
              <div className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#5C615D]">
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
                    className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] hover:border-[#E7BDB7] transition-colors space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono border ${
                            item.status === 'fully_verified'
                              ? 'bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]'
                              : 'bg-[#FDF2E2] text-[#8A5200] border-[#EBD3A8]'
                          }`}
                        >
                          {item.status.replace('_', ' ')}
                        </span>
                        <h4 className="font-bold text-sm text-[#1D1F1E]">{item.property_title}</h4>
                      </div>
                      <span className="text-[11px] text-[#5C615D] font-mono">{item.city}</span>
                    </div>

                    <div className="flex items-center space-x-3">
                      <div className="flex-1 h-1.5 rounded-full bg-[#F7F6F3] overflow-hidden">
                        <div
                          className={`h-full ${pct === 100 ? 'bg-[#0E7A55]' : 'bg-[#F7E4C4]'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-[#5C615D] font-mono shrink-0">
                        {item.passed_checks}/{item.total_checks} checks
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#E8E6E1]">
                      <span className="text-[11px] text-[#5C615D]">
                        {item.document_count} evidence file{item.document_count === 1 ? '' : 's'} sealed in the vault
                      </span>
                      <button
                        type="button"
                        onClick={() => openCertificate(item)}
                        className="py-1 px-3 rounded-lg bg-[#F7F6F3] hover:bg-[#F7F6F3] text-[#4A4F4C] text-xs font-semibold self-start"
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
            <div className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-3 shadow-xl">
              <div className="flex items-center justify-between pb-2 border-b border-[#E8E6E1]">
                <div className="flex items-center space-x-2">
                  <Fingerprint className="w-4 h-4 text-[#0E7A55]" />
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Verification certificate</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCertProperty(null);
                    setCertificate(null);
                    setCertError(null);
                  }}
                  className="text-[11px] text-[#5C615D] hover:text-[#4A4F4C]"
                >
                  Close
                </button>
              </div>

              {certError && <Banner tone="error">{certError}</Banner>}

              {certificate && (
                <>
                  <p className="text-xs text-[#5C615D]">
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
                          className="flex items-start justify-between gap-3 p-2.5 rounded-lg bg-[#F7F6F3] border border-[#E8E6E1] text-xs"
                        >
                          <div className="min-w-0">
                            <span className="text-[#4A4F4C] font-semibold block">{badgeLabel(key)}</span>
                            <span className="text-[10px] text-[#5C615D] block truncate">
                              {check
                                ? `${check.source} · ${check.ref} · auditor ${check.auditor}`
                                : 'Not audited'}
                            </span>
                          </div>
                          {check?.passed ? (
                            <CheckCircle2 className="w-4 h-4 text-[#0E7A55] shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-[#5C615D] shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-[#5C615D] font-mono break-all">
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
          <div className="p-6 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-4 shadow-xl">
            <div className="flex items-center space-x-2 pb-3 border-b border-[#E8E6E1]">
              <Lock className="w-5 h-5 text-[#0E7A55]" />
              <h3 className="font-bold text-base text-[#1D1F1E] font-display">Your stored preferences</h3>
            </div>

            <p className="text-xs text-[#5C615D]">
              The AI grounds answers only on memory records where you have granted consent. Revoking consent takes
              effect on your next question; the record itself is kept until you delete it. Only your own records are
              listed here.
            </p>

            {memoryError && <Banner tone="error">{memoryError}</Banner>}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <MiniStat label="Your records" value={memories.length} />
              <MiniStat label="Consented" value={consentedCount} />
              <MiniStat label="Workspace documents" value={stats?.document_count} />
              <MiniStat label="YouTube transcripts" value={stats?.transcript_count} />
            </div>

            <div className="space-y-2">
              {memories.length === 0 && !memoryError && (
                <div className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#5C615D]">
                  You have no stored preferences in this workspace. The assistant works without them.
                </div>
              )}
              {memories.map((memory) => (
                <div
                  key={memory.id}
                  className="p-3.5 bg-[#F7F6F3] rounded-2xl border border-[#E8E6E1] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <h4 className="font-bold text-[#4A4F4C] flex items-center space-x-2">
                      <span className="truncate">{memory.key}</span>
                      {!memory.editable && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F7F6F3] border border-[#E8E6E1] text-[#5C615D] font-mono">
                          locked
                        </span>
                      )}
                    </h4>
                    <span className="text-[11px] text-[#5C615D] block truncate">{memory.value}</span>
                    <span className="text-[10px] text-[#5C615D] block">
                      updated {new Date(memory.updated_at).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        memory.consent
                          ? 'bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]'
                          : 'bg-[#F7F6F3] text-[#4A4F4C] border-[#E8E6E1]'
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
                          ? 'bg-[#FBE9E6] hover:bg-[#FBE9E6] text-[#C03A2B] border-[#E7BDB7]'
                          : 'bg-[#E5F3EC] hover:bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]'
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

          <div className="p-6 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-4 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Download className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E] font-display">Export my data</h3>
              </div>
              <button
                type="button"
                onClick={handleExport}
                disabled={exportBusy}
                className="text-xs py-1.5 px-3 rounded-lg bg-[#0E7A55] hover:bg-[#0A6346] disabled:opacity-50 text-white font-semibold flex items-center space-x-1 shadow-md"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{exportBusy ? 'Building…' : 'Create export (JSON)'}</span>
              </button>
            </div>

            <p className="text-xs text-[#5C615D]">
              The file is assembled by the API from the records it holds for your account: profile, sessions,
              workspaces, documents, chat history with its answer provenance, tasks, reports, memory, listings,
              CRM rows, deals, escrow references and your own audit history. Password hashes, refresh-token hashes
              and integration credentials are in no field of it, so a leaked copy cannot open a session. Each file
              is downloadable for {deletion?.export_retention_days ?? 'the configured number of'} days, then removed.
            </p>

            {IS_MOCK && (
              <Banner tone="error">
                Demo data is on for the rest of this console. Privacy requests are never simulated: they go to the
                API, and with no API reachable they fail here rather than show you a file that means nothing.
              </Banner>
            )}
            {exportError && <Banner tone="error">{exportError}</Banner>}
            {exportsError && <Banner tone="error">{exportsError}</Banner>}

            <div className="space-y-2">
              {myExports.length === 0 && !exportBusy && !exportsError && (
                <div className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#5C615D]">
                  No export has been requested from this account yet.
                </div>
              )}
              {myExports.map((job) => (
                <div
                  key={job.id}
                  className="p-3.5 bg-[#F7F6F3] rounded-2xl border border-[#E8E6E1] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <h4 className="font-bold text-[#4A4F4C] truncate font-mono">{job.filename}</h4>
                    <span className="text-[11px] text-[#5C615D] block">
                      {job.status} · {exportRows(job)} rows ·{' '}
                      {Math.round((job.size_bytes ?? 0) / 1024)} KB · created{' '}
                      {new Date(job.created_at).toLocaleString()}
                    </span>
                    <span className="text-[11px] text-[#5C615D] block">
                      downloadable until {new Date(job.expires_at).toLocaleString()}
                    </span>
                    {job.error && (
                      <span className="text-[11px] text-[#C03A2B] block">
                        {job.error} — create a new export to download the data again.
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDownload(job)}
                      disabled={downloadBusyId === job.id || Boolean(job.error)}
                      className="py-1 px-2.5 rounded-lg border text-[11px] font-semibold disabled:opacity-50 bg-[#E5F3EC] hover:bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]"
                    >
                      {downloadBusyId === job.id ? 'Working…' : 'Download'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveExport(job)}
                      disabled={downloadBusyId === job.id}
                      className="py-1 px-2.5 rounded-lg border text-[11px] font-semibold disabled:opacity-50 bg-[#FBE9E6] hover:bg-[#FBE9E6] text-[#C03A2B] border-[#E7BDB7]"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* --------------------------- S21: erasure ----------------------------- */}
          <div className="p-6 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-3 shadow-xl">
            <div className="flex items-center space-x-2 pb-3 border-b border-[#E8E6E1]">
              <Trash2 className="w-5 h-5 text-[#C03A2B]" />
              <h3 className="font-bold text-base text-[#1D1F1E] font-display">Delete my account</h3>
            </div>

            <p className="text-xs text-[#5C615D]">
              A request is scheduled and can be cancelled until the grace period ends
              {deletion ? ` (${deletion.grace_days} days)` : ''}. After that, erasure overwrites your identity,
              revokes every session, deletes the records that were only yours, withdraws your listings and
              mandates, and anonymises the contact entries in your CRM. Individual documents can also be deleted
              from the Knowledge Library by an Owner or Editor.
            </p>

            {erasureNotice && (
              <div className="p-4 rounded-2xl bg-[#E5F3EC] border border-[#AFD5C6] flex items-start space-x-2 text-xs text-[#0A6346]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {erasureNotice} This account no longer exists, so the session is being dropped.
                </span>
              </div>
            )}

            {deletionError && <Banner tone="error">{deletionError}</Banner>}

            {deletion?.retained_after_deletion?.length ? (
              <div className="p-4 rounded-2xl bg-[#FBE9E6] border border-[#E7BDB7] space-y-1.5">
                <h4 className="font-bold text-xs text-[#C03A2B] flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4" />
                  <span>What erasure does not delete</span>
                </h4>
                <ul className="text-[11px] text-[#5C615D] space-y-1 list-disc list-inside">
                  {deletion.retained_after_deletion.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                <p className="text-[11px] text-[#5C615D]">
                  These rows keep existing because a counterparty, a licensed partner or a retention rule depends
                  on them. They stop identifying you: the account they point at has every identifying value
                  stripped in the same transaction.
                </p>
              </div>
            ) : null}

            {pendingDeletion ? (
              <div className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-3 text-xs">
                <div className="flex items-center space-x-2">
                  <ShieldAlert className="w-4 h-4 text-[#C03A2B]" />
                  <span className="font-bold text-[#4A4F4C]">
                    {eraseAvailable
                      ? 'The grace period has ended. Erasure can be run now.'
                      : `Scheduled for ${new Date(pendingDeletion.eligible_at).toLocaleString()}`}
                  </span>
                </div>
                <span className="text-[11px] text-[#5C615D] block">
                  Requested {new Date(pendingDeletion.requested_at).toLocaleString()} · status{' '}
                  {pendingDeletion.status}
                </span>
                <div className="flex items-center space-x-2">
                  {eraseAvailable && (
                    <button
                      type="button"
                      onClick={handleExecuteDeletion}
                      disabled={deletionBusy}
                      className="py-1.5 px-3 rounded-lg text-[11px] font-semibold disabled:opacity-50 bg-[#C03A2B] hover:bg-[#8F2B22] text-white"
                    >
                      {deletionBusy ? 'Erasing…' : 'Erase my account now'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCancelDeletion}
                    disabled={deletionBusy}
                    className="py-1.5 px-3 rounded-lg border text-[11px] font-semibold disabled:opacity-50 bg-[#E5F3EC] hover:bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]"
                  >
                    Cancel the request
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label htmlFor="s21-password" className="block text-[11px] font-semibold text-[#4A4F4C] mb-1">
                    Confirm your password
                  </label>
                  <input
                    id="s21-password"
                    type="password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    autoComplete="current-password"
                    className="w-full p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#1D1F1E] focus:ring-2 focus:ring-[#C9A227]"
                  />
                </div>
                <div>
                  <label htmlFor="s21-reason" className="block text-[11px] font-semibold text-[#4A4F4C] mb-1">
                    Reason (optional — never shown back to you)
                  </label>
                  <textarea
                    id="s21-reason"
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    maxLength={500}
                    rows={2}
                    className="w-full p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#1D1F1E] focus:ring-2 focus:ring-[#C9A227]"
                  />
                </div>
                <label className="flex items-start space-x-2 text-[11px] text-[#5C615D]">
                  <input
                    type="checkbox"
                    checked={deleteAck}
                    onChange={(e) => setDeleteAck(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I understand the account and its personal records will be erased after the grace period, and
                    that deal, escrow and audit references kept for other parties will remain.
                  </span>
                </label>
                <button
                  type="button"
                  onClick={handleRequestDeletion}
                  disabled={deletionBusy || !deleteAck || deletePassword.length === 0}
                  className="py-2 px-4 rounded-lg text-xs font-semibold disabled:opacity-50 bg-[#C03A2B] hover:bg-[#8F2B22] text-white"
                >
                  {deletionBusy ? 'Working…' : 'Request deletion of my account'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------ activity ----------------------------- */}
      {activeTab === 'activity' && (
        <div className="space-y-4">
          <div className="p-6 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <FileCheck2 className="w-5 h-5 text-[#0F766E]" />
                <h3 className="font-bold text-base text-[#1D1F1E] font-display">Workspace activity</h3>
              </div>
              <button
                type="button"
                onClick={loadActivity}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] hover:bg-[#F7F6F3] text-[#4A4F4C] font-semibold flex items-center space-x-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${activityLoading ? 'animate-spin' : ''}`} />
                <span>Reload</span>
              </button>
            </div>

            <p className="text-xs text-[#5C615D]">
              Derived from the created and updated timestamps of this workspace's records. It is an activity view, not
              a tamper-evident audit chain.
            </p>

            {activityError && <Banner tone="error">{activityError}</Banner>}

            <div className="space-y-1.5 max-h-96 overflow-y-auto">
              {!activityError && !activityLoading && activity.length === 0 && (
                <p className="text-xs text-[#5C615D] py-2">Nothing has been recorded in this workspace yet.</p>
              )}
              {activity.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-lg bg-[#F7F6F3] border border-[#E8E6E1] text-xs flex items-center justify-between gap-3"
                >
                  <div className="flex items-center space-x-2 min-w-0">
                    {item.kind === 'document' ? (
                      <FileText className="w-3.5 h-3.5 text-[#0E7A55] shrink-0" />
                    ) : item.kind === 'report' ? (
                      <FileCheck2 className="w-3.5 h-3.5 text-[#0E7A55] shrink-0" />
                    ) : item.kind === 'memory' ? (
                      <Lock className="w-3.5 h-3.5 text-[#9A5B00] shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                    )}
                    <span className="text-[#4A4F4C] truncate">{item.label}</span>
                    <span className="text-[10px] text-[#5C615D] font-mono shrink-0">{item.detail}</span>
                  </div>
                  <span className="text-[10px] text-[#5C615D] font-mono shrink-0">
                    {new Date(item.at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-3 shadow-xl">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-[#0E7A55]" />
              <h3 className="font-bold text-sm text-[#1D1F1E]">Platform audit trail</h3>
            </div>
            {!isPlatformAdmin && (
              <p className="text-xs text-[#5C615D]">
                Audit records span every tenant and are readable only by platform administrators. Nothing is shown
                here rather than showing a sample.
              </p>
            )}
            {isPlatformAdmin && auditError && <Banner tone="error">{auditError}</Banner>}
            {isPlatformAdmin && !auditError && (
              <div className="space-y-1.5 max-h-72 overflow-y-auto font-mono text-[11px]">
                {auditLogs.length === 0 && <p className="text-[#5C615D]">No audit events recorded yet.</p>}
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-2 rounded-lg bg-[#F7F6F3] border border-[#E8E6E1] flex items-center justify-between gap-3"
                  >
                    <span className="text-[#4A4F4C] truncate">
                      {log.action} <span className="text-[#5C615D]">· {log.entity}</span>
                    </span>
                    <span className="text-[#5C615D] shrink-0">{new Date(log.created_at).toLocaleString()}</span>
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
      active ? 'bg-[#0E7A55] text-white shadow-md' : 'text-[#5C615D] hover:text-[#4A4F4C]'
    }`}
  >
    {children}
  </button>
);

const Banner: React.FC<{ tone: 'error' | 'warn'; children: React.ReactNode }> = ({ tone, children }) => (
  <div
    className={`p-3 rounded-xl border text-xs flex items-start space-x-2 ${
      tone === 'error'
        ? 'bg-[#FBE9E6] border-[#E7BDB7] text-[#C03A2B]'
        : 'bg-[#FDF2E2] border-[#EBD3A8] text-[#8A5200]'
    }`}
  >
    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
    <span>{children}</span>
  </div>
);

const MiniStat: React.FC<{ label: string; value?: number }> = ({ label, value }) => (
  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">{label}</span>
    <span className="text-lg font-bold text-[#1D1F1E] mt-0.5 block font-mono">
      {value === undefined ? '—' : value}
    </span>
  </div>
);
