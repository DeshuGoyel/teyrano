import React from 'react';
import {
  Award,
  ClipboardCheck,
  FileCheck2,
  Handshake,
  Plus,
  RefreshCw,
  Scale,
  Zap,
} from 'lucide-react';
import type {
  DefectWarrantyRecord,
  DelayedHandoverCompensationRecord,
  HandoverSnaggingResponse,
  PropertyUtilityDeskResponse,
} from '../../../types/api';
import { formatMoney, humanize } from './dealRoomFormatters';

interface PossessionSecondaryDesksProps {
  dealRoomId: string | null;
  showSpecialistDesks: boolean;
  onExpandSpecialistDesks: () => void;

  // S56: Utility Auto-Debit Desk
  utilityDesk: PropertyUtilityDeskResponse | null;
  utilityDeskLoading: boolean;
  utilityDeskError: string | null;
  recordingPaymentBillId: string | null;
  handleRecordBillPayment: (billId: string) => void;

  // S61: Handover Snagging Audit Desk
  snaggingReport: HandoverSnaggingResponse | null;
  snaggingLoading: boolean;
  snaggingError: string | null;
  loggingSnags: boolean;
  signingOffSnags: boolean;
  handleLogSampleSnags: () => void;
  handleSignoffSnags: () => void;

  // S84: Construction Defect Latent Warranty
  defectWarranty: DefectWarrantyRecord | null;
  defectWarrantyLoading: boolean;
  defectWarrantyError: string | null;
  updatingDefectWarranty: boolean;
  handleCertifyRetentionRelease: () => void;

  // S87: Off-Plan Developer Delayed Handover Compensation
  delayedHandoverCompensation: DelayedHandoverCompensationRecord | null;
  delayedHandoverCompensationLoading: boolean;
  delayedHandoverCompensationError: string | null;
  updatingDelayedHandoverCompensation: boolean;
  loadDelayedHandoverCompensation: (roomId: string) => Promise<void>;
  handleAcknowledgeCompensationSettlement: () => void;
}

/**
 * Secondary & specialist post-closing possession desks (Slices S56, S61, S84, S87).
 */
