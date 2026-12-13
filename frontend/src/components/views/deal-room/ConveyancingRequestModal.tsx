import React from 'react';
import { Scale, X } from 'lucide-react';

interface ConveyancingRequestModalProps {
  showConveyanceModal: boolean;
  setShowConveyanceModal: (open: boolean) => void;
  conveyanceServiceType: string;
  setConveyanceServiceType: (val: string) => void;
  conveyanceUrgency: 'standard' | 'priority';
  setConveyanceUrgency: (val: 'standard' | 'priority') => void;
  conveyanceNotes: string;
  setConveyanceNotes: (val: string) => void;
  conveyanceSubmitting: boolean;
  conveyanceFormError: string | null;
  handleSubmitConveyance: (e: React.FormEvent) => void;
}

/**
 * Modal for dispatching a licensed conveyancing / title search request.
 */
export const ConveyancingRequestModal: React.FC<ConveyancingRequestModalProps> = ({
  showConveyanceModal,
  setShowConveyanceModal,
  conveyanceServiceType,
  setConveyanceServiceType,
  conveyanceUrgency,
  setConveyanceUrgency,
  conveyanceNotes,
  setConveyanceNotes,
  conveyanceSubmitting,
  conveyanceFormError,
  handleSubmitConveyance,
}) => {
  if (!showConveyanceModal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
          <div className="flex items-center space-x-2">
            <Scale className="w-5 h-5 text-[#0E7A55]" />
            <h3 className="font-bold text-base text-[#1D1F1E]">Request Conveyancing / Title Search</h3>
          </div>
          <button
            type="button"
            onClick={() => setShowConveyanceModal(false)}
            aria-label="Close modal"
            className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 bg-[#E5F3EC]/40 border border-[#AFD5C6] rounded-xl text-xs text-[#0A6346] leading-relaxed">
          <strong>Licensed Partner Dispatch:</strong> Teyrano routes this request directly to accredited conveyancers and title attorneys. Reports are attached directly to this room.
        </div>

        <form onSubmit={handleSubmitConveyance} className="space-y-3.5 text-xs">
          <div>
            <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Service Scope *</label>
            <select
              value={conveyanceServiceType}
              onChange={(e) => setConveyanceServiceType(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
            >
              <option value="title_search">30-Year Sub-Registrar Title Search (₹9,500 / AED 450)</option>
              <option value="encumbrance_certificate">15-Year Encumbrance Certificate (₹4,500 / AED 300)</option>
              <option value="sale_agreement_drafting">Registered Sale Agreement Drafting (₹15,000 / AED 1,200)</option>
              <option value="full_conveyance_pack">Full Conveyancing &amp; Deed Registration Pack (₹24,000 / AED 1,800)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Turnaround Urgency</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConveyanceUrgency('standard')}
                className={`py-2 px-3 rounded-xl border text-left ${
                  conveyanceUrgency === 'standard'
                    ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346] font-bold'
                    : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#4A4F4C]'
                }`}
              >
                <span className="block">Standard (3–5 Days)</span>
                <span className="text-[10px] text-[#5C615D] block">Standard registry turnaround</span>
              </button>
              <button
                type="button"
                onClick={() => setConveyanceUrgency('priority')}
                className={`py-2 px-3 rounded-xl border text-left ${
                  conveyanceUrgency === 'priority'
                    ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346] font-bold'
                    : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#4A4F4C]'
                }`}
              >
                <span className="block">Priority (+25% Rush)</span>
                <span className="text-[10px] text-[#5C615D] block">24–48h fast-track courier</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Notes / Instructions</label>
            <textarea
              rows={2}
              placeholder="Specify survey numbers, CTS number, or specific title concerns to inspect..."
              value={conveyanceNotes}
              onChange={(e) => setConveyanceNotes(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
            />
          </div>

          {conveyanceFormError && (
            <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
              {conveyanceFormError}
            </div>
          )}

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setShowConveyanceModal(false)}
              className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={conveyanceSubmitting}
              className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-md shadow-[#0E7A55]/15 flex items-center space-x-1.5"
            >
              {conveyanceSubmitting ? (
                <span>Dispatching…</span>
              ) : (
                <>
                  <Scale className="w-3.5 h-3.5" />
                  <span>Dispatch to Licensed Partner</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
