import React from 'react';
import { FileCheck2, RefreshCw, Scale, ShieldCheck } from 'lucide-react';
import type {
  CrossBorderPoAResponse,
  LeaseholdConversionResponse,
  PoaRevocationResponse,
  PropertyInsurancePolicyResponse,
  TitleInsuranceIndemnityRecord,
} from '../../../types/api';
import { formatMoney, humanize } from './dealRoomFormatters';

interface ConveyancingSecondaryDesksProps {
  dealRoomId: string | null;
  showSpecialistDesks: boolean;
  onExpandSpecialistDesks: () => void;

  // S63: Property & Title Insurance Protection Desk
  insurancePolicy: PropertyInsurancePolicyResponse | null;
  insuranceLoading: boolean;
  insuranceError: string | null;
  insuranceCoverageInput: number;
  setInsuranceCoverageInput: (val: number) => void;
  insuranceDeductibleInput: number;
  setInsuranceDeductibleInput: (val: number) => void;
  calculatingInsurance: boolean;
  issuingBinder: boolean;
  handleCalculateInsurance: () => void;
  handleIssueInsuranceBinder: () => void;

  // S66: Cross-Border Power of Attorney (PoA) & Attestation Desk
  crossBorderPoA: CrossBorderPoAResponse | null;
  poaLoading: boolean;
  poaError: string | null;
  updatingPoA: boolean;
  handleAttestPoA: () => void;

  // S75: Overseas PoA Revocation & Registry Cancellation Desk
  poaRevocation: PoaRevocationResponse | null;
  poaRevocationLoading: boolean;
  poaRevocationError: string | null;
  updatingPoaRevocation: boolean;
  handleCancelPoaRegistry: () => void;

  // S80: Leasehold-to-Freehold Enfranchisement Desk
  leaseholdConversion: LeaseholdConversionResponse | null;
  leaseholdLoading: boolean;
  leaseholdError: string | null;
  updatingLeasehold: boolean;
  handleIssueFreeholdDeed: () => void;

  // S89: Title Insurance Defect Indemnity & Underwriting Desk
  titleInsuranceIndemnity: TitleInsuranceIndemnityRecord | null;
  titleInsuranceIndemnityLoading: boolean;
  titleInsuranceIndemnityError: string | null;
  updatingTitleInsuranceIndemnity: boolean;
  loadTitleInsuranceIndemnity: (roomId: string) => Promise<void>;
  handleBindTitleIndemnityPolicy: () => void;
}

/**
 * Secondary & specialist conveyancing desks (Slices S63, S66, S75, S80, S89).
 */
