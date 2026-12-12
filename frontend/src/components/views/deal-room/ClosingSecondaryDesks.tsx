import React from 'react';
import {
  Award,
  CheckCircle2,
  FileCheck,
  Handshake,
  Receipt,
  RefreshCw,
  Scale,
} from 'lucide-react';
import type {
  CommercialVatResponse,
  DistressedLiquidationAuctionRecord,
  FamilyOfficeGovernanceRecord,
  FractionalTrustRecord,
  GoldenVisaClearanceResponse,
  RemotePoAResponse,
  ResaleNocResponse,
} from '../../../types/api';
import { humanize } from './dealRoomFormatters';

interface ClosingSecondaryDesksProps {
  dealRoomId: string | null;
  showSpecialistDesks: boolean;
  onExpandSpecialistDesks: () => void;

  // S71: Resale NOC
  resaleNoc: ResaleNocResponse | null;
  resaleNocLoading: boolean;
  resaleNocError: string | null;
  updatingResaleNoc: boolean;
  handleClearServiceCharges: () => void;

  // S79: Commercial VAT
  commercialVat: CommercialVatResponse | null;
  commercialVatLoading: boolean;
  commercialVatError: string | null;
  updatingCommercialVat: boolean;
  handleDeclareReverseCharge: () => void;

  // S81: Golden Visa
  goldenVisaClearance: GoldenVisaClearanceResponse | null;
  goldenVisaClearanceLoading: boolean;
  goldenVisaClearanceError: string | null;
  updatingGoldenVisaClearance: boolean;
  handleAttestGoldenVisaClearance: () => void;

  // S82: Remote PoA
  remotePoA: RemotePoAResponse | null;
  remotePoALoading: boolean;
  remotePoAError: string | null;
  updatingRemotePoA: boolean;
  handleAttestRemotePoA: () => void;

  // S83: Fractional Trust
  fractionalTrust: FractionalTrustRecord | null;
  fractionalTrustLoading: boolean;
  fractionalTrustError: string | null;
  updatingFractionalTrust: boolean;
  handleExecuteTrustDeed: () => void;

  // S88: Family Office Governance
  familyOfficeGovernance: FamilyOfficeGovernanceRecord | null;
  familyOfficeGovernanceLoading: boolean;
  familyOfficeGovernanceError: string | null;
  updatingFamilyOfficeGovernance: boolean;
  loadFamilyOfficeGovernance: (roomId: string) => Promise<void>;
  handleRatifyGovernanceCharter: () => void;

  // S90: Distressed Liquidation Auction
  distressedLiquidationAuction: DistressedLiquidationAuctionRecord | null;
  distressedLiquidationAuctionLoading: boolean;
  distressedLiquidationAuctionError: string | null;
  updatingDistressedLiquidationAuction: boolean;
  loadDistressedLiquidationAuction: (roomId: string) => Promise<void>;
  handleClearAuctionBankNoc: () => void;
}

/**
 * Secondary & specialist closing desks (Slices S71, S79, S81, S82, S83, S88, S90).
 */
