import React from 'react';
import { CheckCircle2, Gauge, X } from 'lucide-react';

interface PossessionModalsProps {
  showSnagModal: boolean;
  setShowSnagModal: (open: boolean) => void;
  snagError: string | null;
  snagTitle: string;
  setSnagTitle: (val: string) => void;
  snagArea: string;
  setSnagArea: (val: string) => void;
  snagSeverity: string;
  setSnagSeverity: (val: string) => void;
  snagPhotoUrl: string;
  setSnagPhotoUrl: (val: string) => void;
  snagSubmitting: boolean;
  handleCreateSnag: (e: React.FormEvent) => void;

  showUtilityModal: boolean;
  setShowUtilityModal: (open: boolean) => void;
  utilityError: string | null;
  meterElec: string;
  setMeterElec: (val: string) => void;
  meterWater: string;
  setMeterWater: (val: string) => void;
  meterGas: string;
  setMeterGas: (val: string) => void;
  nocStatus: string;
  setNocStatus: (val: string) => void;
  nocRef: string;
  setNocRef: (val: string) => void;
  utilitySubmitting: boolean;
  handleRecordMeterReadings: (e: React.FormEvent) => void;
}

/**
 * Modals for Walkthrough Snag reporting and Utility Meter Readings recording (S46).
 */
export const PossessionModals: React.FC<PossessionModalsProps> = ({
  showSnagModal,
  setShowSnagModal,
  snagError,
  snagTitle,
  setSnagTitle,
  snagArea,
  setSnagArea,
  snagSeverity,
  setSnagSeverity,
  snagPhotoUrl,
  setSnagPhotoUrl,
  snagSubmitting,
  handleCreateSnag,
  showUtilityModal,
  setShowUtilityModal,
  utilityError,
  meterElec,
  setMeterElec,
  meterWater,
  setMeterWater,
  meterGas,
  setMeterGas,
  nocStatus,
  setNocStatus,
  nocRef,
  setNocRef,
  utilitySubmitting,
  handleRecordMeterReadings,
}) => (
  <>
    {/* Snag Report Modal (S46) */}
    {showSnagModal && (
      <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-5 h-5 text-[#0E7A55]" />
              <h3 className="font-bold text-base text-[#1D1F1E]">Report Walkthrough Snag</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowSnagModal(false)}
              aria-label="Close modal"
              className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {snagError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {snagError}
            </div>
          )}

          <form onSubmit={handleCreateSnag} className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Defect Description
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Paint scuff near balcony sliding glass"
                value={snagTitle}
                onChange={(e) => setSnagTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Property Zone / Area
                </label>
                <input
                  type="text"
                  value={snagArea}
                  onChange={(e) => setSnagArea(e.target.value)}
                  placeholder="Living Room"
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Severity Level
                </label>
                <select
                  value={snagSeverity}
                  onChange={(e) => setSnagSeverity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                >
                  <option value="minor">Minor / Touchup</option>
                  <option value="major">Major / Functional</option>
                  <option value="cosmetic">Cosmetic</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Photo URL (Optional)
              </label>
              <input
                type="url"
                placeholder="https://..."
                value={snagPhotoUrl}
                onChange={(e) => setSnagPhotoUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-[#E8E6E1]">
              <button
                type="button"
                onClick={() => setShowSnagModal(false)}
                className="py-2 px-4 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={snagSubmitting || !snagTitle.trim()}
                className="py-2 px-4 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all"
              >
                {snagSubmitting ? 'Saving...' : 'Add Snag Item'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )}

    {/* Utility Readings Modal (S46) */}
    {showUtilityModal && (
      <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
            <div className="flex items-center space-x-2">
              <Gauge className="w-5 h-5 text-[#0E7A55]" />
              <h3 className="font-bold text-base text-[#1D1F1E]">Record Utility Meter Readings</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowUtilityModal(false)}
              aria-label="Close modal"
              className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {utilityError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {utilityError}
            </div>
          )}

          <form onSubmit={handleRecordMeterReadings} className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Electricity Meter Reading
              </label>
              <input
                type="text"
                placeholder="DEWA / BSES Reading & Meter No"
                value={meterElec}
                onChange={(e) => setMeterElec(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Water Meter Reading
                </label>
                <input
                  type="text"
                  placeholder="e.g. 3,142 m3"
                  value={meterWater}
                  onChange={(e) => setMeterWater(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Gas Meter Reading
                </label>
                <input
                  type="text"
                  placeholder="e.g. 890 m3"
                  value={meterGas}
                  onChange={(e) => setMeterGas(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Utility NOC Status
                </label>
                <select
                  value={nocStatus}
                  onChange={(e) => setNocStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                >
                  <option value="pending">Pending</option>
                  <option value="cleared">Cleared (NOC Issued)</option>
                  <option value="exempt">Exempt</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  NOC Certificate Ref
                </label>
                <input
                  type="text"
                  placeholder="NOC Certificate #"
                  value={nocRef}
                  onChange={(e) => setNocRef(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-[#E8E6E1]">
              <button
                type="button"
                onClick={() => setShowUtilityModal(false)}
                className="py-2 px-4 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={utilitySubmitting}
                className="py-2 px-4 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all"
              >
                {utilitySubmitting ? 'Saving...' : 'Save Meter Readings'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )}
  </>
);
