import React from 'react';
import {
  CheckCircle2,
  FileSpreadsheet,
  Landmark,
  X,
} from 'lucide-react';
import type {
  RepatriationDeskRecord,
  StatutoryChallanPackResponse,
} from '../../../types/api';

interface RepatriationModalsProps {
  showRepatModal: boolean;
  setShowRepatModal: (open: boolean) => void;
  repatRecord: RepatriationDeskRecord | null;
  repatUpdateError: string | null;
  repatStatusInput: string;
  setRepatStatusInput: (val: string) => void;
  remittanceCurrencyInput: string;
  setRemittanceCurrencyInput: (val: string) => void;
  acqDateInput: string;
  setAcqDateInput: (val: string) => void;
  acqCostInput: number;
  setAcqCostInput: (val: number) => void;
  saleDateInput: string;
  setSaleDateInput: (val: string) => void;
  salePriceInput: number;
  setSalePriceInput: (val: number) => void;
  applicableTaxRateInput: number;
  setApplicableTaxRateInput: (val: number) => void;
  sec195TdsInput: number;
  setSec195TdsInput: (val: number) => void;
  caNameInput: string;
  setCaNameInput: (val: string) => void;
  caUdinInput: string;
  setCaUdinInput: (val: string) => void;
  form15caAckInput: string;
  setForm15caAckInput: (val: string) => void;
  form15caDateInput: string;
  setForm15caDateInput: (val: string) => void;
  adBankNameInput: string;
  setAdBankNameInput: (val: string) => void;
  adBankBranchInput: string;
  setAdBankBranchInput: (val: string) => void;
  remittanceFxRateInput: number;
  setRemittanceFxRateInput: (val: number) => void;
  repatSubmitting: boolean;
  handleUpdateRepatriation: (e: React.FormEvent) => void;

  showChallanModal: boolean;
  setShowChallanModal: (open: boolean) => void;
  challanPack: StatutoryChallanPackResponse | null;
}

/**
 * Modals for Capital Gains & 15CA/CB Repatriation updates (S48) and Statutory Challan Pack (S53).
 */