export const ClosingSecondaryDesks: React.FC<ClosingSecondaryDesksProps> = ({
  dealRoomId,
  showSpecialistDesks,
  onExpandSpecialistDesks,
  resaleNoc,
  resaleNocLoading,
  resaleNocError,
  updatingResaleNoc,
  handleClearServiceCharges,
  commercialVat,
  commercialVatLoading,
  commercialVatError,
  updatingCommercialVat,
  handleDeclareReverseCharge,
  goldenVisaClearance,
  goldenVisaClearanceLoading,
  goldenVisaClearanceError,
  updatingGoldenVisaClearance,
  handleAttestGoldenVisaClearance,
  remotePoA,
  remotePoALoading,
  remotePoAError,
  updatingRemotePoA,
  handleAttestRemotePoA,
  fractionalTrust,
  fractionalTrustLoading,
  fractionalTrustError,
  updatingFractionalTrust,
  handleExecuteTrustDeed,
  familyOfficeGovernance,
  familyOfficeGovernanceLoading,
  familyOfficeGovernanceError,
  updatingFamilyOfficeGovernance,
  loadFamilyOfficeGovernance,
  handleRatifyGovernanceCharter,
  distressedLiquidationAuction,
  distressedLiquidationAuctionLoading,
  distressedLiquidationAuctionError,
  updatingDistressedLiquidationAuction,
  loadDistressedLiquidationAuction,
  handleClearAuctionBankNoc,
}) => (
  <>
    {/* S71: Secondary Market Property Resale NOC & Developer Clearance Desk */}
    <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
              Slice S71
            </span>
            <h3 className="font-bold text-sm text-[#1D1F1E]">Secondary Market Property Resale NOC &amp; Clearance Desk</h3>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            Master developer resale NOC verification, zero service charge clearance, and Trustee transfer appointment coordination.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
            Status: {resaleNoc ? humanize(resaleNoc.status) : 'Pending Clearance'}
          </span>
          <button
            type="button"
            data-testid="clear-noc-charges-btn"
            disabled={updatingResaleNoc || resaleNocLoading}
            onClick={handleClearServiceCharges}
            className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
          >
            <CheckCircle2 className={`w-3.5 h-3.5 ${updatingResaleNoc ? 'animate-spin' : ''}`} />
            <span>{updatingResaleNoc ? 'Clearing Charges…' : 'Issue Developer NOC'}</span>
          </button>
        </div>
      </div>

      {resaleNocLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading Resale NOC desk…</div>}
      {resaleNocError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {resaleNocError}
        </div>
      )}

      {resaleNoc && typeof resaleNoc.outstanding_service_charges_usd === 'number' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Developer &amp; Unit</span>
              <span className="font-bold text-[#1D1F1E] text-xs truncate block">{resaleNoc.developer_name}</span>
              <span className="text-[10px] text-[#5C615D]">Deed: {resaleNoc.title_deed_number}</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">NOC Application No</span>
              <span className="font-mono font-bold text-[#0A6346] text-xs truncate block">{resaleNoc.noc_application_number || 'NOC-EMAAR-2026-9988'}</span>
              <span className="text-[10px] text-[#0A6346] font-semibold">{resaleNoc.service_charge_cleared ? 'Zero Dues Cleared' : 'Dues Pending'}</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Outstanding Dues</span>
              <span className="font-bold text-[#1D1F1E] text-xs truncate block">${resaleNoc.outstanding_service_charges_usd.toFixed(2)}</span>
              <span className="text-[10px] text-[#5C615D]">Service Charge Statement</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Trustee Office</span>
              <span className="font-bold text-[#1D1F1E] text-xs truncate block">{resaleNoc.transfer_trustee_office || 'Al Tabu Trustee Office'}</span>
              <span className="text-[10px] text-[#0A6346] font-semibold">{resaleNoc.transfer_appointment_date || 'Appointment Confirmed'}</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
            <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{resaleNoc.statutory_disclaimer}</p>
          </div>
        </div>
      )}
    </div>

    {/* S79: Commercial Property VAT Apportionment & Reverse Charge Mechanism Desk */}
    <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
              Slice S79
            </span>
            <h3 className="font-bold text-sm text-[#1D1F1E]">Commercial Property VAT &amp; Reverse Charge Desk</h3>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            UAE FTA 5% Commercial VAT apportionment, Tax Invoice validation, and B2B reverse charge mechanism.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
            Status: {commercialVat ? humanize(commercialVat.status) : 'Tax Invoice Issued'}
          </span>
          <button
            type="button"
            data-testid="declare-rcm-btn"
            disabled={updatingCommercialVat || commercialVatLoading}
            onClick={handleDeclareReverseCharge}
            className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
          >
            <Receipt className={`w-3.5 h-3.5 ${updatingCommercialVat ? 'animate-spin' : ''}`} />
            <span>{updatingCommercialVat ? 'Filing…' : 'Declare Reverse Charge (RCM)'}</span>
          </button>
        </div>
      </div>

      {commercialVatLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading commercial VAT desk…</div>}
      {commercialVatError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {commercialVatError}
        </div>
      )}

      {commercialVat && typeof commercialVat.statutory_vat_amount_usd === 'number' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Property Classification</span>
              <span className="font-bold text-[#1D1F1E] text-xs truncate block capitalize">{commercialVat.property_classification.replace(/_/g, ' ')}</span>
              <span className="text-[10px] text-[#0A6346] font-semibold">{commercialVat.reverse_charge_applicable ? 'RCM Applicable' : 'Standard 5% VAT'}</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Seller FTA TRN</span>
              <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{commercialVat.seller_fta_trn}</span>
              <span className="text-[10px] text-[#5C615D]">Buyer TRN: {commercialVat.buyer_fta_trn || 'Unregistered'}</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Statutory VAT (5%)</span>
              <span className="font-bold text-[#0A6346] text-xs truncate block">${commercialVat.statutory_vat_amount_usd.toLocaleString()}</span>
              <span className="text-[10px] text-[#5C615D]">Taxable: ${commercialVat.taxable_consideration_usd.toLocaleString()}</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">FTA Tax Invoice No</span>
              <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{commercialVat.fta_tax_invoice_number || 'FTA-TAX-INV-2026-9900'}</span>
              <span className="text-[10px] text-[#0A6346] font-semibold">{commercialVat.input_tax_recoverable ? 'Input Tax Recoverable' : 'Input Tax Blocked'}</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
            <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{commercialVat.statutory_disclaimer}</p>
          </div>
        </div>
      )}
    </div>

    {/* ----------------- S81: Golden Visa Real Estate Investment Desk ----------------- */}
    <div data-testid="golden-visa-clearance-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
              Slice S81
            </span>
            <h3 className="font-bold text-sm text-[#1D1F1E]">Golden Visa Real Estate Investment Desk</h3>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            UAE 10-Year Real Estate Investor Golden Visa clearance, AED 2M equity verification, and GDRFA / ICP nomination tracking.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
            Status: {goldenVisaClearance ? humanize(goldenVisaClearance.status) : 'Approved in Principle'}
          </span>
          <button
            type="button"
            data-testid="attest-golden-visa-btn"
            disabled={updatingGoldenVisaClearance || goldenVisaClearanceLoading}
            onClick={handleAttestGoldenVisaClearance}
            className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
          >
            <Award className={`w-3.5 h-3.5 ${updatingGoldenVisaClearance ? 'animate-spin' : ''}`} />
            <span>{updatingGoldenVisaClearance ? 'Attesting…' : 'Attest Golden Visa Equity'}</span>
          </button>
        </div>
      </div>

      {goldenVisaClearanceLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading Golden Visa desk…</div>}
      {goldenVisaClearanceError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {goldenVisaClearanceError}
        </div>
      )}

      {goldenVisaClearance && typeof goldenVisaClearance.investment_threshold_aed === 'number' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Investment Threshold</span>
              <span className="font-bold text-[#1D1F1E] text-xs truncate block">AED {goldenVisaClearance.investment_threshold_aed.toLocaleString()}</span>
              <span className={`text-[10px] font-semibold ${goldenVisaClearance.is_eligible ? 'text-[#0A6346]' : 'text-[#C03A2B]'}`}>
                {goldenVisaClearance.is_eligible ? 'Threshold Met · Eligible' : 'Under Minimum Threshold'}
              </span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Paid Equity (Mortgage Net)</span>
              <span className="font-bold text-[#0A6346] text-xs truncate block">AED {goldenVisaClearance.mortgage_equity_paid_aed.toLocaleString()}</span>
              <span className="text-[10px] text-[#5C615D]">Property: AED {goldenVisaClearance.qualifying_property_value_aed.toLocaleString()}</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">GDRFA Application No</span>
              <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{goldenVisaClearance.gdrfa_application_number || 'GDRFA-RES-2026-5509'}</span>
              <span className="text-[10px] text-[#0A6346] font-semibold">{goldenVisaClearance.dld_certificate_reference || 'DLD Valuation Attested'}</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Family Quota &amp; Medical</span>
              <span className="font-bold text-[#1D1F1E] text-xs truncate block">{goldenVisaClearance.dependent_quota_count} Dependents Quota</span>
              <span className="text-[10px] text-[#0A6346] font-semibold">{goldenVisaClearance.medical_insurance_cleared ? 'Medical Insurance Cleared' : 'Pending Insurance'}</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
            <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{goldenVisaClearance.statutory_disclaimer}</p>
          </div>
        </div>
      )}
    </div>

    {showSpecialistDesks ? (
      <>
        {/* ----------------- S82: Cross-Border Remote PoA & Apostille Desk ----------------- */}
        <div data-testid="remote-poa-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                  Slice S82
                </span>
                <h3 className="font-bold text-sm text-[#1D1F1E]">Cross-Border Remote PoA &amp; Apostille Desk</h3>
              </div>
              <p className="text-xs text-[#5C615D] mt-0.5">
                Remote video notarization, Hague convention MEA apostille, and UAE Ministry of Foreign Affairs (MoFA) electronic attestation.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                Status: {remotePoA ? humanize(remotePoA.status) : 'MoFA Attested'}
              </span>
              <button
                type="button"
                data-testid="attest-remote-poa-btn"
                disabled={updatingRemotePoA || remotePoALoading}
                onClick={handleAttestRemotePoA}
                className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
              >
                <FileCheck className={`w-3.5 h-3.5 ${updatingRemotePoA ? 'animate-spin' : ''}`} />
                <span>{updatingRemotePoA ? 'Attesting…' : 'Verify & Attest MoFA Stamp'}</span>
              </button>
            </div>
          </div>

          {remotePoALoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading remote PoA desk…</div>}
          {remotePoAError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {remotePoAError}
            </div>
          )}

          {remotePoA && typeof remotePoA.poa_scope === 'string' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Principal &amp; Attorney</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{remotePoA.principal_name}</span>
                  <span className="text-[10px] text-[#5C615D]">Rep: {remotePoA.attorney_name}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">PoA Mandate Scope</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block capitalize">{remotePoA.poa_scope.replace(/_/g, ' ')}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{remotePoA.notarization_jurisdiction.replace(/_/g, ' ')}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">MEA Apostille Sticker</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{remotePoA.apostille_sticker_number || 'MEA-APOSTILLE-DEL-2026-771'}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{remotePoA.video_session_scheduled ? 'Video Notary Completed' : 'Scheduled'}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">MoFA Electronic Stamp ID</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{remotePoA.mofa_digital_stamp_id || 'MOFAIC-EATTEST-2026-443'}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{remotePoA.notarization_completed ? 'MoFA Attestation Sealed' : 'Pending'}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{remotePoA.statutory_disclaimer}</p>
              </div>
            </div>
          )}
        </div>

        {/* ----------------- S83: Cross-Border Fractional Ownership & Co-Investment Trust Desk ----------------- */}
        <div data-testid="fractional-trust-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                  Slice S83
                </span>
                <h3 className="font-bold text-sm text-[#1D1F1E]">Cross-Border Fractional Ownership &amp; Co-Investment Trust Desk</h3>
              </div>
              <p className="text-xs text-[#5C615D] mt-0.5">
                DIFC Prescribed Company / GIFT City SPV equity partitioning, declaration of trust, and nominee shareholder deed custody.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                Status: {fractionalTrust ? humanize(fractionalTrust.status) : 'Deed Executed'}
              </span>
              <button
                type="button"
                data-testid="execute-trust-deed-btn"
                disabled={updatingFractionalTrust || fractionalTrustLoading}
                onClick={handleExecuteTrustDeed}
                className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
              >
                <Handshake className={`w-3.5 h-3.5 ${updatingFractionalTrust ? 'animate-spin' : ''}`} />
                <span>{updatingFractionalTrust ? 'Executing…' : 'Execute & Seal Trust Deed'}</span>
              </button>
            </div>
          </div>

          {fractionalTrustLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading fractional trust desk…</div>}
          {fractionalTrustError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {fractionalTrustError}
            </div>
          )}

          {fractionalTrust && typeof fractionalTrust.fraction_price_usd === 'number' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">SPV Entity &amp; Jurisdiction</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{fractionalTrust.spv_name}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold uppercase">{fractionalTrust.jurisdiction.replace(/_/g, ' ')}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Investor Equity Allocation</span>
                  <span className="font-bold text-[#0A6346] text-xs truncate block">{fractionalTrust.investor_equity_share_pct}% Ownership</span>
                  <span className="text-[10px] text-[#5C615D]">{fractionalTrust.investor_fraction_count} / {fractionalTrust.total_fractions} Fractions</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Licensed Corporate Trustee</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{fractionalTrust.trustee_name}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{fractionalTrust.trust_deed_sealed ? 'Deed Sealed' : 'Drafting'}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">SPV Registration Ref</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{fractionalTrust.spv_registration_number || 'DIFC-PRESPI-PENDING'}</span>
                  <span className="text-[10px] text-[#5C615D]">${fractionalTrust.fraction_price_usd.toLocaleString()} / fraction</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{fractionalTrust.statutory_disclaimer}</p>
              </div>
            </div>
          )}
        </div>

        {/* ----------------- S88: High-Net-Worth Cross-Border Family Office Governance Desk ----------------- */}
        <div data-testid="family-office-governance-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="font-bold text-xs text-[#1D1F1E]">High-Net-Worth Cross-Border Family Office Real Estate Holding Trust Governance Desk</h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5F3EC] text-[#0A6346]">S88</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D]">
                  {familyOfficeGovernance ? humanize(familyOfficeGovernance.status) : 'Drafting'}
                </span>
              </div>
              <p className="text-[11px] text-[#5C615D] mt-0.5">
                DIFC/ADGM SFO charter, multi-jurisdiction holding equity, supervisory council, PwC statutory audit, and FATCA/CRS.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => dealRoomId && void loadFamilyOfficeGovernance(dealRoomId)}
                className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
                aria-label="Refresh family office governance desk"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${familyOfficeGovernanceLoading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                data-testid="ratify-fo-charter-btn"
                disabled={updatingFamilyOfficeGovernance || familyOfficeGovernanceLoading}
                onClick={handleRatifyGovernanceCharter}
                className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
              >
                <Handshake className={`w-3.5 h-3.5 ${updatingFamilyOfficeGovernance ? 'animate-spin' : ''}`} />
                <span>{updatingFamilyOfficeGovernance ? 'Ratifying…' : 'Ratify & Register SFO Charter'}</span>
              </button>
            </div>
          </div>

          {familyOfficeGovernanceLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading family office governance desk…</div>}
          {familyOfficeGovernanceError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {familyOfficeGovernanceError}
            </div>
          )}

          {familyOfficeGovernance && typeof familyOfficeGovernance.aggregate_holding_equity_usd === 'number' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">SFO Holding Entity</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{familyOfficeGovernance.family_office_name}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold uppercase">{familyOfficeGovernance.holding_jurisdiction.replace(/_/g, ' ')}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Holding Portfolio Equity</span>
                  <span className="font-bold text-[#0A6346] text-xs truncate block">${familyOfficeGovernance.aggregate_holding_equity_usd.toLocaleString()}</span>
                  <span className="text-[10px] text-[#5C615D]">{familyOfficeGovernance.portfolio_properties_count} Properties | {familyOfficeGovernance.cross_border_beneficiaries_count} Beneficiaries</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Supervisory Council &amp; Audit</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{familyOfficeGovernance.supervisory_council_chair} (Chair)</span>
                  <span className="text-[10px] text-[#5C615D] truncate block">{familyOfficeGovernance.statutory_audit_firm}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Statutory License &amp; Charter</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{familyOfficeGovernance.charter_document_ref || familyOfficeGovernance.statutory_license_number}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{familyOfficeGovernance.governance_charter_ratified ? 'Charter Ratified' : 'Drafting'}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{familyOfficeGovernance.statutory_disclaimer}</p>
              </div>
            </div>
          )}
        </div>

        {/* ----------------- S90: Expat Distressed Property Fire-Sale Auction & Sub-Registrar NOC Expedited Liquidation Desk ----------------- */}
        <div data-testid="distressed-liquidation-auction-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="font-bold text-xs text-[#1D1F1E]">Expat Distressed Property Fire-Sale Auction &amp; Sub-Registrar NOC Expedited Liquidation Desk</h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5F3EC] text-[#0A6346]">S90</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D]">
                  {distressedLiquidationAuction ? humanize(distressedLiquidationAuction.status) : 'Reserve Appraisal'}
                </span>
              </div>
              <p className="text-[11px] text-[#5C615D] mt-0.5">
                Urgent liquidity auction window, distressed reserve valuation, mortgagee bank liability NOC, and expedited DLD slot.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => dealRoomId && void loadDistressedLiquidationAuction(dealRoomId)}
                className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
                aria-label="Refresh distressed liquidation auction desk"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${distressedLiquidationAuctionLoading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                data-testid="clear-auction-noc-btn"
                disabled={updatingDistressedLiquidationAuction || distressedLiquidationAuctionLoading}
                onClick={handleClearAuctionBankNoc}
                className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
              >
                <Handshake className={`w-3.5 h-3.5 ${updatingDistressedLiquidationAuction ? 'animate-spin' : ''}`} />
                <span>{updatingDistressedLiquidationAuction ? 'Clearing…' : 'Approve Reserve & Clear Bank NOC'}</span>
              </button>
            </div>
          </div>

          {distressedLiquidationAuctionLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading distressed liquidation auction desk…</div>}
          {distressedLiquidationAuctionError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {distressedLiquidationAuctionError}
            </div>
          )}

          {distressedLiquidationAuction && typeof distressedLiquidationAuction.distressed_reserve_price_usd === 'number' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Auction Partner &amp; Window</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{distressedLiquidationAuction.auction_platform_partner}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{distressedLiquidationAuction.auction_window_days}-Day Fast Liquidation</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Distressed Reserve vs Market</span>
                  <span className="font-bold text-[#0A6346] text-xs truncate block">${distressedLiquidationAuction.distressed_reserve_price_usd.toLocaleString()} Reserve</span>
                  <span className="text-[10px] text-[#5C615D]">Market: ${distressedLiquidationAuction.market_valuation_usd.toLocaleString()}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Bank Liability NOC</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{distressedLiquidationAuction.bank_liability_noc_reference || 'NOC-PAYOFF-PENDING'}</span>
                  <span className="text-[10px] text-[#5C615D]">Payoff: ${distressedLiquidationAuction.outstanding_mortgage_payoff_usd.toLocaleString()}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Sub-Registrar Fast Slot</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{distressedLiquidationAuction.sub_registrar_expedite_slot || 'SLOT-UNBOOKED'}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{distressedLiquidationAuction.bank_debt_noc_cleared ? 'NOC Cleared & Settled' : 'Pending Bank NOC'}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{distressedLiquidationAuction.statutory_disclaimer}</p>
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
        + Expand Optional Specialist Desks (Remote PoA, Fractional Trust, Family Office, Distressed Auction)
      </button>
    )}
  </>
);
