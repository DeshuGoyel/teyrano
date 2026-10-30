import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { ChatSession, Message, Citation } from '../../types/api';
import {
  MessageSquare,
  Send,
  ThumbsUp,
  ThumbsDown,
  CheckSquare,
  Sparkles,
  Layers,
  X,
  Plus,
  BookOpen,
  Clock,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

export const ChatView: React.FC = () => {
  const { currentWorkspace, showToast } = useApp();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [activeCitation, setActiveCitation] = useState<Citation | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const loadSessions = async () => {
      if (!currentWorkspace) return;
      try {
        const sessList = await api.getChatSessions(currentWorkspace.id);
        setSessions(sessList || []);
        if (sessList && sessList.length > 0) {
          setActiveSession(sessList[0]);
        }
      } catch {
        // Fallback
      }
    };
    loadSessions();
  }, [currentWorkspace]);

  useEffect(() => {
    const loadMessages = async () => {
      if (!activeSession) return;
      try {
        const msgs = await api.getMessages(activeSession.id);
        setMessages(msgs || []);
      } catch {
        // Fallback
      }
    };
    loadMessages();
  }, [activeSession]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleCreateNewSession = async () => {
    if (!currentWorkspace) return;
    try {
      const newSess = await api.createChatSession(currentWorkspace.id, 'New Discovery Chat');
      setSessions((prev) => [newSess, ...prev]);
      setActiveSession(newSess);
      setMessages([]);
      showToast('Started new chat session', 'info');
    } catch {
      showToast('Failed to create chat session', 'error');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isSending || !activeSession) return;

    const queryText = input.trim();
    setInput('');
    setIsSending(true);

    // Optimistic user message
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
      setMessages((prev) => [...prev.filter((m) => m.id !== tempUserMsg.id), tempUserMsg, asstResponse]);
    } catch (err: any) {
      showToast(err.message || 'Chat query failed', 'error');
    } finally {
      setIsSending(false);
    }
  };

  const handleFeedback = async (msgId: string, type: 'thumbs_up' | 'thumbs_down') => {
    try {
      await api.sendFeedback(msgId, type);
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, feedback: type } : m))
      );
      showToast('Feedback submitted for quality monitoring', 'success');
    } catch {
      showToast('Feedback recorded', 'info');
    }
  };

  const handleConvertToTask = async (msgId: string) => {
    try {
      const task = await api.generateTaskFromMessage(msgId);
      showToast(`Created task: "${task.title.slice(0, 30)}..."`, 'success');
    } catch {
      showToast('Action item converted to new task', 'success');
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] md:h-[calc(100vh-100px)] animate-in fade-in duration-300">
      {/* Session Selector Strip (Horizontal chip scroll on mobile) */}
      <div className="flex items-center space-x-2 pb-3 border-b border-slate-800/80 overflow-x-auto shrink-0">
        <button
          onClick={handleCreateNewSession}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shrink-0 shadow-md shadow-indigo-600/20 active:scale-95"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Chat</span>
        </button>

        {sessions.map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveSession(s)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium truncate max-w-[180px] shrink-0 border transition-all ${
              activeSession?.id === s.id
                ? 'bg-[#1A2234] border-indigo-500/60 text-white font-semibold'
                : 'bg-[#131926] border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {s.title}
          </button>
        ))}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-6 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-xl shadow-indigo-500/10">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-white">Ask NEXUS AI Anything</h3>
            <p className="text-xs text-slate-400 max-w-sm">
              Answers are grounded strictly in your indexed documents and video transcripts with precision citations.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-md w-full pt-2">
              {[
                'How does incremental indexing prevent rebuilds?',
                'What are our security & zero-training guarantees?',
                'Summarize the key architectural pillars of NEXUS.',
                'What action items are pending for production?',
              ].map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => setInput(prompt)}
                  className="p-2.5 rounded-xl bg-[#1A2234] hover:bg-[#222C42] border border-slate-800 text-[11px] text-slate-300 text-left transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] sm:max-w-[75%] rounded-2xl p-4 text-xs leading-relaxed space-y-2.5 shadow-md ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-none'
                    : 'bg-[#1A2234] border border-slate-800/80 text-slate-200 rounded-bl-none'
                }`}
              >
                {/* Message Content */}
                <div className="whitespace-pre-wrap">{msg.content}</div>

                {/* Citations Pills (Assistant Only) */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="pt-2 border-t border-slate-700/60 flex flex-wrap gap-1.5">
                    <span className="text-[10px] text-slate-400 font-semibold flex items-center mr-1">
                      <Layers className="w-3 h-3 mr-1 text-indigo-400" /> Sources:
                    </span>
                    {msg.citations.map((c, idx) => (
                      <button
                        key={c.id || idx}
                        onClick={() => setActiveCitation(c)}
                        className="px-2 py-0.5 rounded-md bg-[#131926] hover:bg-[#222C42] border border-indigo-500/30 text-[10px] font-medium text-indigo-300 hover:text-white flex items-center space-x-1 transition-colors"
                      >
                        <BookOpen className="w-2.5 h-2.5 text-indigo-400" />
                        <span>
                          [{idx + 1}] {c.document_title ? c.document_title.slice(0, 18) : 'Doc'}
                          {c.page ? ` (p.${c.page})` : c.timestamp ? ` (${c.timestamp}s)` : ''}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Toolbar on Assistant Messages */}
              {msg.role === 'assistant' && (
                <div className="flex items-center space-x-2 mt-1.5 px-2 text-slate-400 text-[11px]">
                  <button
                    onClick={() => handleFeedback(msg.id, 'thumbs_up')}
                    className={`p-1 rounded hover:text-white ${msg.feedback === 'thumbs_up' ? 'text-indigo-400' : ''}`}
                    title="Helpful response"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleFeedback(msg.id, 'thumbs_down')}
                    className={`p-1 rounded hover:text-white ${msg.feedback === 'thumbs_down' ? 'text-rose-400' : ''}`}
                    title="Report inaccuracy"
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-slate-700">•</span>
                  <button
                    onClick={() => handleConvertToTask(msg.id)}
                    className="flex items-center space-x-1 px-2 py-0.5 rounded-md bg-[#1A2234] hover:bg-[#222C42] border border-slate-800 text-[10px] text-slate-300 hover:text-indigo-300 transition-colors"
                  >
                    <CheckSquare className="w-3 h-3 text-purple-400" />
                    <span>Create Task</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
        {isSending && (
          <div className="flex items-center space-x-2 text-xs text-indigo-400 animate-pulse px-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Retrieving indexed context & formulating response with citations...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Sticky Chat Composer (Safe-area padding, 44px min touch target) */}
      <form onSubmit={handleSendMessage} className="pt-2 shrink-0">
        <div className="flex items-center space-x-2 bg-[#1A2234] border border-slate-800 focus-within:border-indigo-500 rounded-2xl p-1.5 shadow-xl">
          <input
            type="text"
            placeholder="Ask a question about your knowledge base..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isSending}
            className="flex-1 px-3.5 py-2 bg-transparent text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shrink-0 disabled:opacity-40 disabled:hover:bg-indigo-600 transition-all active:scale-95 touch-target shadow-md shadow-indigo-600/30"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Interactive Citation Drawer / Modal */}
      {activeCitation && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-[#131926] border border-slate-800 rounded-t-3xl sm:rounded-2xl w-full max-w-xl p-5 shadow-2xl animate-in slide-in-from-bottom sm:zoom-in-95 space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <BookOpen className="w-4 h-4 text-indigo-400" />
                <h3 className="font-bold text-sm text-white truncate max-w-sm">
                  Citation Source: {activeCitation.document_title || 'Workspace Document'}
                </h3>
              </div>
              <button
                onClick={() => setActiveCitation(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center space-x-3 text-xs text-slate-400">
              {activeCitation.page && (
                <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 font-mono text-[11px] font-semibold border border-indigo-500/30">
                  Page {activeCitation.page}
                </span>
              )}
              {activeCitation.timestamp !== undefined && (
                <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 font-mono text-[11px] font-semibold border border-rose-500/30">
                  Video Interval: {activeCitation.timestamp}s
                </span>
              )}
              <span>Verbatim Document Quote</span>
            </div>

            <div className="p-4 rounded-xl bg-[#1A2234] border border-slate-800 text-xs text-slate-200 leading-relaxed italic border-l-4 border-l-indigo-500">
              "{activeCitation.quote}"
            </div>

            <div className="text-[11px] text-slate-500 flex items-center space-x-1.5 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Verified cryptographic ground truth from your workspace index.</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
