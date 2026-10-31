import React, { useEffect, useState } from 'react';
import {
  Users,
  Flame,
  Phone,
  MessageSquare,
  Calendar,
  CheckCircle2,
  Plus,
  ArrowRight,
  Filter,
  DollarSign,
  TrendingUp,
  FileCheck,
  Building,
} from 'lucide-react';
import { api } from '../../services/apiClient';

type CRMStage = 'new' | 'contacted' | 'visit' | 'negotiation' | 'won';

interface CRMLead {
  id: string;
  name: string;
  phone: string;
  property: string;
  budget: string;
  stage: CRMStage;
  aiScore: number;
  isHot: boolean;
  source: string;
  lastContact: string;
}

// Shapes returned by the real, workspace-scoped /crm endpoints.
interface CrmContact {
  id: string;
  first_name: string;
  last_name?: string | null;
  phone?: string | null;
  email?: string | null;
}
interface CrmLead {
  id: string;
  contact_id: string;
  status: string;
  budget_min?: number | null;
  budget_max?: number | null;
  budget_currency?: string;
  ai_score?: number;
  source?: string | null;
  requirements_text?: string | null;
  follow_up_date?: string | null;
}
interface CrmDashboard {
  active_leads: number;
  conversion_rate: number;
  deals_in_progress: number;
  total_listings: number;
}

// Backend LeadStatus -> the five open-board columns. Terminal/unknown states
// (lost, etc.) are intentionally omitted rather than mis-placed in a column.
const STAGE_BY_STATUS: Record<string, CRMStage> = {
  new: 'new',
  contacted: 'contacted',
  qualified: 'contacted',
  nurturing: 'contacted',
  site_visit_scheduled: 'visit',
  site_visit_done: 'visit',
  negotiating: 'negotiation',
  offer_made: 'negotiation',
  won: 'won',
};

const SOURCE_LABEL: Record<string, string> = {
  platform: 'Platform',
  whatsapp: 'WhatsApp',
  website: 'Website',
  referral: 'Referral',
  social_media: 'Social',
  walk_in: 'Walk-in',
  campaign: 'Campaign',
  co_broke: 'Co-broke',
  ai_matched: 'AI Matched',
  other: 'Other',
};

function formatBudget(min?: number | null, max?: number | null, currency = 'INR'): string {
  const value = max ?? min;
  if (value == null) return '—';
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(value);
  } catch {
    return `${currency} ${Math.round(value).toLocaleString()}`;
  }
}

function mapLead(lead: CrmLead, contact?: CrmContact): CRMLead | null {
  const stage = STAGE_BY_STATUS[lead.status];
  if (!stage) return null; // closed/unknown states are not shown as open pipeline
  const score = Math.max(0, Math.min(100, Math.round(lead.ai_score ?? 0)));
  const name = contact
    ? `${contact.first_name}${contact.last_name ? ` ${contact.last_name}` : ''}`.trim()
    : 'Unnamed contact';
  return {
    id: lead.id,
    name,
    phone: contact?.phone ?? '',
    property: (lead.requirements_text ?? '').trim() || '—',
    budget: formatBudget(lead.budget_min, lead.budget_max, lead.budget_currency || 'INR'),
    stage,
    aiScore: score,
    isHot: score >= 70,
    source: lead.source ? (SOURCE_LABEL[lead.source] ?? lead.source) : '—',
    lastContact: lead.follow_up_date ? new Date(lead.follow_up_date).toLocaleDateString() : '—',
  };
}

