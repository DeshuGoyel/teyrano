import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle, Calculator, FileCheck, PenTool, RefreshCw, ShieldCheck, TrendingUp,
} from 'lucide-react';
import { AssetManagementSecondaryDesks } from './AssetManagementSecondaryDesks';
import { AssetManagementLeaseModal } from './AssetManagementLeaseModal';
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

        <AssetManagementSecondaryDesks
          tenancyRecord={tenancyRecord}
          tenancyLoading={tenancyLoading}
          tenancyError={tenancyError}
          submittingTenancy={submittingTenancy}
          handleSubmitTenancyPortal={handleSubmitTenancyPortal}
          municipalTax={municipalTax}
          municipalTaxLoading={municipalTaxLoading}
          municipalTaxError={municipalTaxError}
          updatingTax={updatingTax}
          certifyingTax={certifyingTax}
          handleUpdateTaxAssessment={handleUpdateTaxAssessment}
          handleCertifyCA15CB={handleCertifyCA15CB}
          hoaMaintenance={hoaMaintenance}
          hoaLoading={hoaLoading}
          hoaError={hoaError}
          hoaRateSqftInput={hoaRateSqftInput}
          setHOARateSqftInput={setHOARateSqftInput}
          hoaAreaSqftInput={hoaAreaSqftInput}
          setHOAAreaSqftInput={setHOAAreaSqftInput}
          recalculatingHOA={recalculatingHOA}
          updatingHOAClearance={updatingHOAClearance}
          handleRecalculateHOA={handleRecalculateHOA}
          handleAuthorizeHOAClearance={handleAuthorizeHOAClearance}
          tenancyLease={tenancyLease}
          tenancyLeaseLoading={tenancyLeaseLoading}
          tenancyLeaseError={tenancyLeaseError}
          updatingTenancyLease={updatingTenancyLease}
          handleVerifyEjari={handleVerifyEjari}
        />
      </div>

      <AssetManagementLeaseModal
        showLeaseModal={showLeaseModal}
        setShowLeaseModal={setShowLeaseModal}
        rentalAsset={rentalAsset}
        rentalUpdateError={rentalUpdateError}
        leaseStatusInput={leaseStatusInput}
        setLeaseStatusInput={setLeaseStatusInput}
        regAuthRefInput={regAuthRefInput}
        setRegAuthRefInput={setRegAuthRefInput}
        tenantNameInput={tenantNameInput}
        setTenantNameInput={setTenantNameInput}
        tenantEmailInput={tenantEmailInput}
        setTenantEmailInput={setTenantEmailInput}
        leaseStartInput={leaseStartInput}
        setLeaseStartInput={setLeaseStartInput}
        leaseEndInput={leaseEndInput}
        setLeaseEndInput={setLeaseEndInput}
        annualRentInput={annualRentInput}
        setAnnualRentInput={setAnnualRentInput}
        securityDepositInput={securityDepositInput}
        setSecurityDepositInput={setSecurityDepositInput}
        depositStatusInput={depositStatusInput}
        setDepositStatusInput={setDepositStatusInput}
        withholdingTaxPctInput={withholdingTaxPctInput}
        setWithholdingTaxPctInput={setWithholdingTaxPctInput}
        annualHoaInput={annualHoaInput}
        setAnnualHoaInput={setAnnualHoaInput}
        annualInsuranceInput={annualInsuranceInput}
        setAnnualInsuranceInput={setAnnualInsuranceInput}
        pmFeeInput={pmFeeInput}
        setPmFeeInput={setPmFeeInput}
        rentalSubmitting={rentalSubmitting}
        handleUpdateRentalAsset={handleUpdateRentalAsset}
      />
    </>
  );
};
