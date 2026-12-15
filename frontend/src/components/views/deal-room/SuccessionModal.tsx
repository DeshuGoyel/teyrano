import React from 'react';
import { AlertCircle, Scale, X } from 'lucide-react';

interface SuccessionModalProps {
  showSuccessionModal: boolean;
  setShowSuccessionModal: (open: boolean) => void;
  succUpdateError: string | null;
  succStatusInput: string;
  setSuccStatusInput: (val: string) => void;
  succJurisdictionInput: string;
  setSuccJurisdictionInput: (val: string) => void;
  succAuthorityInput: string;
  setSuccAuthorityInput: (val: string) => void;
  succWillRefInput: string;
  setSuccWillRefInput: (val: string) => void;
  succRegDateInput: string;
  setSuccRegDateInput: (val: string) => void;
  succPrimaryNameInput: string;
  setSuccPrimaryNameInput: (val: string) => void;
  succPrimaryAllocInput: number;
  setSuccPrimaryAllocInput: (val: number) => void;
  succPrimaryRelInput: string;
  setSuccPrimaryRelInput: (val: string) => void;
  succContingentAllocInput: number;
  setSuccContingentAllocInput: (val: number) => void;
  succContingentNameInput: string;
  setSuccContingentNameInput: (val: string) => void;
  succExecutorNameInput: string;
  setSuccExecutorNameInput: (val: string) => void;
  succExecutorContactInput: string;
  setSuccExecutorContactInput: (val: string) => void;
  succCustodyLocationInput: string;
  setSuccCustodyLocationInput: (val: string) => void;
  succWitnessCountInput: number;
  setSuccWitnessCountInput: (val: number) => void;
  succIsNotarizedInput: boolean;
  setSuccIsNotarizedInput: (val: boolean) => void;
  succSubmitting: boolean;
  handleUpdateSuccession: (e: React.FormEvent) => void;
}

/**
 * Modal for updating cross-border estate succession & will registration details (S49).
 */
