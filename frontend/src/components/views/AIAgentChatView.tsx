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
}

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
  if (confidence === 'high') return 'text-emerald-400';
  if (confidence === 'medium') return 'text-amber-300';
  return 'text-rose-300';
};

export const AIAgentChatView: React.FC = () => {
  const { showToast } = useApp();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [actions, setActions] = useState<AgentAction[]>([]);
  const [actionsError, setActionsError] = useState<string | null>(null);
  const [decidingId, setDecidingId] = useState<string | null>(null);

  const [valuationCity, setValuationCity] = useState('');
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
    } catch (err: any) {
      setActions([]);
      setActionsError(err?.message || 'Could not load proposed actions');
    }
  };

  useEffect(() => {
    loadPendingActions();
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
        listings: res?.listings_suggested ?? [],
        followUps: res?.follow_up_questions ?? [],
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      setSendError(err?.message || 'The assistant request failed');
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
    } catch (err: any) {
      showToast(err?.message || 'Could not propose the inquiry', 'error');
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
    } catch (err: any) {
      showToast(err?.message || 'Could not record your decision', 'error');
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
        country_code: 'IN',
        area_sqft: area,
        floor: valuationFloor ? Number(valuationFloor) : undefined,
        building_age: valuationAge ? Number(valuationAge) : undefined,
      });
      setValuation(result);
    } catch (err: any) {
      setValuation(null);
      setValuationError(err?.message || 'Valuation failed');
    } finally {
      setValuing(false);
    }
  };

  return (
    <div className="h-[calc(100vh-140px)] flex flex-col md:flex-row gap-6">
      {/* Main Chat Stream */}
      <div className="flex-1 flex flex-col bg-[#101623] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
        {/* Chat Header */}
        <div className="p-4 border-b border-slate-800/80 bg-[#131926] flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-white">AI Real Estate Advisor</h2>
              <p className="text-[11px] text-slate-400">
                Answers from active listings and your stored preferences
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setMessages([]);
              setConversationId(undefined);
              setSendError(null);
            }}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl bg-[#1A2234] hover:bg-[#222C42] border border-slate-800 text-[11px] text-slate-300"
            title="Start a fresh conversation"
          >
            <RotateCcw className="w-3 h-3" />
            <span>New</span>
          </button>
        </div>

        {/* Message History */}
        <div className="flex-1 p-4 md:p-6 overflow-y-auto space-y-5">
          {messages.length === 0 && !isSending ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-sm text-white">Ask about properties, value, or costs</h3>
              <p className="text-xs text-slate-400 max-w-sm">
                Search suggestions come from live active listings. The assistant never invents a listing — if there is
                no match, it says so.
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
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-2xl p-4 text-xs md:text-sm leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-indigo-600 text-white rounded-br-none shadow-md shadow-indigo-600/20'
                      : 'bg-[#1A2234] border border-slate-800 text-slate-200 rounded-bl-none shadow-lg'
                  }`}
                >
                  <div className="whitespace-pre-line">{msg.text}</div>

                  {msg.listings && msg.listings.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-3 border-t border-slate-700/60">
                      {msg.listings.map((listing) => (
                        <div
                          key={listing.id}
                          className="bg-[#101623] p-3 rounded-xl border border-slate-700 flex flex-col justify-between space-y-2"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-white text-sm">
                                {money(listing.asking_price, listing.currency || 'INR')}
                              </span>
                              <span
                                className={`text-[10px] font-bold flex items-center space-x-0.5 ${
                                  listing.property?.is_verified ? 'text-emerald-400' : 'text-slate-400'
                                }`}
                                title={listing.property?.is_verified ? 'Verified record' : 'Self-declared record'}
                              >
                                <ShieldCheck className="w-3 h-3" />
                                <span>{listing.property?.is_verified ? 'Verified' : 'Unverified'}</span>
                              </span>
                            </div>
                            <h4 className="font-bold text-xs text-slate-200 mt-1 line-clamp-1">
                              {listing.property?.title || 'Property details unavailable'}
                            </h4>
                            {listing.property && (
                              <p className="text-[11px] text-slate-400 mt-0.5 flex items-center space-x-1">
                                <MapPin className="w-3 h-3 shrink-0" />
                                <span>
                                  {[listing.property.city, listing.property.state_province]
                                    .filter(Boolean)
                                    .join(', ') || 'Location not recorded'}
                                </span>
                              </p>
                            )}
                            <div className="text-[10px] text-slate-400 mt-2 font-mono">
                              {listing.property?.bedrooms ?? '—'} BHK •{' '}
                              {listing.property?.carpet_area_sqft
                                ? `${Math.round(listing.property.carpet_area_sqft)} sqft`
                                : 'area not recorded'}
                            </div>
                            <div className="text-[10px] text-slate-500 mt-1">
                              Level: {listing.property?.verification_level || 'unknown'} • Trust{' '}
                              {listing.property?.trust_score ?? 0}
                            </div>
                          </div>

                          <button
                            onClick={() => handleProposeInquiry(listing)}
                            className="w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold"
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
                        className="px-2.5 py-1 rounded-full bg-[#1A2234] hover:bg-[#222C42] border border-slate-700/80 text-[11px] text-slate-300 text-left transition-colors flex items-center space-x-1"
                      >
                        <Sparkles className="w-3 h-3 text-indigo-400 shrink-0" />
                        <span>{chip}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}

          {isSending && (
            <div className="flex items-center space-x-2 text-slate-400 text-xs p-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Searching active listings and preparing an answer...</span>
            </div>
          )}

          {sendError && (
            <div className="flex items-start space-x-2 text-xs text-rose-200 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{sendError}</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3 border-t border-slate-800/80 bg-[#131926]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center space-x-2 bg-[#1A2234] px-4 py-2 rounded-2xl border border-slate-700/80 focus-within:border-indigo-500 transition-colors"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Gurgaon 3BHK under 2 cr, all-in cost calculate karo"
              disabled={isSending}
              className="bg-transparent border-none text-xs md:text-sm text-slate-100 placeholder-slate-500 focus:outline-none flex-1 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-40 disabled:hover:bg-indigo-600 transition-all shadow-md shadow-indigo-600/30"
            >
              {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </div>

      {/* Right column: approvals + real AVM */}
      <div className="w-full md:w-80 flex flex-col gap-4 overflow-y-auto">
        {/* Approval gate */}
        <div className="bg-[#101623] border border-slate-800 rounded-3xl p-5 space-y-3 shadow-xl">
          <div className="flex items-center space-x-2">
            <ShieldQuestion className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-white text-sm">Awaiting Your Approval</h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              {actions.length}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Proposed actions do nothing until you approve them. Approval is at-most-once, so a double click cannot send
            twice.
          </p>

          {actionsError && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-200">
              {actionsError}
            </div>
          )}

          {!actionsError && actions.length === 0 ? (
            <p className="text-[11px] text-slate-500">
              Nothing pending. Propose an inquiry from a listing card to queue one here.
            </p>
          ) : (
            <div className="space-y-2">
              {actions.map((action) => (
                <div
                  key={action.id}
                  className="p-3 rounded-xl bg-[#1A2234] border border-slate-800 space-y-2 text-[11px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-slate-200">{action.action_type}</span>
                    <span className="text-[10px] uppercase font-bold text-amber-300">{action.status}</span>
                  </div>
                  <p className="text-slate-400">
                    listing {String(action.payload?.listing_id ?? '').slice(0, 8)}
                  </p>
                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => handleDecide(action, true)}
                      disabled={decidingId === action.id}
                      className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center justify-center space-x-1 disabled:opacity-40"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Approve</span>
                    </button>
                    <button
                      onClick={() => handleDecide(action, false)}
                      disabled={decidingId === action.id}
                      className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center justify-center space-x-1 disabled:opacity-40"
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
          className="bg-[#101623] border border-slate-800 rounded-3xl p-5 space-y-3 shadow-xl"
        >
          <div className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-indigo-400" />
            <h3 className="font-bold text-white text-sm">Instant AVM Valuation</h3>
          </div>
          <p className="text-[11px] text-slate-400">
            Computed from the median price/sqft of comparable active listings, adjusted for age and floor.
          </p>

          <div className="space-y-2.5 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">City:</label>
              <input
                type="text"
                value={valuationCity}
                onChange={(e) => setValuationCity(e.target.value)}
                placeholder="e.g. Gurugram"
                className="w-full bg-[#1A2234] border border-slate-700 rounded-xl px-3 py-2 text-slate-200 placeholder:text-slate-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-slate-400 block mb-1">Carpet area (sqft):</label>
                <input
                  type="number"
                  min={1}
                  value={valuationArea}
                  onChange={(e) => setValuationArea(e.target.value)}
                  placeholder="1650"
                  className="w-full bg-[#1A2234] border border-slate-700 rounded-xl px-3 py-2 text-slate-200 placeholder:text-slate-500"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Floor:</label>
                <input
                  type="number"
                  value={valuationFloor}
                  onChange={(e) => setValuationFloor(e.target.value)}
                  placeholder="8"
                  className="w-full bg-[#1A2234] border border-slate-700 rounded-xl px-3 py-2 text-slate-200 placeholder:text-slate-500"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Building age (years):</label>
              <input
                type="number"
                min={0}
                value={valuationAge}
                onChange={(e) => setValuationAge(e.target.value)}
                placeholder="3"
                className="w-full bg-[#1A2234] border border-slate-700 rounded-xl px-3 py-2 text-slate-200 placeholder:text-slate-500"
              />
            </div>

            {valuationError && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-200">
                {valuationError}
              </div>
            )}

            {valuation ? (
              <div className="p-3.5 bg-indigo-950/30 border border-indigo-500/40 rounded-2xl space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-indigo-300">Estimated value:</span>
                <div className="text-lg font-extrabold text-white">
                  {money(valuation.estimated_value, valuation.currency)}
                </div>
                <div className="text-[11px] text-slate-300">
                  Range {money(valuation.price_range_low, valuation.currency)} –{' '}
                  {money(valuation.price_range_high, valuation.currency)}
                </div>
                <div className={`text-[11px] font-medium ${confidenceStyle(valuation.confidence)}`}>
                  Confidence: {valuation.confidence}
                  {valuation.confidence_basis ? ` (${valuation.confidence_basis})` : ''}
                </div>
                <div className="text-[10px] text-slate-500">
                  {money(valuation.price_per_sqft, valuation.currency)}/sqft • {valuation.comparables_count}{' '}
                  comparables • trend {valuation.market_trend}
                </div>
                <p className="text-[10px] text-slate-400 pt-1">{valuation.methodology}</p>
                {valuation.all_in_cost && (
                  <div className="text-[10px] text-slate-300 border-t border-indigo-500/20 pt-1.5">
                    All-in cost (statutory + fees):{' '}
                    <span className="font-semibold">{money(valuation.all_in_cost.total_cost, valuation.currency)}</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-slate-500">
                Enter a carpet area to run the valuation. Results always show the comparables count behind the estimate.
              </p>
            )}

            <button
              type="submit"
              disabled={valuing}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md shadow-indigo-600/30 disabled:opacity-50 flex items-center justify-center space-x-2"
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
