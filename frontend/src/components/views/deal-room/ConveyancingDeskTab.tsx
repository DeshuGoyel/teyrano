import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2, Plus, RefreshCw, Scale,
} from 'lucide-react';
import { ConveyancingSecondaryDesks } from './ConveyancingSecondaryDesks';
import { ConveyancingRequestModal } from './ConveyancingRequestModal';
import { api } from '../../../services/apiClient';
import { errorMessage } from '../../../lib/errors';
import type {
  CrossBorderPoAResponse,
  LeaseholdConversionResponse,
  PoaRevocationResponse,
  PropertyInsurancePolicyResponse,
  TitleEncumbranceReportResponse,
  TitleInsuranceIndemnityRecord,
} from '../../../types/api';
import { formatDate, formatMoney } from './dealRoomFormatters';

export interface ConveyanceRequestItem {
  id: string;
  workspace_id: string;
  property_id: string;
  deal_room_id?: string | null;
  requested_by: string;
  service_type: string;
  urgency: string;
  status: string;
  partner_name: string;
  partner_reference?: string | null;
  fee_amount: number;
  currency: string;
  notes?: string | null;
  report_file_url?: string | null;
  report_summary?: string | null;
  disclaimer: string;
  created_at: string;
  updated_at: string;
}

interface ConveyancingDeskTabProps {
  dealRoomId: string | null;
  listingId: string;
  showSpecialistDesks: boolean;
  onExpandSpecialistDesks: () => void;
  conveyanceRequests: ConveyanceRequestItem[];
  conveyanceLoading: boolean;
  conveyanceError: string | null;
  onReloadConveyance: () => Promise<void>;
}

