import React from 'react';
import {
  Stamp,
  X,
  Loader2,
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
} from 'lucide-react';
import {
  AttestationMilestone,
  PoADraftResponse,
  PoAMilestoneStatus,
} from '../../../types/api';

interface PoAModalsProps {
  showDraftModal: boolean;
  setShowDraftModal: (v: boolean) => void;
  draftError: string | null;
  draftResult: PoADraftResponse | null;
  setDraftResult: (v: PoADraftResponse | null) => void;
  onGenerateDraft: (e: React.FormEvent) => Promise<void>;
  grantorName: string;
  setGrantorName: (v: string) => void;
  grantorPassport: string;
  setGrantorPassport: (v: string) => void;
  grantorAddress: string;
  setGrantorAddress: (v: string) => void;
  overseasCity: string;
  setOverseasCity: (v: string) => void;
  overseasCountry: string;
  setOverseasCountry: (v: string) => void;
  attorneyName: string;
  setAttorneyName: (v: string) => void;
  attorneyId: string;
  setAttorneyId: (v: string) => void;
  attorneyAddress: string;
  setAttorneyAddress: (v: string) => void;
  propertyTitle: string;
  setPropertyTitle: (v: string) => void;
  propertyCity: string;
  setPropertyCity: (v: string) => void;
  legalDescription: string;
  setLegalDescription: (v: string) => void;
  targetRegistry: string;
  setTargetRegistry: (v: string) => void;
  drafting: boolean;
  copiedDeed: boolean;
  onCopyDeed: () => void;
  editingMilestone: AttestationMilestone | null;
  setEditingMilestone: (v: AttestationMilestone | null) => void;
  milestoneStatusInput: PoAMilestoneStatus;
  setMilestoneStatusInput: (v: PoAMilestoneStatus) => void;
  referenceNumberInput: string;
  setReferenceNumberInput: (v: string) => void;
  updatingMilestone: boolean;
  onSaveMilestone: () => Promise<void>;
}

