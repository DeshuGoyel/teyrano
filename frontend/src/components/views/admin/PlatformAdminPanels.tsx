import React from 'react';
import {
  AlertTriangle,
  RefreshCw,
  Shield,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import {
  AuditLogResponse,
  FoundingApplication,
  ListingReport,
  UsageStats,
} from '../../../types/api';
import { AgentLicenseReviewPanel } from '../AgentLicenseReviewPanel';
import { ListingIssueReviewPanel } from '../ListingIssueReviewPanel';
import { PublicationReviewPanel } from '../PublicationReviewPanel';
import { TaxRulesPanel } from '../TaxRulesPanel';
import { Metric } from '../AdminSettingsView';

interface PlatformAdminPanelsProps {
  isPlatformAdmin: boolean;
  adminError: string | null;
  usage: UsageStats | null;
  auditLogs: AuditLogResponse[];
  applications: FoundingApplication[] | null;
  appsError: string | null;
  reportFilter: 'all' | 'pending' | 'resolved' | 'dismissed';
  setReportFilter: (f: 'all' | 'pending' | 'resolved' | 'dismissed') => void;
  loadReports: () => void;
  reportsLoading: boolean;
  reportsError: string | null;
  reports: ListingReport[] | null;
  reportNotes: Record<string, string>;
  setReportNotes: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  busyReportId: string | null;
  onUpdateReport: (reportId: string, status: 'resolved' | 'dismissed') => void;
}

export const PlatformAdminPanels: React.FC<PlatformAdminPanelsProps> = ({
  isPlatformAdmin,
  adminError,
  usage,
  auditLogs,
  applications,
  appsError,
  reportFilter,
  setReportFilter,
  loadReports,
  reportsLoading,
  reportsError,
  reports,
  reportNotes,
  setReportNotes,
  busyReportId,
  onUpdateReport,
}) => (
  <>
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
                          onClick={() => onUpdateReport(r.id, 'resolved')}
                          disabled={busyReportId === r.id}
                          className="px-2.5 py-1 rounded-lg bg-[#0E7A55] text-white text-[11px] font-bold hover:bg-[#0A6346] disabled:opacity-50"
                        >
                          Resolve
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateReport(r.id, 'dismissed')}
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
  </>
);