export const RealEstateCRMView: React.FC = () => {
  const [leads, setLeads] = useState<CRMLead[]>([]);
  const [stats, setStats] = useState<{ activeLeads: number; siteVisits: number; conversion: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<CRMLead | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [dash, contacts, rawLeads, visits] = await Promise.all([
          api.getCrmDashboard(),
          api.getCrmContacts(),
          api.getCrmLeads(),
          api.getCrmSiteVisits(),
        ]);
        if (cancelled) return;

        const contactsById: Record<string, CrmContact> = {};
        (contacts as CrmContact[]).forEach((c) => {
          contactsById[c.id] = c;
        });
        const mapped = (rawLeads as CrmLead[])
          .map((l) => mapLead(l, contactsById[l.contact_id]))
          .filter((l): l is CRMLead => l !== null);

        setLeads(mapped);
        const d = dash as CrmDashboard;
        setStats({
          activeLeads: d.active_leads,
          siteVisits: (visits as unknown[]).length,
          conversion: d.conversion_rate,
        });
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'Could not load CRM data from the server.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const stages = [
    { id: 'new', label: 'New Inquiries', color: 'border-[#B9D9D4] text-[#0F766E]' },
    { id: 'contacted', label: 'Contacted', color: 'border-[#EBD3A8] text-[#9A5B00]' },
    { id: 'visit', label: 'Visit Scheduled', color: 'border-[#B9D9D4] text-[#0F766E]' },
    { id: 'negotiation', label: 'Offer / Negotiating', color: 'border-[#BCDCCF] text-[#0F5C48]' },
    { id: 'won', label: 'Deals Closed', color: 'border-[#BCDCCF] text-[#0F5C48]' },
  ];

  const hotCount = leads.filter((l) => l.isHot).length;

  return (
    <div className="space-y-6">
      {/* Top Header & Stats */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E3F0EB] text-[#0B4738] border border-[#BCDCCF] uppercase tracking-wider">
              Broker OS CRM
            </span>
            <span className="text-xs text-[#5F646D]">Live pipeline • real workspace data</span>
          </div>
          <h2 className="text-2xl font-bold text-[#15171A] mt-1">Lead Pipeline & Kanban</h2>
          <p className="text-sm text-[#5F646D]">
            Track inquiries from voice agents, social ads, and co-broking lead passes.
          </p>
        </div>

        <button className="self-start md:self-auto py-2.5 px-4 rounded-xl bg-[#0F5C48] hover:bg-[#0B4738] text-white font-semibold text-xs flex items-center space-x-2 shadow-lg shadow-[#0F5C48]/10">
          <Plus className="w-4 h-4" />
          <span>New Lead / Contact</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#FBEAE7] border border-[#E7BDB7] text-[#B4362B] text-xs">
          {error} — showing nothing rather than placeholder data.
        </div>
      )}
      {loading && <div className="text-xs text-[#5F646D]">Loading live CRM data…</div>}

      {/* KPI Cards — values come from /crm/dashboard + the real lead set */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E6E3DC] flex items-center space-x-3.5 shadow-md">
          <div className="p-3 rounded-xl bg-[#E3F0EB] text-[#0F5C48]">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-[#5F646D] font-medium block">Active Leads</span>
            <span className="text-xl font-extrabold text-[#15171A]">{stats ? stats.activeLeads : '—'}</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E6E3DC] flex items-center space-x-3.5 shadow-md">
          <div className="p-3 rounded-xl bg-[#FCF2E2] text-[#9A5B00]">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-[#5F646D] font-medium block">High Intent Hot</span>
            <span className="text-xl font-extrabold text-[#15171A]">{stats ? hotCount : '—'}</span>
            <span className="ml-1 text-[11px] font-medium text-[#5F646D]">buyers</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E6E3DC] flex items-center space-x-3.5 shadow-md">
          <div className="p-3 rounded-xl bg-[#E6F4F1] text-[#0F766E]">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-[#5F646D] font-medium block">Site Visits</span>
            <span className="text-xl font-extrabold text-[#15171A]">{stats ? stats.siteVisits : '—'}</span>
            <span className="ml-1 text-[11px] font-medium text-[#5F646D]">scheduled</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E6E3DC] flex items-center space-x-3.5 shadow-md">
          <div className="p-3 rounded-xl bg-[#E3F0EB] text-[#0F5C48]">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-[#5F646D] font-medium block">Conversion Rate</span>
            <span className="text-xl font-extrabold text-[#15171A]">
              {stats ? `${Number(stats.conversion).toFixed(1)}%` : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 overflow-x-auto pb-4">
        {stages.map((stg) => {
          const stageLeads = leads.filter((l) => l.stage === stg.id);
          return (
            <div key={stg.id} className="bg-[#FFFFFF] border border-[#E6E3DC] rounded-2xl p-3 flex flex-col min-w-[260px] shadow-lg">
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E6E3DC]">
                <span className={`text-xs font-bold uppercase tracking-wider ${stg.color}`}>
                  {stg.label}
                </span>
                <span className="w-5 h-5 rounded-full bg-[#F1EFEA] text-[#3D4148] text-[11px] font-bold flex items-center justify-center">
                  {stageLeads.length}
                </span>
              </div>

              {/* Cards list */}
              <div className="space-y-3 flex-1">
                {stageLeads.length === 0 && (
                  <div className="text-[11px] text-[#5F646D] py-6 text-center">No leads</div>
                )}
                {stageLeads.map((lead) => (
                  <div
                    key={lead.id}
                    className="p-3.5 bg-[#F1EFEA] border border-[#E6E3DC] rounded-xl hover:border-[#BCDCCF] transition-all flex flex-col space-y-2.5 shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#15171A] text-xs">{lead.name}</span>
                      {lead.isHot && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FCF2E2] text-[#9A5B00] flex items-center space-x-0.5">
                          <Flame className="w-3 h-3" />
                          <span>Hot</span>
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-[#5F646D] line-clamp-1">{lead.property}</div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-extrabold text-[#15171A]">{lead.budget}</span>
                      <span className="text-[10px] font-semibold text-[#0F5C48]">{lead.aiScore}% Close Prob</span>
                    </div>

                    {/* Quick Action Dock */}
                    <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#E6E3DC]">
                      <a
                        href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="py-1 px-2 rounded-lg bg-[#E3F0EB]/40 hover:bg-[#E3F0EB]/60 text-[#0B4738] border border-[#BCDCCF] text-[10px] font-medium flex items-center justify-center space-x-1"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </a>

                      <button
                        onClick={() => {
                          setSelectedLead(lead);
                          setShowScheduleModal(true);
                        }}
                        className="py-1 px-2 rounded-lg bg-[#E3F0EB] hover:bg-[#E3F0EB] text-[#0B4738] border border-[#BCDCCF] text-[10px] font-medium flex items-center justify-center space-x-1"
                      >
                        <Calendar className="w-3 h-3" />
                        <span>Visit</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Schedule Visit Modal */}
      {showScheduleModal && selectedLead && (
        <div className="fixed inset-0 z-50 bg-[#15171A]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E6E3DC] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-lg animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#E6E3DC]">
              <div className="flex items-center space-x-2">
                <Calendar className="w-5 h-5 text-[#0F5C48]" />
                <h3 className="font-bold text-[#15171A] text-base">Schedule Site Visit</h3>
              </div>
              <button
                onClick={() => setShowScheduleModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F1EFEA] text-[#5F646D] hover:text-[#15171A]"
              >
                Close
              </button>
            </div>

            <div className="p-3 bg-[#F1EFEA] rounded-2xl border border-[#E6E3DC] text-xs">
              <span className="text-[#5F646D] block">Lead: <strong className="text-[#15171A]">{selectedLead.name}</strong></span>
              <span className="text-[#5F646D] block">Property: <strong className="text-[#15171A]">{selectedLead.property}</strong></span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[#5F646D] block mb-1">Select Date & Time:</label>
                <input
                  type="datetime-local"
                  defaultValue="2026-10-30T15:00"
                  className="w-full bg-[#F1EFEA] border border-[#E6E3DC] rounded-xl px-3 py-2 text-[#2A2E34]"
                />
              </div>

              <div className="p-3 rounded-xl bg-[#E3F0EB]/20 border border-[#BCDCCF] space-y-1">
                <span className="text-[11px] font-bold text-[#0B4738]">Automated Inspection Checklist:</span>
                <p className="text-[11px] text-[#5F646D]">
                  Visitor checklist with water pressure check, sunlight verification, and parking slot test will be dispatched automatically via WhatsApp.
                </p>
              </div>

              <button
                onClick={() => {
                  setShowScheduleModal(false);
                }}
                className="w-full py-2.5 rounded-xl bg-[#0F5C48] hover:bg-[#0B4738] text-white font-semibold text-xs shadow-md shadow-[#0F5C48]/10"
              >
                Confirm & Send WhatsApp Invite
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
