import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { YouTubeTranscript } from '../../types/api';
import { Youtube, Plus, ExternalLink, Play, Clock, Check, Copy } from 'lucide-react';

export const YouTubeResearchView: React.FC = () => {
  const { currentWorkspace, role, showToast } = useApp();
  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [videos, setVideos] = useState<YouTubeTranscript[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<YouTubeTranscript | null>(null);
  const [copiedTime, setCopiedTime] = useState<number | null>(null);

  const loadVideos = async () => {
    if (!currentWorkspace) return;
    try {
      const list = await api.getYouTubeVideos(currentWorkspace.id);
      setVideos(list || []);
      if (list && list.length > 0 && !selectedVideo) {
        setSelectedVideo(list[0]);
      }
    } catch {
      // Fallback sample
      const fallback: YouTubeTranscript[] = [
        {
          id: 'yt_1',
          document_id: 'doc_yt_005',
          video_url: 'https://youtube.com/watch?v=mock_video_001',
          language: 'en',
          status: 'indexed',
          created_at: new Date().toISOString(),
        },
      ];
      setVideos(fallback);
      setSelectedVideo(fallback[0]);
    }
  };

  useEffect(() => {
    loadVideos();
  }, [currentWorkspace]);

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoUrl.trim() || !currentWorkspace) return;

    if (role === 'viewer') {
      showToast('Viewer role cannot add videos', 'error');
      return;
    }

    try {
      setLoading(true);
      const newYt = await api.addYouTubeVideo(currentWorkspace.id, videoUrl, videoTitle || undefined);
      showToast('YouTube video queued for transcript indexing', 'success');
      setVideoUrl('');
      setVideoTitle('');
      loadVideos();
    } catch (err: any) {
      showToast(err.message || 'Failed to process video', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Sample timestamp intervals for research timeline
  const sampleTimeline = [
    { start: 0, end: 45, quote: 'Welcome to this deep dive into production vector search and retrieval augmented generation architectures.' },
    { start: 45, end: 120, quote: 'Incremental indexing guarantees that modifying a chapter updates only target vector embeddings without whole-corpus recalculation.' },
    { start: 120, end: 210, quote: 'Citation precision requires binding video seconds directly to RAG chat answers for instant verification.' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <Youtube className="w-5 h-5 text-rose-500" />
          <span>YouTube Video Research & Transcripts</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Add YouTube video URLs to fetch timestamped subtitles, segment key moments into semantic chunks, and cite exact seconds in AI answers.
        </p>
      </div>

      {/* Add Video Form */}
      <form onSubmit={handleAddVideo} className="p-4 sm:p-5 rounded-2xl bg-[#1A2234] border border-slate-800 shadow-md space-y-3">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Ingest New Video</h3>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            placeholder="Paste YouTube URL (e.g. https://www.youtube.com/watch?v=...)"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            disabled={loading || role === 'viewer'}
            className="flex-1 px-3.5 py-2.5 bg-[#131926] border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
          />
          <input
            type="text"
            placeholder="Custom title (optional)"
            value={videoTitle}
            onChange={(e) => setVideoTitle(e.target.value)}
            disabled={loading || role === 'viewer'}
            className="sm:w-56 px-3.5 py-2.5 bg-[#131926] border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
          />
          <button
            type="submit"
            disabled={loading || !videoUrl || role === 'viewer'}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all touch-target shrink-0 ${
              role === 'viewer'
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/25 active:scale-95'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{loading ? 'Ingesting...' : 'Index Video'}</span>
          </button>
        </div>
      </form>

      {/* Videos List and Timeline Display */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Video selector list */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-1">Indexed Videos</h3>
          {videos.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#1A2234] border border-slate-800 text-center text-xs text-slate-500">
              No YouTube videos added yet.
            </div>
          ) : (
            videos.map((vid) => (
              <div
                key={vid.id}
                onClick={() => setSelectedVideo(vid)}
                className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                  selectedVideo?.id === vid.id
                    ? 'bg-[#222C42] border-rose-500/50 shadow-md'
                    : 'bg-[#1A2234] border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center space-x-2.5 truncate">
                    <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center shrink-0">
                      <Play className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <h4 className="text-xs font-semibold text-slate-200 truncate">
                        {vid.video_url.slice(0, 32)}...
                      </h4>
                      <span className="text-[10px] text-slate-500 block">Lang: {vid.language}</span>
                    </div>
                  </div>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                    {vid.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Timeline Segments & Quotes */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-1">
            Timestamped Transcript Segments
          </h3>
          <div className="p-4 sm:p-5 rounded-2xl bg-[#1A2234] border border-slate-800 shadow-md space-y-3">
            {sampleTimeline.map((item, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-[#131926] border border-slate-800/80 hover:border-slate-700 transition-colors space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-rose-500/15 text-rose-300 font-mono text-[11px] font-semibold border border-rose-500/30">
                      [{Math.floor(item.start / 60)}:{(item.start % 60).toString().padStart(2, '0')} - {Math.floor(item.end / 60)}:{(item.end % 60).toString().padStart(2, '0')}]
                    </span>
                    <span className="text-[11px] text-slate-500">Segment #{idx + 1}</span>
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(item.quote);
                      setCopiedTime(item.start);
                      setTimeout(() => setCopiedTime(null), 2000);
                    }}
                    className="flex items-center space-x-1 px-2 py-1 rounded bg-[#1A2234] hover:bg-[#222C42] text-[10px] text-slate-300"
                  >
                    {copiedTime === item.start ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-slate-400" />}
                    <span>{copiedTime === item.start ? 'Copied' : 'Copy Quote'}</span>
                  </button>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed font-sans">{item.quote}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
