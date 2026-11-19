import React, { useEffect, useState } from 'react';
import {
  Users,
  Flame,
  MessageSquare,
  Calendar,
  Plus,
  TrendingUp,
  Video,
  MapPin,
  Check,
  Building2,
  CalendarCheck,
} from 'lucide-react';
import { api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';
import { ViewingRequest } from '../../types/api';
import { useApp } from '../../context/AppContext';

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
  const { setActiveTab, showToast } = useApp();
  const [leads, setLeads] = useState<CRMLead[]>([]);
  const [stats, setStats] = useState<{ activeLeads: number; siteVisits: number; conversion: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Slice B: Viewing Requests (Human-Gated Workflow)
  const [viewings, setViewings] = useState<ViewingRequest[]>([]);
  const [busyViewingId, setBusyViewingId] = useState<string | null>(null);
  const [rescheduleSlot, setRescheduleSlot] = useState('');
  const [reschedulingId, setReschedulingId] = useState<string | null>(null);

  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<CRMLead | null>(null);
  // Booking state for the wired POST /crm/site-visits call. A visit that the
  // server did not store is not scheduled, so the button reports the outcome.
  const [visitAt, setVisitAt] = useState('');
  const [scheduling, setScheduling] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduleDone, setScheduleDone] = useState<string | null>(null);
  // New lead/contact modal, wired to POST /crm/contacts + POST /crm/leads.
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [leadForm, setLeadForm] = useState({ first_name: '', last_name: '', phone: '', email: '', requirements_text: '' });
  const [creatingLead, setCreatingLead] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [dash, contacts, rawLeads, visits, rawViewings] = await Promise.all([
          api.getCrmDashboard(),
          api.getCrmContacts(),
          api.getCrmLeads(),
          api.getCrmSiteVisits(),
          api.getViewings('host').catch(() => []),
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
        setViewings(rawViewings as ViewingRequest[]);
        const d = dash as CrmDashboard;
        setStats({
          activeLeads: d.active_leads,
          siteVisits: (visits as unknown[]).length,
          conversion: d.conversion_rate,
        });
      } catch (e) {
        if (!cancelled) setError(errorMessage(e, 'Could not load CRM data from the server.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleUpdateViewing = async (id: string, status: 'accepted' | 'rescheduled' | 'declined', customSlot?: string) => {
    setBusyViewingId(id);
    try {
      const updated = await api.updateViewingStatus(id, {
        status,
        confirmed_slot: customSlot || undefined,
        host_notes: status === 'accepted' ? 'Accepted by host.' : status === 'declined' ? 'Declined by host.' : 'Rescheduled slot offered.',
      });
      setViewings((prev) => prev.map((v) => (v.id === id ? updated : v)));
      showToast(`Viewing request ${status}`, 'success');
      setReschedulingId(null);
      setRescheduleSlot('');
    } catch (e) {
      showToast(errorMessage(e, 'Failed to update viewing request'), 'error');
    } finally {
      setBusyViewingId(null);
    }
  };

  const stages = [
    { id: 'new', label: 'New Inquiries', color: 'border-[#B9D9D4] text-[#0F766E]' },
    { id: 'contacted', label: 'Contacted', color: 'border-[#EBD3A8] text-[#9A5B00]' },
    { id: 'visit', label: 'Visit Scheduled', color: 'border-[#B9D9D4] text-[#0F766E]' },
    { id: 'negotiation', label: 'Offer / Negotiating', color: 'border-[#AFD5C6] text-[#0E7A55]' },
    { id: 'won', label: 'Deals Closed', color: 'border-[#AFD5C6] text-[#0E7A55]' },
  ];

  const hotCount = leads.filter((l) => l.isHot).length;

  // Book the visit for the selected lead against the real workspace-scoped
  // endpoint. Success closes the modal and moves the visible Site Visits count;
  // failure keeps it open with the server's reason.
  const scheduleVisit = async () => {
    if (!selectedLead || !visitAt || scheduling) return;
    setScheduling(true);
    setScheduleError(null);
    try {
      await api.createCrmSiteVisit({
        lead_id: selectedLead.id,
        scheduled_at: new Date(visitAt).toISOString(),
      });
      setStats((s) => (s ? { ...s, siteVisits: s.siteVisits + 1 } : s));
      setScheduleDone(`Site visit booked for ${selectedLead.name}.`);
      setShowScheduleModal(false);
    } catch (e) {
      setScheduleError(errorMessage(e, 'The visit was not saved.'));
    } finally {
      setScheduling(false);
    }
  };

  // Create a contact + a lead in the same workspace. The lead must attach to a
  // pipeline that exists here, so the list is read from GET /crm/pipelines at
  // submit time; with no pipeline the honest answer is a refusal, not a guess.
  const createLead = async () => {
    if (!leadForm.first_name.trim() || creatingLead) return;
    setCreatingLead(true);
    setLeadError(null);
    try {
      const pipelines = (await api.getCrmPipelines()) as { id: string; is_default: boolean; pipeline_type?: string }[];
      const pipeline = pipelines.find((p) => p.is_default) ?? pipelines[0];
      if (!pipeline) {
        setLeadError('This workspace has no pipeline yet, so a lead cannot be filed. Create a pipeline first.');
        return;
      }
      const contact = await api.createCrmContact({
        first_name: leadForm.first_name.trim(),
        last_name: leadForm.last_name.trim() || undefined,
        phone: leadForm.phone.trim() || undefined,
        email: leadForm.email.trim() || undefined,
        contact_type: 'buyer',
        source: 'platform',
      });
      const lead = await api.createCrmLead({
        contact_id: contact.id,
        pipeline_id: pipeline.id,
        source: 'platform',
        requirements_text: leadForm.requirements_text.trim() || undefined,
      });
      setLeads((ls) => [
        {
          id: lead.id,
          name: `${leadForm.first_name.trim()}${leadForm.last_name.trim() ? ` ${leadForm.last_name.trim()}` : ''}`,
          phone: leadForm.phone.trim(),
          property: leadForm.requirements_text.trim() || '—',
          budget: '—',
          stage: 'new',
          aiScore: 0,
          isHot: false,
          source: 'Platform',
          lastContact: '—',
        },
        ...ls,
      ]);
      setStats((s) => (s ? { ...s, activeLeads: s.activeLeads + 1 } : s));
      setShowLeadModal(false);
      setLeadForm({ first_name: '', last_name: '', phone: '', email: '', requirements_text: '' });
    } catch (e) {
      setLeadError(errorMessage(e, 'The lead was not saved.'));
    } finally {
      setCreatingLead(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Stats */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase tracking-wider">
              Broker OS CRM
            </span>
            <span className="text-xs text-[#5C615D]">Live pipeline • real workspace data</span>
          </div>
          <h2 className="text-2xl font-extrabold font-display tracking-tight text-[#1D1F1E] mt-1">Lead Pipeline & Kanban</h2>
          <p className="text-sm text-[#5C615D]">
            Track inquiries from voice agents, social ads, and co-broking lead passes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('properties')}
            className="py-2.5 px-4 rounded-xl bg-[#FFFFFF] border border-[#0E7A55] text-[#0A6346] hover:bg-[#E5F3EC] font-semibold text-xs flex items-center space-x-2 shadow-sm transition-colors"
          >
            <Building2 className="w-4 h-4 text-[#0E7A55]" />
            <span>Manage / Add Listings</span>
          </button>
          <button
            onClick={() => { setLeadError(null); setShowLeadModal(true); }}
            className="py-2.5 px-4 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-semibold text-xs flex items-center space-x-2 shadow-lg shadow-[#0E7A55]/10"
          >
            <Plus className="w-4 h-4" />
            <span>New Lead / Contact</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {error} — showing nothing rather than placeholder data.
        </div>
      )}
      {scheduleDone && (
        <div className="p-3 rounded-xl bg-[#E5F3EC] border border-[#AFD5C6] text-[#0A6346] text-xs">
          {scheduleDone}
        </div>
      )}
      {loading && <div className="text-xs text-[#5C615D]">Loading live CRM data…</div>}

      {/* KPI Cards — values come from /crm/dashboard + the real lead set */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] flex items-center space-x-3.5 shadow-md">
          <div className="p-3 rounded-xl bg-[#E5F3EC] text-[#0E7A55]">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-[#5C615D] font-medium block">Active Leads</span>
            <span className="text-xl font-extrabold text-[#1D1F1E]">{stats ? stats.activeLeads : '—'}</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] flex items-center space-x-3.5 shadow-md">
          <div className="p-3 rounded-xl bg-[#FDF2E2] text-[#9A5B00]">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-[#5C615D] font-medium block">High Intent Hot</span>
            <span className="text-xl font-extrabold text-[#1D1F1E]">{stats ? hotCount : '—'}</span>
            <span className="ml-1 text-[11px] font-medium text-[#5C615D]">buyers</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] flex items-center space-x-3.5 shadow-md">
          <div className="p-3 rounded-xl bg-[#E6F4F1] text-[#0F766E]">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-[#5C615D] font-medium block">Site Visits</span>
            <span className="text-xl font-extrabold text-[#1D1F1E]">{stats ? stats.siteVisits : '—'}</span>
            <span className="ml-1 text-[11px] font-medium text-[#5C615D]">scheduled</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] flex items-center space-x-3.5 shadow-md">
          <div className="p-3 rounded-xl bg-[#E5F3EC] text-[#0E7A55]">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-[#5C615D] font-medium block">Conversion Rate</span>
            <span className="text-xl font-extrabold text-[#1D1F1E]">
              {stats ? `${Number(stats.conversion).toFixed(1)}%` : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Inbound Viewing Requests — Slice B Human-Gated Workflow */}
      <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] shadow-md space-y-3">
        <div className="flex items-center justify-between pb-2.5 border-b border-[#E8E6E1]">
          <div className="flex items-center space-x-2">
            <CalendarCheck className="w-4 h-4 text-[#0E7A55]" />
            <h3 className="font-bold text-sm text-[#1D1F1E]">Inbound Viewing Requests</h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
              Human-Gated · Zero Auto-Booking
            </span>
          </div>
          <span className="text-xs text-[#5C615D] font-mono">
            {viewings.length} {viewings.length === 1 ? 'request' : 'requests'}
          </span>
        </div>

        {viewings.length === 0 ? (
          <p className="text-xs text-[#5C615D] py-2">
            No pending viewing requests right now. When buyers request an in-person or video walk-through, it will appear here for you to accept, reschedule, or decline.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {viewings.map((v) => (
              <div
                key={v.id}
                className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] font-bold text-[#4A4F4C] bg-white px-1.5 py-0.5 rounded border border-[#E8E6E1]">
                      Listing {v.listing_id.slice(0, 8)}…
                    </span>
                    <div className="flex items-center space-x-1 mt-1 text-[11px] text-[#0E7A55] font-semibold">
                      {v.viewing_type === 'virtual_video' ? <Video className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                      <span>{v.viewing_type === 'virtual_video' ? 'Virtual Video Walk' : 'In-Person Visit'}</span>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      v.status === 'pending'
                        ? 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                        : v.status === 'accepted'
                        ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                        : 'bg-[#FBE9E6] text-[#C03A2B] border border-[#E7BDB7]'
                    }`}
                  >
                    {v.status}
                  </span>
                </div>

                <div className="space-y-1 text-[11px] text-[#4A4F4C]">
                  <div>
                    <span className="text-[#5C615D] font-medium">Slot 1: </span>
                    <span className="font-semibold">{new Date(v.preferred_slot_1).toLocaleString()}</span>
                  </div>
                  {v.preferred_slot_2 && (
                    <div>
                      <span className="text-[#5C615D] font-medium">Slot 2: </span>
                      <span>{new Date(v.preferred_slot_2).toLocaleString()}</span>
                    </div>
                  )}
                  {v.confirmed_slot && (
                    <div className="text-[#0A6346] font-bold">
                      <span>Confirmed: {new Date(v.confirmed_slot).toLocaleString()}</span>
                    </div>
                  )}
                  {v.buyer_notes && (
                    <p className="italic text-[#5C615D] pt-0.5">&quot;{v.buyer_notes}&quot;</p>
                  )}
                </div>

                {v.status === 'pending' && (
                  <div className="pt-2 border-t border-[#E8E6E1] space-y-1.5">
                    {reschedulingId === v.id ? (
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-[#5C615D]">Propose Alternate Time:</label>
                        <input
                          type="datetime-local"
                          value={rescheduleSlot}
                          onChange={(e) => setRescheduleSlot(e.target.value)}
                          className="w-full text-xs p-1.5 rounded-lg border border-[#D4D0C7] bg-white text-[#1D1F1E]"
                        />
                        <div className="flex space-x-1.5">
                          <button
                            type="button"
                            onClick={() => handleUpdateViewing(v.id, 'rescheduled', rescheduleSlot)}
                            disabled={!rescheduleSlot || busyViewingId === v.id}
                            className="flex-1 py-1 rounded-lg bg-[#0E7A55] text-white text-[11px] font-bold disabled:opacity-50"
                          >
                            Send Slot
                          </button>
                          <button
                            type="button"
                            onClick={() => setReschedulingId(null)}
                            className="px-2 py-1 rounded-lg bg-white border border-[#D4D0C7] text-[#5C615D] text-[11px]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-1.5">
                        <button
                          type="button"
                          onClick={() => handleUpdateViewing(v.id, 'accepted', v.preferred_slot_1)}
                          disabled={busyViewingId === v.id}
                          className="flex-1 py-1 rounded-lg bg-[#0E7A55] text-white text-[11px] font-bold hover:bg-[#0A6346] flex items-center justify-center space-x-1 disabled:opacity-50"
                        >
                          <Check className="w-3 h-3" />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => { setReschedulingId(v.id); setRescheduleSlot(v.preferred_slot_2 || v.preferred_slot_1); }}
                          disabled={busyViewingId === v.id}
                          className="py-1 px-2 rounded-lg bg-white border border-[#D4D0C7] text-[#4A4F4C] text-[11px] font-semibold hover:bg-[#F7F6F3]"
                        >
                          Reschedule
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateViewing(v.id, 'declined')}
                          disabled={busyViewingId === v.id}
                          className="py-1 px-2 rounded-lg bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-[11px] font-semibold hover:bg-[#F8D7DA]"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 overflow-x-auto pb-4">
        {stages.map((stg) => {
          const stageLeads = leads.filter((l) => l.stage === stg.id);
          return (
            <div key={stg.id} className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-3 flex flex-col min-w-[260px] shadow-lg">
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E8E6E1]">
                <span className={`text-xs font-bold uppercase tracking-wider ${stg.color}`}>
                  {stg.label}
                </span>
                <span className="w-5 h-5 rounded-full bg-[#F7F6F3] text-[#4A4F4C] text-[11px] font-bold flex items-center justify-center">
                  {stageLeads.length}
                </span>
              </div>

              {/* Cards list */}
              <div className="space-y-3 flex-1">
                {stageLeads.length === 0 && (
                  <div className="text-[11px] text-[#5C615D] py-6 text-center">No leads</div>
                )}
                {stageLeads.map((lead) => (
                  <div
                    key={lead.id}
                    className="p-3.5 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl hover:border-[#AFD5C6] transition-all flex flex-col space-y-2.5 shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#1D1F1E] text-xs">{lead.name}</span>
                      {lead.isHot && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FDF2E2] text-[#9A5B00] flex items-center space-x-0.5">
                          <Flame className="w-3 h-3" />
                          <span>Hot</span>
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-[#5C615D] line-clamp-1">{lead.property}</div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-extrabold text-[#1D1F1E]">{lead.budget}</span>
                      <span className="text-[10px] font-semibold text-[#0E7A55]">{lead.aiScore}% Close Prob</span>
                    </div>

                    {/* Quick Action Dock */}
                    <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#E8E6E1]">
                      <a
                        href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="py-1 px-2 rounded-lg bg-[#E5F3EC]/40 hover:bg-[#E5F3EC]/60 text-[#0A6346] border border-[#AFD5C6] text-[10px] font-medium flex items-center justify-center space-x-1"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </a>

                      <button
                        onClick={() => {
                          setSelectedLead(lead);
                          setScheduleError(null);
                          setShowScheduleModal(true);
                        }}
                        className="py-1 px-2 rounded-lg bg-[#E5F3EC] hover:bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] text-[10px] font-medium flex items-center justify-center space-x-1"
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
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-lg animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Calendar className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-[#1D1F1E] text-base">Schedule Site Visit</h3>
              </div>
              <button
                onClick={() => setShowScheduleModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E]"
              >
                Close
              </button>
            </div>

            <div className="p-3 bg-[#F7F6F3] rounded-2xl border border-[#E8E6E1] text-xs">
              <span className="text-[#5C615D] block">Lead: <strong className="text-[#1D1F1E]">{selectedLead.name}</strong></span>
              <span className="text-[#5C615D] block">Property: <strong className="text-[#1D1F1E]">{selectedLead.property}</strong></span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label htmlFor="crm-visit-at" className="text-[#5C615D] block mb-1">Select Date &amp; Time:</label>
                <input
                  id="crm-visit-at"
                  type="datetime-local"
                  value={visitAt}
                  onChange={(e) => setVisitAt(e.target.value)}
                  className="w-full bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#4A4F4C]"
                />
              </div>

              <p className="text-[11px] text-[#5C615D] p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                This books the visit in the workspace CRM only. WhatsApp / email invites are
                not wired yet, so nothing is sent to the visitor automatically.
              </p>

              {scheduleError && (
                <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-[11px]">
                  {scheduleError}
                </div>
              )}

              <button
                onClick={() => void scheduleVisit()}
                disabled={scheduling || !visitAt}
                className="w-full py-2.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] disabled:opacity-50 text-white font-semibold text-xs shadow-md shadow-[#0E7A55]/10"
              >
                {scheduling ? 'Booking…' : 'Schedule Site Visit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Lead Modal - creates a Contact + Lead in this workspace */}
      {showLeadModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-lg animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <h3 className="font-bold text-[#1D1F1E] text-base">New Lead / Contact</h3>
              <button
                onClick={() => setShowLeadModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E]"
              >
                Close
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <input
                aria-label="First name"
                placeholder="First name *"
                value={leadForm.first_name}
                onChange={(e) => setLeadForm((f) => ({ ...f, first_name: e.target.value }))}
                className="w-full bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#4A4F4C]"
              />
              <input
                aria-label="Last name"
                placeholder="Last name"
                value={leadForm.last_name}
                onChange={(e) => setLeadForm((f) => ({ ...f, last_name: e.target.value }))}
                className="w-full bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#4A4F4C]"
              />
              <input
                aria-label="Phone"
                placeholder="Phone"
                value={leadForm.phone}
                onChange={(e) => setLeadForm((f) => ({ ...f, phone: e.target.value }))}
                className="w-full bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#4A4F4C]"
              />
              <input
                aria-label="Email"
                placeholder="Email"
                type="email"
                value={leadForm.email}
                onChange={(e) => setLeadForm((f) => ({ ...f, email: e.target.value }))}
                className="w-full bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#4A4F4C]"
              />
              <textarea
                aria-label="What are they looking for"
                placeholder="What are they looking for?"
                value={leadForm.requirements_text}
                onChange={(e) => setLeadForm((f) => ({ ...f, requirements_text: e.target.value }))}
                rows={3}
                className="w-full bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#4A4F4C]"
              />

              {leadError && (
                <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-[11px]">
                  {leadError}
                </div>
              )}

              <button
                onClick={() => void createLead()}
                disabled={creatingLead || !leadForm.first_name.trim()}
                className="w-full py-2.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] disabled:opacity-50 text-white font-semibold text-xs shadow-md shadow-[#0E7A55]/10"
              >
                {creatingLead ? 'Saving…' : 'Add lead to pipeline'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
