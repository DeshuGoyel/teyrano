import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { Document } from '../../types/api';
import {
  FileText,
  Database,
  CheckSquare,
  AlertTriangle,
  UploadCloud,
  Youtube,
  MessageSquare,
  Plus,
  ShieldCheck,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';

export const DashboardView: React.FC = () => {
  const { currentWorkspace, setActiveTab } = useApp();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [activeTasks, setActiveTasks] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentWorkspace) {
      setLoading(false);
      return;
    }
    const loadDashboard = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const [docs, tasks] = await Promise.all([
          api.getDocuments(currentWorkspace.id),
          api.getTasks(currentWorkspace.id),
        ]);
        setDocuments(docs);
        setActiveTasks(tasks.filter((t) => t.status !== 'done').length);
      } catch (err: any) {
        setLoadError(err?.message || 'Could not load dashboard data from the server.');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [currentWorkspace]);

  const hasData = !loading && !loadError && !!currentWorkspace;
  const indexedCount = documents.filter((d) => d.status === 'indexed').length;
  const failedCount = documents.filter((d) => d.status === 'failed').length;
  const recentDocs = documents.slice(0, 5);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {!currentWorkspace && (
        <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-amber-300 text-xs">
          No workspace is attached to this session, so workspace metrics are unavailable.
        </div>
      )}
      {loadError && (
        <div className="flex items-start space-x-2 p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{loadError} — showing blanks rather than placeholder numbers.</span>
        </div>
      )}
      {loading && <div className="text-xs text-slate-400">Loading live metrics…</div>}

      {/* Top Banner / Privacy Guarantee */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-indigo-950/40 via-[#1A2234] to-[#131926] border border-indigo-500/20 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base font-semibold text-white">Zero-Training Guarantee Active</h2>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                100% Private
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Your indexed knowledge base and chat interactions are strictly segregated and never used to train external models.
            </p>
          </div>
        </div>
      </div>

      {/* Metrics Row (2x2 on mobile, 4 columns on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Metric 1: Total Resources */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#1A2234] border border-slate-800/80 shadow-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Knowledge Assets</span>
            <FileText className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {hasData ? documents.length : '—'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">PDFs, Docs & Videos</span>
        </div>

        {/* Metric 2: Verified Chunks */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#1A2234] border border-slate-800/80 shadow-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Ready for RAG</span>
            <Database className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {hasData ? indexedCount : '—'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Indexed & embeddable</span>
        </div>

        {/* Metric 3: Active Tasks */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#1A2234] border border-slate-800/80 shadow-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Active Tasks</span>
            <CheckSquare className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {activeTasks != null ? activeTasks : '—'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Open tasks (todo + in progress)</span>
        </div>

        {/* Metric 4: Failed Jobs Banner */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#1A2234] border border-slate-800/80 shadow-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Job Status</span>
            <AlertTriangle
              className={`w-4 h-4 ${hasData && failedCount > 0 ? 'text-amber-400' : 'text-emerald-400'}`}
            />
          </div>
          <div
            className={`text-2xl sm:text-3xl font-bold tracking-tight ${
              hasData && failedCount > 0 ? 'text-amber-400' : 'text-emerald-400'
            }`}
          >
            {hasData ? failedCount : '—'} Failed
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">
            {hasData
              ? failedCount === 0
                ? 'No failed ingestion jobs'
                : 'Failed documents need review'
              : 'Metrics unavailable'}
          </span>
        </div>
      </div>

      {/* Quick Actions Strip (Horizontal scroll on mobile, 44px min touch target) */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-1">Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          <button
            onClick={() => setActiveTab('library')}
            className="flex items-center space-x-3 p-3.5 rounded-xl bg-[#1A2234] hover:bg-[#222C42] border border-slate-800 text-left transition-all touch-target active:scale-98"
          >
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0">
              <UploadCloud className="w-4 h-4" />
            </div>
            <div className="truncate">
              <span className="text-xs font-semibold text-slate-200 block truncate">Upload Docs</span>
              <span className="text-[10px] text-slate-500 truncate">PDF, DOCX, MD</span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('youtube')}
            className="flex items-center space-x-3 p-3.5 rounded-xl bg-[#1A2234] hover:bg-[#222C42] border border-slate-800 text-left transition-all touch-target active:scale-98"
          >
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center shrink-0">
              <Youtube className="w-4 h-4" />
            </div>
            <div className="truncate">
              <span className="text-xs font-semibold text-slate-200 block truncate">Add YouTube</span>
              <span className="text-[10px] text-slate-500 truncate">Video transcripts</span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('chat')}
            className="flex items-center space-x-3 p-3.5 rounded-xl bg-indigo-600/15 hover:bg-indigo-600/25 border border-indigo-500/40 text-left transition-all touch-target active:scale-98"
          >
            <div className="w-8 h-8 rounded-lg bg-indigo-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/30">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="truncate">
              <span className="text-xs font-semibold text-white block truncate">Ask NEXUS AI</span>
              <span className="text-[10px] text-indigo-300 truncate">Strict citations</span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('tasks')}
            className="flex items-center space-x-3 p-3.5 rounded-xl bg-[#1A2234] hover:bg-[#222C42] border border-slate-800 text-left transition-all touch-target active:scale-98"
          >
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4" />
            </div>
            <div className="truncate">
              <span className="text-xs font-semibold text-slate-200 block truncate">New Task</span>
              <span className="text-[10px] text-slate-500 truncate">Action board</span>
            </div>
          </button>
        </div>
      </div>

      {/* Recent Indexed Resources Stream */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#1A2234] border border-slate-800/80 shadow-md">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-indigo-400" />
            <h3 className="font-semibold text-sm text-slate-200">Recently Indexed Knowledge</h3>
          </div>
          <button
            onClick={() => setActiveTab('library')}
            className="text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentDocs.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-xs">No documents indexed yet. Tap 'Upload Docs' above to begin.</div>
        ) : (
          <div className="space-y-2.5">
            {recentDocs.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-3 rounded-xl bg-[#131926] hover:bg-[#222C42]/50 border border-slate-800/60 transition-colors"
              >
                <div className="flex items-center space-x-3 truncate mr-3">
                  <div className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-[10px] font-bold uppercase text-slate-300 shrink-0">
                    {doc.type}
                  </div>
                  <div className="truncate">
                    <span className="text-xs font-medium text-slate-200 truncate block">{doc.title}</span>
                    <span className="text-[10px] text-slate-500 block">
                      {new Date(doc.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                  {doc.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
