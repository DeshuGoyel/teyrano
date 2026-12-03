import React from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Lock,
  ShieldAlert,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { IS_MOCK } from '../../../services/apiClient';
import {
  DeletionStatus,
  ExportJob,
  MemoryItem,
  WorkspaceStats,
} from '../../../types/api';
import { Banner, MiniStat } from '../SafetyPrivacyDeskView';

interface SafetyPrivacyTabProps {
  memoryError: string | null;
  memories: MemoryItem[];
  consentedCount: number;
  stats: WorkspaceStats | null;
  memoryBusyId: string | null;
  onToggleConsent: (memory: MemoryItem) => void;
  onExport: () => void;
  exportBusy: boolean;
  deletion: DeletionStatus | null;
  exportError: string | null;
  exportsError: string | null;
  myExports: ExportJob[];
  exportRows: (job: ExportJob) => number;
  downloadBusyId: string | null;
  onDownload: (job: ExportJob) => void;
  onRemoveExport: (job: ExportJob) => void;
  erasureNotice: string | null;
  deletionError: string | null;
  pendingDeletion: DeletionStatus['pending'] | null;
  eraseAvailable: boolean;
  deletionBusy: boolean;
  onExecuteDeletion: () => void;
  onCancelDeletion: () => void;
  deletePassword: string;
  setDeletePassword: (v: string) => void;
  deleteReason: string;
  setDeleteReason: (v: string) => void;
  deleteAck: boolean;
  setDeleteAck: (v: boolean) => void;
  onRequestDeletion: () => void;
}

export const SafetyPrivacyTab: React.FC<SafetyPrivacyTabProps> = ({
  memoryError,
  memories,
  consentedCount,
  stats,
  memoryBusyId,
  onToggleConsent,
  onExport,
  exportBusy,
  deletion,
  exportError,
  exportsError,
  myExports,
  exportRows,
  downloadBusyId,
  onDownload,
  onRemoveExport,
  erasureNotice,
  deletionError,
  pendingDeletion,
  eraseAvailable,
  deletionBusy,
  onExecuteDeletion,
  onCancelDeletion,
  deletePassword,
  setDeletePassword,
  deleteReason,
  setDeleteReason,
  deleteAck,
  setDeleteAck,
  onRequestDeletion,
}) => (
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
                onClick={() => onToggleConsent(memory)}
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
          onClick={onExport}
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
                onClick={() => onDownload(job)}
                disabled={downloadBusyId === job.id || Boolean(job.error)}
                className="py-1 px-2.5 rounded-lg border text-[11px] font-semibold disabled:opacity-50 bg-[#E5F3EC] hover:bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]"
              >
                {downloadBusyId === job.id ? 'Working…' : 'Download'}
              </button>
              <button
                type="button"
                onClick={() => onRemoveExport(job)}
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
                onClick={onExecuteDeletion}
                disabled={deletionBusy}
                className="py-1.5 px-3 rounded-lg text-[11px] font-semibold disabled:opacity-50 bg-[#C03A2B] hover:bg-[#8F2B22] text-white"
              >
                {deletionBusy ? 'Erasing…' : 'Erase my account now'}
              </button>
            )}
            <button
              type="button"
              onClick={onCancelDeletion}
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
            onClick={onRequestDeletion}
            disabled={deletionBusy || !deleteAck || deletePassword.length === 0}
            className="py-2 px-4 rounded-lg text-xs font-semibold disabled:opacity-50 bg-[#C03A2B] hover:bg-[#8F2B22] text-white"
          >
            {deletionBusy ? 'Working…' : 'Request deletion of my account'}
          </button>
        </div>
      )}
    </div>
  </div>
);
