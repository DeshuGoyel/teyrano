import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import {
  Sparkles,
  Send,
  Bot,
  ShieldCheck,
  TrendingUp,
  MapPin,
  AlertCircle,
  ShieldQuestion,
  CheckCircle2,
  XCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { errorMessage } from '../../lib/errors';

interface PropertyBrief {
  id: string;
  title: string;
  city?: string | null;
  state_province?: string | null;
  bedrooms?: number | null;
  carpet_area_sqft?: number | null;
  is_verified?: boolean;
  verification_level?: string;
  trust_score?: number;
}

interface SuggestedListing {
  id: string;
  asking_price?: number | null;
  currency?: string | null;
  property?: PropertyBrief | null;
}

interface AgentAction {
  id: string;
  action_type: string;
  payload?: Record<string, unknown>;
  status: string;
  result?: Record<string, unknown> | null;
  error?: string | null;
  created_at: string;
}

interface Valuation {
  estimated_value: number;
  currency: string;
  confidence: string;
  confidence_basis?: string | null;
  price_range_low: number;
  price_range_high: number;
  price_per_sqft: number;
  comparables_count: number;
  methodology: string;
  market_trend: string;
  data_source?: string | null;
  all_in_cost?: { total_cost: number } | null;
}

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  listings?: SuggestedListing[];
  followUps?: string[];
  // Provenance, read from the stored row (or the reply that just arrived). false
  // means a template wrote it, true means a model did, null/undefined means nobody
  // recorded it - and that must never be displayed as an AI answer.
  aiGenerated?: boolean | null;
  modelUsed?: string | null;
  listingsFilteredByQuery?: boolean;
}

/** One row of `ai_conversation_messages` as the API returns it. */
interface StoredMessage {
  id: string;
  role: string;
  content: string;
  created_at: string;
  ai_generated?: boolean | null;
  model_used?: string | null;
}

/**
 * Only the fields `provenance` reads, so the label mapper can be unit-tested without
 * building a whole transcript row. A `ChatMessage` is structurally compatible.
 */
export interface ProvenanceInput {
  sender: 'ai' | 'user';
  aiGenerated?: boolean | null;
  modelUsed?: string | null;
}

/**
 * What produced this line of the transcript. `/ai/chat` is a rule-based template by
 * default and calls a model only when one is configured, so the honest label depends
 * on the stored flag, not on how the text reads. A stored row from before provenance
 * tracking is reported as unknown rather than guessed either way (never as an AI
 * answer).
 */
export const provenance = (msg: ProvenanceInput): { label: string; className: string } | null => {
  if (msg.sender !== 'ai') return null;
  if (msg.aiGenerated === true) {
    return {
      label: `Model answer${msg.modelUsed ? ` · ${msg.modelUsed}` : ' · provider not recorded'}`,
      className: 'text-[#0F5C48] border-[#BCDCCF] bg-[#E3F0EB]',
    };
  }
  if (msg.aiGenerated === false) {
    return {
      label: 'Rule-based reply · no model called',
      className: 'text-[#3D4148] border-[#E6E3DC] bg-[#F1EFEA]',
    };
  }
  return {
    label: 'Provenance unknown · stored before tracking',
    className: 'text-[#8A5200] border-[#E8D4AE] bg-[#FBF3E2]',
  };
};

