import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { AutomationItem, AutomationRun } from '../../types/api';
import { Workflow, Copy, Check, ExternalLink, ShieldAlert, Clock, CheckCircle2 } from 'lucide-react';

export const AutomationsView: React.FC = () => {
  const { currentWorkspace, showToast } = useApp();
  const [runs, setRuns] = useState<AutomationRun[]>([]);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const webhookUrl = currentWorkspace
    ? `http://localhost:8000/api/v1/webhooks/n8n/${currentWorkspace.id}`
    : 'http://localhost:8000/api/v1/webhooks/n8n/workspace_id';

  useEffect(() => {
    const loadRuns = async () => {
      try {
        const history = await api.getAutomationRuns('auto_001');
        setRuns(history || []);
      } catch {
        // Fallback
      }
    };
    loadRuns();
  }, [currentWorkspace]);

  const copyToClipboard = (text: string, isSecret = false) => {
    navigator.clipboard.writeText(text);
    if (isSecret) {
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    } else {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    }
    showToast('Copied to clipboard', 'info');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <Workflow className="w-5 h-5 text-indigo-400" />
          <span>n8n Webhooks & Automated Workflows</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Expose secure webhooks to n8n pipelines for document ingestion, automated chat queries, task synchronization, and cron reporting.
        </p>
      </div>

      {/* Integration Card */}
      <div className="p-5 rounded-2xl bg-[#1A2234] border border-slate-800 shadow-md space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-400 flex items-center justify-center font-bold text-sm">
              n8n
            </div>
            <div>
              <h3 className="font-semibold text-sm text-slate-200">Active Webhook Integration</h3>
              <span className="text-[11px] text-slate-500">Inbound HTTP Trigger Endpoint</span>
            </div>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold uppercase">
            Operational
          </span>
        </div>

        {/* Webhook URL Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-300 block">Workspace Webhook Endpoint URL</label>
          <div className="flex items-center space-x-2">
            <input
              type="text"
              readOnly
              value={webhookUrl}
              className="flex-1 px-3.5 py-2.5 bg-[#131926] border border-slate-800 rounded-xl text-xs text-indigo-300 font-mono select-all focus:outline-none"
            />
            <button
              onClick={() => copyToClipboard(webhookUrl)}
              className="px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center space-x-1.5 shadow-md shadow-indigo-600/20 active:scale-95 touch-target shrink-0"
            >
              {copiedUrl ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{copiedUrl ? 'Copied' : 'Copy URL'}</span>
            </button>
          </div>
        </div>

        {/* Secret Header Instruction */}
        <div className="p-3.5 rounded-xl bg-[#131926] border border-slate-800 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-400">Required Security Header:</span>
            <button
              onClick={() => copyToClipboard('nexus_n8n_secure_webhook_shared_key', true)}
              className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
            >
              {copiedSecret ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>Copy Secret</span>
            </button>
          </div>
          <div className="font-mono text-slate-300 text-[11px]">
            X-Nexus-Secret: nexus_n8n_secure_webhook_shared_key
          </div>
        </div>

        {/* Payload Example */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-400 block">Sample JSON Payload (task.create event):</label>
          <pre className="p-3 rounded-xl bg-[#131926] border border-slate-800 text-[11px] text-slate-300 font-mono overflow-x-auto">
{`{
  "event": "task.create",
  "data": {
    "title": "Triggered from n8n pipeline",
    "description": "Weekly automated audit"
  }
}`}
          </pre>
        </div>
      </div>

      {/* Execution Runs History */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-1">Recent Execution Runs</h3>
        <div className="p-4 rounded-2xl bg-[#1A2234] border border-slate-800 shadow-md">
          {runs.length === 0 ? (
            <div className="text-center py-6 text-xs text-slate-500">No recent webhook executions logged.</div>
          ) : (
            <div className="space-y-2.5">
              {runs.map((run) => (
                <div
                  key={run.run_id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#131926] border border-slate-800/80 text-xs"
                >
                  <div className="flex items-center space-x-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <span className="font-mono font-semibold text-slate-200">{run.event}</span>
                      <span className="text-[10px] text-slate-500 block">{run.run_id}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      {run.status}
                    </span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">{run.duration_ms}ms</span>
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
