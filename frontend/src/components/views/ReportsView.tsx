import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { ReportItem } from '../../types/api';
import { FileText, Download, Sparkles, Plus, Clock } from 'lucide-react';

export const ReportsView: React.FC = () => {
  const { currentWorkspace, role, showToast } = useApp();
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedReport, setSelectedReport] = useState<ReportItem | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [reportType, setReportType] = useState<'summary' | 'analytics' | 'executive'>('executive');
  const [focusArea, setFocusArea] = useState('');

  const loadReports = async () => {
    if (!currentWorkspace) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const list = await api.getReports(currentWorkspace.id);
      setReports(list || []);
      if (list && list.length > 0 && !selectedReport) {
        setSelectedReport(list[0]);
      }
    } catch (e: any) {
      setLoadError(e?.message || 'Could not load reports from the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [currentWorkspace]);

  const handleGenerateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentWorkspace) return;

    if (role === 'viewer') {
      showToast('Viewer role cannot synthesize new reports', 'error');
      return;
    }

    try {
      setIsGenerating(true);
      const rep = await api.generateReport(currentWorkspace.id, reportType, focusArea || undefined);
      setReports((prev) => [rep, ...prev]);
      setSelectedReport(rep);
      showToast('Generated executive report', 'success');
      setFocusArea('');
    } catch (e: any) {
      showToast(e?.message || 'Report synthesis failed', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = (format: 'csv' | 'txt') => {
    if (!selectedReport) return;
    const blob = new Blob([selectedReport.content], { type: format === 'csv' ? 'text/csv' : 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus_report_${selectedReport.id.slice(0, 8)}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported report as .${format}`, 'success');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {!currentWorkspace && (
        <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-amber-300 text-xs">
          No workspace is attached to this session, so reports cannot be loaded.
        </div>
      )}
      {loadError && (
        <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs">
          {loadError} — showing nothing rather than a placeholder report.
        </div>
      )}
      {loading && <div className="text-xs text-slate-400">Loading reports…</div>}

      <div>
        <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <FileText className="w-5 h-5 text-indigo-400" />
          <span>Executive Knowledge Reports & Analytics</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Synthesize verified workspace documents and task progress into structured executive briefs and export in CSV or markdown text.
        </p>
      </div>

      {/* Synthesis Form */}
      <form onSubmit={handleGenerateReport} className="p-4 sm:p-5 rounded-2xl bg-[#1A2234] border border-slate-800 shadow-md space-y-3">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Synthesize New Report</h3>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <select
            value={reportType}
            onChange={(e: any) => setReportType(e.target.value)}
            disabled={isGenerating || role === 'viewer'}
            className="px-3.5 py-2.5 bg-[#131926] border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="executive">Executive Brief</option>
            <option value="summary">Knowledge Summary</option>
            <option value="analytics">Operational Analytics</option>
          </select>
          <input
            type="text"
            placeholder="Focus area (e.g. Ingestion pipelines and compliance)"
            value={focusArea}
            onChange={(e) => setFocusArea(e.target.value)}
            disabled={isGenerating || role === 'viewer'}
            className="flex-1 px-3.5 py-2.5 bg-[#131926] border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={isGenerating || role === 'viewer'}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all touch-target shrink-0 ${
              role === 'viewer'
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 active:scale-95'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{isGenerating ? 'Synthesizing...' : 'Generate Report'}</span>
          </button>
        </div>
      </form>

      {/* Reports Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Reports History */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-1">Available Reports</h3>
          {reports.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#1A2234] border border-slate-800 text-center text-xs text-slate-500">
              No reports synthesized yet.
            </div>
          ) : (
            reports.map((r) => (
              <div
                key={r.id}
                onClick={() => setSelectedReport(r)}
                className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                  selectedReport?.id === r.id
                    ? 'bg-[#222C42] border-indigo-500/50 shadow-md'
                    : 'bg-[#1A2234] border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold capitalize text-slate-200">{r.type} Report</span>
                  <span className="text-[10px] text-slate-500">
                    {new Date(r.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 truncate">{r.content.replace(/^#+\s+/g, '')}</p>
              </div>
            ))
          )}
        </div>

        {/* Report Preview & Export */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Report Document</h3>
            {selectedReport && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleDownload('csv')}
                  className="px-2.5 py-1 rounded-lg bg-[#1A2234] hover:bg-[#222C42] border border-slate-800 text-xs text-slate-300 flex items-center space-x-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
                <button
                  onClick={() => handleDownload('txt')}
                  className="px-2.5 py-1 rounded-lg bg-[#1A2234] hover:bg-[#222C42] border border-slate-800 text-xs text-slate-300 flex items-center space-x-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>TXT</span>
                </button>
              </div>
            )}
          </div>

          <div className="p-5 rounded-2xl bg-[#1A2234] border border-slate-800 shadow-md min-h-[300px]">
            {selectedReport ? (
              <div className="prose prose-invert prose-xs max-w-none space-y-3 text-slate-300 text-xs whitespace-pre-wrap leading-relaxed font-sans">
                {selectedReport.content}
              </div>
            ) : (
              <div className="text-center py-16 text-xs text-slate-500">Select or synthesize a report to preview content.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
