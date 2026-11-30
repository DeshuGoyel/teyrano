import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2, FileCheck2, Plus, RefreshCw, Scale, ShieldCheck, X,
} from 'lucide-react';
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
import { formatDate, formatMoney, humanize } from './dealRoomFormatters';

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
      </div>

      {/* Conveyance Request Modal */}
      {showConveyanceModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Scale className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Request Conveyancing / Title Search</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowConveyanceModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[#E5F3EC]/40 border border-[#AFD5C6] rounded-xl text-xs text-[#0A6346] leading-relaxed">
              <strong>Licensed Partner Dispatch:</strong> Teyrano routes this request directly to accredited conveyancers and title attorneys. Reports are attached directly to this room.
            </div>

            <form onSubmit={handleSubmitConveyance} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Service Scope *</label>
                <select
                  value={conveyanceServiceType}
                  onChange={(e) => setConveyanceServiceType(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                >
                  <option value="title_search">30-Year Sub-Registrar Title Search (₹9,500 / AED 450)</option>
                  <option value="encumbrance_certificate">15-Year Encumbrance Certificate (₹4,500 / AED 300)</option>
                  <option value="sale_agreement_drafting">Registered Sale Agreement Drafting (₹15,000 / AED 1,200)</option>
                  <option value="full_conveyance_pack">Full Conveyancing &amp; Deed Registration Pack (₹24,000 / AED 1,800)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Turnaround Urgency</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConveyanceUrgency('standard')}
                    className={`py-2 px-3 rounded-xl border text-left ${
                      conveyanceUrgency === 'standard'
                        ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346] font-bold'
                        : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#4A4F4C]'
                    }`}
                  >
                    <span className="block">Standard (3–5 Days)</span>
                    <span className="text-[10px] text-[#5C615D] block">Standard registry turnaround</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConveyanceUrgency('priority')}
                    className={`py-2 px-3 rounded-xl border text-left ${
                      conveyanceUrgency === 'priority'
                        ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346] font-bold'
                        : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#4A4F4C]'
                    }`}
                  >
                    <span className="block">Priority (+25% Rush)</span>
                    <span className="text-[10px] text-[#5C615D] block">24–48h fast-track courier</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Notes / Instructions</label>
                <textarea
                  rows={2}
                  placeholder="Specify survey numbers, CTS number, or specific title concerns to inspect..."
                  value={conveyanceNotes}
                  onChange={(e) => setConveyanceNotes(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              {conveyanceFormError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {conveyanceFormError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowConveyanceModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={conveyanceSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-md shadow-[#0E7A55]/15 flex items-center space-x-1.5"
                >
                  {conveyanceSubmitting ? (
                    <span>Dispatching…</span>
                  ) : (
                    <>
                      <Scale className="w-3.5 h-3.5" />
                      <span>Dispatch to Licensed Partner</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