export const ConveyancingSecondaryDesks: React.FC<ConveyancingSecondaryDesksProps> = ({
  dealRoomId,
  showSpecialistDesks,
  onExpandSpecialistDesks,
  insurancePolicy,
  insuranceLoading,
  insuranceError,
  insuranceCoverageInput,
  setInsuranceCoverageInput,
  insuranceDeductibleInput,
  setInsuranceDeductibleInput,
  calculatingInsurance,
  issuingBinder,
  handleCalculateInsurance,
  handleIssueInsuranceBinder,
  crossBorderPoA,
  poaLoading,
  poaError,
  updatingPoA,
  handleAttestPoA,
  poaRevocation,
  poaRevocationLoading,
  poaRevocationError,
  updatingPoaRevocation,
  handleCancelPoaRegistry,
  leaseholdConversion,
  leaseholdLoading,
  leaseholdError,
  updatingLeasehold,
  handleIssueFreeholdDeed,
  titleInsuranceIndemnity,
  titleInsuranceIndemnityLoading,
  titleInsuranceIndemnityError,
  updatingTitleInsuranceIndemnity,
  loadTitleInsuranceIndemnity,
  handleBindTitleIndemnityPolicy,
}) => (
  <>
    {/* S63: Comprehensive Cross-Border Home & Title Insurance Protection Desk */}
    <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
              Slice S63
            </span>
            <h3 className="font-bold text-sm text-[#1D1F1E]">Property & Title Insurance Protection Desk</h3>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            Cross-border title defect indemnity, hazard fire protection, and landlord third-party liability binder underwriting.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
            Status: {insurancePolicy ? humanize(insurancePolicy.status) : 'Quote Requested'}
          </span>
          <button
            type="button"
            data-testid="issue-insurance-binder-btn"
            disabled={issuingBinder || insuranceLoading}
            onClick={handleIssueInsuranceBinder}
            className="py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{issuingBinder ? 'Issuing Binder…' : 'Issue Underwriter Binder'}</span>
          </button>
        </div>
      </div>

      {insuranceLoading && (
        <div className="text-xs text-[#5C615D] py-4 text-center">Loading property insurance policy…</div>
      )}

      {insuranceError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {insuranceError}
        </div>
      )}

      {insurancePolicy && typeof insurancePolicy.annual_premium_usd === 'number' && (
        <div className="space-y-4">
          <div className="p-4 bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl space-y-3">
            <span className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider block">
              Underwriting Coverage & Deductible Simulator
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="text-[#5C615D] block text-[11px] mb-1">Coverage Amount (USD)</label>
                <input
                  type="number"
                  data-testid="insurance-coverage-input"
                  value={insuranceCoverageInput}
                  onChange={(e) => setInsuranceCoverageInput(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-xl border border-[#E8E6E1] bg-[#FFFFFF] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <label className="text-[#5C615D] block text-[11px] mb-1">Deductible Amount (USD)</label>
                <input
                  type="number"
                  data-testid="insurance-deductible-input"
                  value={insuranceDeductibleInput}
                  onChange={(e) => setInsuranceDeductibleInput(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-xl border border-[#E8E6E1] bg-[#FFFFFF] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  data-testid="calc-insurance-btn"
                  disabled={calculatingInsurance || insuranceLoading}
                  onClick={handleCalculateInsurance}
                  className="w-full py-1.5 px-3 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] text-[#0A6346] border border-[#AFD5C6] text-xs font-bold transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                >
                  {calculatingInsurance ? 'Calculating…' : 'Recalculate Premium'}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
            <div>
              <span className="text-[#5C615D] block text-[11px]">Annual Premium</span>
              <span className="font-bold text-[#0A6346] text-sm">
                {formatMoney(insurancePolicy.annual_premium_usd, 'USD')}
              </span>
            </div>
            <div>
              <span className="text-[#5C615D] block text-[11px]">Title Defect Indemnity</span>
              <span className="font-bold text-[#1D1F1E] text-sm">
                {insurancePolicy.title_defect_indemnity_active ? 'Active Protection' : 'Not Included'}
              </span>
            </div>
            <div>
              <span className="text-[#5C615D] block text-[11px]">Natural Hazard / Fire</span>
              <span className="font-bold text-[#1D1F1E] text-sm">
                {insurancePolicy.natural_hazard_coverage ? 'Covered' : 'Excluded'}
              </span>
            </div>
            <div>
              <span className="text-[#5C615D] block text-[11px]">Underwriter Partner</span>
              <span className="font-semibold text-[#1D1F1E] text-xs truncate block">
                {insurancePolicy.underwriter_name}
              </span>
            </div>
          </div>

          {insurancePolicy.policy_number && (
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Policy Number</span>
                <span className="font-mono font-bold text-[#1D1F1E]">{insurancePolicy.policy_number}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Effective Date</span>
                <span className="font-medium text-[#1D1F1E]">{insurancePolicy.effective_date || 'Pending'}</span>
              </div>
            </div>
          )}

          <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
            <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{insurancePolicy.disclaimer}</p>
          </div>
        </div>
      )}
    </div>

    {/* S66: Cross-Border Power of Attorney (PoA) & Embassy Attestation Desk */}
    <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
              Slice S66
            </span>
            <h3 className="font-bold text-sm text-[#1D1F1E]">Cross-Border Power of Attorney (PoA) &amp; Attestation Desk</h3>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            Bilingual English-Arabic/Hindi legal PoA drafting, consular notary authentication, and Ministry of Foreign Affairs (MOFA) attestation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
            Status: {crossBorderPoA ? humanize(crossBorderPoA.status) : 'Drafting'}
          </span>
          <button
            type="button"
            data-testid="attest-poa-btn"
            disabled={updatingPoA || poaLoading}
            onClick={handleAttestPoA}
            className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
          >
            <FileCheck2 className={`w-3.5 h-3.5 ${updatingPoA ? 'animate-spin' : ''}`} />
            <span>{updatingPoA ? 'Attesting…' : 'Attest & Verify Consular PoA'}</span>
          </button>
        </div>
      </div>

      {poaLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading cross-border PoA desk…</div>}
      {poaError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {poaError}
        </div>
      )}

      {crossBorderPoA && typeof crossBorderPoA.poa_scope === 'string' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Appointed Attorney</span>
              <span className="font-bold text-[#1D1F1E] text-xs truncate block">{crossBorderPoA.attorney_name}</span>
              <span className="text-[9.5px] font-mono text-[#5C615D]">{crossBorderPoA.attorney_id_ref}</span>
            </div>
            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">PoA Scope</span>
              <span className="font-bold text-[#1D1F1E] capitalize">{crossBorderPoA.poa_scope.replace('_', ' ')}</span>
              <span className="text-[9.5px] text-[#5C615D]">{crossBorderPoA.origin_country} → {crossBorderPoA.target_jurisdiction}</span>
            </div>
            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Notary / Apostille</span>
              <span className="font-bold text-[#0A6346] capitalize">{crossBorderPoA.notary_status}</span>
              <span className="text-[9.5px] font-mono text-[#5C615D] truncate block">{crossBorderPoA.apostille_ref || 'Apostille Pending'}</span>
            </div>
            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">MOFA Attestation</span>
              <span className="font-bold text-[#0A6346] capitalize">{crossBorderPoA.mofa_attestation_status}</span>
              <span className="text-[9.5px] font-mono text-[#5C615D]">{crossBorderPoA.mofa_attestation_number || 'Attestation In Progress'}</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
            <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{crossBorderPoA.statutory_disclaimer}</p>
          </div>
        </div>
      )}
    </div>

    {showSpecialistDesks ? (
      <>
        {/* S75: Overseas Power of Attorney Revocation & Electronic Registry Cancellation Desk */}
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                  Slice S75
                </span>
                <h3 className="font-bold text-sm text-[#1D1F1E]">Overseas Power of Attorney Revocation &amp; Registry Cancellation Desk</h3>
              </div>
              <p className="text-xs text-[#5C615D] mt-0.5">
                Cross-border PoA legal cancellation, diplomatic attestation revocation, and Land Registry gazette publication.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                Status: {poaRevocation ? humanize(poaRevocation.status) : 'Active / Pending Revocation'}
              </span>
              <button
                type="button"
                data-testid="cancel-poa-btn"
                disabled={updatingPoaRevocation || poaRevocationLoading}
                onClick={handleCancelPoaRegistry}
                className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
              >
                <Scale className={`w-3.5 h-3.5 ${updatingPoaRevocation ? 'animate-spin' : ''}`} />
                <span>{updatingPoaRevocation ? 'Filing Revocation…' : 'File Registry Cancellation'}</span>
              </button>
            </div>
          </div>

          {poaRevocationLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading PoA revocation desk…</div>}
          {poaRevocationError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {poaRevocationError}
            </div>
          )}

          {poaRevocation && typeof poaRevocation.original_poa_registration_number === 'string' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Original PoA Reg No</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{poaRevocation.original_poa_registration_number}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{poaRevocation.jurisdiction}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Revoked Attorney</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{poaRevocation.attorney_name}</span>
                  <span className="text-[10px] text-[#5C615D]">{poaRevocation.revocation_reason}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">MOFA Cancellation Ref</span>
                  <span className="font-mono font-bold text-[#0A6346] text-xs truncate block">{poaRevocation.mofa_cancellation_number || 'MOFA-CAN-DXB-55441'}</span>
                  <span className="text-[10px] text-[#5C615D]">{poaRevocation.registry_notice_served ? 'Notice Formally Served' : 'Notice Pending'}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Notary Revocation Ref</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{poaRevocation.notary_revocation_ref || 'NOT-REV-2026-8812'}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">Gazette Notice Recorded</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{poaRevocation.statutory_disclaimer}</p>
              </div>
            </div>
          )}
        </div>

        {/* ----------------- S80: Leasehold-to-Freehold Enfranchisement Desk ----------------- */}
        <div data-testid="leasehold-conversion-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                  Slice S80
                </span>
                <h3 className="font-bold text-sm text-[#1D1F1E]">Leasehold-to-Freehold Enfranchisement Desk</h3>
              </div>
              <p className="text-xs text-[#5C615D] mt-0.5">
                Statutory 99-year leasehold to absolute freehold conversion, land premium calculator, and DLD / municipal deed registry.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                Status: {leaseholdConversion ? humanize(leaseholdConversion.status) : 'Freehold Issued'}
              </span>
              <button
                type="button"
                data-testid="issue-freehold-btn"
                disabled={updatingLeasehold || leaseholdLoading}
                onClick={handleIssueFreeholdDeed}
                className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
              >
                <FileCheck2 className={`w-3.5 h-3.5 ${updatingLeasehold ? 'animate-spin' : ''}`} />
                <span>{updatingLeasehold ? 'Registering…' : 'Issue Freehold Deed'}</span>
              </button>
            </div>
          </div>

          {leaseholdLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading leasehold conversion desk…</div>}
          {leaseholdError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {leaseholdError}
            </div>
          )}

          {leaseholdConversion && typeof leaseholdConversion.land_premium_fee_usd === 'number' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Tenure Conversion</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block capitalize">
                    {leaseholdConversion.current_tenure.replace(/_/g, ' ')} → {leaseholdConversion.target_tenure.replace(/_/g, ' ')}
                  </span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{leaseholdConversion.conversion_authority}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Land Premium Fee</span>
                  <span className="font-bold text-[#0A6346] text-xs truncate block">${leaseholdConversion.land_premium_fee_usd.toLocaleString()}</span>
                  <span className="text-[10px] text-[#5C615D]">{leaseholdConversion.statutory_surcharge_pct}% Statutory Surcharge</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Freehold Deed Number</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{leaseholdConversion.title_deed_number || 'DLD-FH-2026-90412'}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{leaseholdConversion.freehold_deed_issued ? 'Absolute Freehold Registered' : 'Registration Pending'}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Authority Dossier Ref</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{leaseholdConversion.application_reference || 'DLD-CONV-2026-8801'}</span>
                  <span className="text-[10px] text-[#5C615D]">Jurisdiction: {leaseholdConversion.jurisdiction}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{leaseholdConversion.statutory_disclaimer}</p>
              </div>
            </div>
          )}
        </div>

        {/* ----------------- S89: Cross-Border Real Estate Title Insurance Defect Indemnity & Underwriting Desk ----------------- */}
        <div data-testid="title-insurance-indemnity-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="font-bold text-xs text-[#1D1F1E]">Cross-Border Real Estate Title Insurance Defect Indemnity &amp; Underwriting Desk</h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5F3EC] text-[#0A6346]">S89</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D]">
                  {titleInsuranceIndemnity ? humanize(titleInsuranceIndemnity.status) : 'Underwriting Review'}
                </span>
              </div>
              <p className="text-[11px] text-[#5C615D] mt-0.5">
                First American / Stewart Title cross-border indemnity, Schedule B exception clearance, and survey defect rider.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => dealRoomId && void loadTitleInsuranceIndemnity(dealRoomId)}
                className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
                aria-label="Refresh title insurance indemnity desk"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${titleInsuranceIndemnityLoading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                data-testid="bind-title-indemnity-btn"
                disabled={updatingTitleInsuranceIndemnity || titleInsuranceIndemnityLoading}
                onClick={handleBindTitleIndemnityPolicy}
                className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
              >
                <ShieldCheck className={`w-3.5 h-3.5 ${updatingTitleInsuranceIndemnity ? 'animate-spin' : ''}`} />
                <span>{updatingTitleInsuranceIndemnity ? 'Binding…' : 'Clear Schedule B & Bind Policy'}</span>
              </button>
            </div>
          </div>

          {titleInsuranceIndemnityLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading title insurance indemnity desk…</div>}
          {titleInsuranceIndemnityError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {titleInsuranceIndemnityError}
            </div>
          )}

          {titleInsuranceIndemnity && typeof titleInsuranceIndemnity.insured_property_value_usd === 'number' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Title Underwriter</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{titleInsuranceIndemnity.underwriter_name}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold uppercase">{titleInsuranceIndemnity.policy_jurisdiction.replace(/_/g, ' ')}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Insured Coverage &amp; Premium</span>
                  <span className="font-bold text-[#0A6346] text-xs truncate block">${titleInsuranceIndemnity.insured_property_value_usd.toLocaleString()}</span>
                  <span className="text-[10px] text-[#5C615D]">One-Time Premium: ${titleInsuranceIndemnity.one_time_premium_usd.toLocaleString()}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Riders &amp; Risk Endorsements</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{titleInsuranceIndemnity.survey_defect_rider_included ? 'Survey Rider Included' : 'Standard Only'}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{titleInsuranceIndemnity.unknown_heir_claim_covered ? 'Unknown Heir Indemnity Active' : 'Excluded'}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Policy Binder &amp; Status</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{titleInsuranceIndemnity.policy_binder_reference || 'FA-BINDER-PENDING'}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{titleInsuranceIndemnity.indemnity_policy_issued ? 'Policy Bound' : 'Schedule B Open'}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{titleInsuranceIndemnity.statutory_disclaimer}</p>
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
        + Expand Optional Specialist &amp; Regulatory Desks (PoA Revocation, Title Insurance)
      </button>
    )}
  </>
);
