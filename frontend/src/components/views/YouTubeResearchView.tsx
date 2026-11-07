import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { YouTubeTranscript, Chunk } from '../../types/api';
import { Youtube, Plus, ExternalLink, Play, Check, Copy, RefreshCw, AlertCircle } from 'lucide-react';
import { errorMessage } from '../../lib/errors';

const STATUS_STYLES: Record<string, string> = {
  indexed: 'bg-[#E5F3EC] text-[#0E7A55] border-[#AFD5C6]',
  processing: 'bg-[#FDF2E2] text-[#8A5200] border-[#EBD3A8]',
  pending: 'bg-[#F7F6F3] text-[#4A4F4C] border-[#E8E6E1]',
  failed: 'bg-[#FBE9E6] text-[#C03A2B] border-[#E7BDB7]',
};

const statusStyle = (status: string) => STATUS_STYLES[status] ?? STATUS_STYLES.pending;

const formatSeconds = (value?: number | null) => {
  const total = Math.max(0, Math.floor(value ?? 0));
  return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, '0')}`;
};

const videoLabel = (vid: YouTubeTranscript) =>
  vid.document?.title || vid.video_url.replace(/^https?:\/\/(www\.)?/, '');

export const YouTubeResearchView: React.FC = () => {
  const { currentWorkspace, role, showToast } = useApp();
  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [ingesting, setIngesting] = useState(false);
  const [reprocessingId, setReprocessingId] = useState<string | null>(null);
  const [videos, setVideos] = useState<YouTubeTranscript[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<YouTubeTranscript | null>(null);
  const [segments, setSegments] = useState<Chunk[]>([]);
  const [segmentsLoading, setSegmentsLoading] = useState(false);
  const [segmentsError, setSegmentsError] = useState<string | null>(null);
  const [copiedTime, setCopiedTime] = useState<number | null>(null);

  const loadVideos = useCallback(async () => {
    if (!currentWorkspace) {
      setVideos([]);
      setSelectedVideo(null);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setLoadError(null);
      const list = await api.getYouTubeVideos(currentWorkspace.id);
      setVideos(list ?? []);
      setSelectedVideo((prev) => {
        if (prev) {
          const refreshed = (list ?? []).find((v) => v.id === prev.id);
          if (refreshed) return refreshed;
        }
        return list?.[0] ?? null;
      });
    } catch (err) {
      setVideos([]);
      setSelectedVideo(null);
      setLoadError(errorMessage(err, 'Could not load indexed videos'));
    } finally {
      setLoading(false);
    }
  }, [currentWorkspace]);

  useEffect(() => {
    setVideos([]);
    setSelectedVideo(null);
    setSegments([]);
    loadVideos();
  }, [loadVideos]);

  // Transcript segments are the document chunks carrying timestamp metadata.
  const selectedVideoDocId = selectedVideo?.document_id;
  const selectedVideoStatus = selectedVideo?.status;
  useEffect(() => {
    const loadSegments = async () => {
      if (!selectedVideoDocId) {
        setSegments([]);
        setSegmentsError(null);
        return;
      }
      try {
        setSegmentsLoading(true);
        setSegmentsError(null);
        const chunks = await api.getChunks(selectedVideoDocId);
        setSegments((chunks ?? []).slice().sort((a, b) => a.chunk_index - b.chunk_index));
      } catch (err) {
        setSegments([]);
        setSegmentsError(errorMessage(err, 'Could not load transcript segments'));
      } finally {
        setSegmentsLoading(false);
      }
    };
    loadSegments();
  }, [selectedVideoDocId, selectedVideoStatus]);

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoUrl.trim() || !currentWorkspace) return;

    if (role === 'viewer') {
      showToast('Viewer role cannot add videos', 'error');
      return;
    }

    try {
      setIngesting(true);
      const newYt = await api.addYouTubeVideo(currentWorkspace.id, videoUrl.trim(), videoTitle || undefined);
      showToast('YouTube video queued for transcript indexing', 'success');
      setVideoUrl('');
      setVideoTitle('');
      await loadVideos();
      setSelectedVideo(newYt);
    } catch (err) {
      showToast(errorMessage(err, 'Failed to process video'), 'error');
    } finally {
      setIngesting(false);
    }
  };

  const handleReprocess = async (vid: YouTubeTranscript) => {
    if (role === 'viewer') {
      showToast('Viewer role cannot reprocess videos', 'error');
      return;
    }
    try {
      setReprocessingId(vid.id);
      await api.reprocessYouTube(vid.id);
      showToast('Reprocess queued — transcript and embeddings will be refreshed', 'success');
      await loadVideos();
    } catch (err) {
      showToast(errorMessage(err, 'Failed to queue reprocess'), 'error');
    } finally {
      setReprocessingId(null);
    }
  };

  const handleCopy = (quote: string, start?: number | null) => {
    navigator.clipboard.writeText(quote);
    setCopiedTime(start ?? -1);
    setTimeout(() => setCopiedTime(null), 2000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-[#1D1F1E] tracking-tight flex items-center space-x-2">
          <Youtube className="w-5 h-5 text-[#C03A2B]" />
          <span>YouTube Video Research & Transcripts</span>
        </h2>
        <p className="text-xs text-[#5C615D] mt-1">
          Add YouTube video URLs to fetch timestamped subtitles, segment key moments into semantic chunks, and cite exact seconds in AI answers.
        </p>
      </div>

      {!currentWorkspace && (
        <div className="p-4 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-xs text-[#8A5200]">
          No workspace selected. Create or join a workspace before indexing videos.
        </div>
      )}

      {/* Add Video Form */}
      <form onSubmit={handleAddVideo} className="p-4 sm:p-5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md space-y-3">
        <h3 className="text-xs font-semibold text-[#4A4F4C] uppercase tracking-wider">Ingest New Video</h3>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            placeholder="Paste YouTube URL (e.g. https://www.youtube.com/watch?v=...)"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            disabled={ingesting || role === 'viewer' || !currentWorkspace}
            className="flex-1 px-3.5 py-2.5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-xl text-xs text-[#4A4F4C] placeholder:text-[#5C615D] focus:border-[#E7BDB7] disabled:opacity-60"
          />
          <input
            type="text"
            placeholder="Custom title (optional)"
            value={videoTitle}
            onChange={(e) => setVideoTitle(e.target.value)}
            disabled={ingesting || role === 'viewer' || !currentWorkspace}
            className="sm:w-56 px-3.5 py-2.5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-xl text-xs text-[#4A4F4C] placeholder:text-[#5C615D] focus:border-[#E7BDB7] disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={ingesting || !videoUrl || role === 'viewer' || !currentWorkspace}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all touch-target shrink-0 ${
              role === 'viewer' || !currentWorkspace
                ? 'bg-[#F7F6F3] text-[#5C615D] cursor-not-allowed'
                : 'bg-[#F3D3CE] hover:bg-[#F3D3CE] text-[#1D1F1E] shadow-lg shadow-rose-600/25 active:scale-95'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{ingesting ? 'Ingesting...' : 'Index Video'}</span>
          </button>
        </div>
      </form>

      {loadError && (
        <div className="p-4 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#8E2A21] flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Could not load indexed videos.</p>
            <p className="text-[#8E2A21]/80">{loadError}</p>
            <button onClick={loadVideos} className="underline text-[#8E2A21] hover:text-[#1D1F1E]">
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Videos List and Timeline Display */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Video selector list */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-[#5C615D] uppercase tracking-wider px-1">Indexed Videos</h3>
          {loading ? (
            <div className="p-6 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] text-center text-xs text-[#5C615D]">
              Loading videos...
            </div>
          ) : videos.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] text-center text-xs text-[#5C615D]">
              No YouTube videos added yet.
            </div>
          ) : (
            videos.map((vid) => (
              <div
                key={vid.id}
                onClick={() => setSelectedVideo(vid)}
                className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                  selectedVideo?.id === vid.id
                    ? 'bg-[#E8E6E1] border-[#E7BDB7] shadow-md'
                    : 'bg-[#F7F6F3] border-[#E8E6E1] hover:border-[#E8E6E1]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center space-x-2.5 truncate">
                    <div className="w-8 h-8 rounded-lg bg-[#FBE9E6] text-[#C03A2B] flex items-center justify-center shrink-0">
                      <Play className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <h4 className="text-xs font-semibold text-[#4A4F4C] truncate">{videoLabel(vid)}</h4>
                      <span className="text-[10px] text-[#5C615D] block">
                        Lang: {vid.language} • {new Date(vid.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border shrink-0 ${statusStyle(vid.status)}`}
                  >
                    {vid.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Timeline Segments & Quotes */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-semibold text-[#5C615D] uppercase tracking-wider">
              Timestamped Transcript Segments
            </h3>
            {selectedVideo && (
              <div className="flex items-center space-x-2">
                <a
                  href={selectedVideo.video_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center space-x-1 text-[10px] text-[#5C615D] hover:text-[#1D1F1E]"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open video</span>
                </a>
                {role !== 'viewer' && (
                  <button
                    onClick={() => handleReprocess(selectedVideo)}
                    disabled={reprocessingId === selectedVideo.id}
                    className="flex items-center space-x-1 px-2 py-1 rounded-lg bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#E8E6E1] text-[10px] text-[#4A4F4C] disabled:opacity-40"
                    title="Re-fetch transcript and refresh embeddings"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${reprocessingId === selectedVideo.id ? 'animate-spin' : ''}`}
                    />
                    <span>Reprocess</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] shadow-md space-y-3">
            {!selectedVideo ? (
              <div className="text-center py-8 text-xs text-[#5C615D]">
                Select an indexed video to inspect its transcript segments.
              </div>
            ) : segmentsLoading ? (
              <div className="text-center py-8 text-xs text-[#5C615D]">Loading transcript segments...</div>
            ) : segmentsError ? (
              <div className="p-3.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#8E2A21]">
                <p className="font-semibold">Could not load transcript segments.</p>
                <p className="mt-1 text-[#8E2A21]/80">{segmentsError}</p>
              </div>
            ) : segments.length === 0 ? (
              <div className="text-center py-8 text-xs text-[#5C615D]">
                {selectedVideo.status === 'indexed'
                  ? 'This transcript is indexed but has no chunks recorded.'
                  : `Transcript is ${selectedVideo.status}. Segments appear once ingestion completes.`}
              </div>
            ) : (
              segments.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] hover:border-[#E8E6E1] transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-[#FBE9E6] text-[#C03A2B] font-mono text-[11px] font-semibold border border-[#E7BDB7]">
                        {item.timestamp_start !== undefined && item.timestamp_start !== null
                          ? `[${formatSeconds(item.timestamp_start)} - ${formatSeconds(item.timestamp_end)}]`
                          : `[segment ${item.chunk_index + 1}]`}
                      </span>
                      <span className="text-[11px] text-[#5C615D]">Segment #{item.chunk_index + 1}</span>
                    </div>
                    <button
                      onClick={() => handleCopy(item.content, item.timestamp_start)}
                      className="flex items-center space-x-1 px-2 py-1 rounded bg-[#F7F6F3] hover:bg-[#E8E6E1] text-[10px] text-[#4A4F4C]"
                    >
                      {copiedTime === (item.timestamp_start ?? -1) ? (
                        <Check className="w-3 h-3 text-[#0E7A55]" />
                      ) : (
                        <Copy className="w-3 h-3 text-[#5C615D]" />
                      )}
                      <span>{copiedTime === (item.timestamp_start ?? -1) ? 'Copied' : 'Copy Quote'}</span>
                    </button>
                  </div>
                  <p className="text-xs text-[#4A4F4C] leading-relaxed font-sans">{item.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
