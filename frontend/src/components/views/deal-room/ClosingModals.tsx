import React from 'react';
import { FileCheck, Scale, X } from 'lucide-react';
import type { ClosingDeedExecutionResponse } from '../../../types/api';

interface ClosingModalsProps {
  closingExecution: ClosingDeedExecutionResponse | null;
  showEStampModal: boolean;
  setShowEStampModal: (open: boolean) => void;
  estampCertNo: string;
  setEstampCertNo: (val: string) => void;
  estampAmount: number;
  setEstampAmount: (val: number) => void;
  estampChallan: string;
  setEstampChallan: (val: string) => void;
  estampSubmitting: boolean;
  estampError: string | null;
  handleVerifyEStamp: (e: React.FormEvent) => void;

  showNotaryModal: boolean;
  setShowNotaryModal: (open: boolean) => void;
  notarySessionId: string;
  setNotarySessionId: (val: string) => void;
  notaryName: string;
  setNotaryName: (val: string) => void;
  notaryLicense: string;
  setNotaryLicense: (val: string) => void;
  notarySubmitting: boolean;
  notaryError: string | null;
  handleAttestNotary: (e: React.FormEvent) => void;
}

/**
 * Modals for Statutory e-Stamp Duty verification and Remote Notary Attestation (RON).
 */
export const ClosingModals: React.FC<ClosingModalsProps> = ({
  closingExecution,
  showEStampModal,
  setShowEStampModal,
  estampCertNo,
  setEstampCertNo,
  estampAmount,
  setEstampAmount,
  estampChallan,
  setEstampChallan,
  estampSubmitting,
  estampError,
  handleVerifyEStamp,
  showNotaryModal,
  setShowNotaryModal,
  notarySessionId,
  setNotarySessionId,
  notaryName,
  setNotaryName,
  notaryLicense,
  setNotaryLicense,
  notarySubmitting,
  notaryError,
  handleAttestNotary,
}) => (
  <>
    {/* Verify Statutory e-Stamp Modal */}
    {showEStampModal && (
      <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
            <div className="flex items-center space-x-2">
              <FileCheck className="w-5 h-5 text-[#0E7A55]" />
              <h3 className="font-bold text-base text-[#1D1F1E]">Verify Statutory e-Stamp Duty</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowEStampModal(false)}
              aria-label="Close modal"
              className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-[#5C615D]">
            Record and cross-verify statutory e-stamp duty certificate with the state treasury or land registration department.
          </p>

          <form onSubmit={handleVerifyEStamp} className="space-y-3 text-xs">
            <div>
              <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                e-Stamp Certificate Number *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. IN-DL94820482018402U"
                value={estampCertNo}
                onChange={(e) => setEstampCertNo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono focus:ring-2 focus:ring-[#0E7A55]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                Stamp Duty Amount ({closingExecution?.currency || 'USD'}) *
              </label>
              <input
                type="number"
                min={1}
                required
                value={estampAmount}
                onChange={(e) => setEstampAmount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono focus:ring-2 focus:ring-[#0E7A55]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                Challan / Treasury Reference
              </label>
              <input
                type="text"
                placeholder="e.g. CHN-2026-992144"
                value={estampChallan}
                onChange={(e) => setEstampChallan(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono focus:ring-2 focus:ring-[#0E7A55]"
              />
            </div>

            {estampError && (
              <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                {estampError}
              </div>
            )}

            <div className="pt-2 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setShowEStampModal(false)}
                className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={estampSubmitting || !estampCertNo.trim()}
                className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-sm"
              >
                {estampSubmitting ? 'Verifying…' : 'Record & Verify e-Stamp'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )}

    {/* Record Remote Notary Attestation Modal */}
    {showNotaryModal && (
      <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
            <div className="flex items-center space-x-2">
              <Scale className="w-5 h-5 text-[#0E7A55]" />
              <h3 className="font-bold text-base text-[#1D1F1E]">Record Notary Attestation (RON)</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowNotaryModal(false)}
              aria-label="Close modal"
              className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-[#5C615D]">
            Record official remote notary attestation session details and state licensing credentials.
          </p>

          <form onSubmit={handleAttestNotary} className="space-y-3 text-xs">
            <div>
              <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                RON Video Session ID *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. RON-2026-DXB-9841"
                value={notarySessionId}
                onChange={(e) => setNotarySessionId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono focus:ring-2 focus:ring-[#0E7A55]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                Commissioned Notary Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Advocate Tariq Al Mansoori"
                value={notaryName}
                onChange={(e) => setNotaryName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                Notary License / Bar Registration No. *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. MOJ-NOTARY-8829"
                value={notaryLicense}
                onChange={(e) => setNotaryLicense(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono focus:ring-2 focus:ring-[#0E7A55]"
              />
            </div>

            {notaryError && (
              <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                {notaryError}
              </div>
            )}

            <div className="pt-2 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setShowNotaryModal(false)}
                className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={notarySubmitting || !notarySessionId.trim() || !notaryName.trim() || !notaryLicense.trim()}
                className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-sm"
              >
                {notarySubmitting ? 'Recording…' : 'Record Attestation'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )}
  </>
);
