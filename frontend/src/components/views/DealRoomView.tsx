import React, { useState } from 'react';
import {
  FileText,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Lock,
  Download,
  Upload,
  UserCheck,
  Building,
  DollarSign,
  Scale,
  Send,
} from 'lucide-react';

export const DealRoomView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'milestones' | 'documents' | 'chat'>('milestones');

  const milestones = [
    { id: 1, title: 'Offer Letter Signed & Accepted', stage: 'Offer', status: 'completed', date: 'Oct 22' },
    { id: 2, title: 'Earnest Money Deposit (Escrow Funded)', stage: 'Escrow', status: 'completed', date: 'Oct 24' },
    { id: 3, title: 'Title Search & 30-Year Encumbrance Audit', stage: 'Legal', status: 'in_progress', date: 'Due Oct 30' },
    { id: 4, title: 'Society NOC & Outstanding Dues Clearance', stage: 'Legal', status: 'pending', date: 'Due Nov 02' },
    { id: 5, title: 'Bank Loan Sanction & Agreement Drafting', stage: 'Financing', status: 'pending', date: 'Due Nov 05' },
    { id: 6, title: 'Stamp Duty Payment & Sub-Registrar Appointment', stage: 'Registry', status: 'pending', date: 'Due Nov 10' },
    { id: 7, title: 'Registry Execution, Biometrics & Keys Handover', stage: 'Closing', status: 'pending', date: 'Due Nov 12' },
  ];

  const documents = [
    { name: 'Agreement to Sell Draft_v2.pdf', size: '2.4 MB', type: 'Contract', status: 'E-Signed', isConfidential: true },
    { name: '30yr_Encumbrance_Certificate.pdf', size: '4.8 MB', type: 'Legal', status: 'Verified', isConfidential: false },
    { name: 'Occupation_Certificate_OC.pdf', size: '1.2 MB', type: 'Municipal', status: 'Verified', isConfidential: false },
    { name: 'Society_Maintenance_NOC_Receipt.pdf', size: '850 KB', type: 'NOC', status: 'Under Review', isConfidential: false },
    { name: 'Bank_Lien_Clearance_Letter.pdf', size: '1.5 MB', type: 'Bank', status: 'Pending', isConfidential: true },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-[#101623] border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider">
                Deal Room #DR-8842
              </span>
              <span className="text-xs text-slate-400">Stage: Legal Due Diligence</span>
            </div>
            <h2 className="text-2xl font-bold text-white mt-1">Park View Heights 3BHK — Sector 50</h2>
            <p className="text-xs text-slate-400">Buyer: Rahul Sharma • Seller: Vikram Singhania</p>
          </div>

          <div className="flex items-center space-x-4 bg-[#1A2234] p-3 rounded-2xl border border-slate-700">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Agreed Deal Value</span>
              <span className="text-xl font-extrabold text-white">₹ 1,85,00,000</span>
            </div>
            <div className="border-l border-slate-700 pl-4">
              <span className="text-[10px] uppercase font-bold text-emerald-400 block">Escrow Funded</span>
              <span className="text-sm font-bold text-emerald-300">₹ 18,50,000 (10%)</span>
            </div>
          </div>
        </div>

        {/* Visual Stage Gates */}
        <div className="pt-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-center text-xs">
            {[
              { name: '1. Offer', status: 'done' },
              { name: '2. Escrow', status: 'done' },
              { name: '3. Legal Audit', status: 'active' },
              { name: '4. Bank Loan', status: 'pending' },
              { name: '5. SRO Registry', status: 'pending' },
              { name: '6. Possession', status: 'pending' },
            ].map((st, i) => (
              <div
                key={i}
                className={`py-2 px-1 rounded-xl border text-[11px] font-semibold transition-all ${
                  st.status === 'done'
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                    : st.status === 'active'
                    ? 'bg-indigo-600/30 border-indigo-500 text-indigo-300 shadow-lg shadow-indigo-600/20 animate-pulse'
                    : 'bg-[#1A2234] border-slate-800 text-slate-500'
                }`}
              >
                {st.name}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Participants Bar */}
      <div className="bg-[#101623] border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-md">
        <span className="text-xs text-slate-400 font-medium">Deal Participants (5):</span>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { role: 'Buyer', name: 'Rahul S.', bg: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
            { role: 'Seller', name: 'Vikram S.', bg: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
            { role: 'Agent', name: 'Alex Mercer', bg: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' },
            { role: 'Partner Lawyer', name: 'Adv. Neha K.', bg: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
            { role: 'Escrow Trustee', name: 'Cashfree / Bank', bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
          ].map((p, i) => (
            <div key={i} className={`px-2.5 py-1 rounded-xl border text-xs font-medium flex items-center space-x-1.5 ${p.bg}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              <span><strong>{p.role}:</strong> {p.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Sub-view Switcher Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2">
        {(['milestones', 'documents', 'chat'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className={`py-2 px-4 rounded-xl text-xs font-semibold capitalize transition-all ${
              activeTab === t
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#1A2234]'
            }`}
          >
            {t === 'milestones' ? 'Transaction Milestones' : t === 'documents' ? 'Document Vault' : 'Deal Room Audit Feed'}
          </button>
        ))}
      </div>

      {/* View Content */}
      {activeTab === 'milestones' && (
        <div className="bg-[#101623] border border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
          {milestones.map((m) => (
            <div
              key={m.id}
              className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs transition-all ${
                m.status === 'completed'
                  ? 'bg-emerald-950/20 border-emerald-500/30 text-slate-200'
                  : m.status === 'in_progress'
                  ? 'bg-indigo-950/30 border-indigo-500/50 text-white shadow-md'
                  : 'bg-[#1A2234] border-slate-800 text-slate-400'
              }`}
            >
              <div className="flex items-center space-x-3">
                {m.status === 'completed' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                ) : m.status === 'in_progress' ? (
                  <Clock className="w-5 h-5 text-indigo-400 animate-spin shrink-0" />
                ) : (
                  <div className="w-5 h-5 rounded-full border border-slate-600 shrink-0" />
                )}
                <div>
                  <h4 className="font-bold text-sm text-slate-100">{m.title}</h4>
                  <span className="text-[11px] text-slate-400">{m.stage} Phase • {m.date}</span>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                  m.status === 'completed'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : m.status === 'in_progress'
                    ? 'bg-indigo-500/20 text-indigo-300'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                {m.status.replace('_', ' ')}
              </span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="bg-[#101623] border border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <span className="text-xs text-slate-400 font-medium">Encrypted Document Vault (AES-256)</span>
            <button className="py-1.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center space-x-1.5 shadow-md">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Deed / NOC</span>
            </button>
          </div>

          <div className="space-y-2">
            {documents.map((doc, idx) => (
              <div
                key={idx}
                className="p-3 bg-[#1A2234] rounded-2xl border border-slate-700/60 flex items-center justify-between text-xs hover:border-indigo-500/40 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <FileText className="w-5 h-5 text-indigo-400 shrink-0" />
                  <div>
                    <h4 className="font-bold text-slate-100 flex items-center space-x-1.5">
                      <span>{doc.name}</span>
                      {doc.isConfidential && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                          Private
                        </span>
                      )}
                    </h4>
                    <span className="text-[11px] text-slate-400">{doc.type} • {doc.size}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {doc.status}
                  </span>
                  <button className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white">
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'chat' && (
        <div className="bg-[#101623] border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-2xl bg-[#1A2234] border border-slate-800">
              <div className="flex items-center justify-between mb-1">
                <strong className="text-purple-300">Adv. Neha Kapoor (Legal Partner)</strong>
                <span className="text-[10px] text-slate-500">Today 11:30 AM</span>
              </div>
              <p className="text-slate-300">
                Title chain search from 1996 to 2026 completed at Gurugram SRO. Zero bank mortgage liens found. Encumbrance Certificate uploaded to vault.
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-[#1A2234] border border-slate-800">
              <div className="flex items-center justify-between mb-1">
                <strong className="text-emerald-300">Cashfree / Escrow Trustee</strong>
                <span className="text-[10px] text-slate-500">Yesterday 4:15 PM</span>
              </div>
              <p className="text-slate-300">
                Earnest money deposit of ₹18,50,000 confirmed into regulated stage-gate escrow account. Funds will unlock upon sub-registrar electronic registration.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
