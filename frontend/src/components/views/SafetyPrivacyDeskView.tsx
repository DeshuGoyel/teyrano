import React, { useState } from 'react';
import {
  ShieldAlert,
  Lock,
  Eye,
  Trash2,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Download,
  RefreshCw,
  Search,
  UserX,
  FileCheck2,
} from 'lucide-react';

export const SafetyPrivacyDeskView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'safety' | 'privacy' | 'audit'>('safety');

  const fraudQueue = [
    {
      id: 'fq-101',
      type: 'Duplicate Photos Detected',
      listing: '3BHK Golf Course Rd (Listed at ₹1.2 Cr)',
      flagReason: 'Photos match active listing #L-482 listed at ₹1.85 Cr by another agent (Reverse Image Hash Collision).',
      severity: 'high',
      status: 'pending_takedown',
      reportedAt: '12 mins ago',
    },
    {
      id: 'fq-102',
      type: 'Pricing Anomaly (-34% below Circle Rate)',
      listing: 'Plot 450 sq.yd Sector 57',
      flagReason: 'Asking price is 34% below Haryana Government minimum circle rate. High distress or fraudulent POA flag.',
      severity: 'critical',
      status: 'under_investigation',
      reportedAt: '1 hour ago',
    },
    {
      id: 'fq-103',
      type: 'Unregistered Co-Owner Claim',
      listing: 'Penthouse Cyber City Views',
      flagReason: 'Second co-owner did not provide biometric e-consent on Seller Authority intake form.',
      severity: 'medium',
      status: 'held_in_draft',
      reportedAt: '3 hours ago',
    },
  ];

  const consents = [
    { purpose: 'Aadhaar e-KYC & DigiLocker Identity Cross-Check', consentDate: '2026-10-15', status: 'Active (Encrypted)', canWithdraw: false },
    { purpose: 'WhatsApp Lead Notifications & Deal Milestones', consentDate: '2026-10-18', status: 'Active', canWithdraw: true },
    { purpose: 'Agent Telephone Contact & Site Visit Coordination', consentDate: '2026-10-20', status: 'Active', canWithdraw: true },
    { purpose: 'Voice Recording & Hinglish Transcription for Search', consentDate: '2026-10-24', status: 'Active', canWithdraw: true },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 uppercase tracking-wider font-mono">
              Trust & Safety Desk
            </span>
            <span className="text-xs text-slate-400">DPDP Act 2025 • CERT-In Incident Readiness • Fraud Shield</span>
          </div>
          <h2 className="text-2xl font-bold font-display tracking-tight text-white mt-1">
            Platform Safety Desk & User Privacy Centre
          </h2>
          <p className="text-xs text-slate-400">
            Automated duplicate detection, seller authority validation, and granular user consent control.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="bg-[#161D2B] p-1.5 rounded-2xl border border-slate-800 flex items-center space-x-1">
          <button
            onClick={() => setActiveTab('safety')}
            className={`py-1.5 px-3 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'safety'
                ? 'bg-rose-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Fraud & Takedowns (3)
          </button>
          <button
            onClick={() => setActiveTab('privacy')}
            className={`py-1.5 px-3 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'privacy'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            DPDP Privacy Ledger
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`py-1.5 px-3 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'audit'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            CERT-In Security Logs
          </button>
        </div>
      </div>

      {/* Safety & Fraud Queue */}
      {activeTab === 'safety' && (
        <div className="space-y-4">
          <div className="p-5 rounded-3xl bg-[#101520] border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <ShieldAlert className="w-5 h-5 text-rose-400" />
                <h3 className="font-bold text-base text-white font-display">
                  Active Listing Integrity Flags
                </h3>
              </div>
              <span className="text-xs text-slate-400 font-mono">3 Pending Moderator Action</span>
            </div>

            <div className="space-y-3">
              {fraudQueue.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-[#161D2B] border border-slate-800 hover:border-rose-500/50 transition-colors space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                          item.severity === 'critical'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        }`}
                      >
                        {item.severity}
                      </span>
                      <h4 className="font-bold text-sm text-white">{item.type}</h4>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono">{item.reportedAt}</span>
                  </div>

                  <p className="text-xs text-slate-300 font-medium">{item.listing}</p>
                  <p className="text-xs text-slate-400 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/80">
                    {item.flagReason}
                  </p>

                  <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
                    <button className="py-1 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold">
                      Request Seller Title Proof
                    </button>
                    <button className="py-1 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-md shadow-rose-600/30">
                      Takedown & Suspend Listing
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Privacy Centre */}
      {activeTab === 'privacy' && (
        <div className="space-y-4">
          <div className="p-6 rounded-3xl bg-[#101520] border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <Lock className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-base text-white font-display">
                  Digital Personal Data Protection (DPDP) Act 2025 Ledger
                </h3>
              </div>
              <button className="text-xs py-1 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center space-x-1 shadow-md">
                <Download className="w-3.5 h-3.5" />
                <span>Export My Data (JSON)</span>
              </button>
            </div>

            <p className="text-xs text-slate-400">
              You have statutory legal rights under DPDP 2025 and GDPR to review, restrict, or revoke
              consents at any time. Revocation takes effect across all broker channels within 60 seconds.
            </p>

            <div className="space-y-2.5">
              {consents.map((c, i) => (
                <div
                  key={i}
                  className="p-3.5 bg-[#161D2B] rounded-2xl border border-slate-800 flex items-center justify-between text-xs"
                >
                  <div>
                    <h4 className="font-bold text-slate-200">{c.purpose}</h4>
                    <span className="text-[11px] text-slate-400">Granted on: {c.consentDate}</span>
                  </div>

                  <div className="flex items-center space-x-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {c.status}
                    </span>
                    {c.canWithdraw && (
                      <button className="py-1 px-2.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[11px] font-semibold">
                        Withdraw Consent
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between mt-4">
              <div>
                <h4 className="font-bold text-xs text-white">Right to Erasure (Account & Document Purge)</h4>
                <p className="text-[11px] text-slate-400">Permanently delete uploaded title drafts and KYC records.</p>
              </div>
              <button className="py-1.5 px-3 rounded-xl bg-slate-800 hover:bg-rose-950 text-rose-400 border border-slate-700 hover:border-rose-500/40 text-xs font-semibold">
                Request Account Purge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CERT-In Audit Logs */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div className="p-6 rounded-3xl bg-[#101520] border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <FileCheck2 className="w-5 h-5 text-purple-400" />
                <h3 className="font-bold text-base text-white font-display">
                  CERT-In Compliant Security Audit Trail
                </h3>
              </div>
              <span className="text-[10px] font-mono text-slate-400">Hash-Chained Immutable Log</span>
            </div>

            <div className="font-mono text-[11px] space-y-2 text-slate-300 bg-black/60 p-4 rounded-2xl border border-slate-800">
              <div className="text-emerald-400">[2026-10-29 07:15:22 UTC] AUTH_LOGIN_SUCCESS | User: rahul.sharma@nexus.ai | IP: 103.21.244.18 | MFA: Passed</div>
              <div className="text-slate-400">[2026-10-29 07:18:04 UTC] DOC_VAULT_DECRYPT | File: 30yr_EC.pdf | Scope: DealRoom#DR-8842 | Key: AES-256-GCM</div>
              <div className="text-slate-400">[2026-10-29 07:22:19 UTC] AVM_QUERY_EXEC | Locality: Sector 50, Gurugram | LatLng: 28.4162, 77.0624</div>
              <div className="text-amber-400">[2026-10-29 07:34:50 UTC] FRAUD_COLLISION_ALERT | Hash: sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855</div>
              <div className="text-emerald-400">[2026-10-29 07:42:01 UTC] ESCROW_WEBHOOK_ACK | Partner: Cashfree OneEscrow | OrderId: CF_ESC_991823 | Status: Funded</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