export const RepatriationModals: React.FC<RepatriationModalsProps> = ({
  showRepatModal,
  setShowRepatModal,
  repatRecord,
  repatUpdateError,
  repatStatusInput,
  setRepatStatusInput,
  remittanceCurrencyInput,
  setRemittanceCurrencyInput,
  acqDateInput,
  setAcqDateInput,
  acqCostInput,
  setAcqCostInput,
  saleDateInput,
  setSaleDateInput,
  salePriceInput,
  setSalePriceInput,
  applicableTaxRateInput,
  setApplicableTaxRateInput,
  sec195TdsInput,
  setSec195TdsInput,
  caNameInput,
  setCaNameInput,
  caUdinInput,
  setCaUdinInput,
  form15caAckInput,
  setForm15caAckInput,
  form15caDateInput,
  setForm15caDateInput,
  adBankNameInput,
  setAdBankNameInput,
  adBankBranchInput,
  setAdBankBranchInput,
  remittanceFxRateInput,
  setRemittanceFxRateInput,
  repatSubmitting,
  handleUpdateRepatriation,
  showChallanModal,
  setShowChallanModal,
  challanPack,
}) => (
  <>
    {/* Update Repatriation & Tax Modal (S48) */}
    {showRepatModal && (
      <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 my-8">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
            <div className="flex items-center space-x-2">
              <Landmark className="w-5 h-5 text-[#0E7A55]" />
              <h3 className="font-bold text-base text-[#1D1F1E]">Update Capital Gains &amp; 15CA/CB Repatriation</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowRepatModal(false)}
              aria-label="Close modal"
              className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {repatUpdateError && (
            <div className="p-2.5 bg-[#FBE9E6] border border-[#F3C5BE] rounded-xl text-xs text-[#C03A2B]">
              {repatUpdateError}
            </div>
          )}

          <form onSubmit={handleUpdateRepatriation} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Repatriation Status
                </label>
                <select
                  value={repatStatusInput}
                  onChange={(e) => setRepatStatusInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                >
                  <option value="draft">Draft / Planning</option>
                  <option value="ca_certification_pending">Form 15CB CA Pending</option>
                  <option value="form_15ca_filed">Form 15CA E-Filed</option>
                  <option value="bank_cleared">AD Bank Approved</option>
                  <option value="remitted">Outward Remittance Completed</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Remittance Target Currency
                </label>
                <select
                  value={remittanceCurrencyInput}
                  onChange={(e) => setRemittanceCurrencyInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                >
                  <option value="USD">USD (US Dollar)</option>
                  <option value="AED">AED (UAE Dirham)</option>
                  <option value="GBP">GBP (British Pound)</option>
                  <option value="EUR">EUR (Euro)</option>
                  <option value="SGD">SGD (Singapore Dollar)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Acquisition Date
                </label>
                <input
                  type="date"
                  value={acqDateInput}
                  onChange={(e) => setAcqDateInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Acquisition Cost ({repatRecord?.currency || 'INR'}) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={acqCostInput}
                  onChange={(e) => setAcqCostInput(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Sale / Liquidation Date
                </label>
                <input
                  type="date"
                  value={saleDateInput}
                  onChange={(e) => setSaleDateInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Projected Sale Price ({repatRecord?.currency || 'INR'}) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={salePriceInput}
                  onChange={(e) => setSalePriceInput(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Applicable CGT Rate (%) (e.g. 12.5 for LTCG)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={applicableTaxRateInput}
                  onChange={(e) => setApplicableTaxRateInput(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Section 195 TDS Rate (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={sec195TdsInput}
                  onChange={(e) => setSec195TdsInput(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  CA Name / Firm (Form 15CB)
                </label>
                <input
                  type="text"
                  placeholder="e.g. R. Sharma & Co., Chartered Accountants"
                  value={caNameInput}
                  onChange={(e) => setCaNameInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  CA UDIN Number
                </label>
                <input
                  type="text"
                  placeholder="UDIN #"
                  value={caUdinInput}
                  onChange={(e) => setCaUdinInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Form 15CA E-Filing Ack #
                </label>
                <input
                  type="text"
                  placeholder="e.g. 15CA-2026-MUM-992140"
                  value={form15caAckInput}
                  onChange={(e) => setForm15caAckInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  15CA Filing Date
                </label>
                <input
                  type="date"
                  value={form15caDateInput}
                  onChange={(e) => setForm15caDateInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  AD Bank Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. HDFC Bank"
                  value={adBankNameInput}
                  onChange={(e) => setAdBankNameInput(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Branch Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Fort, Mumbai"
                  value={adBankBranchInput}
                  onChange={(e) => setAdBankBranchInput(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Remittance FX Rate
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="e.g. 86.5"
                  value={remittanceFxRateInput}
                  onChange={(e) => setRemittanceFxRateInput(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-[#E8E6E1]">
              <button
                type="button"
                onClick={() => setShowRepatModal(false)}
                className="py-2 px-4 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={repatSubmitting}
                className="py-2 px-4 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all"
              >
                {repatSubmitting ? 'Saving...' : 'Save Repatriation Terms'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )}

    {/* Statutory Form 15CA/CB Challan Pack Modal (S53) */}
    {showChallanModal && challanPack && Array.isArray(challanPack.schedule_fields) && (
      <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
            <div className="flex items-center space-x-2">
              <FileSpreadsheet className="w-5 h-5 text-[#0E7A55]" />
              <div>
                <h3 className="font-bold text-base text-[#1D1F1E]">Statutory Form 15CA/CB Challan Pack</h3>
                <span className="text-xs text-[#5C615D]">{challanPack.statutory_form_number} · {challanPack.applicable_section}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowChallanModal(false)}
              aria-label="Close modal"
              className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3] focus:ring-2 focus:ring-[#0E7A55]/20"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl text-xs text-[#5C615D]">
            <p className="leading-relaxed">{challanPack.statutory_disclaimer}</p>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-xs text-[#1D1F1E] uppercase tracking-wider">Statutory Schedule Fields</h4>
            <div className="space-y-2">
              {challanPack.schedule_fields.map((f, i) => (
                <div key={i} className="p-3 rounded-xl bg-white border border-[#E8E6E1] text-xs space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[#1D1F1E]">{f.field_name}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">{f.field_code}</span>
                  </div>
                  <div className="font-mono font-semibold text-[#0A6346]">{f.field_value}</div>
                  <p className="text-[11px] text-[#5C615D]">{f.guidance_note}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#E8E6E1]">
            <h4 className="font-bold text-xs text-[#1D1F1E] uppercase tracking-wider">Chartered Accountant UDIN Checklist</h4>
            <ul className="space-y-1.5 text-xs text-[#5C615D]">
              {challanPack.udin_validation_checklist.map((c, i) => (
                <li key={i} className="flex items-center space-x-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0A6346] flex-shrink-0" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-[#E8E6E1] flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print Challan Schedule"
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-[#E8E6E1] text-[#1D1F1E] hover:bg-[#F7F6F3] transition-all focus:ring-2 focus:ring-[#0E7A55]/20"
            >
              Print Challan Schedule
            </button>
            <button
              type="button"
              onClick={() => setShowChallanModal(false)}
              aria-label="Done"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#0E7A55] text-white hover:bg-[#0A6346] transition-all focus:ring-2 focus:ring-[#0E7A55]/20"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    )}
  </>
);
