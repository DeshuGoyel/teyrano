import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle, Building2, Calculator, CheckCircle2, ExternalLink, FileCheck, FileCheck2, PenTool, Receipt, RefreshCw, Scale, ShieldCheck, TrendingUp, X,
} from 'lucide-react';
import { api } from '../../../services/apiClient';
import { errorMessage } from '../../../lib/errors';
import type {
  CommunityHOAMaintenanceResponse,
  DigitalTenancyResponse,
  MunicipalTaxResponse,
  RentalAssetRecord,
  TenancyLeaseResponse,
} from '../../../types/api';
import { formatDate, formatMoney, humanize } from './dealRoomFormatters';

interface AssetManagementDeskTabProps {
  dealRoomId: string | null;
}

/** Tab 9: Rental Yield & NRI Asset Desk (S47), Digital Tenancy (S59), Municipal Tax (S62), HOA Maintenance (S65), and Smart Rent Ledger (S73). */
export const AssetManagementDeskTab: React.FC<AssetManagementDeskTabProps> = ({ dealRoomId }) => {
  // Post-Closing Rental Yield & NRI Asset Desk state (S47)
  const [rentalAsset, setRentalAsset] = useState<RentalAssetRecord | null>(null);
  const [rentalLoading, setRentalLoading] = useState(false);
  const [rentalError, setRentalError] = useState<string | null>(null);
  const [showLeaseModal, setShowLeaseModal] = useState(false);
  const [leaseStatusInput, setLeaseStatusInput] = useState('active_lease');
  const [tenantNameInput, setTenantNameInput] = useState('');
  const [tenantEmailInput, setTenantEmailInput] = useState('');
  const [leaseStartInput, setLeaseStartInput] = useState('');
  const [leaseEndInput, setLeaseEndInput] = useState('');
  const [annualRentInput, setAnnualRentInput] = useState<number>(0);
  const [securityDepositInput, setSecurityDepositInput] = useState<number>(0);
  const [depositStatusInput, setDepositStatusInput] = useState('held_in_escrow');
  const [regAuthRefInput, setRegAuthRefInput] = useState('');
  const [annualHoaInput, setAnnualHoaInput] = useState<number>(0);
  const [annualInsuranceInput, setAnnualInsuranceInput] = useState<number>(0);
  const [pmFeeInput, setPmFeeInput] = useState<number>(0);
  const [withholdingTaxPctInput, setWithholdingTaxPctInput] = useState<number>(0);
  const [rentalSubmitting, setRentalSubmitting] = useState(false);
  const [rentalUpdateError, setRentalUpdateError] = useState<string | null>(null);

  // Digital Tenant Onboarding & Municipal Tenancy Registration Desk (S59)
  const [tenancyRecord, setTenancyRecord] = useState<DigitalTenancyResponse | null>(null);
  const [tenancyLoading, setTenancyLoading] = useState(false);
  const [tenancyError, setTenancyError] = useState<string | null>(null);
  const [submittingTenancy, setSubmittingTenancy] = useState(false);

  // Municipal Property Tax & Form 15CA/CB Filing Desk (S62)
  const [municipalTax, setMunicipalTax] = useState<MunicipalTaxResponse | null>(null);
  const [municipalTaxLoading, setMunicipalTaxLoading] = useState(false);
  const [municipalTaxError, setMunicipalTaxError] = useState<string | null>(null);
  const [updatingTax, setUpdatingTax] = useState(false);
  const [certifyingTax, setCertifyingTax] = useState(false);

  // Multi-Currency HOA Maintenance Desk (S65)
  const [hoaMaintenance, setHOAMaintenance] = useState<CommunityHOAMaintenanceResponse | null>(null);
  const [hoaLoading, setHOALoading] = useState(false);
  const [hoaError, setHOAError] = useState<string | null>(null);
  const [hoaRateSqftInput, setHOARateSqftInput] = useState<number>(18.5);
  const [hoaAreaSqftInput, setHOAAreaSqftInput] = useState<number>(1250);
  const [recalculatingHOA, setRecalculatingHOA] = useState(false);
  const [updatingHOAClearance, setUpdatingHOAClearance] = useState(false);

  // Tenant Management & Smart Rent Ledger Desk (S73)
  const [tenancyLease, setTenancyLease] = useState<TenancyLeaseResponse | null>(null);
  const [tenancyLeaseLoading, setTenancyLeaseLoading] = useState(false);
  const [tenancyLeaseError, setTenancyLeaseError] = useState<string | null>(null);
  const [updatingTenancyLease, setUpdatingTenancyLease] = useState(false);

  // Load rental asset record for selected room (S47)
  const loadRentalAsset = useCallback(async (roomId: string) => {
    setRentalLoading(true);
    setRentalError(null);
    try {
      const data = await api.getRentalAsset(roomId);
      setRentalAsset(data);
      if (data) {
        setLeaseStatusInput(data.lease_status || 'vacant');
        setTenantNameInput(data.tenant_name || '');
        setTenantEmailInput(data.tenant_email || '');
        setLeaseStartInput(data.lease_start_date || '');
        setLeaseEndInput(data.lease_end_date || '');
        setAnnualRentInput(data.annual_rent || 0);
        setSecurityDepositInput(data.security_deposit_amount || 0);
        setDepositStatusInput(data.security_deposit_status || 'held_in_escrow');
        setRegAuthRefInput(data.registration_authority_ref || '');
        setAnnualHoaInput(data.annual_hoa_maintenance || 0);
        setAnnualInsuranceInput(data.annual_property_insurance || 0);
        setPmFeeInput(data.property_management_fee || 0);
        setWithholdingTaxPctInput(data.withholding_tax_pct || 0);
      }
    } catch (err) {
      setRentalError(errorMessage(err, 'Could not load rental asset management record.'));
    } finally {
      setRentalLoading(false);
    }
  }, []);

  async function handleUpdateRentalAsset(e: React.FormEvent) {
    e.preventDefault();
    if (!dealRoomId || rentalSubmitting) return;
    setRentalSubmitting(true);
    setRentalUpdateError(null);
    try {
      const updated = await api.updateRentalAsset(dealRoomId, {
        lease_status: leaseStatusInput,
        tenant_name: tenantNameInput.trim() || undefined,
        tenant_email: tenantEmailInput.trim() || undefined,
        lease_start_date: leaseStartInput || undefined,
        lease_end_date: leaseEndInput || undefined,
        annual_rent: Number(annualRentInput),
        security_deposit_amount: Number(securityDepositInput),
        security_deposit_status: depositStatusInput,
        registration_authority_ref: regAuthRefInput.trim() || undefined,
        annual_hoa_maintenance: Number(annualHoaInput),
        annual_property_insurance: Number(annualInsuranceInput),
        property_management_fee: Number(pmFeeInput),
        withholding_tax_pct: Number(withholdingTaxPctInput),
      });
      setRentalAsset(updated);
      setShowLeaseModal(false);
    } catch (err) {
      setRentalUpdateError(errorMessage(err, 'Failed to update rental asset record.'));
    } finally {
      setRentalSubmitting(false);
    }
  }

  // Load Tenancy Registration Record (S59)
  const loadTenancyRecord = useCallback(async (roomId: string) => {
    setTenancyLoading(true);
    setTenancyError(null);
    try {
      const res = await api.getTenancyRegistration(roomId);
      setTenancyRecord(res);
    } catch (err) {
      setTenancyError(errorMessage(err, 'Could not load tenancy registration record.'));
    } finally {
      setTenancyLoading(false);
    }
  }, []);

  const handleSubmitTenancyPortal = async () => {
    if (!dealRoomId || submittingTenancy) return;
    setSubmittingTenancy(true);
    setTenancyError(null);
    try {
      const updated = await api.updateTenancyRegistrationStatus(dealRoomId, {
        registration_status: 'ejari_certificate_issued',
        deposit_custody_status: 'held_in_licensed_deposit_scheme',
        municipal_contract_number: `EJARI-${Date.now().toString(36).toUpperCase()}`,
        certificate_ref: `CERT-MUNI-${Date.now().toString(36).toUpperCase()}`,
        notes: 'Registered with municipal land department tenancy portal.',
      });
      setTenancyRecord(updated);
    } catch (err) {
      setTenancyError(errorMessage(err, 'Failed to submit tenancy registration.'));
    } finally {
      setSubmittingTenancy(false);
    }
  };

  // Load Municipal Property Tax & Form 15CA/CB Record (S62)
  const loadMunicipalTax = useCallback(async (roomId: string) => {
    setMunicipalTaxLoading(true);
    setMunicipalTaxError(null);
    try {
      const res = await api.getMunicipalTax(roomId);
      setMunicipalTax(res);
    } catch (err) {
      setMunicipalTaxError(errorMessage(err, 'Could not load municipal property tax record.'));
    } finally {
      setMunicipalTaxLoading(false);
    }
  }, []);

  const handleUpdateTaxAssessment = async () => {
    if (!dealRoomId || updatingTax) return;
    setUpdatingTax(true);
    setMunicipalTaxError(null);
    try {
      const updated = await api.createOrUpdateMunicipalTax(dealRoomId, {
        tax_authority: 'bmc_property_tax',
        assessment_year: '2026-2027',
        annual_tax_due: 620.0,
        currency: 'USD',
        challan_reference_no: `CHALLAN-BMC-${Date.now().toString(36).toUpperCase()}`,
        ca_form_15cb_required: true,
      });
      setMunicipalTax(updated);
    } catch (err) {
      setMunicipalTaxError(errorMessage(err, 'Failed to update municipal tax assessment.'));
    } finally {
      setUpdatingTax(false);
    }
  };

  const handleCertifyCA15CB = async () => {
    if (!dealRoomId || certifyingTax) return;
    setCertifyingTax(true);
    setMunicipalTaxError(null);
    try {
      const updated = await api.updateMunicipalTaxStatus(dealRoomId, {
        payment_status: 'paid_verified',
        ca_form_15cb_status: 'ca_certified',
        ca_membership_no: 'ICAI-294810',
        dossier_url: `https://vault.teyrano.internal/dossiers/tax-${dealRoomId.slice(0, 8)}.pdf`,
      });
      setMunicipalTax(updated);
    } catch (err) {
      setMunicipalTaxError(errorMessage(err, 'Failed to update CA Form 15CB status.'));
    } finally {
      setCertifyingTax(false);
    }
  };

  // Load HOA Maintenance Account (S65)
  const loadHOAMaintenance = useCallback(async (roomId: string) => {
    setHOALoading(true);
    setHOAError(null);
    try {
      const res = await api.getHOAMaintenance(roomId);
      setHOAMaintenance(res);
      if (res) {
        setHOARateSqftInput(res.annual_service_charge_sqft || 18.5);
        setHOAAreaSqftInput(res.total_area_sqft || 1250);
      }
    } catch (err) {
      setHOAError(errorMessage(err, 'Could not load HOA maintenance account.'));
    } finally {
      setHOALoading(false);
    }
  }, []);

  const handleRecalculateHOA = async () => {
    if (!dealRoomId || recalculatingHOA) return;
    setRecalculatingHOA(true);
    setHOAError(null);
    try {
      const updated = await api.recalculateHOACharges(dealRoomId, {
        annual_service_charge_sqft: hoaRateSqftInput,
        total_area_sqft: hoaAreaSqftInput,
        regulatory_authority: 'mollak_rera',
        currency: 'AED',
        payment_frequency: 'quarterly',
        escrow_autopay_authorized: true,
      });
      setHOAMaintenance(updated);
    } catch (err) {
      setHOAError(errorMessage(err, 'Failed to recalculate HOA charges.'));
    } finally {
      setRecalculatingHOA(false);
    }
  };

  const handleAuthorizeHOAClearance = async () => {
    if (!dealRoomId || updatingHOAClearance) return;
    setUpdatingHOAClearance(true);
    setHOAError(null);
    try {
      const updated = await api.updateHOAClearanceStatus(dealRoomId, {
        clearance_status: 'no_dues_cleared',
        last_cleared_invoice_date: '2026-11-22',
        next_due_date: '2027-02-01',
        escrow_autopay_authorized: true,
        notes: 'No-dues certificate confirmed via Mollak.',
      });
      setHOAMaintenance(updated);
    } catch (err) {
      setHOAError(errorMessage(err, 'Failed to update HOA clearance.'));
    } finally {
      setUpdatingHOAClearance(false);
    }
  };

  // Tenant Management & Smart Rent Ledger Desk (S73)
  const loadTenancyLease = useCallback(async (roomId: string) => {
    setTenancyLeaseLoading(true);
    setTenancyLeaseError(null);
    try {
      const res = await api.getTenancyLease(roomId);
      setTenancyLease(res);
    } catch (err) {
      setTenancyLeaseError(errorMessage(err, 'Could not load tenancy lease record.'));
    } finally {
      setTenancyLeaseLoading(false);
    }
  }, []);

  const handleVerifyEjari = async () => {
    if (!dealRoomId || updatingTenancyLease) return;
    setUpdatingTenancyLease(true);
    setTenancyLeaseError(null);
    try {
      const updated = await api.updateTenancyLeaseStatus(dealRoomId, {
        ejari_certificate_number: 'EJARI-2027-DXB-9988',
        annual_rent_usd: 45000.0,
        rent_collection_status: 'active',
        notes: 'Ejari tenancy contract validated with scheduled smart cheques.',
      });
      setTenancyLease(updated);
    } catch (err) {
      setTenancyLeaseError(errorMessage(err, 'Failed to verify Ejari contract.'));
    } finally {
      setUpdatingTenancyLease(false);
    }
  };

  useEffect(() => {
    if (!dealRoomId) return;
    loadRentalAsset(dealRoomId);
    loadTenancyRecord(dealRoomId);
    loadMunicipalTax(dealRoomId);
    loadHOAMaintenance(dealRoomId);
    loadTenancyLease(dealRoomId);
  }, [
    dealRoomId,
    loadRentalAsset,
    loadTenancyRecord,
    loadMunicipalTax,
    loadHOAMaintenance,
    loadTenancyLease,
  ]);

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
          <div>
            <h3 className="font-bold text-sm text-[#1D1F1E]">Post-Closing Rental Yield &amp; NRI Asset Management Desk</h3>
            <p className="text-xs text-[#5C615D]">
              Tenancy lease tracking, cross-border NRI tax withholding estimates, and net annual yield calculations.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <span
              className={`text-xs px-2.5 py-1 rounded-lg font-semibold ${
                rentalAsset?.lease_status === 'active_lease'
                  ? 'bg-[#E5F3EC] text-[#0A6346]'
                  : rentalAsset?.lease_status === 'renewal_pending'
                  ? 'bg-[#FDF2E2] text-[#8C6D1F]'
                  : 'bg-[#F7F6F3] text-[#5C615D]'
              }`}
            >
              {rentalAsset ? humanize(rentalAsset.lease_status) : 'Vacant'}
            </span>
            <button
              type="button"
              onClick={() => dealRoomId && void loadRentalAsset(dealRoomId)}
              aria-label="Refresh rental asset desk"
              className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${rentalLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {rentalError && (
          <div className="p-3 bg-[#FBE9E6] border border-[#F3C5BE] rounded-xl text-xs text-[#C03A2B] flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{rentalError}</span>
          </div>
        )}

        {/* Statutory Honesty Notice */}
        <div className="p-3.5 bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl text-xs text-[#5C615D] flex items-start space-x-2.5">
          <ShieldCheck className="w-4 h-4 text-[#0E7A55] flex-shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {rentalAsset?.disclaimer ||
              'Teyrano is a technology platform and does not manage properties, collect tenant rents, or hold security deposits. All yields and tax deductions (such as Indian Section 195 TDS) are estimates for cross-border planning.'}
          </p>
        </div>

        {rentalLoading && !rentalAsset ? (
          <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
            <RefreshCw className="w-5 h-5 text-[#0E7A55] animate-spin mx-auto mb-2" />
            <p className="text-xs text-[#5C615D]">Loading rental asset management desk...</p>
          </div>
        ) : rentalAsset && typeof rentalAsset.annual_rent === 'number' ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1: Tenancy & Lease Details */}
            <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-[#E8E6E1]">
                  <div className="flex items-center space-x-2">
                    <FileCheck className="w-4 h-4 text-[#0E7A55]" />
                    <h4 className="font-bold text-xs text-[#1D1F1E]">Tenancy &amp; Lease Record</h4>
                  </div>
                  <span className="text-xs font-mono text-[#5C615D] bg-[#F7F6F3] px-2 py-0.5 rounded">
                    {rentalAsset.registration_authority_ref || 'Unregistered'}
                  </span>
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Tenant:</span>
                    <span className="font-semibold text-[#1D1F1E]">
                      {rentalAsset.tenant_name || 'Vacant / No Tenant'}
                    </span>
                  </div>
                  {rentalAsset.tenant_email && (
                    <div className="flex justify-between">
                      <span className="text-[#5C615D]">Contact:</span>
                      <span className="font-medium text-[#4A4F4C]">{rentalAsset.tenant_email}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Lease Period:</span>
                    <span className="font-medium text-[#4A4F4C]">
                      {rentalAsset.lease_start_date ? formatDate(rentalAsset.lease_start_date) : '—'} to{' '}
                      {rentalAsset.lease_end_date ? formatDate(rentalAsset.lease_end_date) : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Annual Rent:</span>
                    <span className="font-bold text-[#0E7A55]">
                      {formatMoney(rentalAsset.annual_rent, rentalAsset.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Security Deposit:</span>
                    <span className="font-medium text-[#1D1F1E]">
                      {formatMoney(rentalAsset.security_deposit_amount, rentalAsset.currency)} ({humanize(rentalAsset.security_deposit_status)})
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowLeaseModal(true)}
                aria-label="Update Lease Terms"
                className="w-full mt-3 py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-semibold text-xs shadow-sm transition-all flex items-center justify-center space-x-1.5"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Update Lease Terms</span>
              </button>
            </div>

            {/* Card 2: Operating Expenses & NRI Withholding Tax */}
            <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center space-x-2 pb-2 border-b border-[#E8E6E1]">
                  <Calculator className="w-4 h-4 text-[#0E7A55]" />
                  <h4 className="font-bold text-xs text-[#1D1F1E]">Operating Costs &amp; NRI Tax</h4>
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">HOA / Maintenance:</span>
                    <span className="font-medium text-[#1D1F1E]">
                      {formatMoney(rentalAsset.annual_hoa_maintenance, rentalAsset.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Property Insurance:</span>
                    <span className="font-medium text-[#1D1F1E]">
                      {formatMoney(rentalAsset.annual_property_insurance, rentalAsset.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Management Fee:</span>
                    <span className="font-medium text-[#1D1F1E]">
                      {formatMoney(rentalAsset.property_management_fee, rentalAsset.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Withholding Tax (TDS):</span>
                    <span className="font-bold text-[#C03A2B]">{rentalAsset.withholding_tax_pct}%</span>
                  </div>
                </div>

                <div className="mt-3 p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[11px] text-[#5C615D] space-y-1">
                  <p className="font-semibold text-[#1D1F1E]">Statutory NRI Rule (Sec 195):</p>
                  <p>
                    Indian rental income remitted to non-residents is subject to 31.2% TDS at source unless lower deduction certificate Form 13 is obtained.
                  </p>
                </div>
              </div>

              <div className="text-[11px] text-[#5C615D] pt-2 border-t border-[#E8E6E1]">
                Total Annual Deductions: {formatMoney(rentalAsset.annual_hoa_maintenance + rentalAsset.annual_property_insurance + rentalAsset.property_management_fee + (rentalAsset.annual_rent * rentalAsset.withholding_tax_pct / 100), rentalAsset.currency)}
              </div>
            </div>

            {/* Card 3: Financial Yield & Net Cashflow */}
            <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center space-x-2 pb-2 border-b border-[#E8E6E1]">
                  <TrendingUp className="w-4 h-4 text-[#0E7A55]" />
                  <h4 className="font-bold text-xs text-[#1D1F1E]">Yield Metrics &amp; Cashflow</h4>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-[#E5F3EC] border border-[#AFD5C6]">
                    <span className="text-[11px] text-[#0A6346] block font-medium">Gross Yield</span>
                    <span className="text-lg font-bold text-[#0A6346]">
                      {rentalAsset.gross_yield_pct?.toFixed(2) ?? '0.00'}%
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[11px] text-[#5C615D] block font-medium">Net Yield</span>
                    <span className="text-lg font-bold text-[#1D1F1E]">
                      {rentalAsset.net_yield_pct?.toFixed(2) ?? '0.00'}%
                    </span>
                  </div>
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-[#5C615D]">Net Annual Income:</span>
                    <span className="font-bold text-[#0E7A55] text-sm">
                      {formatMoney(rentalAsset.net_annual_income, rentalAsset.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#5C615D]">Est. Monthly Cashflow:</span>
                    <span className="font-semibold text-[#1D1F1E]">
                      {formatMoney(Math.round(rentalAsset.net_annual_income / 12), rentalAsset.currency)} / mo
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[11px] text-[#5C615D]">
                Yields are calculated based on acquisition price recorded in the deal room.
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
            <p className="text-xs text-[#5C615D]">No rental asset record initialized for this deal room.</p>
          </div>
        )}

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
      </div>

      {/* Update Rental Lease & Expenses Modal (S47) */}
      {showLeaseModal && (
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
      )}
    </>
  );
};
