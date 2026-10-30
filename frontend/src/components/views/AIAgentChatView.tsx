import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  Mic,
  MicOff,
  Bot,
  User,
  ShieldCheck,
  Calculator,
  Compass,
  ArrowRight,
  TrendingUp,
  MapPin,
  Clock,
  CheckCircle2,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  cards?: {
    id: string;
    title: string;
    locality: string;
    price: string;
    trustScore: number;
    beds: number;
    sqft: number;
  }[];
  actions?: { label: string; action: string }[];
  followUps?: string[];
}

export const AIAgentChatView: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'ai',
      text: "Namaste! Main aapka World's First Personal AI Real Estate Advisor hoon. Aap mujhse kisi bhi city (Gurugram, Mumbai, Dubai, London, New York) mein property search, instant AVM valuation, all-in cost calculation, ya legal verification ke baare mein natural language mein pooch sakte hain.",
      timestamp: 'Just now',
      followUps: [
        'Gurugram Sector 50 mein 3BHK ready-to-move dikhao',
        'Dubai Marina mein 1BHK rental yield kitna hai?',
        '₹1.5 Cr property par stamp duty aur hidden charges calculate karo',
        'Title deed aur EC verification kaise hota hai?',
      ],
    },
  ]);

  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSend = (textToSend?: string) => {
    const query = textToSend || input;
    if (!query.trim()) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: 'Now',
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      const queryLower = query.toLowerCase();

      let aiReply: ChatMessage;

      if (queryLower.includes('3bhk') || queryLower.includes('gurgaon') || queryLower.includes('flat') || queryLower.includes('property')) {
        aiReply = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: `Maine aapke liye Gurugram ke highest-trust verified properties filter kiye hain. Sabhi listings par Property Passport™ verified title aur 30-year Encumbrance Certificate (EC) available hai:`,
          timestamp: 'Just now',
          cards: [
            {
              id: 'c1',
              title: 'Park View City Heights 3BHK',
              locality: 'Sector 50, Gurugram',
              price: '₹ 1.85 Cr',
              trustScore: 92,
              beds: 3,
              sqft: 1850,
            },
            {
              id: 'c2',
              title: 'Golf Estate Luxury Park Residences',
              locality: 'Sector 65, Golf Course Ext',
              price: '₹ 2.95 Cr',
              trustScore: 96,
              beds: 3,
              sqft: 2250,
            },
          ],
          actions: [
            { label: 'Book Verified Site Visit', action: 'visit' },
            { label: 'Run Full Valuation Report', action: 'valuation' },
          ],
          followUps: [
            'Kya aapko East facing aur Vastu compliant floor plans chahiye?',
            'All-In acquisition cost (stamp duty + registration) dekhna hai?',
          ],
        };
      } else if (queryLower.includes('stamp') || queryLower.includes('cost') || queryLower.includes('charges')) {
        aiReply = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: `All-In Cost Breakdown: ₹1.5 Cr ki property lene par actual total kharcha lagbhag ₹1,59,85,000 aayega:\n\n• Property Price: ₹1,50,00,000\n• Haryana Stamp Duty (6%): ₹9,00,000\n• Sub-Registrar Fee: ₹50,000\n• Legal Title Audit: ₹35,000\n• Society NOC & Transfer: ₹50,000\n\nIsme koi hidden fee nahi hai — zero surprise guarantee!`,
          timestamp: 'Just now',
          actions: [{ label: 'Export Detailed Cost PDF', action: 'export_pdf' }],
          followUps: ['Home loan pre-approval rate compare karna hai?'],
        };
      } else if (queryLower.includes('dubai') || queryLower.includes('yield')) {
        aiReply = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: `Dubai Marina Market Intelligence:\n\n• Average Rental Yield: 7.2% Net\n• Capital Appreciation (YoY): +12.4%\n• DLD Fee: 4% one-time statutory payment\n• Zero Income & Capital Gains Tax\n\nCross-border foreign investor desk se remote e-notarization aur title transfer 100% compliant hai.`,
          timestamp: 'Just now',
          followUps: ['Top 3 high-yield off-plan developments dikhao', 'FEMA aur international payment process samjhao'],
        };
      } else {
        aiReply = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: `Main samajh gaya. Main aapki request par registry records aur micro-market demand data ko cross-reference kar raha hoon. Kya aap koi specific locality ya budget range specify karna chahenge?`,
          timestamp: 'Just now',
          followUps: ['Gurgaon Sector 50 mein 3BHK ready-to-move dikhao', 'AVM valuation check karo'],
        };
      }

      setMessages((prev) => [...prev, aiReply]);
    }, 1000);
  };

  const toggleMic = () => {
    setIsListening(!isListening);
    if (!isListening) {
      setTimeout(() => {
        setIsListening(false);
        handleSend('Gurgaon mein 3BHK chahiye metro paas 2 crore budget');
      }, 2500);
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
              <h2 className="font-bold text-sm text-white flex items-center space-x-2">
                <span>World's First AI Real Estate Agent</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              </h2>
              <p className="text-[11px] text-slate-400">Multilingual • Real-time Comps • Zero Hallucination</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-[11px] font-semibold uppercase px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              Hinglish / Multi-Currency
            </span>
          </div>
        </div>

        {/* Message History */}
        <div className="flex-1 p-4 md:p-6 overflow-y-auto space-y-5">
          {messages.map((msg) => (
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

                {/* Embedded Cards if available */}
                {msg.cards && msg.cards.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-3 border-t border-slate-700/60">
                    {msg.cards.map((c) => (
                      <div
                        key={c.id}
                        className="bg-[#101623] p-3 rounded-xl border border-slate-700 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white text-sm">{c.price}</span>
                            <span className="text-[10px] font-bold text-emerald-400 flex items-center space-x-0.5">
                              <ShieldCheck className="w-3 h-3" />
                              <span>{c.trustScore}% Trust</span>
                            </span>
                          </div>
                          <h4 className="font-bold text-xs text-slate-200 mt-1 line-clamp-1">{c.title}</h4>
                          <p className="text-[11px] text-slate-400 mt-0.5">{c.locality}</p>
                          <div className="text-[10px] text-slate-400 mt-2 font-mono">
                            {c.beds} BHK • {c.sqft} sqft
                          </div>
                        </div>

                        <button className="mt-3 w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold flex items-center justify-center space-x-1">
                          <span>View Passport</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Quick Action Buttons */}
                {msg.actions && (
                  <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-700/60">
                    {msg.actions.map((act, i) => (
                      <button
                        key={i}
                        className="py-1 px-3 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40 text-[11px] font-semibold active:scale-95 transition-transform"
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Follow-up Chips */}
              {msg.followUps && (
                <div className="flex flex-wrap gap-1.5 mt-2 max-w-xl">
                  {msg.followUps.map((chip, i) => (
                    <button
                      key={i}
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
          ))}

          {isTyping && (
            <div className="flex items-center space-x-2 text-slate-400 text-xs p-2">
              <div className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
              <span>AI is analyzing registry comps and calculating numbers...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar with Voice Button */}
        <div className="p-3 border-t border-slate-800/80 bg-[#131926]">
          <div className="flex items-center space-x-2 bg-[#1A2234] px-4 py-2 rounded-2xl border border-slate-700/80 focus-within:border-indigo-500 transition-colors">
            <button
              onClick={toggleMic}
              className={`p-2 rounded-xl transition-all ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse shadow-lg shadow-rose-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
              title={isListening ? 'Listening...' : 'Voice Search (Hinglish/English)'}
            >
              {isListening ? <Mic className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={isListening ? 'Sun raha hoon... Boliye...' : "Boliye ya type karein (e.g. Gurgaon 3BHK under 2 cr, All-in cost calculate karo)..."}
              className="bg-transparent border-none text-xs md:text-sm text-slate-100 placeholder-slate-500 focus:outline-none flex-1"
            />

            <button
              onClick={() => handleSend()}
              disabled={!input.trim()}
              className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-40 disabled:hover:bg-indigo-600 transition-all shadow-md shadow-indigo-600/30"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: Live AVM Valuation Quick Widget */}
      <div className="w-full md:w-80 flex flex-col gap-4">
        <div className="bg-[#101623] border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
          <div className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-indigo-400" />
            <h3 className="font-bold text-white text-sm">Instant AVM Valuation</h3>
          </div>
          <p className="text-xs text-slate-400">
            Powered by localized registry comps, building age, and floor index.
          </p>

          <div className="space-y-3 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">City / Locality:</label>
              <input
                type="text"
                defaultValue="Sector 50, Gurugram"
                className="w-full bg-[#1A2234] border border-slate-700 rounded-xl px-3 py-2 text-slate-200"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-slate-400 block mb-1">Carpet Area:</label>
                <input
                  type="text"
                  defaultValue="1850 sq.ft"
                  className="w-full bg-[#1A2234] border border-slate-700 rounded-xl px-3 py-2 text-slate-200"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Floor:</label>
                <input
                  type="text"
                  defaultValue="8th Floor"
                  className="w-full bg-[#1A2234] border border-slate-700 rounded-xl px-3 py-2 text-slate-200"
                />
              </div>
            </div>

            <div className="p-3.5 bg-indigo-950/30 border border-indigo-500/40 rounded-2xl space-y-1">
              <span className="text-[10px] uppercase font-bold text-indigo-300">Fair Market Valuation:</span>
              <div className="text-xl font-extrabold text-white">₹ 1.82 Cr – ₹ 1.94 Cr</div>
              <span className="text-[11px] text-emerald-400 font-medium block">Confidence Score: High (94%)</span>
            </div>

            <button
              onClick={() => handleSend('Is property ka full valuation report aur comparables dikhao')}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md shadow-indigo-600/30"
            >
              Ask AI for Detailed Comps
            </button>
          </div>
        </div>

        {/* Global Currency Conversion Pill */}
        <div className="bg-[#101623] border border-slate-800 rounded-3xl p-4 text-xs text-slate-400 space-y-2 shadow-xl">
          <span className="font-bold text-slate-300 block">International Investor Rails:</span>
          <p className="text-[11px]">
            100% remote purchase enabled for NRIs in UAE, UK, Singapore, and USA with compliant FEMA bank escrow.
          </p>
        </div>
      </div>
    </div>
  );
};
