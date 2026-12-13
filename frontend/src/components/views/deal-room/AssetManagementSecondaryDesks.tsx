import React from 'react';
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Receipt,
  RefreshCw,
  Scale,
} from 'lucide-react';
import type {
  CommunityHOAMaintenanceResponse,
  DigitalTenancyResponse,
  MunicipalTaxResponse,
  TenancyLeaseResponse,
} from '../../../types/api';
import { formatMoney, humanize } from './dealRoomFormatters';

interface AssetManagementSecondaryDesksProps {
  // S59: Digital Tenant Onboarding & Municipal Tenancy
  tenancyRecord: DigitalTenancyResponse | null;
  tenancyLoading: boolean;
  tenancyError: string | null;
  submittingTenancy: boolean;
  handleSubmitTenancyPortal: () => void;

  // S62: Municipal Property Tax & Form 15CA/CB Filing
  municipalTax: MunicipalTaxResponse | null;
  municipalTaxLoading: boolean;
  municipalTaxError: string | null;
  updatingTax: boolean;
  certifyingTax: boolean;
  handleUpdateTaxAssessment: () => void;
  handleCertifyCA15CB: () => void;

  // S65: Community HOA Maintenance & Sinking Fund
  hoaMaintenance: CommunityHOAMaintenanceResponse | null;
  hoaLoading: boolean;
  hoaError: string | null;
  hoaRateSqftInput: number;
  setHOARateSqftInput: (val: number) => void;
  hoaAreaSqftInput: number;
  setHOAAreaSqftInput: (val: number) => void;
  recalculatingHOA: boolean;
  updatingHOAClearance: boolean;
  handleRecalculateHOA: () => void;
  handleAuthorizeHOAClearance: () => void;

  // S73: Tenant Management & Smart Rent Ledger
  tenancyLease: TenancyLeaseResponse | null;
  tenancyLeaseLoading: boolean;
  tenancyLeaseError: string | null;
  updatingTenancyLease: boolean;
  handleVerifyEjari: () => void;
}

/**
 * Secondary asset management desks (Slices S59, S62, S65, S73).
 */
