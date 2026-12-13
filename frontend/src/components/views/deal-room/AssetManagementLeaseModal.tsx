import React from 'react';
import { TrendingUp, X } from 'lucide-react';
import type { RentalAssetRecord } from '../../../types/api';

interface AssetManagementLeaseModalProps {
  showLeaseModal: boolean;
  setShowLeaseModal: (open: boolean) => void;
  rentalAsset: RentalAssetRecord | null;
  rentalUpdateError: string | null;
  leaseStatusInput: string;
  setLeaseStatusInput: (val: string) => void;
  regAuthRefInput: string;
  setRegAuthRefInput: (val: string) => void;
  tenantNameInput: string;
  setTenantNameInput: (val: string) => void;
  tenantEmailInput: string;
  setTenantEmailInput: (val: string) => void;
  leaseStartInput: string;
  setLeaseStartInput: (val: string) => void;
  leaseEndInput: string;
  setLeaseEndInput: (val: string) => void;
  annualRentInput: number;
  setAnnualRentInput: (val: number) => void;
  securityDepositInput: number;
  setSecurityDepositInput: (val: number) => void;
  depositStatusInput: string;
  setDepositStatusInput: (val: string) => void;
  withholdingTaxPctInput: number;
  setWithholdingTaxPctInput: (val: number) => void;
  annualHoaInput: number;
  setAnnualHoaInput: (val: number) => void;
  annualInsuranceInput: number;
  setAnnualInsuranceInput: (val: number) => void;
  pmFeeInput: number;
  setPmFeeInput: (val: number) => void;
  rentalSubmitting: boolean;
  handleUpdateRentalAsset: (e: React.FormEvent) => void;
}

/**
 * Modal for updating lease terms and NRI operating expenses (Slice S47).
 */
export const AssetManagementLeaseModal: React.FC<AssetManagementLeaseModalProps> = ({
  showLeaseModal,
  setShowLeaseModal,
  rentalAsset,
  rentalUpdateError,
  leaseStatusInput,
  setLeaseStatusInput,
  regAuthRefInput,
  setRegAuthRefInput,
  tenantNameInput,
  setTenantNameInput,
  tenantEmailInput,
  setTenantEmailInput,
  leaseStartInput,
  setLeaseStartInput,
  leaseEndInput,
  setLeaseEndInput,
  annualRentInput,
  setAnnualRentInput,
  securityDepositInput,
  setSecurityDepositInput,
  depositStatusInput,
  setDepositStatusInput,
  withholdingTaxPctInput,
  setWithholdingTaxPctInput,
  annualHoaInput,
  setAnnualHoaInput,
  annualInsuranceInput,
  setAnnualInsuranceInput,
  pmFeeInput,
  setPmFeeInput,
  rentalSubmitting,
  handleUpdateRentalAsset,
}) => {
  if (!showLeaseModal) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
          <div className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-[#0E7A55]" />
            <h3 className="font-bold text-base text-[#1D1F1E]">Update Lease Terms &amp; NRI Expenses</h3>
          </div>
          <button
            type="button"
            onClick={() => setShowLeaseModal(false)}
            aria-label="Close modal"
            className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {rentalUpdateError && (
          <div className="p-2.5 bg-[#FBE9E6] border border-[#F3C5BE] rounded-xl text-xs text-[#C03A2B]">
            {rentalUpdateError}
          </div>
        )}

        <form onSubmit={handleUpdateRentalAsset} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Lease Status
              </label>
              <select
                value={leaseStatusInput}
                onChange={(e) => setLeaseStatusInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              >
                <option value="vacant">Vacant</option>
                <option value="active_lease">Active Lease</option>
                <option value="renewal_pending">Renewal Pending</option>
                <option value="expired">Expired</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Registration Authority Ref (Ejari / Reg)
              </label>
              <input
                type="text"
                placeholder="e.g. EJARI-2026-9921"
                value={regAuthRefInput}
                onChange={(e) => setRegAuthRefInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Tenant Name
              </label>
              <input
                type="text"
                placeholder="Full Name"
                value={tenantNameInput}
                onChange={(e) => setTenantNameInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Tenant Email
              </label>
              <input
                type="email"
                placeholder="tenant@example.com"
                value={tenantEmailInput}
                onChange={(e) => setTenantEmailInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Lease Start Date
              </label>
              <input
                type="date"
                value={leaseStartInput}
                onChange={(e) => setLeaseStartInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Lease End Date
              </label>
              <input
                type="date"
                value={leaseEndInput}
                onChange={(e) => setLeaseEndInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Annual Rent ({rentalAsset?.currency || 'INR'}) *
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={annualRentInput}
                onChange={(e) => setAnnualRentInput(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Security Deposit Amount
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={securityDepositInput}
                onChange={(e) => setSecurityDepositInput(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Security Deposit Status
              </label>
              <select
                value={depositStatusInput}
                onChange={(e) => setDepositStatusInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              >
                <option value="held_in_escrow">Held in Licensed Escrow</option>
                <option value="direct_deposit">Direct Landlord Deposit</option>
                <option value="refunded">Refunded / Released</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Withholding Tax Rate (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={withholdingTaxPctInput}
                onChange={(e) => setWithholdingTaxPctInput(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Annual HOA Fee
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={annualHoaInput}
                onChange={(e) => setAnnualHoaInput(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Annual Insurance
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={annualInsuranceInput}
                onChange={(e) => setAnnualInsuranceInput(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                Management Fee
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={pmFeeInput}
                onChange={(e) => setPmFeeInput(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-3 border-t border-[#E8E6E1]">
            <button
              type="button"
              onClick={() => setShowLeaseModal(false)}
              className="py-2 px-4 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#5C615D] hover:bg-[#F7F6F3]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={rentalSubmitting}
              className="py-2 px-4 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all"
            >
              {rentalSubmitting ? 'Saving...' : 'Save Lease Terms'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
