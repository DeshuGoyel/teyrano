import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw, ShieldCheck } from 'lucide-react';
import { api } from '../../services/apiClient';
import { AgentLicenseReviewQueueItem } from '../../types/api';
import { errorMessage } from '../../lib/errors';
import { useApp } from '../../context/AppContext';

const FIELD_CLASS = 'w-full rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#1D1F1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7A55]';
const LABEL_CLASS = 'mb-1 block text-xs font-semibold text-[#4A4F4C]';
const BUTTON_CLASS = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0E7A55] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0A6346] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7A55] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

export const AgentLicenseReviewPanel: React.FC = () => {
  const { showToast } = useApp();
  const [queue, setQueue] = useState<AgentLicenseReviewQueueItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [revokeAgentId, setRevokeAgentId] = useState('');
  const [revokeEvidence, setRevokeEvidence] = useState('');
  const [revokeReason, setRevokeReason] = useState('');
  const [revokeError, setRevokeError] = useState<string | null>(null);
  const [revoking, setRevoking] = useState(false);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setQueue(await api.getAgentLicenseReviewQueue());
    } catch (error) {
      setQueue(null);
      setLoadError(errorMessage(error, 'Could not load the license review queue'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const submitRevocation = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const agentId = revokeAgentId.trim();
    const evidenceReference = revokeEvidence.trim();
    const reason = revokeReason.trim();
    if (!agentId || !evidenceReference || !reason) return;

    setRevoking(true);
    setRevokeError(null);
    try {
      await api.reviewAgentLicense(agentId, {
        decision: 'revoke',
        evidence_reference: evidenceReference,
        reason,
      });
      showToast('License verification revoked and recorded in the audit trail', 'success');
      setRevokeAgentId('');
      setRevokeEvidence('');
      setRevokeReason('');
      void loadQueue();
    } catch (error) {
      setRevokeError(errorMessage(error, 'Could not revoke this license verification'));
    } finally {
      setRevoking(false);
    }
  };

  return (
    <section aria-labelledby="agent-license-review-heading" className="space-y-4 rounded-2xl border border-[#E8E6E1] bg-[#FFFFFF] p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 border-b border-[#E8E6E1] pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck aria-hidden="true" className="h-4 w-4 text-[#0E7A55]" />
          <h2 id="agent-license-review-heading" className="text-sm font-bold text-[#1D1F1E]">Agent license review</h2>
          <span className="rounded-full border border-[#D4D0C7] bg-[#F7F6F3] px-2 py-0.5 text-[11px] font-mono text-[#5C615D]">
            {queue === null ? '—' : `${queue.length} pending`}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void loadQueue()}
          disabled={loading}
          className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#4A4F4C] hover:border-[#0E7A55] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7A55] disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw aria-hidden="true" className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh queue</span>
        </button>
      </div>

      <p className="text-xs leading-5 text-[#5C615D]">
        Only unverified profiles with a submitted license number and country appear here. Approval is always a manual
        decision. Evidence references are recorded with the reason but are not independently validated by the system.
      </p>

      {loading && queue === null && <p role="status" className="py-2 text-sm text-[#5C615D]">Loading license reviews…</p>}
      {loading && queue !== null && <p role="status" className="text-xs text-[#5C615D]">Refreshing queue…</p>}

      {loadError && (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-[#E7BDB7] bg-[#FBE9E6] p-3 text-sm text-[#8E2A21]">
          <span className="flex items-start gap-2"><AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />{loadError}</span>
          <button type="button" onClick={() => void loadQueue()} className="min-h-11 shrink-0 rounded-lg px-3 text-xs font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7A55]">Retry</button>
        </div>
      )}

      {!loading && !loadError && queue?.length === 0 && (
        <p className="rounded-xl border border-dashed border-[#D4D0C7] bg-[#F7F6F3] p-4 text-sm text-[#5C615D]">
          No eligible license profiles are waiting for review.
        </p>
      )}

      {queue && queue.length > 0 && (
        <div className="space-y-3">
          {queue.map((profile) => (
            <LicenseReviewCard
              key={profile.agent_id}
              profile={profile}
              onDecisionSaved={() => void loadQueue()}
              showToast={showToast}
            />
          ))}
        </div>
      )}

      <div className="space-y-3 border-t border-[#E8E6E1] pt-4">
        <div>
          <h3 className="text-sm font-semibold text-[#1D1F1E]">Revoke an existing verification</h3>
          <p className="mt-1 text-xs leading-5 text-[#5C615D]">
            Verified profiles are not part of the pending queue. Enter the agent profile ID, evidence reference and
            reason to request an explicit revocation through the same audited decision route. The server checks the
            target and prevents an administrator from reviewing their own profile.
          </p>
        </div>
        <form onSubmit={submitRevocation} className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="agent-license-revoke-profile-id" className={LABEL_CLASS}>Agent profile ID</label>
            <input
              id="agent-license-revoke-profile-id"
              required
              autoComplete="off"
              value={revokeAgentId}
              onChange={(event) => setRevokeAgentId(event.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          <div>
            <label htmlFor="agent-license-revoke-evidence" className={LABEL_CLASS}>Evidence reference</label>
            <input
              id="agent-license-revoke-evidence"
              required
              maxLength={500}
              value={revokeEvidence}
              onChange={(event) => setRevokeEvidence(event.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          <div>
            <label htmlFor="agent-license-revoke-reason" className={LABEL_CLASS}>Reason for revocation</label>
            <input
              id="agent-license-revoke-reason"
              required
              maxLength={1000}
              value={revokeReason}
              onChange={(event) => setRevokeReason(event.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          {revokeError && <p role="alert" className="sm:col-span-2 text-sm text-[#8E2A21]">{revokeError}</p>}
          <div className="sm:col-span-2">
            <button type="submit" disabled={revoking || !revokeAgentId.trim() || !revokeEvidence.trim() || !revokeReason.trim()} className={BUTTON_CLASS}>
              {revoking ? 'Recording revocation…' : 'Revoke license verification'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

const LicenseReviewCard: React.FC<{
  profile: AgentLicenseReviewQueueItem;
  onDecisionSaved: () => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}> = ({ profile, onDecisionSaved, showToast }) => {
  const [evidenceReference, setEvidenceReference] = useState('');
  const [reason, setReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);

  const submitApproval = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const evidence = evidenceReference.trim();
    const decisionReason = reason.trim();
    if (!evidence || !decisionReason) return;

    setApproving(true);
    setActionError(null);
    try {
      await api.reviewAgentLicense(profile.agent_id, {
        decision: 'approve',
        evidence_reference: evidence,
        reason: decisionReason,
      });
      showToast(`License review recorded for ${profile.display_name}`, 'success');
      onDecisionSaved();
    } catch (error) {
      setActionError(errorMessage(error, 'Could not approve this license'));
    } finally {
      setApproving(false);
    }
  };

  return (
    <article className="rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] p-4">
      <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-sm font-bold text-[#1D1F1E]">{profile.display_name}</h3>
          <p className="mt-0.5 text-[11px] text-[#5C615D]">Profile ID <span className="break-all font-mono">{profile.agent_id}</span></p>
        </div>
        <span className="self-start rounded-full border border-[#EBD3A8] bg-[#FDF2E2] px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#8A5200]">
          Unverified · submitted
        </span>
      </div>

      <dl className="mb-4 grid gap-3 rounded-lg border border-[#E8E6E1] bg-[#FFFFFF] p-3 text-xs sm:grid-cols-3">
        <div><dt className="text-[#5C615D]">License number</dt><dd className="mt-1 break-all font-semibold text-[#1D1F1E]">{profile.license_number}</dd></div>
        <div><dt className="text-[#5C615D]">Country</dt><dd className="mt-1 font-semibold text-[#1D1F1E]">{profile.license_country}</dd></div>
        <div><dt className="text-[#5C615D]">State / region</dt><dd className="mt-1 font-semibold text-[#1D1F1E]">{profile.license_state || 'Not provided'}</dd></div>
      </dl>

      <form onSubmit={submitApproval} className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`agent-license-evidence-${profile.agent_id}`} className={LABEL_CLASS}>Evidence reference</label>
          <input
            id={`agent-license-evidence-${profile.agent_id}`}
            required
            maxLength={500}
            value={evidenceReference}
            onChange={(event) => setEvidenceReference(event.target.value)}
            className={FIELD_CLASS}
          />
        </div>
        <div>
          <label htmlFor={`agent-license-reason-${profile.agent_id}`} className={LABEL_CLASS}>Reason for approval</label>
          <input
            id={`agent-license-reason-${profile.agent_id}`}
            required
            maxLength={1000}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className={FIELD_CLASS}
          />
        </div>
        {actionError && <p role="alert" className="sm:col-span-2 text-sm text-[#8E2A21]">{actionError}</p>}
        <div className="sm:col-span-2">
          <button type="submit" disabled={approving || !evidenceReference.trim() || !reason.trim()} className={BUTTON_CLASS} aria-label={`Approve license for ${profile.display_name}`}>
            {approving ? 'Recording approval…' : 'Approve license'}
          </button>
        </div>
      </form>
    </article>
  );
};