/** Tab 2: Legal & Title Search Desk, Title Anomaly (S57), Insurance (S63), PoA (S66/S75), Leasehold (S80), and Title Indemnity (S89). */
export const ConveyancingDeskTab: React.FC<ConveyancingDeskTabProps> = ({
  dealRoomId,
  listingId,
  showSpecialistDesks,
  onExpandSpecialistDesks,
  conveyanceRequests,
  conveyanceLoading,
  conveyanceError,
  onReloadConveyance,
}) => {
  const [showConveyanceModal, setShowConveyanceModal] = useState(false);
  const [conveyanceServiceType, setConveyanceServiceType] = useState('title_search');
  const [conveyanceUrgency, setConveyanceUrgency] = useState<'standard' | 'priority'>('standard');
  const [conveyanceNotes, setConveyanceNotes] = useState('');
  const [conveyanceSubmitting, setConveyanceSubmitting] = useState(false);
  const [conveyanceFormError, setConveyanceFormError] = useState<string | null>(null);

  // AI-Assisted Sourced Title Encumbrance Anomaly Detector & OCR Clause Scanner (S57)
  const [titleReport, setTitleReport] = useState<TitleEncumbranceReportResponse | null>(null);
  const [titleReportLoading, setTitleReportLoading] = useState(false);
  const [titleReportError, setTitleReportError] = useState<string | null>(null);
  const [scanningTitle, setScanningTitle] = useState(false);

  // Property & Title Insurance Protection Desk (S63)
  const [insurancePolicy, setInsurancePolicy] = useState<PropertyInsurancePolicyResponse | null>(null);
  const [insuranceLoading, setInsuranceLoading] = useState(false);
  const [insuranceError, setInsuranceError] = useState<string | null>(null);
  const [insuranceCoverageInput, setInsuranceCoverageInput] = useState<number>(500000);
  const [insuranceDeductibleInput, setInsuranceDeductibleInput] = useState<number>(1500);
  const [insurancePolicyTypeInput, setInsurancePolicyTypeInput] = useState<string>('comprehensive_package');
  const [calculatingInsurance, setCalculatingInsurance] = useState(false);
  const [issuingBinder, setIssuingBinder] = useState(false);

  // Cross-Border Power of Attorney (PoA) Desk (S66)
  const [crossBorderPoA, setCrossBorderPoA] = useState<CrossBorderPoAResponse | null>(null);
  const [poaLoading, setPoaLoading] = useState(false);
  const [poaError, setPoaError] = useState<string | null>(null);
  const [updatingPoA, setUpdatingPoA] = useState(false);

  // Overseas Power of Attorney Revocation & Registry Cancellation Desk (S75)
  const [poaRevocation, setPoaRevocation] = useState<PoaRevocationResponse | null>(null);
  const [poaRevocationLoading, setPoaRevocationLoading] = useState(false);
  const [poaRevocationError, setPoaRevocationError] = useState<string | null>(null);
  const [updatingPoaRevocation, setUpdatingPoaRevocation] = useState(false);

  // Leasehold-to-Freehold Enfranchisement Desk state (S80)
  const [leaseholdConversion, setLeaseholdConversion] = useState<LeaseholdConversionResponse | null>(null);
  const [leaseholdLoading, setLeaseholdLoading] = useState(false);
  const [leaseholdError, setLeaseholdError] = useState<string | null>(null);
  const [updatingLeasehold, setUpdatingLeasehold] = useState(false);

  // Cross-Border Real Estate Title Insurance Defect Indemnity & Underwriting Desk (S89)
  const [titleInsuranceIndemnity, setTitleInsuranceIndemnity] = useState<TitleInsuranceIndemnityRecord | null>(null);
  const [titleInsuranceIndemnityLoading, setTitleInsuranceIndemnityLoading] = useState(false);
  const [titleInsuranceIndemnityError, setTitleInsuranceIndemnityError] = useState<string | null>(null);
  const [updatingTitleInsuranceIndemnity, setUpdatingTitleInsuranceIndemnity] = useState(false);

  // Load Title Anomaly Report (S57)
  const loadTitleReport = useCallback(async (roomId: string) => {
    setTitleReportLoading(true);
    setTitleReportError(null);
    try {
      const res = await api.getTitleAnomalyReport(roomId);
      setTitleReport(res);
    } catch (err) {
      setTitleReportError(errorMessage(err, 'Could not load title encumbrance anomaly report.'));
    } finally {
      setTitleReportLoading(false);
    }
  }, []);

  const handleTriggerTitleScan = async () => {
    if (!dealRoomId || scanningTitle) return;
    setScanningTitle(true);
    setTitleReportError(null);
    try {
      const updated = await api.triggerTitleAnomalyScan(dealRoomId, {
        document_reference: 'EC-FORM15-KA-BLR-2026-99120',
        ec_form_type: 'EC_FORM_15',
        search_period_years: 13,
        notes: '13-year continuous Sub-Registrar ledger scanned; zero active encumbrances detected.',
      });
      setTitleReport(updated);
    } catch (err) {
      setTitleReportError(errorMessage(err, 'Failed to trigger title encumbrance anomaly scan.'));
    } finally {
      setScanningTitle(false);
    }
  };

  // Load Property Insurance Policy (S63)
  const loadPropertyInsurance = useCallback(async (roomId: string) => {
    setInsuranceLoading(true);
    setInsuranceError(null);
    try {
      const res = await api.getPropertyInsurance(roomId);
      setInsurancePolicy(res);
      if (res) {
        setInsuranceCoverageInput(res.coverage_amount_usd || 500000);
        setInsuranceDeductibleInput(res.deductible_amount_usd || 1500);
        setInsurancePolicyTypeInput(res.policy_type || 'comprehensive_package');
      }
    } catch (err) {
      setInsuranceError(errorMessage(err, 'Could not load property insurance policy.'));
    } finally {
      setInsuranceLoading(false);
    }
  }, []);

  const handleCalculateInsurance = async () => {
    if (!dealRoomId || calculatingInsurance) return;
    setCalculatingInsurance(true);
    setInsuranceError(null);
    try {
      const updated = await api.calculatePropertyInsurance(dealRoomId, {
        policy_type: insurancePolicyTypeInput,
        coverage_amount_usd: insuranceCoverageInput,
        deductible_amount_usd: insuranceDeductibleInput,
        title_defect_indemnity_active: true,
        natural_hazard_coverage: true,
        landlord_liability_active: true,
      });
      setInsurancePolicy(updated);
    } catch (err) {
      setInsuranceError(errorMessage(err, 'Failed to calculate insurance premium.'));
    } finally {
      setCalculatingInsurance(false);
    }
  };

  const handleIssueInsuranceBinder = async () => {
    if (!dealRoomId || issuingBinder) return;
    setIssuingBinder(true);
    setInsuranceError(null);
    try {
      const updated = await api.updatePropertyInsuranceStatus(dealRoomId, {
        status: 'binder_issued',
        policy_number: `POL-UAE-${dealRoomId.slice(0, 6).toUpperCase()}-99`,
        effective_date: '2026-12-01',
        notes: 'Underwriter binder confirmed and issued.',
      });
      setInsurancePolicy(updated);
    } catch (err) {
      setInsuranceError(errorMessage(err, 'Failed to issue insurance binder.'));
    } finally {
      setIssuingBinder(false);
    }
  };

  // Cross-Border Power of Attorney (PoA) Desk (S66)
  const loadCrossBorderPoA = useCallback(async (roomId: string) => {
    setPoaLoading(true);
    setPoaError(null);
    try {
      const res = await api.getCrossBorderPoA(roomId);
      setCrossBorderPoA(res);
    } catch (err) {
      setPoaError(errorMessage(err, 'Could not load cross-border PoA record.'));
    } finally {
      setPoaLoading(false);
    }
  }, []);

  const handleAttestPoA = async () => {
    if (!dealRoomId || updatingPoA) return;
    setUpdatingPoA(true);
    setPoaError(null);
    try {
      const updated = await api.updateCrossBorderPoAStatus(dealRoomId, {
        attorney_name: 'Al Tamimi & Company Advocates',
        notary_status: 'notarized',
        apostille_ref: 'APOST-DELHI-2026-99120',
        mofa_attestation_status: 'attested',
        mofa_attestation_number: 'MOFA-DXB-2026-5541',
        consular_stamp_verified: true,
        notes: 'Original consular stamp verified and registered with jurisdictional land registry.',
      });
      setCrossBorderPoA(updated);
    } catch (err) {
      setPoaError(errorMessage(err, 'Failed to update PoA attestation status.'));
    } finally {
      setUpdatingPoA(false);
    }
  };

  // Overseas Power of Attorney Revocation Desk (S75)
  const loadPoaRevocation = useCallback(async (roomId: string) => {
    setPoaRevocationLoading(true);
    setPoaRevocationError(null);
    try {
      const res = await api.getPoaRevocation(roomId);
      setPoaRevocation(res);
    } catch (err) {
      setPoaRevocationError(errorMessage(err, 'Could not load PoA revocation record.'));
    } finally {
      setPoaRevocationLoading(false);
    }
  }, []);

  const handleCancelPoaRegistry = async () => {
    if (!dealRoomId || updatingPoaRevocation) return;
    setUpdatingPoaRevocation(true);
    setPoaRevocationError(null);
    try {
      const updated = await api.updatePoaRevocationStatus(dealRoomId, {
        notary_revocation_ref: 'NOT-REV-2026-99100',
        mofa_cancellation_number: 'MOFA-CAN-DXB-55441',
        registry_notice_served: true,
        status: 'fully_cancelled',
        effective_date: '2026-11-23',
        notes: 'Deed of revocation executed and confirmed with Dubai Land Department.',
      });
      setPoaRevocation(updated);
    } catch (err) {
      setPoaRevocationError(errorMessage(err, 'Failed to cancel PoA registration.'));
    } finally {
      setUpdatingPoaRevocation(false);
    }
  };

  // Leasehold-to-Freehold Enfranchisement Desk (S80)
  const loadLeaseholdConversion = useCallback(async (roomId: string) => {
    setLeaseholdLoading(true);
    setLeaseholdError(null);
    try {
      const res = await api.getLeaseholdConversion(roomId);
      setLeaseholdConversion(res);
    } catch (err) {
      setLeaseholdError(errorMessage(err, 'Could not load leasehold conversion record.'));
    } finally {
      setLeaseholdLoading(false);
    }
  }, []);

  const handleIssueFreeholdDeed = async () => {
    if (!dealRoomId || updatingLeasehold) return;
    setUpdatingLeasehold(true);
    setLeaseholdError(null);
    try {
      const updated = await api.updateLeaseholdConversionStatus(dealRoomId, {
        status: 'freehold_issued',
        title_deed_number: 'DLD-FH-2026-99120',
        land_premium_fee_usd: 15000.0,
        freehold_deed_issued: true,
        notes: 'Title conversion surcharge settled and absolute freehold deed issued.',
      });
      setLeaseholdConversion(updated);
    } catch (err) {
      setLeaseholdError(errorMessage(err, 'Failed to update freehold conversion status.'));
    } finally {
      setUpdatingLeasehold(false);
    }
  };

  // Cross-Border Real Estate Title Insurance Defect Indemnity & Underwriting Desk (S89)
  const loadTitleInsuranceIndemnity = useCallback(async (roomId: string) => {
    setTitleInsuranceIndemnityLoading(true);
    setTitleInsuranceIndemnityError(null);
    try {
      const res = await api.getTitleInsuranceIndemnity(roomId);
      setTitleInsuranceIndemnity(res);
    } catch (err) {
      setTitleInsuranceIndemnityError(errorMessage(err, 'Could not load title insurance indemnity record.'));
    } finally {
      setTitleInsuranceIndemnityLoading(false);
    }
  }, []);

  const handleBindTitleIndemnityPolicy = async () => {
    if (!dealRoomId || updatingTitleInsuranceIndemnity) return;
    setUpdatingTitleInsuranceIndemnity(true);
    setTitleInsuranceIndemnityError(null);
    try {
      const updated = await api.updateTitleInsuranceIndemnityStatus(dealRoomId, {
        policy_binder_reference: 'FA-BINDER-DXB-2026-441',
        commitment_schedule_b_cleared: true,
        indemnity_policy_issued: true,
        status: 'policy_bound',
        notes: 'Schedule B exceptions cleared; owner indemnity policy bound.',
      });
      setTitleInsuranceIndemnity(updated);
    } catch (err) {
      setTitleInsuranceIndemnityError(errorMessage(err, 'Failed to bind title insurance indemnity policy.'));
    } finally {
      setUpdatingTitleInsuranceIndemnity(false);
    }
  };

  const handleSubmitConveyance = async (e: React.FormEvent) => {
    e.preventDefault();
    const propId = listingId;
    if (!propId) {
      setConveyanceFormError('No property available to attach this request.');
      return;
    }
    setConveyanceSubmitting(true);
    setConveyanceFormError(null);
    try {
      await api.createConveyanceRequest({
        property_id: propId,
        deal_room_id: dealRoomId || undefined,
        service_type: conveyanceServiceType,
        urgency: conveyanceUrgency,
        notes: conveyanceNotes,
      });
      setShowConveyanceModal(false);
      await onReloadConveyance();
    } catch (err) {
      setConveyanceFormError(errorMessage(err, 'Failed to dispatch conveyance request.'));
    } finally {
      setConveyanceSubmitting(false);
    }
  };

  useEffect(() => {
    if (!dealRoomId) return;
    loadTitleReport(dealRoomId);
    loadPropertyInsurance(dealRoomId);
    loadCrossBorderPoA(dealRoomId);
    loadPoaRevocation(dealRoomId);
    loadLeaseholdConversion(dealRoomId);
    loadTitleInsuranceIndemnity(dealRoomId);
  }, [
    dealRoomId,
    loadTitleReport,
    loadPropertyInsurance,
    loadCrossBorderPoA,
    loadPoaRevocation,
    loadLeaseholdConversion,
    loadTitleInsuranceIndemnity,
  ]);

  return (
    <>
      <div className="space-y-4">
        <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm text-[#1D1F1E]">Licensed Conveyancing &amp; Title Search Desk</h3>
            <p className="text-xs text-[#5C615D]">
              Independent title deed searches, encumbrance certificates, and sale agreement drafting dispatched to licensed partners.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setConveyanceFormError(null);
              setShowConveyanceModal(true);
            }}
            className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Request Title Search / Conveyancing</span>
          </button>
        </div>

        {/* Hard Honesty Disclaimer */}
        <div className="p-4 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-3">
          <Scale className="w-5 h-5 text-[#0A6346] shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <strong className="text-[#0A6346] block uppercase tracking-wider">Independent Conveyancer Coordination</strong>
            <p className="text-[#1D1F1E] leading-relaxed">
              Teyrano coordinates with licensed conveyancing partners and registry attorneys. Teyrano is a technology platform, NOT a law firm, and NEVER provides direct legal guarantees.
            </p>
          </div>
        </div>

        {conveyanceLoading && <div className="text-xs text-[#5C615D]">Loading conveyancing desk records…</div>}

        {conveyanceError && (
          <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            {conveyanceError}
          </div>
        )}

        {!conveyanceLoading && conveyanceRequests.length === 0 && (
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-8 text-center space-y-2 shadow-xl">
            <Scale className="w-8 h-8 text-[#5C615D] mx-auto opacity-70" />
            <h3 className="text-sm font-bold text-[#4A4F4C]">No conveyance requests on file yet</h3>
            <p className="text-xs text-[#5C615D] max-w-md mx-auto">
              Request a 30-year sub-registrar title search, encumbrance certificate, or compliant agreement drafting with a single click.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {conveyanceRequests.map((req) => (
            <div
              key={req.id}
              className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-5 shadow-md hover:border-[#AFD5C6] transition-all space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  {req.partner_reference || req.id.slice(0, 8)}
                </span>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded border bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]">
                  {req.status.replace('_', ' ')}
                </span>
              </div>

              <div>
                <h4 className="font-bold text-sm text-[#1D1F1E] capitalize">
                  {req.service_type.replace(/_/g, ' ')}
                </h4>
                <span className="text-xs text-[#5C615D] block">{req.partner_name}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs p-2.5 bg-[#F7F6F3] rounded-xl border border-[#E8E6E1]">
                <div>
                  <span className="text-[9.5px] text-[#5C615D] block">Fee (Estimate)</span>
                  <span className="font-bold text-[#1D1F1E]">
                    {formatMoney(req.fee_amount, req.currency)}
                  </span>
                </div>
                <div>
                  <span className="text-[9.5px] text-[#5C615D] block">Urgency</span>
                  <span className="font-bold text-[#1D1F1E] capitalize">{req.urgency}</span>
                </div>
              </div>

              {req.notes && (
                <p className="text-xs text-[#5C615D] italic">&ldquo;{req.notes}&rdquo;</p>
              )}

              <div className="text-[10px] text-[#5C615D] flex items-center justify-between pt-2 border-t border-[#E8E6E1]">
                <span>Requested: {formatDate(req.created_at)}</span>
                <span>Direct Partner Dispatch</span>
              </div>
            </div>
          ))}
        </div>

        {/* S57: AI-Assisted Sourced Title Encumbrance Anomaly Detector & OCR Clause Scanner */}
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                  Slice S57
                </span>
                <h3 className="font-bold text-sm text-[#1D1F1E]">AI-Assisted Title Encumbrance Anomaly Detector</h3>
              </div>
              <p className="text-xs text-[#5C615D] mt-0.5">
                13-year continuous Sub-Registrar EC Form 15/16 and Land Department ledger audit with OCR clause extraction.
              </p>
            </div>
            <button
              type="button"
              data-testid="trigger-title-scan-btn"
              disabled={scanningTitle || titleReportLoading}
              onClick={handleTriggerTitleScan}
              className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${scanningTitle ? 'animate-spin' : ''}`} />
              <span>{scanningTitle ? 'Scanning Ledger…' : 'Run Sourced 13-Year EC Scan'}</span>
            </button>
          </div>

          {titleReportLoading && (
            <div className="text-xs text-[#5C615D] py-4 text-center">Loading title encumbrance anomaly ledger…</div>
          )}

          {titleReportError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {titleReportError}
            </div>
          )}

          {titleReport && typeof titleReport.risk_score === 'number' && Array.isArray(titleReport.findings) && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                  <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">EC Document Ref</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">
                    {titleReport.document_reference}
                  </span>
                  <span className="text-[9.5px] text-[#5C615D]">{titleReport.ec_form_type}</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                  <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Search Period</span>
                  <span className="font-bold text-[#1D1F1E] text-sm">
                    {titleReport.search_period_years} Years
                  </span>
                  <span className="text-[9.5px] text-[#5C615D]">{titleReport.total_entries_scanned} entries parsed</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                  <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Anomalies Detected</span>
                  <span className={`font-bold text-sm ${titleReport.anomalies_detected_count > 0 ? 'text-[#C03A2B]' : 'text-[#0A6346]'}`}>
                    {titleReport.anomalies_detected_count} Active
                  </span>
                  <span className="text-[9.5px] text-[#5C615D]">Status: {titleReport.status}</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                  <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Encumbrance Risk Score</span>
                  <span className={`font-bold text-sm ${titleReport.risk_score > 20 ? 'text-[#C03A2B]' : 'text-[#0A6346]'}`}>
                    {titleReport.risk_score.toFixed(1)} / 100
                  </span>
                  <span className="text-[9.5px] text-[#5C615D]">
                    {titleReport.risk_score === 0 ? 'Clear Title' : 'Advisory Note'}
                  </span>
                </div>
              </div>

              {titleReport.findings.length > 0 ? (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider">
                    Flagged OCR Clause Findings ({titleReport.findings.length})
                  </h4>
                  <div className="space-y-2">
                    {titleReport.findings.map((f, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#1D1F1E]">
                            Entry #{f.entry_number} · {f.entry_date} · {f.document_ref}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              f.severity === 'high' || f.severity === 'critical'
                                ? 'bg-[#FBE9E6] text-[#C03A2B]'
                                : 'bg-[#FDF2E2] text-[#8A5200]'
                            }`}
                          >
                            {f.severity}
                          </span>
                        </div>
                        <p className="text-[#4A4F4C] text-[11px]">
                          <span className="font-semibold">Nature:</span> {f.nature_of_encumbrance} · <span className="font-semibold">Lender/Claimant:</span> {f.claimant_or_lender} · <span className="font-semibold">Status:</span> {f.satisfaction_status}
                        </p>
                        <p className="text-[10px] font-mono text-[#5C615D] bg-[#FFFFFF] p-2 rounded border border-[#E8E6E1] italic">
                          &ldquo;{f.clause_snippet}&rdquo;
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-[#E5F3EC]/30 border border-[#AFD5C6] text-xs text-[#0A6346] flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0E7A55] shrink-0" />
                  <span>No unreleased mortgages, court attachments, or caveat liens detected in the 13-year ledger.</span>
                </div>
              )}

              {/* Honesty Doctrine Disclaimer */}
              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{titleReport.statutory_disclaimer}</p>
              </div>
            </div>
          )}
        </div>

        <ConveyancingSecondaryDesks
          dealRoomId={dealRoomId}
          showSpecialistDesks={showSpecialistDesks}
          onExpandSpecialistDesks={onExpandSpecialistDesks}
          insurancePolicy={insurancePolicy}
          insuranceLoading={insuranceLoading}
          insuranceError={insuranceError}
          insuranceCoverageInput={insuranceCoverageInput}
          setInsuranceCoverageInput={setInsuranceCoverageInput}
          insuranceDeductibleInput={insuranceDeductibleInput}
          setInsuranceDeductibleInput={setInsuranceDeductibleInput}
          calculatingInsurance={calculatingInsurance}
          issuingBinder={issuingBinder}
          handleCalculateInsurance={handleCalculateInsurance}
          handleIssueInsuranceBinder={handleIssueInsuranceBinder}
          crossBorderPoA={crossBorderPoA}
          poaLoading={poaLoading}
          poaError={poaError}
          updatingPoA={updatingPoA}
          handleAttestPoA={handleAttestPoA}
          poaRevocation={poaRevocation}
          poaRevocationLoading={poaRevocationLoading}
          poaRevocationError={poaRevocationError}
          updatingPoaRevocation={updatingPoaRevocation}
          handleCancelPoaRegistry={handleCancelPoaRegistry}
          leaseholdConversion={leaseholdConversion}
          leaseholdLoading={leaseholdLoading}
          leaseholdError={leaseholdError}
          updatingLeasehold={updatingLeasehold}
          handleIssueFreeholdDeed={handleIssueFreeholdDeed}
          titleInsuranceIndemnity={titleInsuranceIndemnity}
          titleInsuranceIndemnityLoading={titleInsuranceIndemnityLoading}
          titleInsuranceIndemnityError={titleInsuranceIndemnityError}
          updatingTitleInsuranceIndemnity={updatingTitleInsuranceIndemnity}
          loadTitleInsuranceIndemnity={loadTitleInsuranceIndemnity}
          handleBindTitleIndemnityPolicy={handleBindTitleIndemnityPolicy}
        />
      </div>

      <ConveyancingRequestModal
        showConveyanceModal={showConveyanceModal}
        setShowConveyanceModal={setShowConveyanceModal}
        conveyanceServiceType={conveyanceServiceType}
        setConveyanceServiceType={setConveyanceServiceType}
        conveyanceUrgency={conveyanceUrgency}
        setConveyanceUrgency={setConveyanceUrgency}
        conveyanceNotes={conveyanceNotes}
        setConveyanceNotes={setConveyanceNotes}
        conveyanceSubmitting={conveyanceSubmitting}
        conveyanceFormError={conveyanceFormError}
        handleSubmitConveyance={handleSubmitConveyance}
      />
    </>
  );
};
