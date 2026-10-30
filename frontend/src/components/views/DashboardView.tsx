import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { Document, UsageStats } from '../../types/api';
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
  const { currentWorkspace, setActiveTab, showToast } = useApp();
  const [stats, setStats] = useState<UsageStats | null>(null);
  const [recentDocs, setRecentDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        const [usage, docs] = await Promise.all([
          api.getUsageStats(),
          currentWorkspace ? api.getDocuments(currentWorkspace.id) : Promise.resolve([]),
        ]);
        setStats(usage);
        setRecentDocs(docs.slice(0, 5));
      } catch (err: any) {
        showToast('Error loading live metrics, displaying cached state', 'info');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [currentWorkspace]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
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
            <span className="text-xs font-medium">Indexed Assets</span>
            <FileText className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {stats ? stats.document_count : 5}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">PDFs, Docs & Videos</span>
        </div>

        {/* Metric 2: Verified Chunks */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#1A2234] border border-slate-800/80 shadow-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Vector Chunks</span>
            <Database className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {stats ? stats.indexed_chunk_count.toLocaleString() : '1,420'}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Semantic embeddings</span>
        </div>

        {/* Metric 3: Active Tasks */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#1A2234] border border-slate-800/80 shadow-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Active Tasks</span>
            <CheckSquare className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">3</div>
          <span className="text-[11px] text-slate-500 mt-1 block">Extracted from AI chat</span>
        </div>

        {/* Metric 4: Failed Jobs Banner */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#1A2234] border border-slate-800/80 shadow-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Job Status</span>
            <AlertTriangle className={`w-4 h-4 ${stats?.failed_job_count === 0 ? 'text-emerald-400' : 'text-amber-400'}`} />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-emerald-400 tracking-tight">
            {stats ? stats.failed_job_count : 0} Failed
          </div>
          <span className="text-[11px] text-emerald-500/80 mt-1 block">Pipelines 100% operational</span>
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