export const PoAModals: React.FC<PoAModalsProps> = ({
  showDraftModal,
  setShowDraftModal,
  draftError,
  draftResult,
  setDraftResult,
  onGenerateDraft,
  grantorName,
  setGrantorName,
  grantorPassport,
  setGrantorPassport,
  grantorAddress,
  setGrantorAddress,
  overseasCity,
  setOverseasCity,
  overseasCountry,
  setOverseasCountry,
  attorneyName,
  setAttorneyName,
  attorneyId,
  setAttorneyId,
  attorneyAddress,
  setAttorneyAddress,
  propertyTitle,
  setPropertyTitle,
  propertyCity,
  setPropertyCity,
  legalDescription,
  setLegalDescription,
  targetRegistry,
  setTargetRegistry,
  drafting,
  copiedDeed,
  onCopyDeed,
  editingMilestone,
  setEditingMilestone,
  milestoneStatusInput,
  setMilestoneStatusInput,
  referenceNumberInput,
  setReferenceNumberInput,
  updatingMilestone,
  onSaveMilestone,
}) => (
  <>
    {showDraftModal && (
      <div className="fixed inset-0 z-50 bg-[#1D1F1E]/50 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200">
          <div className="p-6 border-b border-[#E8E6E1] flex items-center justify-between shrink-0">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <Stamp className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-[#1D1F1E] text-base">
                  Draft Special Power of Attorney (Property Acquisition Only)
                </h3>
              </div>
              <p className="text-xs text-[#5C615D]">
                Single-purpose deed scaffolding with mandatory negative covenants protecting against unintended liabilities.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDraftModal(false)}
              className="p-2 rounded-xl hover:bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto space-y-5 text-xs">
            {draftError && (
              <div role="alert" className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B]">
                {draftError}
              </div>
            )}

            {!draftResult ? (
              <form onSubmit={onGenerateDraft} className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-bold text-[#1D1F1E] border-b border-[#E8E6E1] pb-1">
                    1. Principal / Grantor Details (Overseas Buyer)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="grantor-name" className="block text-[#5C615D] mb-1 font-medium">Full Name (as per Passport) *</label>
                      <input
                        id="grantor-name"
                        type="text"
                        required
                        value={grantorName}
                        onChange={(e) => setGrantorName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                      />
                    </div>
                    <div>
                      <label htmlFor="grantor-passport" className="block text-[#5C615D] mb-1 font-medium">Passport Number *</label>
                      <input
                        id="grantor-passport"
                        type="text"
                        required
                        value={grantorPassport}
                        onChange={(e) => setGrantorPassport(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="grantor-address" className="block text-[#5C615D] mb-1 font-medium">Foreign Residential Address *</label>
                      <input
                        id="grantor-address"
                        type="text"
                        required
                        value={grantorAddress}
                        onChange={(e) => setGrantorAddress(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                      />
                    </div>
                    <div>
                      <label htmlFor="overseas-city" className="block text-[#5C615D] mb-1 font-medium">Overseas City *</label>
                      <input
                        id="overseas-city"
                        type="text"
                        required
                        value={overseasCity}
                        onChange={(e) => setOverseasCity(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                      />
                    </div>
                    <div>
                      <label htmlFor="overseas-country" className="block text-[#5C615D] mb-1 font-medium">Overseas Country Code *</label>
                      <select
                        id="overseas-country"
                        value={overseasCountry}
                        onChange={(e) => setOverseasCountry(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                      >
                        <option value="AE">UAE</option>
                        <option value="GB">United Kingdom</option>
                        <option value="US">United States</option>
                        <option value="SG">Singapore</option>
                        <option value="CA">Canada</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-bold text-[#1D1F1E] border-b border-[#E8E6E1] pb-1">
                    2. Attorney-in-Fact Details (Representative in Target Jurisdiction)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="attorney-name" className="block text-[#5C615D] mb-1 font-medium">Full Name *</label>
                      <input
                        id="attorney-name"
                        type="text"
                        required
                        value={attorneyName}
                        onChange={(e) => setAttorneyName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                      />
                    </div>
                    <div>
                      <label htmlFor="attorney-id" className="block text-[#5C615D] mb-1 font-medium">ID / Aadhaar Number *</label>
                      <input
                        id="attorney-id"
                        type="text"
                        required
                        value={attorneyId}
                        onChange={(e) => setAttorneyId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="attorney-address" className="block text-[#5C615D] mb-1 font-medium">Domestic Address in India *</label>
                      <input
                        id="attorney-address"
                        type="text"
                        required
                        value={attorneyAddress}
                        onChange={(e) => setAttorneyAddress(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-bold text-[#1D1F1E] border-b border-[#E8E6E1] pb-1">
                    3. Property Schedule & Target Registration Jurisdiction
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="prop-title" className="block text-[#5C615D] mb-1 font-medium">Property Name *</label>
                      <input
                        id="prop-title"
                        type="text"
                        required
                        value={propertyTitle}
                        onChange={(e) => setPropertyTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                      />
                    </div>
                    <div>
                      <label htmlFor="prop-city" className="block text-[#5C615D] mb-1 font-medium">City *</label>
                      <input
                        id="prop-city"
                        type="text"
                        required
                        value={propertyCity}
                        onChange={(e) => setPropertyCity(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="legal-desc" className="block text-[#5C615D] mb-1 font-medium">Full Legal Description (Survey No., Unit, Building) *</label>
                      <input
                        id="legal-desc"
                        type="text"
                        required
                        value={legalDescription}
                        onChange={(e) => setLegalDescription(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="target-reg" className="block text-[#5C615D] mb-1 font-medium">Target Sub-Registrar / Registration Authority *</label>
                      <input
                        id="target-reg"
                        type="text"
                        required
                        value={targetRegistry}
                        onChange={(e) => setTargetRegistry(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-3">
                  <button
                    type="submit"
                    disabled={drafting}
                    className="px-5 py-2.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-[#FFFFFF] font-semibold flex items-center space-x-2 focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    {drafting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Generate Special PoA Deed</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-[#E5F3EC] p-3 rounded-xl border border-[#AFD5C6]">
                  <div className="flex items-center space-x-2 text-[#0A6346] font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Special PoA Deed Generated ({draftResult.draft_id})</span>
                  </div>
                  <button
                    type="button"
                    onClick={onCopyDeed}
                    className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#AFD5C6] text-[#0A6346] font-bold flex items-center space-x-1 hover:bg-[#F7F6F3] focus:ring-2 focus:ring-[#0E7A55]"
                    aria-label="Copy deed text to clipboard"
                  >
                    {copiedDeed ? <Check className="w-3.5 h-3.5 text-[#0A6346]" /> : <Copy className="w-3.5 h-3.5 text-[#0A6346]" />}
                    <span>{copiedDeed ? 'Copied' : 'Copy Deed Text'}</span>
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-[#8A5200] space-y-1">
                  <span className="font-bold flex items-center space-x-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#8A5200]" />
                    <span>Mandatory Protective Covenants Enforced:</span>
                  </span>
                  <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                    {draftResult.negative_covenants.map((cov, idx) => (
                      <li key={idx}>{cov}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1">
                  <label htmlFor="deed-text-view" className="block text-[11px] font-semibold text-[#5C615D]">Deed Scaffolding Text</label>
                  <textarea
                    id="deed-text-view"
                    readOnly
                    rows={12}
                    value={draftResult.deed_text}
                    className="w-full font-mono text-[11px] p-3 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                  />
                </div>

                <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                  <span className="font-bold text-[#1D1F1E]">Execution Checklist:</span>
                  <ul className="list-decimal list-inside space-y-0.5 text-[#5C615D] text-[11px]">
                    {draftResult.statutory_compliance_checklist.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setDraftResult(null)}
                    className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-[#4A4F4C] hover:bg-[#E8E6E1] font-semibold focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    Back to Edit Form
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDraftModal(false)}
                    className="px-4 py-2 rounded-xl bg-[#0E7A55] text-[#FFFFFF] font-semibold hover:bg-[#0A6346] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    )}

    {editingMilestone && (
      <div className="fixed inset-0 z-50 bg-[#1D1F1E]/50 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between border-b border-[#E8E6E1] pb-3">
            <h3 className="font-bold text-sm text-[#1D1F1E]">
              Update Milestone: {editingMilestone.title}
            </h3>
            <button
              type="button"
              onClick={() => setEditingMilestone(null)}
              className="p-1.5 rounded-lg hover:bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label htmlFor="ms-status" className="block text-[#5C615D] mb-1 font-medium">Status</label>
              <select
                id="ms-status"
                value={milestoneStatusInput}
                onChange={(e) => setMilestoneStatusInput(e.target.value as PoAMilestoneStatus)}
                className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="submitted">Submitted</option>
                <option value="verified">Verified / Completed</option>
                <option value="rejected">Rejected / Needs Resubmission</option>
              </select>
            </div>

            <div>
              <label htmlFor="ms-ref" className="block text-[#5C615D] mb-1 font-medium">
                Reference / Challan / Air Waybill Number (Optional)
              </label>
              <input
                id="ms-ref"
                type="text"
                placeholder="e.g. DXB-NOTARY-8821 or DHL-1928381"
                value={referenceNumberInput}
                onChange={(e) => setReferenceNumberInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-2 border-t border-[#E8E6E1]">
            <button
              type="button"
              onClick={() => setEditingMilestone(null)}
              className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-[#4A4F4C] hover:bg-[#E8E6E1] text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={updatingMilestone}
              onClick={onSaveMilestone}
              className="px-4 py-2 rounded-xl bg-[#0E7A55] text-[#FFFFFF] hover:bg-[#0A6346] text-xs font-semibold flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55]"
            >
              {updatingMilestone && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save Milestone</span>
            </button>
          </div>
        </div>
      </div>
    )}
  </>
);