const money = (value?: number | null, currency = 'INR') => {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currency} ${Math.round(value).toLocaleString('en-IN')}`;
  }
};

const confidenceStyle = (confidence: string) => {
  if (confidence === 'high') return 'text-[#0F5C48]';
  if (confidence === 'medium') return 'text-[#8A5200]';
  return 'text-[#B4362B]';
};

const ProvenanceTag: React.FC<{ msg: ChatMessage }> = ({ msg }) => {
  const p = provenance(msg);
  if (!p) return null;
  return (
    <span
      className={`inline-block mt-2 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${p.className}`}
      title="Provenance is stored with the message, not guessed from how it reads"
    >
      {p.label}
    </span>
  );
};

export const AIAgentChatView: React.FC = () => {
  const { showToast } = useApp();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [historyNotice, setHistoryNotice] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [actions, setActions] = useState<AgentAction[]>([]);
  const [actionsError, setActionsError] = useState<string | null>(null);
  const [decidingId, setDecidingId] = useState<string | null>(null);

  const [valuationCity, setValuationCity] = useState('');
  // The AVM jurisdiction was hardcoded to 'IN', so a Dubai home was valued with a
  // ₹ reference band and Indian stamp duty. It is now an explicit user choice; the
  // default (IN) matches the product's India-first scope but is visible and changeable.
  const [valuationCountry, setValuationCountry] = useState('IN');
  const [valuationArea, setValuationArea] = useState('');
  const [valuationFloor, setValuationFloor] = useState('');
  const [valuationAge, setValuationAge] = useState('');
  const [valuation, setValuation] = useState<Valuation | null>(null);
  const [valuing, setValuing] = useState(false);
  const [valuationError, setValuationError] = useState<string | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSending]);

  const loadPendingActions = async () => {
    try {
      setActionsError(null);
      const list = await api.getAgentActions('pending');
      setActions(list ?? []);
    } catch (err) {
      setActions([]);
      setActionsError(errorMessage(err, 'Could not load proposed actions'));
    }
  };

  useEffect(() => {
    loadPendingActions();
  }, []);

  // The transcript is stored server-side, so the provenance label has to be read
  // back from there - a badge that only lives in the POST response is gone on reload,
  // and then a canned paragraph is indistinguishable from a model answer in history.
  const loadLastConversation = async () => {
    try {
      const conversations = (await api.getAiConversations()) as { id: string }[];
      const last = conversations?.[0];
      if (!last) return;
      const rows = ((await api.getAiConversationMessages(last.id)) as StoredMessage[]) ?? [];
      const turns = rows.filter((r) => r.role === 'user' || r.role === 'assistant');
      if (!turns.length) return;
      setConversationId(last.id);
      const restored: ChatMessage[] = turns.map((r) => ({
        id: r.id,
        sender: (r.role === 'user' ? 'user' : 'ai') as 'user' | 'ai',
        text: r.content,
        timestamp: new Date(r.created_at).toLocaleTimeString(),
        aiGenerated: r.ai_generated ?? null,
        modelUsed: r.model_used ?? null,
      }));
      // Never overwrite a transcript the caller already started typing into.
      setMessages((prev) => (prev.length ? prev : restored));
      setHistoryNotice(
        `Restored ${restored.length} message(s) from the last conversation on this account; this thread continues here.`,
      );
    } catch {
      // No history is not an error worth a banner: the transcript starts empty.
      setHistoryNotice(null);
    }
  };

  useEffect(() => {
    loadLastConversation();
  }, []);

  const handleSend = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);
    setSendError(null);

    try {
      const res = await api.aiChat(query, conversationId);
      setConversationId(res?.conversation_id);
      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: res?.response || 'The assistant returned an empty response.',
        timestamp: new Date().toLocaleTimeString(),
        listings: (res?.listings_suggested ?? []) as SuggestedListing[],
        followUps: res?.follow_up_questions ?? [],
        // Taken from the reply the server sent, so the same value is what the
        // stored row carries when this thread is read back later.
        aiGenerated: res?.ai_generated ?? null,
        modelUsed: res?.model_used ?? null,
        listingsFilteredByQuery: res?.listings_filtered_by_query ?? false,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setSendError(errorMessage(err, 'The assistant request failed'));
      setInput(query);
    } finally {
      setIsSending(false);
    }
  };

  const handleProposeInquiry = async (listing: SuggestedListing) => {
    try {
      await api.proposeAgentAction(
        'send_inquiry',
        { listing_id: listing.id },
        conversationId,
      );
      showToast('Inquiry proposed — approve it below before anything is sent', 'info');
      await loadPendingActions();
    } catch (err) {
      showToast(errorMessage(err, 'Could not propose the inquiry'), 'error');
    }
  };

  const handleDecide = async (action: AgentAction, approve: boolean) => {
    try {
      setDecidingId(action.id);
      const decided = approve
        ? await api.approveAgentAction(action.id)
        : await api.rejectAgentAction(action.id);
      const leadId = decided?.result?.lead_id;
      showToast(
        approve
          ? leadId
            ? `Approved — inquiry created (lead ${String(leadId).slice(0, 8)})`
            : 'Approved and executed'
          : 'Rejected — nothing was sent',
        approve ? 'success' : 'info',
      );
      await loadPendingActions();
    } catch (err) {
      showToast(errorMessage(err, 'Could not record your decision'), 'error');
    } finally {
      setDecidingId(null);
    }
  };

  const handleValuation = async (e: React.FormEvent) => {
    e.preventDefault();
    const area = Number(valuationArea);
    if (!valuationArea || Number.isNaN(area) || area <= 0) {
      setValuationError('Enter a carpet area greater than zero.');
      return;
    }
    try {
      setValuing(true);
      setValuationError(null);
      const result = await api.getValuation({
        city: valuationCity || undefined,
        country_code: valuationCountry,
        area_sqft: area,
        floor: valuationFloor ? Number(valuationFloor) : undefined,
        building_age: valuationAge ? Number(valuationAge) : undefined,
      });
      setValuation(result);
    } catch (err) {
      setValuation(null);
      setValuationError(errorMessage(err, 'Valuation failed'));
    } finally {
      setValuing(false);
    }
  };

  return (
    <div className="h-[calc(100vh-140px)] flex flex-col md:flex-row gap-6">
      {/* Main Chat Stream */}
      <div className="flex-1 flex flex-col bg-[#FFFFFF] border border-[#E6E3DC] rounded-3xl overflow-hidden shadow-lg">
        {/* Chat Header */}
        <div className="p-4 border-b border-[#E6E3DC] bg-[#FFFFFF] flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0F5C48] flex items-center justify-center shadow-lg shadow-[#0F5C48]/10">
              <Bot className="w-5 h-5 text-[#15171A]" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-[#15171A]">Property assistant</h2>
              <p className="text-[11px] text-[#5F646D]">
                Each reply is labelled - rule-based template or model
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setMessages([]);
              setConversationId(undefined);
              setSendError(null);
              setHistoryNotice(null);
            }}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl bg-[#F1EFEA] hover:bg-[#E6E3DC] border border-[#E6E3DC] text-[11px] text-[#3D4148]"
            title="Start a fresh conversation"
          >
            <RotateCcw className="w-3 h-3" />
            <span>New</span>
          </button>
        </div>

        {/* Message History */}
        <div className="flex-1 p-4 md:p-6 overflow-y-auto space-y-5">
          {historyNotice && messages.length > 0 && (
            <div className="flex items-center space-x-2 text-[11px] text-[#5F646D] bg-[#F1EFEA] border border-[#E6E3DC] rounded-xl px-3 py-2">
              <Bot className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{historyNotice}</span>
            </div>
          )}
          {messages.length === 0 && !isSending ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#E3F0EB] border border-[#BCDCCF] flex items-center justify-center text-[#0F5C48]">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-sm text-[#15171A]">Ask about properties, value, or costs</h3>
              <p className="text-xs text-[#5F646D] max-w-sm">
                Each reply is stamped with what produced it - a rule-based template or, when a live
                provider is configured, a model. Any listing shown is a recorded ACTIVE listing - never
                an invented one. The buttons below are fixed examples; they do not filter by city or BHK.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-lg w-full pt-2">
                {[
                  'Show me 3BHK apartments in Gurugram',
                  'What does an all-in purchase cost include?',
                  'How is a property valuation calculated?',
                  'Which documents should I verify before paying?',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => handleSend(prompt)}
                    className="p-2.5 rounded-xl bg-[#F1EFEA] hover:bg-[#E6E3DC] border border-[#E6E3DC] text-[11px] text-[#3D4148] text-left transition-colors"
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
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-2xl p-4 text-xs md:text-sm leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-[#0F5C48] text-white rounded-br-none shadow-md shadow-[#0F5C48]/10'
                      : 'bg-[#F1EFEA] border border-[#E6E3DC] text-[#2A2E34] rounded-bl-none shadow-lg'
                  }`}
                >
                  <div className="whitespace-pre-line">{msg.text}</div>

                  <ProvenanceTag msg={msg} />

                  {msg.sender === 'ai' &&
                    (msg.listings?.length ?? 0) > 0 &&
                    msg.listingsFilteredByQuery === false && (
                      <p className="text-[10px] text-[#5F646D] mt-3">
                        Not filtered by your words - the matcher does not read city or BHK yet. These
                        are the healthiest recorded ACTIVE listings on the platform.
                      </p>
                    )}

                  {msg.listings && msg.listings.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-3 border-t border-[#E6E3DC]">
                      {msg.listings.map((listing) => (
                        <div
                          key={listing.id}
                          className="bg-[#FFFFFF] p-3 rounded-xl border border-[#E6E3DC] flex flex-col justify-between space-y-2"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-[#15171A] text-sm">
                                {money(listing.asking_price, listing.currency || 'INR')}
                              </span>
                              <span
                                className={`text-[10px] font-bold flex items-center space-x-0.5 ${
                                  listing.property?.is_verified ? 'text-[#0F5C48]' : 'text-[#5F646D]'
                                }`}
                                title={listing.property?.is_verified ? 'Verified record' : 'Self-declared record'}
                              >
                                <ShieldCheck className="w-3 h-3" />
                                <span>{listing.property?.is_verified ? 'Verified' : 'Unverified'}</span>
                              </span>
                            </div>
                            <h4 className="font-bold text-xs text-[#2A2E34] mt-1 line-clamp-1">
                              {listing.property?.title || 'Property details unavailable'}
                            </h4>
                            {listing.property && (
                              <p className="text-[11px] text-[#5F646D] mt-0.5 flex items-center space-x-1">
                                <MapPin className="w-3 h-3 shrink-0" />
                                <span>
                                  {[listing.property.city, listing.property.state_province]
                                    .filter(Boolean)
                                    .join(', ') || 'Location not recorded'}
                                </span>
                              </p>
                            )}
                            <div className="text-[10px] text-[#5F646D] mt-2 font-mono">
                              {listing.property?.bedrooms ?? '—'} BHK •{' '}
                              {listing.property?.carpet_area_sqft
                                ? `${Math.round(listing.property.carpet_area_sqft)} sqft`
                                : 'area not recorded'}
                            </div>
                            <div className="text-[10px] text-[#5F646D] mt-1">
                              Level: {listing.property?.verification_level || 'unknown'} • Trust{' '}
                              {/* `?? 0` here rendered the stored column default as a measured
                                  zero; an unverified home has no trust reading (absence = dash). */}
                              {listing.property?.is_verified ? listing.property.trust_score : '—'}
                            </div>
                          </div>

                          <button
                            onClick={() => handleProposeInquiry(listing)}
                            className="w-full py-1.5 rounded-lg bg-[#0F5C48] hover:bg-[#0B4738] text-white text-[11px] font-semibold"
                            title="Creates a pending proposal — nothing is sent until you approve it"
                          >
                            Propose inquiry
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {msg.followUps && msg.followUps.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2 max-w-xl">
                    {msg.followUps.map((chip, i) => (
                      <button
                        key={`${msg.id}-f-${i}`}
                        onClick={() => handleSend(chip)}
                        className="px-2.5 py-1 rounded-full bg-[#F1EFEA] hover:bg-[#E6E3DC] border border-[#E6E3DC] text-[11px] text-[#3D4148] text-left transition-colors flex items-center space-x-1"
                      >
                        <Sparkles className="w-3 h-3 text-[#0F5C48] shrink-0" />
                        <span>{chip}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}

          {isSending && (
            <div className="flex items-center space-x-2 text-[#5F646D] text-xs p-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Composing a reply...</span>
            </div>
          )}

          {sendError && (
            <div className="flex items-start space-x-2 text-xs text-[#8E2A21] bg-[#FBEAE7] border border-[#E7BDB7] rounded-xl p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{sendError}</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3 border-t border-[#E6E3DC] bg-[#FFFFFF]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center space-x-2 bg-[#F1EFEA] px-4 py-2 rounded-2xl border border-[#E6E3DC] focus-within:border-[#0F5C48] transition-colors"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Gurgaon 3BHK under 2 cr, all-in cost calculate karo"
              disabled={isSending}
              className="bg-transparent border-none text-xs md:text-sm text-[#15171A] placeholder-zinc-500 flex-1 disabled:opacity-60"
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={!input.trim() || isSending}
              className="p-2 rounded-xl bg-[#0F5C48] hover:bg-[#0B4738] text-white disabled:opacity-40 disabled:hover:bg-[#0B4738] transition-all shadow-md shadow-[#0F5C48]/10"
            >
              {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </div>

      {/* Right column: approvals + real AVM */}
      <div className="w-full md:w-80 flex flex-col gap-4 overflow-y-auto">
        {/* Approval gate */}
        <div className="bg-[#FFFFFF] border border-[#E6E3DC] rounded-3xl p-5 space-y-3 shadow-xl">
          <div className="flex items-center space-x-2">
            <ShieldQuestion className="w-5 h-5 text-[#9A5B00]" />
            <h3 className="font-bold text-[#15171A] text-sm">Awaiting Your Approval</h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FCF2E2] text-[#8A5200] border border-[#EBD3A8]">
              {actions.length}
            </span>
          </div>
          <p className="text-[11px] text-[#5F646D]">
            Proposed actions do nothing until you approve them. Approval is at-most-once, so a double click cannot send
            twice.
          </p>

          {actionsError && (
            <div className="p-2.5 rounded-lg bg-[#FBEAE7] border border-[#E7BDB7] text-[11px] text-[#8E2A21]">
              {actionsError}
            </div>
          )}

          {!actionsError && actions.length === 0 ? (
            <p className="text-[11px] text-[#5F646D]">
              Nothing pending. Propose an inquiry from a listing card to queue one here.
            </p>
          ) : (
            <div className="space-y-2">
              {actions.map((action) => (
                <div
                  key={action.id}
                  className="p-3 rounded-xl bg-[#F1EFEA] border border-[#E6E3DC] space-y-2 text-[11px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-[#2A2E34]">{action.action_type}</span>
                    <span className="text-[10px] uppercase font-bold text-[#8A5200]">{action.status}</span>
                  </div>
                  <p className="text-[#5F646D]">
                    listing {String(action.payload?.listing_id ?? '').slice(0, 8)}
                  </p>
                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => handleDecide(action, true)}
                      disabled={decidingId === action.id}
                      className="flex-1 py-1.5 rounded-lg bg-[#0F5C48] hover:bg-[#0B4738] text-white font-semibold flex items-center justify-center space-x-1 disabled:opacity-40"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Approve</span>
                    </button>
                    <button
                      onClick={() => handleDecide(action, false)}
                      disabled={decidingId === action.id}
                      className="flex-1 py-1.5 rounded-lg bg-[#F1EFEA] hover:bg-[#F1EFEA] text-[#2A2E34] font-semibold flex items-center justify-center space-x-1 disabled:opacity-40"
                    >
                      <XCircle className="w-3 h-3" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AVM */}
        <form
          onSubmit={handleValuation}
          className="bg-[#FFFFFF] border border-[#E6E3DC] rounded-3xl p-5 space-y-3 shadow-xl"
        >
          <div className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-[#0F5C48]" />
            <h3 className="font-bold text-[#15171A] text-sm">Instant AVM Valuation</h3>
          </div>
          <p className="text-[11px] text-[#5F646D]">
            Computed from the median price/sqft of comparable active listings, adjusted for age and floor.
          </p>

          <div className="space-y-2.5 text-xs">
            <div>
              <label className="text-[#5F646D] block mb-1">City:</label>
              <input
                type="text"
                value={valuationCity}
                onChange={(e) => setValuationCity(e.target.value)}
                placeholder="e.g. Gurugram"
                className="w-full bg-[#F1EFEA] border border-[#E6E3DC] rounded-xl px-3 py-2 text-[#2A2E34] placeholder:text-[#5F646D]"
              />
            </div>

            <div>
              <label className="text-[#5F646D] block mb-1">Country / jurisdiction:</label>
              <select
                value={valuationCountry}
                onChange={(e) => setValuationCountry(e.target.value)}
                className="w-full bg-[#F1EFEA] border border-[#E6E3DC] rounded-xl px-3 py-2 text-[#2A2E34]"
              >
                <option value="IN">India (INR)</option>
                <option value="AE">UAE (AED)</option>
                <option value="UK">UK (GBP)</option>
                <option value="SG">Singapore (SGD)</option>
                <option value="US">US (USD)</option>
              </select>
              <p className="text-[10px] text-[#5F646D] mt-1">
                Sets the currency, the reference band and the statutory cost pack. Pick the
                home&apos;s real country - comparables are only counted within it.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[#5F646D] block mb-1">Carpet area (sqft):</label>
                <input
                  type="number"
                  min={1}
                  value={valuationArea}
                  onChange={(e) => setValuationArea(e.target.value)}
                  placeholder="1650"
                  className="w-full bg-[#F1EFEA] border border-[#E6E3DC] rounded-xl px-3 py-2 text-[#2A2E34] placeholder:text-[#5F646D]"
                />
              </div>
              <div>
                <label className="text-[#5F646D] block mb-1">Floor:</label>
                <input
                  type="number"
                  value={valuationFloor}
                  onChange={(e) => setValuationFloor(e.target.value)}
                  placeholder="8"
                  className="w-full bg-[#F1EFEA] border border-[#E6E3DC] rounded-xl px-3 py-2 text-[#2A2E34] placeholder:text-[#5F646D]"
                />
              </div>
            </div>

            <div>
              <label className="text-[#5F646D] block mb-1">Building age (years):</label>
              <input
                type="number"
                min={0}
                value={valuationAge}
                onChange={(e) => setValuationAge(e.target.value)}
                placeholder="3"
                className="w-full bg-[#F1EFEA] border border-[#E6E3DC] rounded-xl px-3 py-2 text-[#2A2E34] placeholder:text-[#5F646D]"
              />
            </div>

            {valuationError && (
              <div className="p-2.5 rounded-lg bg-[#FBEAE7] border border-[#E7BDB7] text-[11px] text-[#8E2A21]">
                {valuationError}
              </div>
            )}

            {valuation ? (
              <div className="p-3.5 bg-[#E3F0EB]/30 border border-[#BCDCCF] rounded-2xl space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-[#0B4738]">Estimated value:</span>
                <div className="text-lg font-extrabold text-[#15171A]">
                  {money(valuation.estimated_value, valuation.currency)}
                </div>
                <div className="text-[11px] text-[#3D4148]">
                  Range {money(valuation.price_range_low, valuation.currency)} –{' '}
                  {money(valuation.price_range_high, valuation.currency)}
                </div>
                <div className={`text-[11px] font-medium ${confidenceStyle(valuation.confidence)}`}>
                  Confidence: {valuation.confidence}
                  {valuation.confidence_basis ? ` (${valuation.confidence_basis})` : ''}
                </div>
                <div className="text-[10px] text-[#5F646D]">
                  {money(valuation.price_per_sqft, valuation.currency)}/sqft • {valuation.comparables_count}{' '}
                  comparables • trend {valuation.market_trend}
                </div>
                <p className="text-[10px] text-[#5F646D] pt-1">{valuation.methodology}</p>
                {valuation.all_in_cost && (
                  <div className="text-[10px] text-[#3D4148] border-t border-[#BCDCCF] pt-1.5">
                    All-in cost (statutory + fees):{' '}
                    <span className="font-semibold">{money(valuation.all_in_cost.total_cost, valuation.currency)}</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-[#5F646D]">
                Enter a carpet area to run the valuation. Results always show the comparables count behind the estimate.
              </p>
            )}

            <button
              type="submit"
              disabled={valuing}
              className="w-full py-2.5 rounded-xl bg-[#0F5C48] hover:bg-[#0B4738] text-white font-semibold text-xs shadow-md shadow-[#0F5C48]/10 disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              {valuing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{valuing ? 'Valuing...' : 'Run Valuation'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
