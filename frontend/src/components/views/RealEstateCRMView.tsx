import React, { useState } from 'react';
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

interface CRMLead {
  id: string;
  name: string;
  phone: string;
  property: string;
  budget: string;
  stage: 'new' | 'contacted' | 'visit' | 'negotiation' | 'won';
  aiScore: number;
  isHot: boolean;
  source: string;
  lastContact: string;
}

const mockLeads: CRMLead[] = [
  {
    id: 'l1',
    name: 'Rahul Sharma',
    phone: '+91 98101 23456',
    property: 'Park View City Heights 3BHK',
    budget: '₹ 1.85 Cr',
    stage: 'new',
    aiScore: 88,
    isHot: true,
    source: 'AI Chat Voice',
    lastContact: '10 mins ago',
  },
  {
    id: 'l2',
    name: 'Priya Mehta',
    phone: '+91 98200 88765',
    property: 'The Camellias Golf Residence',
    budget: '₹ 18.0 Cr',
    stage: 'visit',
    aiScore: 94,
    isHot: true,
    source: 'Website Inquiry',
    lastContact: '2 hours ago',
  },
  {
    id: 'l3',
    name: 'Tariq Al-Mansoor',
    phone: '+971 50 123 4567',
    property: 'Marina Bay Skyline Penthouse',
    budget: 'AED 3.4M',
    stage: 'negotiation',
    aiScore: 91,
    isHot: true,
    source: 'Global Investor Desk',
    lastContact: 'Yesterday',
  },
  {
    id: 'l4',
    name: 'Amit Verma',
    phone: '+91 99112 33445',
    property: 'DLF Phase 5 Villa',
    budget: '₹ 6.5 Cr',
    stage: 'contacted',
    aiScore: 72,
    isHot: false,
    source: 'WhatsApp Referral',
    lastContact: '2 days ago',
  },
  {
    id: 'l5',
    name: 'Vikram Singhania',
    phone: '+91 98111 99887',
    property: 'Sector 54 Luxury Floor',
    budget: '₹ 2.8 Cr',
    stage: 'won',
    aiScore: 99,
    isHot: false,
    source: 'Lead Pass Co-Broke',
    lastContact: 'Oct 24',
  },
];

export const RealEstateCRMView: React.FC = () => {
  const [leads, setLeads] = useState<CRMLead[]>(mockLeads);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<CRMLead | null>(null);

  const stages = [
    { id: 'new', label: 'New Inquiries', color: 'border-blue-500/40 text-blue-400' },
    { id: 'contacted', label: 'Contacted', color: 'border-amber-500/40 text-amber-400' },
    { id: 'visit', label: 'Visit Scheduled', color: 'border-purple-500/40 text-purple-400' },
    { id: 'negotiation', label: 'Offer / Negotiating', color: 'border-indigo-500/40 text-indigo-400' },
    { id: 'won', label: 'Deals Closed', color: 'border-emerald-500/40 text-emerald-400' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header & Stats */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase tracking-wider">
              Broker OS CRM
            </span>
            <span className="text-xs text-slate-400">AI Lead Scoring • Automated Follow-Ups</span>
          </div>
          <h2 className="text-2xl font-bold text-white mt-1">Lead Pipeline & Kanban</h2>
          <p className="text-sm text-slate-400">
            Track inquiries from voice agents, social ads, and co-broking lead passes.
          </p>
        </div>

        <button className="self-start md:self-auto py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center space-x-2 shadow-lg shadow-indigo-600/30">
          <Plus className="w-4 h-4" />
          <span>New Lead / Contact</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#101623] border border-slate-800 flex items-center space-x-3.5 shadow-md">
          <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-medium block">Active Leads</span>
            <span className="text-xl font-extrabold text-white">42 Leads</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#101623] border border-slate-800 flex items-center space-x-3.5 shadow-md">
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-medium block">High Intent Hot</span>
            <span className="text-xl font-extrabold text-white">14 Buyers</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#101623] border border-slate-800 flex items-center space-x-3.5 shadow-md">
          <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-medium block">Site Visits Week</span>
            <span className="text-xl font-extrabold text-white">8 Scheduled</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#101623] border border-slate-800 flex items-center space-x-3.5 shadow-md">
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-medium block">Conversion Rate</span>
            <span className="text-xl font-extrabold text-white">28.4%</span>
          </div>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 overflow-x-auto pb-4">
        {stages.map((stg) => {
          const stageLeads = leads.filter((l) => l.stage === stg.id);
          return (
            <div key={stg.id} className="bg-[#101623] border border-slate-800 rounded-2xl p-3 flex flex-col min-w-[260px] shadow-lg">
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
                <span className={`text-xs font-bold uppercase tracking-wider ${stg.color}`}>
                  {stg.label}
                </span>
                <span className="w-5 h-5 rounded-full bg-[#1A2234] text-slate-300 text-[11px] font-bold flex items-center justify-center">
                  {stageLeads.length}
                </span>
              </div>

              {/* Cards list */}
              <div className="space-y-3 flex-1">
                {stageLeads.map((lead) => (
                  <div
                    key={lead.id}
                    className="p-3.5 bg-[#1A2234] border border-slate-700/60 rounded-xl hover:border-indigo-500/60 transition-all flex flex-col space-y-2.5 shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-100 text-xs">{lead.name}</span>
                      {lead.isHot && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400 flex items-center space-x-0.5">
                          <Flame className="w-3 h-3" />
                          <span>Hot</span>
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-400 line-clamp-1">{lead.property}</div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-extrabold text-white">{lead.budget}</span>
                      <span className="text-[10px] font-semibold text-emerald-400">
                        {lead.aiScore}% Close Prob
                      </span>
                    </div>

                    {/* Quick Action Dock */}
                    <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-700/50">
                      <a
                        href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="py-1 px-2 rounded-lg bg-emerald-950/40 hover:bg-emerald-950/60 text-emerald-300 border border-emerald-500/30 text-[10px] font-medium flex items-center justify-center space-x-1"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </a>

                      <button
                        onClick={() => {
                          setSelectedLead(lead);
                          setShowScheduleModal(true);
                        }}
                        className="py-1 px-2 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 text-[10px] font-medium flex items-center justify-center space-x-1"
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
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#101623] border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Calendar className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-white text-base">Schedule Site Visit</h3>
              </div>
              <button
                onClick={() => setShowScheduleModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="p-3 bg-[#1A2234] rounded-2xl border border-slate-800 text-xs">
              <span className="text-slate-400 block">Lead: <strong className="text-white">{selectedLead.name}</strong></span>
              <span className="text-slate-400 block">Property: <strong className="text-white">{selectedLead.property}</strong></span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Select Date & Time:</label>
                <input
                  type="datetime-local"
                  defaultValue="2026-10-30T15:00"
                  className="w-full bg-[#1A2234] border border-slate-700 rounded-xl px-3 py-2 text-slate-200"
                />
              </div>

              <div className="p-3 rounded-xl bg-indigo-950/20 border border-indigo-500/30 space-y-1">
                <span className="text-[11px] font-bold text-indigo-300">Automated Inspection Checklist:</span>
                <p className="text-[11px] text-slate-400">
                  Visitor checklist with water pressure check, sunlight verification, and parking slot test will be dispatched automatically via WhatsApp.
                </p>
              </div>

              <button
                onClick={() => {
                  setShowScheduleModal(false);
                }}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md shadow-indigo-600/30"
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