export const AssetManagementSecondaryDesks: React.FC<AssetManagementSecondaryDesksProps> = ({
  tenancyRecord,
  tenancyLoading,
  tenancyError,
  submittingTenancy,
  handleSubmitTenancyPortal,
  municipalTax,
  municipalTaxLoading,
  municipalTaxError,
  updatingTax,
  certifyingTax,
  handleUpdateTaxAssessment,
  handleCertifyCA15CB,
  hoaMaintenance,
  hoaLoading,
  hoaError,
  hoaRateSqftInput,
  setHOARateSqftInput,
  hoaAreaSqftInput,
  setHOAAreaSqftInput,
  recalculatingHOA,
  updatingHOAClearance,
  handleRecalculateHOA,
  handleAuthorizeHOAClearance,
  tenancyLease,
  tenancyLeaseLoading,
  tenancyLeaseError,
  updatingTenancyLease,
  handleVerifyEjari,
}) => (
  <>
    {/* S59: Digital Tenant Onboarding & Municipal Tenancy Registration Desk */}
    <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
              Slice S59
            </span>
            <h3 className="font-bold text-sm text-[#1D1F1E]">Digital Tenant Onboarding &amp; Municipal Tenancy Desk</h3>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            Digital unified tenancy lease agreement scaffolding, tenant KYC, and direct e-Ejari / BBMP / IGR portal submission.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
            {tenancyRecord ? humanize(tenancyRecord.registration_status) : 'Draft'}
          </span>
          <button
            type="button"
            data-testid="submit-tenancy-portal-btn"
            disabled={submittingTenancy || tenancyLoading}
            onClick={handleSubmitTenancyPortal}
            className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
          >
            <FileCheck2 className={`w-3.5 h-3.5 ${submittingTenancy ? 'animate-spin' : ''}`} />
            <span>{submittingTenancy ? 'Submitting to Portal…' : 'Submit to Government Tenancy Portal'}</span>
          </button>
        </div>
      </div>

      {tenancyLoading && (
        <div className="text-xs text-[#5C615D] py-4 text-center">Loading digital tenancy registration record…</div>
      )}

      {tenancyError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {tenancyError}
        </div>
      )}

      {tenancyRecord && typeof tenancyRecord.annual_rent_amount === 'number' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Tenant Profile</span>
              <span className="font-bold text-sm text-[#1D1F1E] block">{tenancyRecord.tenant_name}</span>
              <span className="text-[11px] text-[#5C615D] block">ID: {tenancyRecord.tenant_national_id_or_passport}</span>
              <span className="text-[11px] text-[#5C615D] block">Phone: {tenancyRecord.tenant_phone}</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Lease &amp; Escrow Deposit</span>
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#5C615D]">Annual Rent:</span>
                <span className="font-bold text-[#0A6346]">{formatMoney(tenancyRecord.annual_rent_amount, tenancyRecord.currency)}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#5C615D]">Security Deposit:</span>
                <span className="font-semibold text-[#1D1F1E]">{formatMoney(tenancyRecord.security_deposit_amount, tenancyRecord.currency)}</span>
              </div>
              <div className="flex justify-between items-center text-[10.5px] pt-1 border-t border-[#E8E6E1]">
                <span className="text-[#5C615D]">Custody:</span>
                <span className="font-semibold text-[#0E7A55]">{humanize(tenancyRecord.deposit_custody_status)}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Municipal System Filing</span>
              <span className="font-bold text-xs text-[#1D1F1E] block">{tenancyRecord.ejari_or_municipal_system}</span>
              <span className="text-[11px] text-[#5C615D] block">
                Contract Ref: {tenancyRecord.municipal_contract_number || 'Pending Submission'}
              </span>
              <span className="text-[11px] text-[#0A6346] font-semibold block">
                Cert Ref: {tenancyRecord.certificate_ref || 'Pending'}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
            <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{tenancyRecord.statutory_disclaimer}</p>
          </div>
        </div>
      )}
    </div>

    {/* ----------------- S62: Municipal Property Tax Assessment & Form 15CA/CB Filing Desk ----------------- */}
    <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <Receipt className="w-4 h-4 text-[#0E7A55]" />
            <h4 className="font-bold text-sm text-[#1D1F1E]">Municipal Property Tax &amp; Form 15CA/CB Filing Desk</h4>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
              S62 Statutory Compliance
            </span>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            BBMP/BMC SAS municipal assessment tracking, challan verification, and Chartered Accountant Form 15CB certification dossiers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
            Status: {municipalTax ? humanize(municipalTax.payment_status) : 'Pending'}
          </span>
          <button
            type="button"
            data-testid="update-tax-assessment-btn"
            disabled={updatingTax || municipalTaxLoading}
            onClick={handleUpdateTaxAssessment}
            className="py-2 px-3 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] text-[#0A6346] border border-[#AFD5C6] text-xs font-bold flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${updatingTax ? 'animate-spin' : ''}`} />
            <span>Update Assessment</span>
          </button>
          <button
            type="button"
            data-testid="certify-ca-15cb-btn"
            disabled={certifyingTax || municipalTaxLoading}
            onClick={handleCertifyCA15CB}
            className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
          >
            <FileCheck2 className={`w-3.5 h-3.5 ${certifyingTax ? 'animate-spin' : ''}`} />
            <span>{certifyingTax ? 'Certifying…' : 'Certify Form 15CB with CA'}</span>
          </button>
        </div>
      </div>

      {municipalTaxLoading && (
        <div className="text-xs text-[#5C615D] py-4 text-center">Loading municipal property tax records…</div>
      )}

      {municipalTaxError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {municipalTaxError}
        </div>
      )}

      {municipalTax && typeof municipalTax.annual_tax_due === 'number' && (
        <div className="space-y-4">
          {/* Tax Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
            <div>
              <span className="text-[#5C615D] block text-[11px]">Tax Authority</span>
              <span className="font-bold text-[#1D1F1E] text-sm">{humanize(municipalTax.tax_authority)}</span>
            </div>
            <div>
              <span className="text-[#5C615D] block text-[11px]">Assessment Year</span>
              <span className="font-bold text-[#1D1F1E] text-sm">{municipalTax.assessment_year}</span>
            </div>
            <div>
              <span className="text-[#5C615D] block text-[11px]">Annual Tax Due</span>
              <span className="font-bold text-[#0A6346] text-sm">{formatMoney(municipalTax.annual_tax_due, municipalTax.currency)}</span>
            </div>
            <div>
              <span className="text-[#5C615D] block text-[11px]">Challan Reference</span>
              <span className="font-mono text-xs text-[#1D1F1E]">{municipalTax.challan_reference_no || 'Pending Generation'}</span>
            </div>
          </div>

          {/* CA Form 15CB Certification Details */}
          <div className="p-3.5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">CA Form 15CB Status</span>
              <div className="flex items-center space-x-2 mt-0.5">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                  {humanize(municipalTax.ca_form_15cb_status)}
                </span>
                <span className="text-[11px] text-[#5C615D]">
                  CA Membership: {municipalTax.ca_membership_no || 'ICAI-Empanelled'}
                </span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Filing Dossier</span>
              <a
                href={municipalTax.dossier_url || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[#0E7A55] font-semibold hover:underline inline-flex items-center space-x-1"
              >
                <span>Download Tax Challan Pack</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Statutory Honesty Disclaimer */}
          <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
            <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{municipalTax.disclaimer}</p>
          </div>
        </div>
      )}
    </div>

    {/* ----------------- S65: Multi-Currency HOA Maintenance & Community Sinking Fund Desk ----------------- */}
    <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <Building2 className="w-4 h-4 text-[#0E7A55]" />
            <h4 className="font-bold text-sm text-[#1D1F1E]">Community HOA Maintenance & Sinking Fund Desk</h4>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
              Slice S65
            </span>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            Mollak/RERA verified community service charges, operational general fund vs capital reserve sinking fund allocation, and escrow clearance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
            Clearance: {hoaMaintenance ? humanize(hoaMaintenance.clearance_status) : 'No Dues Cleared'}
          </span>
          <button
            type="button"
            data-testid="authorize-hoa-clearance-btn"
            disabled={updatingHOAClearance || hoaLoading}
            onClick={handleAuthorizeHOAClearance}
            className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
          >
            <CheckCircle2 className={`w-3.5 h-3.5 ${updatingHOAClearance ? 'animate-spin' : ''}`} />
            <span>{updatingHOAClearance ? 'Clearing…' : 'Confirm HOA Clearance'}</span>
          </button>
        </div>
      </div>

      {hoaLoading && (
        <div className="text-xs text-[#5C615D] py-4 text-center">Loading community HOA maintenance account…</div>
      )}

      {hoaError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {hoaError}
        </div>
      )}

      {hoaMaintenance && typeof hoaMaintenance.total_annual_charge === 'number' && (
        <div className="space-y-4">
          <div className="p-4 bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl space-y-3">
            <span className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider block">
              Service Charge & Sinking Fund Simulator
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="text-[#5C615D] block text-[11px] mb-1">Service Charge / Sq. Ft ({hoaMaintenance.currency})</label>
                <input
                  type="number"
                  data-testid="hoa-rate-input"
                  value={hoaRateSqftInput}
                  step="0.1"
                  onChange={(e) => setHOARateSqftInput(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-xl border border-[#E8E6E1] bg-[#FFFFFF] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <label className="text-[#5C615D] block text-[11px] mb-1">Total Unit Area (Sq. Ft)</label>
                <input
                  type="number"
                  data-testid="hoa-area-input"
                  value={hoaAreaSqftInput}
                  onChange={(e) => setHOAAreaSqftInput(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-xl border border-[#E8E6E1] bg-[#FFFFFF] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  data-testid="calc-hoa-btn"
                  disabled={recalculatingHOA || hoaLoading}
                  onClick={handleRecalculateHOA}
                  className="w-full py-1.5 px-3 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] text-[#0A6346] border border-[#AFD5C6] text-xs font-bold transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                >
                  {recalculatingHOA ? 'Recalculating…' : 'Recalculate Mollak Charges'}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
            <div>
              <span className="text-[#5C615D] block text-[11px]">Total Annual Charge</span>
              <span className="font-bold text-[#0A6346] text-sm">
                {formatMoney(hoaMaintenance.total_annual_charge, hoaMaintenance.currency)}
              </span>
            </div>
            <div>
              <span className="text-[#5C615D] block text-[11px]">General OPEX Fund (80%)</span>
              <span className="font-bold text-[#1D1F1E] text-sm">
                {formatMoney(hoaMaintenance.general_fund_amount, hoaMaintenance.currency)}
              </span>
            </div>
            <div>
              <span className="text-[#5C615D] block text-[11px]">Sinking Reserve Fund (20%)</span>
              <span className="font-bold text-[#1D1F1E] text-sm">
                {formatMoney(hoaMaintenance.sinking_reserve_fund_amount, hoaMaintenance.currency)}
              </span>
            </div>
            <div>
              <span className="text-[#5C615D] block text-[11px]">Payment Cycle</span>
              <span className="font-bold text-[#1D1F1E] text-sm capitalize">
                {hoaMaintenance.payment_frequency}
              </span>
            </div>
          </div>

          <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl flex items-center justify-between text-xs">
            <div>
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Community &amp; Management</span>
              <span className="font-semibold text-[#1D1F1E]">{hoaMaintenance.community_name}</span>
              <span className="text-[11px] text-[#5C615D] block">{hoaMaintenance.management_company}</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Next Invoice Due</span>
              <span className="font-mono font-medium text-[#1D1F1E]">{hoaMaintenance.next_due_date || '2027-01-01'}</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
            <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{hoaMaintenance.disclaimer}</p>
          </div>
        </div>
      )}
    </div>

    {/* ----------------- S73: Tenant Management & Smart Rent Ledger Desk ----------------- */}
    <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <FileCheck2 className="w-4 h-4 text-[#0E7A55]" />
            <h4 className="font-bold text-sm text-[#1D1F1E]">Tenant Management &amp; Smart Rent Ledger Desk</h4>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
              Slice S73
            </span>
          </div>
          <p className="text-xs text-[#5C615D] mt-0.5">
            Ejari verified lease contract, automated smart cheque remittance schedule, and maintenance escrows.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs px-2.5 py-1 rounded-lg font-bold bg-[#E5F3EC] text-[#0A6346]">
            Status: {tenancyLease ? humanize(tenancyLease.rent_collection_status) : 'Active Lease'}
          </span>
          <button
            type="button"
            data-testid="verify-ejari-btn"
            disabled={updatingTenancyLease || tenancyLeaseLoading}
            onClick={handleVerifyEjari}
            className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
          >
            <CheckCircle2 className={`w-3.5 h-3.5 ${updatingTenancyLease ? 'animate-spin' : ''}`} />
            <span>{updatingTenancyLease ? 'Validating…' : 'Verify Ejari Contract'}</span>
          </button>
        </div>
      </div>

      {tenancyLeaseLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading tenancy lease ledger…</div>}
      {tenancyLeaseError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {tenancyLeaseError}
        </div>
      )}

      {tenancyLease && typeof tenancyLease.annual_rent_usd === 'number' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Primary Tenant</span>
              <span className="font-bold text-[#1D1F1E] text-xs truncate block">{tenancyLease.tenant_name}</span>
              <span className="text-[10px] text-[#5C615D]">{tenancyLease.tenant_email || 'Verified KYC'}</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Lease Term</span>
              <span className="font-bold text-[#1D1F1E] text-xs block">{tenancyLease.lease_start_date}</span>
              <span className="text-[10px] text-[#5C615D]">to {tenancyLease.lease_end_date}</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Annual Rent &amp; Cheques</span>
              <span className="font-bold text-[#0A6346] text-xs block">{formatMoney(tenancyLease.annual_rent_usd, 'USD')}</span>
              <span className="text-[10px] text-[#5C615D]">{tenancyLease.smart_cheques_count} Automated Cheques</span>
            </div>
            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
              <span className="text-[#5C615D] block text-[11px]">Ejari Registration</span>
              <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">
                {tenancyLease.ejari_certificate_number || 'EJARI-PENDING'}
              </span>
              <span className="text-[10px] text-[#0A6346] font-semibold">Government Certified</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
            <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{tenancyLease.statutory_disclaimer}</p>
          </div>
        </div>
      )}
    </div>
  </>
);
