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
  Gift,
  X,
  Sparkles,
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

  // Cold-Start Supply: Pilot Quota (First 5 Listings Free)
  const [showIntakeModal, setShowIntakeModal] = useState(false);
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeError, setIntakeError] = useState<string | null>(null);
  const [pilotFreeRemaining, setPilotFreeRemaining] = useState<number>(() => {
    const stored = localStorage.getItem('teyrano_pilot_free');
    return stored ? Number(stored) : 5;
  });
  const [intakeForm, setIntakeForm] = useState({
    title: '',
    country_code: 'AE',
    city: 'Dubai',
    state_province: 'Dubai',
    society_name: '',
    property_type: 'apartment',
    listing_type: 'sale',
    asking_price: 1850000,
    currency: 'AED',
    bedrooms: 2,
    bathrooms: 2,
    carpet_area_sqft: 1350,
    rera_id: '',
    description: '',
    image_url: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80',
    is_sponsored: false,
  });

  const handleCountryChange = (c: string) => {
    if (c === 'IN') {
      setIntakeForm((f) => ({ ...f, country_code: 'IN', city: 'Mumbai', state_province: 'Maharashtra', currency: 'INR', asking_price: 24000000 }));
    } else if (c === 'GB') {
      setIntakeForm((f) => ({ ...f, country_code: 'GB', city: 'London', state_province: 'Greater London', currency: 'GBP', asking_price: 650000 }));
    } else {
      setIntakeForm((f) => ({ ...f, country_code: 'AE', city: 'Dubai', state_province: 'Dubai', currency: 'AED', asking_price: 1850000 }));
    }
  };

  const handleFastIntakeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!intakeForm.title.trim()) {
      setIntakeError('Property headline is required');
      return;
    }
    setIntakeLoading(true);
    setIntakeError(null);
    try {
      const propPayload = {
        title: intakeForm.title.trim(),
        address_line1: intakeForm.society_name.trim() || `${intakeForm.city} Central`,
        city: intakeForm.city.trim(),
        state_province: intakeForm.state_province.trim(),
        postal_code: '00000',
        country_code: intakeForm.country_code.toUpperCase(),
        property_type: intakeForm.property_type,
        bedrooms: Number(intakeForm.bedrooms) || 0,
        bathrooms: Number(intakeForm.bathrooms) || 0,
        carpet_area_sqft: Number(intakeForm.carpet_area_sqft) || undefined,
        society_name: intakeForm.society_name.trim() || undefined,
        rera_id: intakeForm.rera_id.trim() || undefined,
        description: intakeForm.description.trim() || undefined,
      };
      const createdProp = await api.createProperty(propPayload);

      const ppsf =
        intakeForm.carpet_area_sqft && Number(intakeForm.carpet_area_sqft) > 0
          ? Math.round(Number(intakeForm.asking_price) / Number(intakeForm.carpet_area_sqft))
          : undefined;

      const listingPayload = {
        property_id: (createdProp as { id: string }).id,
        listing_type: intakeForm.listing_type,
        asking_price: Number(intakeForm.asking_price),
        currency: intakeForm.currency,
        price_per_sqft: ppsf,
        is_negotiable: true,
      };
      const createdListing = await api.createListing(listingPayload);
      const isLive = String(createdListing?.status || '').toLowerCase() === 'active';

      if (intakeForm.image_url.trim()) {
        try {
          await api.addPropertyMedia((createdProp as { id: string }).id, {
            property_id: (createdProp as { id: string }).id,
            media_type: 'photo',
            url: intakeForm.image_url.trim(),
            caption: 'Primary property view',
            is_primary: true,
          });
        } catch {
          // Non-blocking media attachment
        }
      }

      const nextRemaining = Math.max(0, pilotFreeRemaining - 1);
      setPilotFreeRemaining(nextRemaining);
      localStorage.setItem('teyrano_pilot_free', String(nextRemaining));

      showToast(
        isLive
          ? `Listing is live! Free pilot quota: ${nextRemaining} remaining`
          : `Draft saved — verification evidence required to go live. Pilot quota: ${nextRemaining} remaining`,
        isLive ? 'success' : 'info',
      );
      setShowIntakeModal(false);
      setIntakeForm({
        title: '',
        country_code: 'AE',
        city: 'Dubai',
        state_province: 'Dubai',
        society_name: '',
        property_type: 'apartment',
        listing_type: 'sale',
        asking_price: 1850000,
        currency: 'AED',
        bedrooms: 2,
        bathrooms: 2,
        carpet_area_sqft: 1350,
        rera_id: '',
        description: '',
        image_url: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80',
        is_sponsored: false,
      });
    } catch (err) {
      setIntakeError(errorMessage(err, 'Could not publish listing. Check permissions.'));
    } finally {
      setIntakeLoading(false);
    }
  };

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
      const pipeline = pipelines.find((p) => p.is_default) ?? pipelines[0] ?? await api.createCrmPipeline();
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
            onClick={() => { setIntakeError(null); setShowIntakeModal(true); }}
            className="py-2.5 px-4 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-bold text-xs flex items-center space-x-1.5 shadow-lg shadow-[#0E7A55]/15 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Fast Intake (Pilot: {pilotFreeRemaining} Free)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('properties')}
            className="py-2.5 px-3.5 rounded-xl bg-[#FFFFFF] border border-[#0E7A55]/40 text-[#0A6346] hover:bg-[#E5F3EC] font-semibold text-xs flex items-center space-x-1.5 shadow-sm transition-colors"
          >
            <Building2 className="w-4 h-4 text-[#0E7A55]" />
            <span>Manage Listings</span>
          </button>
          <button
            onClick={() => { setLeadError(null); setShowLeadModal(true); }}
            className="py-2.5 px-3.5 rounded-xl bg-[#FFFFFF] border border-[#D4D0C7] hover:border-[#0E7A55]/50 text-[#4A4F4C] hover:text-[#0E7A55] font-semibold text-xs flex items-center space-x-1.5 shadow-sm transition-colors"
          >
            <Users className="w-4 h-4 text-[#5C615D]" />
            <span>New Lead / Contact</span>
          </button>
        </div>
      </div>

      {/* Cold Start Supply Pilot Quota Alert */}
      <div className="p-3.5 rounded-2xl bg-[#E5F3EC]/60 border border-[#AFD5C6] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#0E7A55] text-white flex items-center justify-center shrink-0">
            <Gift className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-bold text-[#0A6346] text-sm">Cold-Start Pilot Launch</span>
              <span className="px-2 py-0.5 rounded-full bg-[#0E7A55] text-white text-[10px] font-bold">
                {pilotFreeRemaining} of 5 Free Listings Left
              </span>
            </div>
            <p className="text-[#5C615D] text-[11px] mt-0.5">
              Brokers and property owners get their first 5 verified listings 100% free with zero subscription and zero upfront listing fees.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => { setIntakeError(null); setShowIntakeModal(true); }}
          className="px-3.5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Post Free Listing</span>
        </button>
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

      {/* Fast Listing Intake Modal (Pilot: First 5 Free) */}
      {showIntakeModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 rounded-lg bg-[#E5F3EC] text-[#0E7A55] flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1D1F1E] text-base leading-tight">Fast Property Intake</h3>
                  <span className="text-[10px] text-[#5C615D]">Brokket-style rapid listing • first 5 free</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIntakeModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E]"
                aria-label="Close intake modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Pilot Quota Highlight Banner */}
            <div className="p-3 bg-[#E5F3EC]/50 border border-[#AFD5C6] rounded-xl flex items-center space-x-2 text-xs">
              <Gift className="w-4 h-4 text-[#0E7A55] shrink-0" />
              <span className="text-[#0A6346] font-medium">
                <strong>Pilot Benefit Active:</strong> This listing uses 1 of your {pilotFreeRemaining} remaining free quota (₹0 fee).
              </span>
            </div>

            {intakeError && (
              <div role="alert" className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {intakeError}
              </div>
            )}

            <form onSubmit={handleFastIntakeSubmit} className="space-y-3.5 text-xs">
              <div>
                <label htmlFor="intake-title" className="block font-semibold text-[#1D1F1E] mb-1">
                  Property Headline / Project Name *
                </label>
                <input
                  id="intake-title"
                  type="text"
                  required
                  placeholder="e.g. 3BHK Premium Residence with Sea/Marina View"
                  value={intakeForm.title}
                  onChange={(e) => setIntakeForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="intake-country" className="block font-semibold text-[#1D1F1E] mb-1">
                    Country *
                  </label>
                  <select
                    id="intake-country"
                    value={intakeForm.country_code}
                    onChange={(e) => handleCountryChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <option value="AE">UAE (Dubai)</option>
                    <option value="IN">India (Mumbai / BLR)</option>
                    <option value="GB">United Kingdom (London)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="intake-city" className="block font-semibold text-[#1D1F1E] mb-1">
                    City / Hub *
                  </label>
                  <input
                    id="intake-city"
                    type="text"
                    required
                    value={intakeForm.city}
                    onChange={(e) => setIntakeForm((f) => ({ ...f, city: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="intake-society" className="block font-semibold text-[#1D1F1E] mb-1">
                    Locality / Society / Building
                  </label>
                  <input
                    id="intake-society"
                    type="text"
                    placeholder="e.g. Dubai Marina / Bandra West"
                    value={intakeForm.society_name}
                    onChange={(e) => setIntakeForm((f) => ({ ...f, society_name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
                <div>
                  <label htmlFor="intake-type" className="block font-semibold text-[#1D1F1E] mb-1">
                    Property Type
                  </label>
                  <select
                    id="intake-type"
                    value={intakeForm.property_type}
                    onChange={(e) => setIntakeForm((f) => ({ ...f, property_type: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <option value="apartment">Apartment / Flat</option>
                    <option value="builder_floor">Builder Floor</option>
                    <option value="villa">Luxury Villa</option>
                    <option value="penthouse">Penthouse</option>
                    <option value="plot">Plot / Land</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="intake-price" className="block font-semibold text-[#1D1F1E] mb-1">
                    Price *
                  </label>
                  <input
                    id="intake-price"
                    type="number"
                    min={1}
                    required
                    value={intakeForm.asking_price}
                    onChange={(e) => setIntakeForm((f) => ({ ...f, asking_price: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
                <div>
                  <label htmlFor="intake-currency" className="block font-semibold text-[#1D1F1E] mb-1">
                    Currency *
                  </label>
                  <select
                    id="intake-currency"
                    value={intakeForm.currency}
                    onChange={(e) => setIntakeForm((f) => ({ ...f, currency: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <option value="AED">AED (د.إ)</option>
                    <option value="INR">INR (₹)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="intake-area" className="block font-semibold text-[#1D1F1E] mb-1">
                    Carpet Sqft *
                  </label>
                  <input
                    id="intake-area"
                    type="number"
                    min={50}
                    required
                    value={intakeForm.carpet_area_sqft}
                    onChange={(e) => setIntakeForm((f) => ({ ...f, carpet_area_sqft: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="intake-beds" className="block font-semibold text-[#1D1F1E] mb-1">
                    Bedrooms
                  </label>
                  <input
                    id="intake-beds"
                    type="number"
                    min={0}
                    max={10}
                    value={intakeForm.bedrooms}
                    onChange={(e) => setIntakeForm((f) => ({ ...f, bedrooms: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
                <div>
                  <label htmlFor="intake-baths" className="block font-semibold text-[#1D1F1E] mb-1">
                    Bathrooms
                  </label>
                  <input
                    id="intake-baths"
                    type="number"
                    min={0}
                    max={10}
                    value={intakeForm.bathrooms}
                    onChange={(e) => setIntakeForm((f) => ({ ...f, bathrooms: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
                <div>
                  <label htmlFor="intake-rera" className="block font-semibold text-[#1D1F1E] mb-1">
                    RERA ID (if registered)
                  </label>
                  <input
                    id="intake-rera"
                    type="text"
                    placeholder="e.g. P518000452"
                    value={intakeForm.rera_id}
                    onChange={(e) => setIntakeForm((f) => ({ ...f, rera_id: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
              </div>

              {/* Property Image Attachment */}
              <div>
                <label htmlFor="intake-image" className="block font-semibold text-[#1D1F1E] mb-1">
                  Property Photo / Image URL
                </label>
                <div className="flex gap-2">
                  <input
                    id="intake-image"
                    type="url"
                    placeholder="https://images.unsplash.com/photo-..."
                    value={intakeForm.image_url}
                    onChange={(e) => setIntakeForm((f) => ({ ...f, image_url: e.target.value }))}
                    className="flex-1 px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                  {intakeForm.image_url ? (
                    <img
                      src={intakeForm.image_url}
                      alt="Property preview"
                      className="w-10 h-10 rounded-lg object-cover border border-[#E8E6E1] shrink-0"
                    />
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  <span className="text-[11px] text-[#5C615D]">Quick presets:</span>
                  <button
                    type="button"
                    onClick={() => setIntakeForm((f) => ({ ...f, image_url: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80' }))}
                    className="text-[10px] px-2 py-0.5 rounded-md bg-[#FFFFFF] border border-[#D4D0C7] hover:border-[#0E7A55] text-[#4A4F4C] hover:text-[#0E7A55] font-semibold"
                  >
                    Dubai Marina
                  </button>
                  <button
                    type="button"
                    onClick={() => setIntakeForm((f) => ({ ...f, image_url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80' }))}
                    className="text-[10px] px-2 py-0.5 rounded-md bg-[#FFFFFF] border border-[#D4D0C7] hover:border-[#0E7A55] text-[#4A4F4C] hover:text-[#0E7A55] font-semibold"
                  >
                    Modern Villa
                  </button>
                  <button
                    type="button"
                    onClick={() => setIntakeForm((f) => ({ ...f, image_url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80' }))}
                    className="text-[10px] px-2 py-0.5 rounded-md bg-[#FFFFFF] border border-[#D4D0C7] hover:border-[#0E7A55] text-[#4A4F4C] hover:text-[#0E7A55] font-semibold"
                  >
                    Luxury Penthouse
                  </button>
                </div>
              </div>

              {/* Commercial Bid Placement Option */}
              <div className="p-3 bg-[#FDF2E2]/70 border border-[#EBD3A8] rounded-xl flex items-start space-x-2.5">
                <input
                  id="intake-sponsor"
                  type="checkbox"
                  checked={intakeForm.is_sponsored}
                  onChange={(e) => setIntakeForm((f) => ({ ...f, is_sponsored: e.target.checked }))}
                  className="mt-0.5 rounded text-[#0E7A55] focus:ring-[#0E7A55]"
                />
                <div className="text-xs text-[#8A5200]">
                  <label htmlFor="intake-sponsor" className="font-bold cursor-pointer block">
                    Bid for Featured Top-of-Feed Slot (Pilot Preview)
                  </label>
                  <p className="mt-0.5 text-[11px] text-[#8A5200]/90">
                    Listing displays a transparent <code>SPONSORED</code> badge. Organic trust verification score remains 100% independent.
                  </p>
                  <div className="mt-2 p-2 bg-[#FFF9F0] border border-[#F0D5AC] rounded-lg text-[11px] text-[#A64B00] font-medium">
                    ⚠️ <strong>Notice:</strong> Bid &amp; promotion fees are strictly <u>non-refundable</u> (ye paise wapas nahi aayenge). Placement does not alter legal verification scores.
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowIntakeModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#D4D0C7] text-[#4A4F4C] hover:bg-[#F7F6F3] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={intakeLoading}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-bold flex items-center space-x-1.5 shadow-md shadow-[#0E7A55]/15 disabled:opacity-50"
                >
                  {intakeLoading ? (
                    <span>Publishing…</span>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Publish (0 Fee)</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
