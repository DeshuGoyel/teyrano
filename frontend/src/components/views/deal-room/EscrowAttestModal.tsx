import React from 'react';
import { FileCheck, X } from 'lucide-react';
import type { EscrowTrackerResponse } from '../../../types/api';
import { humanize } from './dealRoomFormatters';

interface EscrowAttestModalProps {
  showEscrowAttestModal: boolean;
  setShowEscrowAttestModal: (open: boolean) => void;
  escrowTracker: EscrowTrackerResponse;
  selectedMilestoneKey: string;
  setSelectedMilestoneKey: (val: string) => void;
  escrowPartnerInput: string;
  setEscrowPartnerInput: (val: string) => void;
  escrowRefInput: string;
  setEscrowRefInput: (val: string) => void;
  attestError: string | null;
  attestBusy: boolean;
  handleAttestMilestone: (milestoneKey: string, partnerRef?: string, notes?: string) => void;
}

/**
 * Modal for recording an authorized statement from a licensed escrow partner.
 */
export const EscrowAttestModal: React.FC<EscrowAttestModalProps> = ({
  showEscrowAttestModal,
  setShowEscrowAttestModal,
  escrowTracker,
  selectedMilestoneKey,
  setSelectedMilestoneKey,
  escrowPartnerInput,
  setEscrowPartnerInput,
  escrowRefInput,
  setEscrowRefInput,
  attestError,
  attestBusy,
  handleAttestMilestone,
}) => {
  if (!showEscrowAttestModal) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="escrow-attest-title"
    >
      <div className="bg-[#FFFFFF] rounded-3xl border border-[#E8E6E1] shadow-2xl max-w-lg w-full p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E8E6E1] pb-3">
          <div className="flex items-center space-x-2">
            <FileCheck className="w-5 h-5 text-[#0E7A55]" />
            <h3 id="escrow-attest-title" className="font-bold text-base text-[#1D1F1E]">
              Record Escrow Partner Statement
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowEscrowAttestModal(false)}
            className="text-[#5C615D] hover:text-[#1D1F1E] p-1 rounded-lg focus:ring-2 focus:ring-[#0E7A55]"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#5C615D]">
          Notice: Teyrano is a technology platform and NEVER holds customer funds. Statements are recorded from licensed escrow partners and trust accounts only.
        </p>

        <div className="space-y-3 text-xs">
          <div>
            <label htmlFor="escrow-milestone-select" className="block font-semibold text-[#1D1F1E] mb-1">
              Target Escrow Milestone
            </label>
            <select
              id="escrow-milestone-select"
              value={selectedMilestoneKey}
              onChange={(e) => setSelectedMilestoneKey(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
            >
              {escrowTracker.milestones.map((m) => (
                <option key={m.id} value={m.milestone_key} disabled={m.status === 'completed'}>
                  {humanize(m.milestone_key)} {m.status === 'completed' ? '(Completed)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="escrow-partner-name" className="block font-semibold text-[#1D1F1E] mb-1">
              Licensed Escrow Partner Name / Institution
            </label>
            <input
              id="escrow-partner-name"
              type="text"
              placeholder="e.g. First American Title / ADGM Licensed Trustee"
              value={escrowPartnerInput}
              onChange={(e) => setEscrowPartnerInput(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
            />
          </div>

          <div>
            <label htmlFor="escrow-ref-no" className="block font-semibold text-[#1D1F1E] mb-1">
              Escrow File / Trust Reference #
            </label>
            <input
              id="escrow-ref-no"
              type="text"
              placeholder="e.g. ESC-2026-99482-TR"
              value={escrowRefInput}
              onChange={(e) => setEscrowRefInput(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
            />
          </div>
        </div>

        {attestError && (
          <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            {attestError}
          </div>
        )}

        <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[#E8E6E1]">
          <button
            type="button"
            onClick={() => setShowEscrowAttestModal(false)}
            className="px-4 py-2 rounded-xl border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3] text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={attestBusy}
            onClick={() =>
              handleAttestMilestone(
                selectedMilestoneKey,
                escrowRefInput.trim() || undefined,
                escrowPartnerInput.trim() ? `Attested by ${escrowPartnerInput.trim()}` : undefined,
              )
            }
            className="px-4 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]"
          >
            {attestBusy ? 'Recording…' : 'Confirm Statement'}
          </button>
        </div>
      </div>
    </div>
  );
};
