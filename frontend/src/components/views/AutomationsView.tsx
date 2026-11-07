import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { api, API_BASE_URL } from '../../services/apiClient';
import { AutomationItem, AutomationRun } from '../../types/api';
import { Workflow, Copy, Check, ShieldAlert, AlertCircle, Plus, KeyRound } from 'lucide-react';
import { errorMessage } from '../../lib/errors';

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-[#E5F3EC] text-[#0E7A55] border-[#AFD5C6]',
  paused: 'bg-[#FDF2E2] text-[#8A5200] border-[#EBD3A8]',
  disabled: 'bg-[#F7F6F3] text-[#4A4F4C] border-[#E8E6E1]',
};

const statusStyle = (status: string) => STATUS_STYLES[status] ?? STATUS_STYLES.disabled;

const runLabel = (run: AutomationRun, index: number) =>
  run.event || run.run_id || run.id || `Run ${index + 1}`;

export const AutomationsView: React.FC = () => {
  const { currentWorkspace, role, showToast } = useApp();
  const [integrations, setIntegrations] = useState<AutomationItem[]>([]);
  const [selected, setSelected] = useState<AutomationItem | null>(null);
  const [runs, setRuns] = useState<AutomationRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [runsLoading, setRunsLoading] = useState(false);
  const [runsError, setRunsError] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const canManage = role !== 'viewer';
  const webhookUrl = currentWorkspace
    ? `${API_BASE_URL}/webhooks/n8n/${currentWorkspace.id}`
    : `${API_BASE_URL}/webhooks/n8n/<workspace_id>`;

  const loadIntegrations = useCallback(async () => {
    if (!currentWorkspace) {
      setIntegrations([]);
      setSelected(null);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setLoadError(null);
      const list = await api.getAutomations(currentWorkspace.id);
      setIntegrations(list ?? []);
      setSelected((prev) => {
        if (prev) {
          const refreshed = (list ?? []).find((i) => i.id === prev.id);
          if (refreshed) return refreshed;
        }
        return list?.[0] ?? null;
      });
    } catch (err) {
      setIntegrations([]);
      setSelected(null);
      setLoadError(errorMessage(err, 'Could not load automation integrations'));
    } finally {
      setLoading(false);
    }
  }, [currentWorkspace]);

  useEffect(() => {
    setIntegrations([]);
    setSelected(null);
    setRuns([]);
    loadIntegrations();
  }, [loadIntegrations]);

  const selectedId = selected?.id;
  useEffect(() => {
    const loadRuns = async () => {
      if (!selectedId) {
        setRuns([]);
        setRunsError(null);
        return;
      }
      try {
        setRunsLoading(true);
        setRunsError(null);
        const history = await api.getAutomationRuns(selectedId);
        setRuns(history ?? []);
      } catch (err) {
        setRuns([]);
        setRunsError(errorMessage(err, 'Could not load run history'));
      } finally {
        setRunsLoading(false);
      }
    };
    loadRuns();
  }, [selectedId]);

  const handleRegister = async () => {
    if (!currentWorkspace) return;
    try {
      setRegistering(true);
      const created = await api.createAutomation(currentWorkspace.id, 'n8n');
      setIntegrations((prev) => [created, ...prev]);
      setSelected(created);
      showToast('Registered n8n integration for this workspace', 'success');
    } catch (err) {
      showToast(errorMessage(err, 'Could not register integration'), 'error');
    } finally {
      setRegistering(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
    showToast('Copied to clipboard', 'info');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h2 className="text-xl font-bold text-[#1D1F1E] tracking-tight flex items-center space-x-2">
          <Workflow className="w-5 h-5 text-[#0E7A55]" />
          <span>n8n Webhooks & Automated Workflows</span>
        </h2>
        <p className="text-xs text-[#5C615D] mt-1">
          Expose secure webhooks to n8n pipelines for task creation and automated chat queries.
        </p>
      </div>

      {!currentWorkspace && (
        <div className="p-4 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-xs text-[#8A5200]">
          No workspace selected. Create or join a workspace to configure automations.
        </div>
      )}

      {loadError && (
        <div className="p-4 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#8E2A21] flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Could not load automation integrations.</p>
            <p className="text-[#8E2A21]/80">{loadError}</p>
            <button onClick={loadIntegrations} className="underline text-[#8E2A21] hover:text-[#1D1F1E]">
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Integrations */}
      <div className="p-5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-400 flex items-center justify-center font-bold text-sm">
              n8n
            </div>
            <div>
              <h3 className="font-semibold text-sm text-[#4A4F4C]">Registered Integrations</h3>
              <span className="text-[11px] text-[#5C615D]">
                {loading
                  ? 'Loading...'
                  : integrations.length === 0
                    ? 'None registered for this workspace'
                    : `${integrations.length} integration${integrations.length === 1 ? '' : 's'} registered`}
              </span>
            </div>
          </div>

          <button
            onClick={handleRegister}
            disabled={!canManage || registering || !currentWorkspace}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 shrink-0 transition-all ${
              canManage
                ? 'bg-[#0E7A55] hover:bg-[#0A6346] text-white shadow-md shadow-[#0E7A55]/10 active:scale-95'
                : 'bg-[#F7F6F3] text-[#5C615D] cursor-not-allowed'
            } disabled:opacity-50`}
            title={canManage ? 'Register the n8n provider' : 'Viewer role cannot register integrations'}
          >
            <Plus className="w-4 h-4" />
            <span>{registering ? 'Registering...' : 'Register n8n'}</span>
          </button>
        </div>

        {integrations.length === 0 ? (
          <p className="text-xs text-[#5C615D]">
            {loading
              ? 'Loading integrations...'
              : 'No provider is registered yet. Registering n8n enables the run-history view below; the inbound webhook endpoint is always available to a caller holding the server-side shared secret.'}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {integrations.map((integration) => (
              <button
                key={integration.id}
                onClick={() => setSelected(integration)}
                className={`px-3 py-2 rounded-xl border text-xs flex items-center space-x-2 transition-colors ${
                  selected?.id === integration.id
                    ? 'bg-[#E8E6E1] border-[#AFD5C6] text-[#1D1F1E]'
                    : 'bg-[#FFFFFF] border-[#E8E6E1] text-[#4A4F4C] hover:border-[#E8E6E1]'
                }`}
              >
                <span className="font-semibold">{integration.provider}</span>
                <span
                  className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${statusStyle(integration.status)}`}
                >
                  {integration.status}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Webhook URL */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#4A4F4C] block">Workspace Webhook Endpoint URL</label>
          <div className="flex items-center space-x-2">
            <input
              type="text"
              readOnly
              value={webhookUrl}
              className="flex-1 px-3.5 py-2.5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-xl text-xs text-[#0A6346] font-mono select-all"
            />
            <button
              onClick={() => copyToClipboard(webhookUrl)}
              disabled={!currentWorkspace}
              className="px-3.5 py-2.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-md shadow-[#0E7A55]/10 active:scale-95 touch-target shrink-0 disabled:opacity-40"
            >
              {copiedUrl ? <Check className="w-4 h-4 text-[#0A6346]" /> : <Copy className="w-4 h-4" />}
              <span>{copiedUrl ? 'Copied' : 'Copy URL'}</span>
            </button>
          </div>
        </div>

        {/* Secret handling: the shared key is server-side only */}
        <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-xs space-y-2">
          <div className="flex items-center space-x-2 text-[#4A4F4C]">
            <KeyRound className="w-3.5 h-3.5 text-[#9A5B00]" />
            <span className="font-medium">Required header: X-Teyrano-Secret</span>
          </div>
          <p className="text-[11px] text-[#5C615D]">
            The shared secret is configured on the server as <span className="font-mono">N8N_WEBHOOK_SECRET</span> and is
            never sent to the browser. Retrieve it from your deployment environment and set it in n8n as a credential.
          </p>
          <div className="flex items-start space-x-2 text-[11px] text-[#8A5200]/90">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              The secret is workspace-independent: rotate it before sharing access beyond your own deployment.
            </span>
          </div>
        </div>

        {/* Payload Example */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#5C615D] block">Sample JSON Payload (task.create event):</label>
          <pre className="p-3 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-[11px] text-[#4A4F4C] font-mono overflow-x-auto">
{`{
  "event": "task.create",
  "data": {
    "title": "Triggered from n8n pipeline",
    "description": "Weekly automated audit"
  }
}`}
          </pre>
          <p className="text-[11px] text-[#5C615D]">
            Supported events: <span className="font-mono">task.create</span>, <span className="font-mono">chat.query</span>.
          </p>
        </div>
      </div>

      {/* Execution Runs History */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-[#5C615D] uppercase tracking-wider px-1">Execution Runs</h3>
        <div className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md">
          {!selected ? (
            <div className="text-center py-6 text-xs text-[#5C615D]">
              Select a registered integration to inspect its runs.
            </div>
          ) : runsError ? (
            <div className="p-3.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#8E2A21]">
              <p className="font-semibold">Could not load run history.</p>
              <p className="mt-1 text-[#8E2A21]/80">{runsError}</p>
            </div>
          ) : runsLoading ? (
            <div className="text-center py-6 text-xs text-[#5C615D]">Loading run history...</div>
          ) : runs.length === 0 ? (
            <div className="text-center py-6 text-xs text-[#5C615D] space-y-1">
              <p>No run history is recorded yet.</p>
              <p className="text-[11px] text-[#5C615D]">
                Inbound webhook calls are written to the audit log; a per-integration run ledger is not persisted.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {runs.map((run, index) => (
                <div
                  key={run.id || run.run_id || index}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-xs"
                >
                  <div className="truncate">
                    <span className="font-mono font-semibold text-[#4A4F4C]">{runLabel(run, index)}</span>
                    {(run.started_at || run.triggered_at) && (
                      <span className="text-[10px] text-[#5C615D] block">
                        {new Date((run.started_at || run.triggered_at) as string).toLocaleString()}
                      </span>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] uppercase font-bold text-[#4A4F4C] bg-[#F7F6F3] px-2 py-0.5 rounded-full border border-[#E8E6E1]">
                      {run.status || 'unknown'}
                    </span>
                    {typeof run.duration_ms === 'number' && (
                      <span className="text-[10px] text-[#5C615D] block mt-0.5">{run.duration_ms}ms</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
