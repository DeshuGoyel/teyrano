import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { Document, Chunk } from '../../types/api';
import { UploadCloud, Search, Trash2, RefreshCw, Layers, X, AlertCircle } from 'lucide-react';
import { errorMessage } from '../../lib/errors';

const STATUS_STYLES: Record<string, string> = {
  indexed: 'bg-[#E5F3EC] text-[#0E7A55] border-[#AFD5C6]',
  processing: 'bg-[#FDF2E2] text-[#8A5200] border-[#EBD3A8]',
  pending: 'bg-[#F7F6F3] text-[#4A4F4C] border-[#E8E6E1]',
  failed: 'bg-[#FBE9E6] text-[#C03A2B] border-[#E7BDB7]',
};

const statusStyle = (status: string) => STATUS_STYLES[status] ?? STATUS_STYLES.pending;

export const KnowledgeLibraryView: React.FC = () => {
  const { currentWorkspace, role, showToast } = useApp();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [busyDocId, setBusyDocId] = useState<string | null>(null);
  const [activeChunkDoc, setActiveChunkDoc] = useState<Document | null>(null);
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [loadingChunks, setLoadingChunks] = useState(false);
  const [chunkError, setChunkError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadDocuments = useCallback(async () => {
    if (!currentWorkspace) {
      setDocuments([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setLoadError(null);
      const docs = await api.getDocuments(currentWorkspace.id);
      setDocuments(docs);
    } catch (err) {
      setDocuments([]);
      setLoadError(errorMessage(err, 'Could not load documents'));
    } finally {
      setLoading(false);
    }
  }, [currentWorkspace]);

  useEffect(() => {
    setDocuments([]);
    setActiveChunkDoc(null);
    loadDocuments();
  }, [loadDocuments]);

  const uploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0 || !currentWorkspace) return;

    if (role === 'viewer') {
      showToast('Viewer role is read-only. Cannot upload documents.', 'error');
      return;
    }

    try {
      setIsUploading(true);
      let ok = 0;
      for (const file of files) {
        try {
          await api.uploadDocument(currentWorkspace.id, file);
          ok += 1;
        } catch (err) {
          showToast(`"${file.name}": ${errorMessage(err, 'Upload failed')}`, 'error');
        }
      }
      if (ok > 0) {
        showToast(
          ok === 1 ? 'Uploaded 1 file for vector indexing' : `Uploaded ${ok} of ${files.length} files for indexing`,
          'success',
        );
        loadDocuments();
      }
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) uploadFiles(e.target.files);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (role !== 'viewer' && e.dataTransfer?.files) uploadFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (role !== 'viewer') setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDelete = async (docId: string, title: string) => {
    if (role === 'viewer') {
      showToast('Viewer role cannot delete documents', 'error');
      return;
    }
    try {
      setBusyDocId(docId);
      await api.deleteDocument(docId);
      showToast(`Deleted "${title}"`, 'info');
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
    } catch (err) {
      showToast(errorMessage(err, 'Failed to delete document'), 'error');
    } finally {
      setBusyDocId(null);
    }
  };

  const handleReindex = async (doc: Document) => {
    if (role === 'viewer') {
      showToast('Viewer role cannot re-index documents', 'error');
      return;
    }
    try {
      setBusyDocId(doc.id);
      const res = await api.reindexDocument(doc.id);
      showToast(`Re-index queued for "${doc.title}" (job ${String(res?.job_id).slice(0, 8)})`, 'success');
      loadDocuments();
    } catch (err) {
      showToast(errorMessage(err, 'Failed to queue re-index'), 'error');
    } finally {
      setBusyDocId(null);
    }
  };

  const handleInspectChunks = async (doc: Document) => {
    setActiveChunkDoc(doc);
    setChunks([]);
    setChunkError(null);
    try {
      setLoadingChunks(true);
      const res = await api.getChunks(doc.id);
      setChunks(res ?? []);
    } catch (err) {
      setChunkError(errorMessage(err, 'Could not load indexed chunks'));
    } finally {
      setLoadingChunks(false);
    }
  };

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch = doc.title.toLowerCase().includes(search.toLowerCase());
    const normalizedType = doc.type === 'htm' ? 'html' : doc.type;
    const matchesType = typeFilter === 'all' || normalizedType === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header and Upload Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1D1F1E] tracking-tight">Knowledge Base Library</h2>
          <p className="text-xs text-[#5C615D] mt-1">
            Upload PDFs, Word docs, Markdown, HTML, CSV, text and code files. All files are indexed incrementally with SHA-256 deduplication.
          </p>
        </div>

        {/* Upload Trigger */}
        <div className="flex items-center space-x-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".pdf,.docx,.txt,.md,.html,.htm,.csv,.py,.json"
            multiple
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading || role === 'viewer' || !currentWorkspace}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center space-x-2 shadow-lg transition-all touch-target ${
              role === 'viewer' || !currentWorkspace
                ? 'bg-[#F7F6F3] text-[#5C615D] cursor-not-allowed border border-[#E8E6E1]'
                : 'bg-[#0E7A55] hover:bg-[#0A6346] text-white shadow-[#0E7A55]/10 active:scale-95'
            }`}
          >
            <UploadCloud className="w-4 h-4" />
            <span>{isUploading ? 'Indexing...' : 'Upload Document'}</span>
          </button>
        </div>
      </div>

      {!currentWorkspace && (
        <div className="p-4 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-xs text-[#8A5200]">
          No workspace selected. Create or join a workspace before uploading documents.
        </div>
      )}

      {/* Drag & Drop Visual Box */}
      <div
        onClick={() => role !== 'viewer' && fileInputRef.current?.click()}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`p-6 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center transition-colors ${
          role === 'viewer' ? 'cursor-not-allowed opacity-60 border-[#E8E6E1]' : 'cursor-pointer'
        } ${
          isDragging
            ? 'border-[#0E7A55] bg-[#E5F3EC]'
            : 'border-[#E8E6E1] hover:border-[#AFD5C6] bg-[#F7F6F3]/40'
        }`}
      >
        <div className="w-11 h-11 rounded-2xl bg-[#E5F3EC] text-[#0E7A55] flex items-center justify-center mb-3">
          <UploadCloud className="w-6 h-6" />
        </div>
        <p className="text-xs font-semibold text-[#4A4F4C]">
          {role === 'viewer'
            ? 'Read-only access — uploading is disabled'
            : isDragging
              ? 'Drop files to index'
              : 'Tap or drag files here to index into workspace'}
        </p>
        <p className="text-[11px] text-[#5C615D] mt-1">
          Supports PDF, DOCX, TXT, MD, HTML, CSV, PY, JSON up to 25MB
        </p>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#5C615D] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search indexed documents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl text-xs text-[#4A4F4C] placeholder:text-[#5C615D] focus:border-[#0E7A55]"
          />
        </div>

        <div className="flex items-center space-x-2 overflow-x-auto pb-1 sm:pb-0">
          {(['all', 'pdf', 'docx', 'md', 'html', 'csv', 'py', 'json', 'youtube'] as const).map((type) => (
            <button
              key={type}
              onClick={() => setTypeFilter(type)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium uppercase transition-colors shrink-0 ${
                typeFilter === type
                  ? 'bg-[#0E7A55] text-white'
                  : 'bg-[#F7F6F3] text-[#5C615D] hover:text-[#4A4F4C] border border-[#E8E6E1]'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {loadError && (
        <div className="p-4 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#8E2A21] flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Could not load the knowledge base.</p>
            <p className="text-[#8E2A21]/80">{loadError}</p>
            <button onClick={loadDocuments} className="underline text-[#8E2A21] hover:text-[#1D1F1E]">
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Document List / Grid */}
      {loading ? (
        <div className="p-10 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] text-center text-xs text-[#5C615D]">
          Loading indexed documents...
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] text-center text-xs text-[#5C615D]">
          {documents.length === 0
            ? 'No documents indexed in this workspace yet.'
            : 'No documents match the current search and type filters.'}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="p-4 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] hover:border-[#E8E6E1] shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all"
            >
              <div className="flex items-center space-x-3.5 truncate w-full sm:w-auto">
                <div className="w-9 h-9 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] flex items-center justify-center font-bold text-xs uppercase text-[#0E7A55] shrink-0">
                  {doc.type}
                </div>
                <div className="truncate">
                  <h4 className="text-sm font-semibold text-[#4A4F4C] truncate">{doc.title}</h4>
                  <div className="flex items-center space-x-2 text-[10px] text-[#5C615D] mt-0.5">
                    <span>{doc.file_size ? `${(doc.file_size / 1024).toFixed(0)} KB` : 'Transcript'}</span>
                    <span>•</span>
                    <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                  </div>
                  {doc.status === 'failed' && doc.error_message && (
                    <p className="text-[10px] text-[#C03A2B] mt-1 max-w-md truncate" title={doc.error_message}>
                      {doc.error_message}
                    </p>
                  )}
                </div>
              </div>

              {/* Status and Action Buttons */}
              <div className="flex items-center space-x-2 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-2 sm:pt-0 border-[#E8E6E1]">
                <span
                  className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full border ${statusStyle(doc.status)}`}
                >
                  {doc.status}
                </span>

                <button
                  onClick={() => handleInspectChunks(doc)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#E8E6E1] border border-[#E8E6E1] text-xs text-[#4A4F4C] flex items-center space-x-1"
                  title="Inspect vector chunks"
                >
                  <Layers className="w-3.5 h-3.5 text-[#0E7A55]" />
                  <span>Chunks</span>
                </button>

                {role !== 'viewer' && doc.type !== 'youtube' && (
                  <button
                    onClick={() => handleReindex(doc)}
                    disabled={busyDocId === doc.id}
                    className="p-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#E5F3EC]/40 border border-[#E8E6E1] text-[#5C615D] hover:text-[#0A6346] transition-colors disabled:opacity-40"
                    title="Re-index from the stored original file"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${busyDocId === doc.id ? 'animate-spin' : ''}`} />
                  </button>
                )}

                {role !== 'viewer' && (
                  <button
                    onClick={() => handleDelete(doc.id, doc.title)}
                    disabled={busyDocId === doc.id}
                    className="p-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#FBE9E6] border border-[#E8E6E1] text-[#5C615D] hover:text-[#C03A2B] transition-colors disabled:opacity-40"
                    title="Delete document"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Chunk Inspector Sheet / Modal */}
      {activeChunkDoc && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-t-3xl sm:rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col p-5 shadow-lg animate-in slide-in-from-bottom sm:zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div>
                <h3 className="font-bold text-sm text-[#1D1F1E] truncate max-w-md">
                  Indexed Chunks: {activeChunkDoc.title}
                </h3>
                <span className="text-[11px] text-[#5C615D]">
                  {loadingChunks ? 'Loading...' : `${chunks.length} semantic chunks generated`}
                </span>
              </div>
              <button
                onClick={() => setActiveChunkDoc(null)}
                aria-label="Close indexed chunks"
                className="p-1.5 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {loadingChunks ? (
                <div className="text-center py-8 text-xs text-[#5C615D]">Loading vector chunks...</div>
              ) : chunkError ? (
                <div className="p-3.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#8E2A21]">
                  <p className="font-semibold">Could not load chunks.</p>
                  <p className="mt-1 text-[#8E2A21]/80">{chunkError}</p>
                </div>
              ) : chunks.length === 0 ? (
                <div className="text-center py-8 text-xs text-[#5C615D]">
                  This document has no indexed chunks yet (status: {activeChunkDoc.status}).
                </div>
              ) : (
                chunks.map((chk, i) => (
                  <div key={chk.id || i} className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] text-[#5C615D] font-mono">
                      <span>Chunk #{chk.chunk_index + 1}</span>
                      {chk.page && <span className="text-[#0E7A55]">Page {chk.page}</span>}
                      {chk.timestamp_start !== undefined && chk.timestamp_start !== null && (
                        <span className="text-[#C03A2B]">{chk.timestamp_start}s - {chk.timestamp_end}s</span>
                      )}
                    </div>
                    <p className="text-[#4A4F4C] text-xs leading-relaxed">{chk.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
