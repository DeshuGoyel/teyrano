import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { ChatSession, Message, Citation } from '../../types/api';
import {
  Send,
  ThumbsUp,
  ThumbsDown,
  CheckSquare,
  Sparkles,
  Layers,
  X,
  Plus,
  BookOpen,
  MessageSquare,
  AlertCircle,
} from 'lucide-react';
import { errorMessage } from '../../lib/errors';

/**
 * Only the fields the provenance gate reads, so it can be unit-tested without a
 * live chat session. A `Message` is structurally compatible.
 */
export interface AssistantProvenanceInput {
  role: Message['role'];
  aiGenerated?: boolean | null;
  modelProvider?: string | null;
}

export type AssistantProvenanceNote =
  | { kind: 'fallback'; label: string }
  | { kind: 'unrecorded'; label: string }
  | null;

/**
 * The member-chat honesty gate (ai-honesty invariant 3). When no model produced
 * an answer, or its provenance was never recorded, the bubble must say so on its
 * face - the wording and layout otherwise read exactly like a grounded answer. A
 * genuine model answer (`true`) returns null: there is nothing to warn about.
 * A `null`/`undefined` flag is reported as unknown, never as a verified answer.
 */
export const assistantProvenance = (msg: AssistantProvenanceInput): AssistantProvenanceNote => {
  if (msg.role !== 'assistant') return null;
  if (msg.aiGenerated === false) {
    return {
      kind: 'fallback',
      label: `Not AI-generated${msg.modelProvider ? ` · ${msg.modelProvider} unavailable` : ''}`,
    };
  }
  if (msg.aiGenerated == null) {
    return { kind: 'unrecorded', label: 'Provenance not recorded' };
  }
  return null;
};

const AssistantProvenanceTag: React.FC<AssistantProvenanceInput> = ({
  role,
  aiGenerated,
  modelProvider,
}) => {
  const note = assistantProvenance({ role, aiGenerated, modelProvider });
  if (!note) return null;
  if (note.kind === 'fallback') {
    return (
      <div className="flex items-center space-x-1.5 pb-2 mb-1 border-b border-[#E8E6E1]">
        <AlertCircle className="w-3.5 h-3.5 text-[#9A5B00] shrink-0" />
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8A5200]">
          {note.label}
        </span>
      </div>
    );
  }
  return (
    <div className="pb-2 mb-1 border-b border-[#E8E6E1]">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5C615D]">
        {note.label}
      </span>
    </div>
  );
};