export const SuccessionModal: React.FC<SuccessionModalProps> = ({
  showSuccessionModal,
  setShowSuccessionModal,
  succUpdateError,
  succStatusInput,
  setSuccStatusInput,
  succJurisdictionInput,
  setSuccJurisdictionInput,
  succAuthorityInput,
  setSuccAuthorityInput,
  succWillRefInput,
  setSuccWillRefInput,
  succRegDateInput,
  setSuccRegDateInput,
  succPrimaryNameInput,
  setSuccPrimaryNameInput,
  succPrimaryAllocInput,
  setSuccPrimaryAllocInput,
  succPrimaryRelInput,
  setSuccPrimaryRelInput,
  succContingentAllocInput,
  setSuccContingentAllocInput,
  succContingentNameInput,
  setSuccContingentNameInput,
  succExecutorNameInput,
  setSuccExecutorNameInput,
  succExecutorContactInput,
  setSuccExecutorContactInput,
  succCustodyLocationInput,
  setSuccCustodyLocationInput,
  succWitnessCountInput,
  setSuccWitnessCountInput,
  succIsNotarizedInput,
  setSuccIsNotarizedInput,
  succSubmitting,
  handleUpdateSuccession,
}) => {
  if (!showSuccessionModal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
          <div className="flex items-center space-x-2">
            <Scale className="w-5 h-5 text-[#0E7A55]" />
            <h3 className="font-bold text-base text-[#1D1F1E]">Update Cross-Border Will &amp; Succession</h3>
          </div>
          <button
            type="button"
            onClick={() => setShowSuccessionModal(false)}
            aria-label="Close modal"
            className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 bg-[#E5F3EC]/40 border border-[#AFD5C6] rounded-xl text-xs text-[#0A6346] leading-relaxed">
          <strong>Statutory Recordkeeping:</strong> Record registered testamentary instruments, beneficiary quotas, and accredited custody vaults across cross-border jurisdictions.
        </div>

        {succUpdateError && (
          <div className="p-3 bg-[#FBE9E6] border border-[#F3C5BE] rounded-xl text-xs text-[#C03A2B] flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{succUpdateError}</span>
          </div>
        )}

        <form onSubmit={handleUpdateSuccession} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Will Registration Status
              </label>
              <select
                value={succStatusInput}
                onChange={(e) => setSuccStatusInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              >
                <option value="draft">Drafting / Pre-Registration</option>
                <option value="will_drafted">Will Executed &amp; Witnessed</option>
                <option value="registered_with_authority">Registered with Authority</option>
                <option value="probate_ready">Probate Dossier Ready</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Governing Jurisdiction
              </label>
              <select
                value={succJurisdictionInput}
                onChange={(e) => setSuccJurisdictionInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              >
                <option value="AE_DIFC">AE — DIFC Non-Muslim Wills</option>
                <option value="IN_SUB_REGISTRAR">IN — Sub-Registrar Registered Will</option>
                <option value="GB_PROBATE">GB — UK Common Law Testamentary</option>
                <option value="US_ESTATE">US — Common Law Estate Trust</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
              Registry Authority / Court
            </label>
            <input
              type="text"
              placeholder="e.g. DIFC Wills Service Centre, Dubai"
              value={succAuthorityInput}
              onChange={(e) => setSuccAuthorityInput(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Will Registration Reference
              </label>
              <input
                type="text"
                placeholder="e.g. DIFC-WSC-2026-9812"
                value={succWillRefInput}
                onChange={(e) => setSuccWillRefInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Registration Date
              </label>
              <input
                type="date"
                value={succRegDateInput}
                onChange={(e) => setSuccRegDateInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
          </div>

          <div className="border-t border-[#E8E6E1] pt-3">
            <span className="text-[11px] font-bold text-[#0E7A55] uppercase block mb-2">
              Beneficiaries &amp; Asset Allocation
            </span>
            <div className="grid grid-cols-3 gap-2 mb-2">
              <div className="col-span-2">
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Primary Beneficiary Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Priya Sharma"
                  value={succPrimaryNameInput}
                  onChange={(e) => setSuccPrimaryNameInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Allocation (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={succPrimaryAllocInput}
                  onChange={(e) => setSuccPrimaryAllocInput(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Relationship
                </label>
                <input
                  type="text"
                  placeholder="e.g. Spouse / Child / Sibling"
                  value={succPrimaryRelInput}
                  onChange={(e) => setSuccPrimaryRelInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Contingent (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={succContingentAllocInput}
                  onChange={(e) => setSuccContingentAllocInput(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
            </div>

            <div className="mt-2">
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Contingent Beneficiary Name
              </label>
              <input
                type="text"
                placeholder="e.g. Aarav Sharma"
                value={succContingentNameInput}
                onChange={(e) => setSuccContingentNameInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
          </div>

          <div className="border-t border-[#E8E6E1] pt-3">
            <span className="text-[11px] font-bold text-[#0E7A55] uppercase block mb-2">
              Legal Executor &amp; Custody Vault
            </span>
            <div className="grid grid-cols-2 gap-3 mb-2">
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Appointed Executor Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Emirates Legal Custody Partners LLP"
                  value={succExecutorNameInput}
                  onChange={(e) => setSuccExecutorNameInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Executor Contact Email / Phone
                </label>
                <input
                  type="text"
                  placeholder="e.g. probate@emirateslegal.ae"
                  value={succExecutorContactInput}
                  onChange={(e) => setSuccExecutorContactInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Custody Vault Location
              </label>
              <input
                type="text"
                placeholder="e.g. DIFC Registered Digital Vault & Physical Registry Box 44"
                value={succCustodyLocationInput}
                onChange={(e) => setSuccCustodyLocationInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
          </div>

          <div className="border-t border-[#E8E6E1] pt-3 grid grid-cols-2 gap-3 items-center">
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Witness Count
              </label>
              <input
                type="number"
                min="0"
                max="10"
                value={succWitnessCountInput}
                onChange={(e) => setSuccWitnessCountInput(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
            <div className="pt-4">
              <label className="flex items-center space-x-2 text-xs font-semibold text-[#1D1F1E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={succIsNotarizedInput}
                  onChange={(e) => setSuccIsNotarizedInput(e.target.checked)}
                  className="rounded border-[#D4D0C7] text-[#0E7A55] focus:ring-[#0E7A55]/20"
                />
                <span>Statutorily Notarized Instrument</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-[#E8E6E1]">
            <button
              type="button"
              onClick={() => setShowSuccessionModal(false)}
              className="py-2 px-4 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#5C615D] hover:bg-[#F7F6F3]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={succSubmitting}
              className="py-2 px-4 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all"
            >
              {succSubmitting ? 'Saving...' : 'Save Will & Beneficiaries'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