export const PossessionSecondaryDesks: React.FC<PossessionSecondaryDesksProps> = ({
  dealRoomId,
  showSpecialistDesks,
  onExpandSpecialistDesks,
  utilityDesk,
  utilityDeskLoading,
  utilityDeskError,
  recordingPaymentBillId,
  handleRecordBillPayment,
  snaggingReport,
  snaggingLoading,
  snaggingError,
  loggingSnags,
  signingOffSnags,
  handleLogSampleSnags,
  handleSignoffSnags,
  defectWarranty,
  defectWarrantyLoading,
  defectWarrantyError,
  updatingDefectWarranty,
  handleCertifyRetentionRelease,
  delayedHandoverCompensation,
  delayedHandoverCompensationLoading,
  delayedHandoverCompensationError,
  updatingDelayedHandoverCompensation,
  loadDelayedHandoverCompensation,
  handleAcknowledgeCompensationSettlement,
}) => (
  <>
    {/* ----------------- S56: Post-Possession NRI Utility & Municipality Tax Auto-Debit Manager ----------------- */}
    <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <h4 className="font-bold text-sm text-[#1D1F1E]">Post-Possession NRI Utility &amp; Municipality Tax Auto-Debit Desk</h4>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
              S56 Auto-Clearance
            </span>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            Unified recurring utility billing schedules, BBMP/Dubai Municipality property taxes, and NRE/NRO direct debit auto-clearance tracking.
          </p>
        </div>
        {utilityDesk && Array.isArray(utilityDesk.accounts) && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono bg-[#F7F6F3] border border-[#E8E6E1] text-[#1D1F1E] px-2.5 py-1 rounded-lg">
              Accounts: {utilityDesk.accounts.length} registered
            </span>
            <span className="text-xs font-mono bg-[#E5F3EC] border border-[#AFD5C6] text-[#0A6346] px-2.5 py-1 rounded-lg">
              Auto-Debit: {utilityDesk.accounts.some((a) => a.mandate_status === 'active') ? 'active' : 'pending'}
            </span>
          </div>
        )}
      </div>

      {/* Honesty notice */}
      <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#5C615D]">
        <strong className="text-[#1D1F1E]">Statutory Notice:</strong> Teyrano is a technology platform and does not execute direct bank debits or process utility payments. Auto-debit mandates are registered directly with the buyer&apos;s NRE/NRO banking partner and regional utility boards.
      </div>

      {utilityDeskLoading && (
        <div className="text-xs text-[#5C615D] py-4 text-center">Loading NRI utility desk accounts and schedules…</div>
      )}

      {utilityDeskError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {utilityDeskError}
        </div>
      )}

      {utilityDesk && Array.isArray(utilityDesk.accounts) && (
        <div className="space-y-4">
          {/* Summary Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
            <div>
              <span className="text-[#5C615D] block text-[11px]">Unpaid Local Balance</span>
              <span className="font-bold text-[#C03A2B] text-sm">
                {formatMoney(utilityDesk.total_unpaid_local, utilityDesk.currency_local)}
              </span>
            </div>
            <div>
              <span className="text-[#5C615D] block text-[11px]">Converted Foreign Balance</span>
              <span className="font-bold text-[#1D1F1E] text-sm">
                {formatMoney(utilityDesk.total_unpaid_converted, utilityDesk.currency_converted)}
              </span>
            </div>
            <div>
              <span className="text-[#5C615D] block text-[11px]">Registered Accounts</span>
              <span className="font-bold text-[#1D1F1E] text-sm">
                {utilityDesk.accounts.length} utilities
              </span>
            </div>
            <div>
              <span className="text-[#5C615D] block text-[11px]">Pending Invoices</span>
              <span className="font-bold text-[#8A5200] text-sm">
                {utilityDesk.accounts.flatMap((a) => a.bills).filter((b) => b.status === 'unpaid' || b.status === 'pending').length} bills due
              </span>
            </div>
          </div>

          {/* Accounts Grid */}
          <div className="space-y-2">
            <h5 className="font-bold text-xs text-[#1D1F1E] uppercase tracking-wider">Registered Utility Accounts</h5>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {utilityDesk.accounts.map((acc) => (
                <div key={acc.id} className="p-3.5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl flex items-center justify-between text-xs">
                  <div>
                    <div className="flex items-center space-x-1.5">
                      <Zap className="w-3.5 h-3.5 text-[#0E7A55]" />
                      <strong className="text-[#1D1F1E]">{acc.provider_name}</strong>
                    </div>
                    <span className="text-[#5C615D] text-[11px] block mt-0.5">
                      Consumer #{acc.account_consumer_number} · Cycle: {acc.billing_cycle}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                    Mandate {acc.mandate_status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Bills Table */}
          <div className="space-y-2">
            <h5 className="font-bold text-xs text-[#1D1F1E] uppercase tracking-wider">Recurring Bills &amp; Payment Clearance Status</h5>
            <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F6F3] text-[#5C615D] text-[11px] uppercase tracking-wider border-b border-[#E8E6E1]">
                  <tr>
                    <th className="p-3">Provider / Purpose</th>
                    <th className="p-3">Billing Cycle</th>
                    <th className="p-3">Due Date</th>
                    <th className="p-3 text-right">Amount</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E6E1]">
                  {utilityDesk.accounts
                    .flatMap((acc) => acc.bills.map((b) => ({ ...b, provider_name: acc.provider_name })))
                    .map((bill) => {
                      const isPaid = bill.status === 'paid';
                      return (
                        <tr key={bill.id} className="hover:bg-[#F7F6F3]/50">
                          <td className="p-3 font-medium text-[#1D1F1E]">
                            {bill.provider_name}
                          </td>
                          <td className="p-3 text-[#5C615D]">{bill.bill_period}</td>
                          <td className="p-3 text-[#5C615D]">{bill.due_date}</td>
                          <td className="p-3 text-right font-bold text-[#1D1F1E]">
                            {formatMoney(bill.amount_local, bill.currency_local)}
                          </td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                isPaid
                                  ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                                  : 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                              }`}
                            >
                              {bill.status}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            {!isPaid ? (
                              <button
                                type="button"
                                data-testid="record-payment-btn"
                                disabled={recordingPaymentBillId === bill.id}
                                onClick={() => handleRecordBillPayment(bill.id)}
                                className="px-2.5 py-1 rounded-lg bg-[#0E7A55] hover:bg-[#0A6346] text-white text-[11px] font-semibold transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                              >
                                {recordingPaymentBillId === bill.id ? 'Clearing…' : 'Record Payment Clearance'}
                              </button>
                            ) : (
                              <span className="text-[11px] font-mono text-[#0A6346]">
                                {bill.payment_clearance_ref || 'CLEARED'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>

    {/* ----------------- S61: Handover Snagging Audit & Builder Defect Liability Manager ----------------- */}
    <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <ClipboardCheck className="w-4 h-4 text-[#0E7A55]" />
            <h4 className="font-bold text-sm text-[#1D1F1E]">Handover Snagging Audit &amp; Builder Defect Liability Desk</h4>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
              S61 RERA Defect Audit
            </span>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            Itemized civil, MEP, and architectural snag inspection, photographic evidence, and statutory developer defect liability tracking.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
            Status: {snaggingReport ? humanize(snaggingReport.status) : 'Pending Inspection'}
          </span>
          <button
            type="button"
            data-testid="log-sample-snags-btn"
            disabled={loggingSnags || snaggingLoading}
            onClick={handleLogSampleSnags}
            className="py-2 px-3 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] text-[#0A6346] border border-[#AFD5C6] text-xs font-bold flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
          >
            <Plus className={`w-3.5 h-3.5 ${loggingSnags ? 'animate-spin' : ''}`} />
            <span>Log Snags Audit</span>
          </button>
          <button
            type="button"
            data-testid="signoff-snags-btn"
            disabled={signingOffSnags || snaggingLoading}
            onClick={handleSignoffSnags}
            className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
          >
            <FileCheck2 className={`w-3.5 h-3.5 ${signingOffSnags ? 'animate-spin' : ''}`} />
            <span>{signingOffSnags ? 'Completing…' : 'Sign Off Rectification'}</span>
          </button>
        </div>
      </div>

      {snaggingLoading && (
        <div className="text-xs text-[#5C615D] py-4 text-center">Loading handover snagging audit report…</div>
      )}

      {snaggingError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {snaggingError}
        </div>
      )}

      {snaggingReport && Array.isArray(snaggingReport.snags_data) && (
        <div className="space-y-4">
          {/* Snag Counts Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
            <div>
              <span className="text-[#5C615D] block text-[11px]">Total Snags Logged</span>
              <span className="font-bold text-[#1D1F1E] text-sm">{snaggingReport.snags_total_count} items</span>
            </div>
            <div>
              <span className="text-[#5C615D] block text-[11px]">Resolved &amp; Rectified</span>
              <span className="font-bold text-[#0A6346] text-sm">{snaggingReport.snags_resolved_count} items</span>
            </div>
            <div>
              <span className="text-[#5C615D] block text-[11px]">Critical Defects</span>
              <span className="font-bold text-[#C03A2B] text-sm">{snaggingReport.critical_snags_count} critical</span>
            </div>
            <div>
              <span className="text-[#5C615D] block text-[11px]">RERA Defect Liability</span>
              <span className="font-bold text-[#0E7A55] text-sm">
                {snaggingReport.rera_defect_liability_active ? 'Active (5-Year Statutory)' : 'Expired'}
              </span>
            </div>
          </div>

          {/* Snag Items List */}
          <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
            <h5 className="font-bold text-xs text-[#1D1F1E] uppercase tracking-wider">Itemized Defect Log</h5>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {snaggingReport.snags_data && snaggingReport.snags_data.length > 0 ? (
                snaggingReport.snags_data.map((snag) => (
                  <div key={snag.id} className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl flex items-start justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[9.5px] font-bold uppercase ${
                            snag.severity === 'critical'
                              ? 'bg-[#FBE9E6] text-[#C03A2B] border border-[#E7BDB7]'
                              : snag.severity === 'major'
                              ? 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                              : 'bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]'
                          }`}
                        >
                          {snag.severity}
                        </span>
                        <strong className="text-[#1D1F1E]">{snag.title}</strong>
                      </div>
                      <span className="text-[11px] text-[#5C615D] block">
                        Location: {snag.location} · Category: {snag.category}
                      </span>
                      {snag.contractor_response && (
                        <p className="text-[11px] italic text-[#4A4F4C]">
                          Developer Response: {snag.contractor_response}
                        </p>
                      )}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase shrink-0 ${
                        snag.status === 'verified_resolved'
                          ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                          : 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                      }`}
                    >
                      {humanize(snag.status)}
                    </span>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-[#5C615D] text-xs">No defect items recorded.</div>
              )}
            </div>
          </div>

          {/* Sign-off Status */}
          <div className="grid grid-cols-2 gap-3 p-3.5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#5C615D]">Contractor Sign-off:</span>
              <span className={`font-semibold ${snaggingReport.contractor_signoff ? 'text-[#0A6346]' : 'text-[#8A5200]'}`}>
                {snaggingReport.contractor_signoff ? 'Signed & Confirmed' : 'Pending'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#5C615D]">Buyer Final Sign-off:</span>
              <span className={`font-semibold ${snaggingReport.buyer_signoff ? 'text-[#0A6346]' : 'text-[#8A5200]'}`}>
                {snaggingReport.buyer_signoff ? 'Signed & Confirmed' : 'Pending'}
              </span>
            </div>
          </div>

          {/* Statutory Honesty Disclaimer */}
          <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
            <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{snaggingReport.disclaimer}</p>
          </div>
        </div>
      )}
    </div>

    {showSpecialistDesks ? (
      <>
        {/* ----------------- S84: Construction Defect Latent Warranty & Contractor Retention Escrow Desk ----------------- */}
        <div data-testid="defect-warranty-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                  Slice S84
                </span>
                <h3 className="font-bold text-sm text-[#1D1F1E]">Construction Defect Latent Warranty &amp; Contractor Retention Escrow Desk</h3>
              </div>
              <p className="text-xs text-[#5C615D] mt-0.5">
                10-Year Decennial liability certification, RICS structural snagging audit clearance, and licensed bank retention escrow release.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                Status: {defectWarranty ? humanize(defectWarranty.status) : 'Retention Released'}
              </span>
              <button
                type="button"
                data-testid="certify-retention-release-btn"
                disabled={updatingDefectWarranty || defectWarrantyLoading}
                onClick={handleCertifyRetentionRelease}
                className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
              >
                <Award className={`w-3.5 h-3.5 ${updatingDefectWarranty ? 'animate-spin' : ''}`} />
                <span>{updatingDefectWarranty ? 'Certifying…' : 'Certify & Release Escrow Retention'}</span>
              </button>
            </div>
          </div>

          {defectWarrantyLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading defect warranty desk…</div>}
          {defectWarrantyError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {defectWarrantyError}
            </div>
          )}

          {defectWarranty && typeof defectWarranty.retention_escrow_amount_usd === 'number' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Primary Contractor</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{defectWarranty.contractor_name}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{defectWarranty.decennial_liability_years}-Year Decennial Liability</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Retention Escrow Amount</span>
                  <span className="font-bold text-[#0A6346] text-xs truncate block">${defectWarranty.retention_escrow_amount_usd.toLocaleString()}</span>
                  <span className="text-[10px] text-[#5C615D]">{defectWarranty.retention_pct}% Statutory Escrow Hold</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Snagging &amp; Release Status</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{defectWarranty.snagging_audit_cleared ? 'Audit Cleared' : 'Pending Audit'}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{defectWarranty.retention_released ? 'Escrow Released' : 'Funds Retained'}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Decennial Certificate No</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{defectWarranty.warranty_certificate_number || 'DEC-POLICY-PENDING'}</span>
                  <span className="text-[10px] text-[#5C615D]">Valid until {defectWarranty.defects_liability_end_date}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{defectWarranty.statutory_disclaimer}</p>
              </div>
            </div>
          )}
        </div>

        {/* ----------------- S87: Off-Plan Developer Delayed Handover Statutory Compensation Desk ----------------- */}
        <div data-testid="delayed-handover-compensation-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="font-bold text-xs text-[#1D1F1E]">Off-Plan Developer Delayed Handover Statutory Compensation &amp; Liquidated Damages Escrow Desk</h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5F3EC] text-[#0A6346]">S87</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D]">
                  {delayedHandoverCompensation ? humanize(delayedHandoverCompensation.status) : 'Claim Lodged'}
                </span>
              </div>
              <p className="text-[11px] text-[#5C615D] mt-0.5">
                Contractual vs actual handover date, 9% statutory penal interest, RERA compensation notice, and escrow offset.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => dealRoomId && void loadDelayedHandoverCompensation(dealRoomId)}
                className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
                aria-label="Refresh delayed handover compensation desk"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${delayedHandoverCompensationLoading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                data-testid="settle-delay-comp-btn"
                disabled={updatingDelayedHandoverCompensation || delayedHandoverCompensationLoading}
                onClick={handleAcknowledgeCompensationSettlement}
                className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
              >
                <Handshake className={`w-3.5 h-3.5 ${updatingDelayedHandoverCompensation ? 'animate-spin' : ''}`} />
                <span>{updatingDelayedHandoverCompensation ? 'Settling…' : 'Acknowledge & Settle Escrow Offset'}</span>
              </button>
            </div>
          </div>

          {delayedHandoverCompensationLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading delayed handover compensation desk…</div>}
          {delayedHandoverCompensationError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {delayedHandoverCompensationError}
            </div>
          )}

          {delayedHandoverCompensation && typeof delayedHandoverCompensation.accumulated_compensation_usd === 'number' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Handover Timeline &amp; Delay</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{delayedHandoverCompensation.delay_months} Months Delayed</span>
                  <span className="text-[10px] text-[#5C615D]">{delayedHandoverCompensation.contractual_completion_date} &rarr; {delayedHandoverCompensation.projected_actual_handover_date}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Statutory Penal Compensation</span>
                  <span className="font-bold text-[#0A6346] text-xs truncate block">${delayedHandoverCompensation.accumulated_compensation_usd.toLocaleString()}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{delayedHandoverCompensation.statutory_penal_rate_annual_pct}% p.a. Penal Rate</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">RERA Regulatory Notice</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{delayedHandoverCompensation.rera_notice_reference}</span>
                  <span className="text-[10px] text-[#5C615D] truncate block">{delayedHandoverCompensation.escrow_retention_depository_bank}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Settlement &amp; Disbursement</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{delayedHandoverCompensation.developer_settlement_acknowledged ? 'Developer Acknowledged' : 'Pending Settlement'}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{delayedHandoverCompensation.compensation_disbursed_to_buyer ? 'Credited to Buyer' : 'Pending Escrow Release'}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{delayedHandoverCompensation.statutory_disclaimer}</p>
              </div>
            </div>
          )}
        </div>
      </>
    ) : (
      <button
        type="button"
        onClick={() => onExpandSpecialistDesks()}
        className="w-full py-3 px-4 rounded-2xl border border-dashed border-[#D4D0C7] bg-[#F7F6F3] hover:bg-[#ECEAE4] text-xs font-semibold text-[#4A4F4C] transition-colors"
      >
        + Expand Optional Specialist Desks (Defect Warranty Retention, Delayed Handover Compensation)
      </button>
    )}
  </>
);