export const ChatView: React.FC = () => {
  const { currentWorkspace, showToast } = useApp();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [creatingSession, setCreatingSession] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [activeCitation, setActiveCitation] = useState<Citation | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const loadSessions = async () => {
      if (!currentWorkspace) {
        setSessions([]);
        setActiveSession(null);
        setSessionsLoading(false);
        return;
      }
      try {
        setSessionsLoading(true);
        setSessionsError(null);
        const sessList = await api.getChatSessions(currentWorkspace.id);
        setSessions(sessList ?? []);
        setActiveSession(sessList?.[0] ?? null);
      } catch (err) {
        setSessions([]);
        setActiveSession(null);
        setSessionsError(errorMessage(err, 'Could not load chat sessions'));
      } finally {
        setSessionsLoading(false);
      }
    };
    loadSessions();
  }, [currentWorkspace]);

  const activeSessionId = activeSession?.id;
  useEffect(() => {
    const loadMessages = async () => {
      if (!activeSessionId) {
        setMessages([]);
        setMessagesError(null);
        return;
      }
      try {
        setMessagesLoading(true);
        setMessagesError(null);
        const msgs = await api.getMessages(activeSessionId);
        setMessages(msgs ?? []);
      } catch (err) {
        setMessages([]);
        setMessagesError(errorMessage(err, 'Could not load messages for this session'));
      } finally {
        setMessagesLoading(false);
      }
    };
    loadMessages();
  }, [activeSessionId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleCreateNewSession = async () => {
    if (!currentWorkspace) return;
    try {
      setCreatingSession(true);
      const newSess = await api.createChatSession(currentWorkspace.id, 'New Discovery Chat');
      setSessions((prev) => [newSess, ...prev]);
      setActiveSession(newSess);
      setMessages([]);
      showToast('Started new chat session', 'info');
    } catch (err) {
      showToast(errorMessage(err, 'Failed to create chat session'), 'error');
    } finally {
      setCreatingSession(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isSending || !activeSession) return;

    const queryText = input.trim();
    setInput('');
    setIsSending(true);

    // Optimistic user message; reconciled with server-assigned ids below.
    const tempUserMsg: Message = {
      id: `temp_u_${Date.now()}`,
      session_id: activeSession.id,
      role: 'user',
      content: queryText,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const asstResponse = await api.sendMessage(activeSession.id, queryText);
      // The endpoint persists the user turn and returns only the assistant
      // message, so re-read the session to show both with real ids.
      try {
        const msgs = await api.getMessages(activeSession.id);
        setMessages(msgs ?? [tempUserMsg, asstResponse]);
      } catch {
        setMessages((prev) => [...prev.filter((m) => m.id !== tempUserMsg.id), tempUserMsg, asstResponse]);
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
      setInput(queryText);
      showToast(errorMessage(err, 'Chat query failed'), 'error');
    } finally {
      setIsSending(false);
    }
  };

  const handleFeedback = async (msgId: string, type: 'thumbs_up' | 'thumbs_down') => {
    try {
      await api.sendFeedback(msgId, type);
      setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, feedback: type } : m)));
      showToast('Feedback recorded', 'success');
    } catch (err) {
      showToast(errorMessage(err, 'Could not record feedback'), 'error');
    }
  };

  const handleConvertToTask = async (msgId: string) => {
    try {
      const task = await api.generateTaskFromMessage(msgId);
      showToast(`Created task: "${task.title.slice(0, 30)}"`, 'success');
    } catch (err) {
      showToast(errorMessage(err, 'Could not create a task from this message'), 'error');
    }
  };

  const canChat = !!currentWorkspace && !!activeSession;

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] md:h-[calc(100vh-100px)] animate-in fade-in duration-300">
      {/* Every view announces itself, including this one — the heading is what tells a
          screen-reader user which surface they have landed on. */}
      <div className="shrink-0 pb-3">
        <h2 className="text-xl font-bold text-[#1D1F1E] tracking-tight flex items-center space-x-2">
          <MessageSquare className="w-5 h-5 text-[#0E7A55]" />
          <span>Knowledge Chat</span>
        </h2>
        <p className="text-xs text-[#5C615D] mt-1">
          Questions answered only from this workspace's indexed documents and transcripts, with citations.
        </p>
      </div>

      {!currentWorkspace && (
        <div className="mb-3 p-3 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-xs text-[#8A5200]">
          No workspace selected. Create or join a workspace to ask questions over your indexed knowledge.
        </div>
      )}

      {sessionsError && (
        <div className="mb-3 p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#8E2A21] flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{sessionsError}</span>
        </div>
      )}

      {/* Session Selector Strip (Horizontal chip scroll on mobile) */}
      <div className="flex items-center space-x-2 pb-3 border-b border-[#E8E6E1] overflow-x-auto shrink-0">
        <button
          onClick={handleCreateNewSession}
          disabled={creatingSession || !currentWorkspace}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shrink-0 shadow-md shadow-[#0E7A55]/10 active:scale-95 disabled:opacity-40 disabled:hover:bg-[#0A6346]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{creatingSession ? 'Starting...' : 'New Chat'}</span>
        </button>

        {sessionsLoading ? (
          <span className="text-[11px] text-[#5C615D] shrink-0">Loading sessions...</span>
        ) : (
          sessions.map((s) => (
            <button
              key={s.id}
              onClick={() => setActiveSession(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium truncate max-w-[180px] shrink-0 border transition-all ${
                activeSession?.id === s.id
                  ? 'bg-[#F7F6F3] border-[#AFD5C6] text-[#1D1F1E] font-semibold'
                  : 'bg-[#FFFFFF] border-[#E8E6E1] text-[#5C615D] hover:text-[#4A4F4C]'
              }`}
            >
              {s.title}
            </button>
          ))
        )}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
        {messagesLoading ? (
          <div className="text-center py-8 text-xs text-[#5C615D]">Loading conversation...</div>
        ) : messagesError ? (
          <div className="p-3.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#8E2A21]">
            <p className="font-semibold">Could not load this conversation.</p>
            <p className="mt-1 text-[#8E2A21]/80">{messagesError}</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-6 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#E5F3EC] border border-[#AFD5C6] flex items-center justify-center text-[#0E7A55] shadow-xl shadow-[#0E7A55]/10">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-[#1D1F1E]">Ask Teyrano Anything</h3>
            <p className="text-xs text-[#5C615D] max-w-sm">
              {activeSession
                ? 'Answers are grounded strictly in your indexed documents and video transcripts, with citations back to the source text.'
                : 'Start a new chat session to ask questions over your indexed documents and transcripts.'}
            </p>
            {activeSession && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-md w-full pt-2">
                {[
                  'Summarize the key points across my documents.',
                  'What obligations or deadlines are mentioned?',
                  'Which documents cover pricing and fees?',
                  'List the open questions that remain unanswered.',
                ].map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => setInput(prompt)}
                    className="p-2.5 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#E8E6E1] text-[11px] text-[#4A4F4C] text-left transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[90%] sm:max-w-[75%] rounded-2xl p-4 text-xs leading-relaxed space-y-2.5 shadow-md ${
                  msg.role === 'user'
                    ? 'bg-[#0E7A55] text-white rounded-br-none'
                    : msg.ai_generated === false
                    ? 'bg-[#FDF2E2] border border-[#EBD3A8] text-[#4A4F4C] rounded-bl-none'
                    : 'bg-[#F7F6F3] border border-[#E8E6E1] text-[#4A4F4C] rounded-bl-none'
                }`}
              >
                <AssistantProvenanceTag
                  role={msg.role}
                  aiGenerated={msg.ai_generated}
                  modelProvider={msg.model_provider}
                />

                {/* Message Content */}
                <div className="whitespace-pre-wrap">{msg.content}</div>

                {/* Citations Pills (Assistant Only) */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="pt-2 border-t border-[#E8E6E1] flex flex-wrap gap-1.5">
                    <span className="text-[10px] text-[#5C615D] font-semibold flex items-center mr-1">
                      <Layers className="w-3 h-3 mr-1 text-[#0E7A55]" /> Sources:
                    </span>
                    {msg.citations.map((c, idx) => (
                      <button
                        key={c.id || idx}
                        onClick={() => setActiveCitation(c)}
                        className="px-2 py-0.5 rounded-md bg-[#FFFFFF] hover:bg-[#E8E6E1] border border-[#AFD5C6] text-[10px] font-medium text-[#0A6346] hover:text-[#1D1F1E] flex items-center space-x-1 transition-colors"
                      >
                        <BookOpen className="w-2.5 h-2.5 text-[#0E7A55]" />
                        <span>
                          [{idx + 1}] {c.document_title ? c.document_title.slice(0, 18) : 'Document'}
                          {c.page ? ` (p.${c.page})` : c.timestamp ? ` (${c.timestamp}s)` : ''}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Toolbar on Assistant Messages */}
              {msg.role === 'assistant' && (
                <div className="flex items-center space-x-2 mt-1.5 px-2 text-[#5C615D] text-[11px]">
                  <button
                    onClick={() => handleFeedback(msg.id, 'thumbs_up')}
                    className={`p-1 rounded hover:text-[#1D1F1E] ${msg.feedback === 'thumbs_up' ? 'text-[#0E7A55]' : ''}`}
                    title="Helpful response"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleFeedback(msg.id, 'thumbs_down')}
                    className={`p-1 rounded hover:text-[#1D1F1E] ${msg.feedback === 'thumbs_down' ? 'text-[#C03A2B]' : ''}`}
                    title="Report inaccuracy"
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[#5C615D]">•</span>
                  <button
                    onClick={() => handleConvertToTask(msg.id)}
                    className="flex items-center space-x-1 px-2 py-0.5 rounded-md bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#E8E6E1] text-[10px] text-[#4A4F4C] hover:text-[#0A6346] transition-colors"
                  >
                    <CheckSquare className="w-3 h-3 text-[#0F766E]" />
                    <span>Create Task</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
        {isSending && (
          <div className="flex items-center space-x-2 text-xs text-[#0E7A55] animate-pulse px-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Retrieving indexed context & formulating response with citations...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Sticky Chat Composer (Safe-area padding, 44px min touch target) */}
      <form onSubmit={handleSendMessage} className="pt-2 shrink-0">
        <div className="flex items-center space-x-2 bg-[#F7F6F3] border border-[#E8E6E1] focus-within:border-[#0E7A55] rounded-2xl p-1.5 shadow-xl">
          <input
            type="text"
            placeholder={canChat ? 'Ask a question about your knowledge base...' : 'Start a new chat to ask a question'}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isSending || !canChat}
            className="flex-1 px-3.5 py-2 bg-transparent text-xs sm:text-sm text-[#1D1F1E] placeholder:text-[#5C615D] disabled:opacity-60"
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={isSending || !input.trim() || !canChat}
            className="w-10 h-10 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white flex items-center justify-center shrink-0 disabled:opacity-40 disabled:hover:bg-[#0A6346] transition-all active:scale-95 touch-target shadow-md shadow-[#0E7A55]/10"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Interactive Citation Drawer / Modal */}
      {activeCitation && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-t-3xl sm:rounded-2xl w-full max-w-xl p-5 shadow-lg animate-in slide-in-from-bottom sm:zoom-in-95 space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <BookOpen className="w-4 h-4 text-[#0E7A55]" />
                <h3 className="font-bold text-sm text-[#1D1F1E] truncate max-w-sm">
                  Citation Source: {activeCitation.document_title || 'Workspace Document'}
                </h3>
              </div>
              <button
                onClick={() => setActiveCitation(null)}
                aria-label="Close citation source"
                className="p-1.5 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center space-x-3 text-xs text-[#5C615D]">
              {activeCitation.page && (
                <span className="px-2 py-0.5 rounded bg-[#E5F3EC] text-[#0A6346] font-mono text-[11px] font-semibold border border-[#AFD5C6]">
                  Page {activeCitation.page}
                </span>
              )}
              {activeCitation.timestamp !== undefined && activeCitation.timestamp !== null && (
                <span className="px-2 py-0.5 rounded bg-[#FBE9E6] text-[#C03A2B] font-mono text-[11px] font-semibold border border-[#E7BDB7]">
                  Video Interval: {activeCitation.timestamp}s
                </span>
              )}
              <span>Retrieved chunk</span>
            </div>

            <div className="p-4 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#4A4F4C] leading-relaxed italic border-l-4 border-l-indigo-500">
              "{activeCitation.quote}"
            </div>

            <div className="text-[11px] text-[#5C615D] flex items-center space-x-1.5 pt-1">
              <Layers className="w-3.5 h-3.5 text-[#0E7A55]" />
              <span>Quoted verbatim from the chunk retrieved for this answer.</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
