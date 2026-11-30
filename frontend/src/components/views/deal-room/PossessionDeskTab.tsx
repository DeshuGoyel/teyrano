import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle, Award, CheckCircle2, ClipboardCheck, FileCheck2, Gauge, Handshake, Key, Plus, RefreshCw, Scale, ShieldCheck, Zap, X,
} from 'lucide-react';
import { api } from '../../../services/apiClient';
import { errorMessage } from '../../../lib/errors';
import type {
  DefectWarrantyRecord,
  DelayedHandoverCompensationRecord,
  HandoverSnaggingResponse,
  PossessionHandoverResponse,
  PossessionSnagItem,
  PropertyUtilityDeskResponse,
} from '../../../types/api';
import { formatDateTime, formatMoney, humanize } from './dealRoomFormatters';

interface PossessionDeskTabProps {
  dealRoomId: string | null;
  showSpecialistDesks: boolean;
  onExpandSpecialistDesks: () => void;
  onReloadDetail: () => Promise<void>;
}

/** Tab 8: Possession Handover (S46), Utility Auto-Debit (S56), Snagging Audit (S61), Latent Warranty (S84), and Delayed Handover Compensation (S87). */
export const PossessionDeskTab: React.FC<PossessionDeskTabProps> = ({
  dealRoomId,
  showSpecialistDesks,
  onExpandSpecialistDesks,
  onReloadDetail,
}) => {
  // Possession Handover & Utility Transition Desk state (S46)
  const [possessionHandover, setPossessionHandover] = useState<PossessionHandoverResponse | null>(null);
  const [possessionLoading, setPossessionLoading] = useState(false);
  const [possessionError, setPossessionError] = useState<string | null>(null);
  const [showSnagModal, setShowSnagModal] = useState(false);
  const [snagTitle, setSnagTitle] = useState('');
  const [snagArea, setSnagArea] = useState('Living Room');
  const [snagSeverity, setSnagSeverity] = useState('minor');
  const [snagPhotoUrl, setSnagPhotoUrl] = useState('');
  const [snagSubmitting, setSnagSubmitting] = useState(false);
  const [snagError, setSnagError] = useState<string | null>(null);
  const [showUtilityModal, setShowUtilityModal] = useState(false);
  const [meterElec, setMeterElec] = useState('');
  const [meterWater, setMeterWater] = useState('');
  const [meterGas, setMeterGas] = useState('');
  const [nocStatus, setNocStatus] = useState('cleared');
  const [nocRef, setNocRef] = useState('');
  const [utilitySubmitting, setUtilitySubmitting] = useState(false);
  const [utilityError, setUtilityError] = useState<string | null>(null);
  const [keyHandoverBusy, setKeyHandoverBusy] = useState(false);
  const [keyNotesInput, setKeyNotesInput] = useState('');
  const [keyTokenInput, setKeyTokenInput] = useState('');

  // Post-Possession NRI Utility & Municipality Tax Auto-Debit Desk state (S56)
  const [utilityDesk, setUtilityDesk] = useState<PropertyUtilityDeskResponse | null>(null);
  const [utilityDeskLoading, setUtilityDeskLoading] = useState(false);
  const [utilityDeskError, setUtilityDeskError] = useState<string | null>(null);
  const [recordingPaymentBillId, setRecordingPaymentBillId] = useState<string | null>(null);

  // Handover Snagging Audit & Defect Liability Desk (S61)
  const [snaggingReport, setSnaggingReport] = useState<HandoverSnaggingResponse | null>(null);
  const [snaggingLoading, setSnaggingLoading] = useState(false);
  const [snaggingError, setSnaggingError] = useState<string | null>(null);
  const [loggingSnags, setLoggingSnags] = useState(false);
  const [signingOffSnags, setSigningOffSnags] = useState(false);

  // Construction Defect Latent Warranty & Contractor Retention Escrow Desk (S84)
  const [defectWarranty, setDefectWarranty] = useState<DefectWarrantyRecord | null>(null);
  const [defectWarrantyLoading, setDefectWarrantyLoading] = useState(false);
  const [defectWarrantyError, setDefectWarrantyError] = useState<string | null>(null);
  const [updatingDefectWarranty, setUpdatingDefectWarranty] = useState(false);

  // Off-Plan Developer Delayed Handover Statutory Compensation Desk (S87)
  const [delayedHandoverCompensation, setDelayedHandoverCompensation] = useState<DelayedHandoverCompensationRecord | null>(null);
  const [delayedHandoverCompensationLoading, setDelayedHandoverCompensationLoading] = useState(false);
  const [delayedHandoverCompensationError, setDelayedHandoverCompensationError] = useState<string | null>(null);
  const [updatingDelayedHandoverCompensation, setUpdatingDelayedHandoverCompensation] = useState(false);

  // Load possession handover desk for selected room (S46)
  const loadPossessionHandover = useCallback(async (roomId: string) => {
    setPossessionLoading(true);
    setPossessionError(null);
    try {
      const data = await api.getPossessionHandover(roomId);
      setPossessionHandover(data);
      if (data) {
        if (data.electricity_meter_reading) setMeterElec(data.electricity_meter_reading);
        if (data.water_meter_reading) setMeterWater(data.water_meter_reading);
        if (data.gas_meter_reading) setMeterGas(data.gas_meter_reading);
        if (data.utility_noc_status) setNocStatus(data.utility_noc_status);
        if (data.utility_noc_ref) setNocRef(data.utility_noc_ref);
      }
    } catch (err) {
      setPossessionError(errorMessage(err, 'Could not load possession handover desk.'));
    } finally {
      setPossessionLoading(false);
    }
  }, []);

  // Load post-possession utility desk (S56)
  const loadUtilityDesk = useCallback(async (roomId: string) => {
    setUtilityDeskLoading(true);
    setUtilityDeskError(null);
    try {
      const data = await api.getUtilityDesk(roomId);
      setUtilityDesk(data);
    } catch (e) {
      setUtilityDeskError(errorMessage(e, 'Could not load utility manager desk.'));
    } finally {
      setUtilityDeskLoading(false);
    }
  }, []);

  async function handleRecordBillPayment(billId: string) {
    if (!dealRoomId || recordingPaymentBillId) return;
    setRecordingPaymentBillId(billId);
    setUtilityDeskError(null);
    try {
      const updated = await api.recordUtilityBillPayment(dealRoomId, billId, {
        payment_clearance_ref: `RCP-${Date.now().toString(36).toUpperCase()}`,
        notes: 'Cleared via NRI NRE/NRO direct debit auto-clearance mandate',
      });
      setUtilityDesk(updated);
    } catch (e) {
      setUtilityDeskError(errorMessage(e, 'Failed to record bill payment.'));
    } finally {
      setRecordingPaymentBillId(null);
    }
  }

  async function handleCreateSnag(e: React.FormEvent) {
    e.preventDefault();
    if (!dealRoomId || snagSubmitting || !snagTitle.trim()) return;
    setSnagSubmitting(true);
    setSnagError(null);
    try {
      const updated = await api.createPossessionSnag(dealRoomId, {
        title: snagTitle.trim(),
        area_name: snagArea.trim() || 'General',
        severity: snagSeverity,
        photo_url: snagPhotoUrl.trim() || undefined,
      });
      setPossessionHandover(updated);
      setShowSnagModal(false);
      setSnagTitle('');
      setSnagPhotoUrl('');
    } catch (err) {
      setSnagError(errorMessage(err, 'Failed to report snag item.'));
    } finally {
      setSnagSubmitting(false);
    }
  }

  async function handleResolveSnag(snagId: string, status: string) {
    if (!dealRoomId) return;
    try {
      const updated = await api.updatePossessionSnag(dealRoomId, snagId, {
        status,
        resolution_note: 'Rectified and verified during physical walkthrough',
      });
      setPossessionHandover(updated);
    } catch (err) {
      setPossessionError(errorMessage(err, 'Failed to update snag status.'));
    }
  }

  async function handleRecordMeterReadings(e: React.FormEvent) {
    e.preventDefault();
    if (!dealRoomId || utilitySubmitting) return;
    setUtilitySubmitting(true);
    setUtilityError(null);
    try {
      const updated = await api.recordPossessionMeterReadings(dealRoomId, {
        electricity_meter_reading: meterElec.trim() || undefined,
        water_meter_reading: meterWater.trim() || undefined,
        gas_meter_reading: meterGas.trim() || undefined,
        utility_noc_status: nocStatus,
        utility_noc_ref: nocRef.trim() || undefined,
      });
      setPossessionHandover(updated);
      setShowUtilityModal(false);
    } catch (err) {
      setUtilityError(errorMessage(err, 'Failed to record meter readings.'));
    } finally {
      setUtilitySubmitting(false);
    }
  }

  async function handleKeyHandover(action: 'seller_release' | 'buyer_acknowledge') {
    if (!dealRoomId || keyHandoverBusy) return;
    setKeyHandoverBusy(true);
    setPossessionError(null);
    try {
      const updated = await api.acknowledgePossessionKeys(dealRoomId, {
        action,
        handover_token: keyTokenInput.trim() || undefined,
        inspection_notes: keyNotesInput.trim() || undefined,
      });
      setPossessionHandover(updated);
      if (action === 'buyer_acknowledge' && dealRoomId) {
        void onReloadDetail();
      }
    } catch (err) {
      setPossessionError(errorMessage(err, `Failed to execute key handover (${action}).`));
    } finally {
      setKeyHandoverBusy(false);
    }
  }

  // Load Handover Snagging Report (S61)
  const loadHandoverSnagging = useCallback(async (roomId: string) => {
    setSnaggingLoading(true);
    setSnaggingError(null);
    try {
      const res = await api.getHandoverSnagging(roomId);
      setSnaggingReport(res);
    } catch (err) {
      setSnaggingError(errorMessage(err, 'Could not load handover snagging audit report.'));
    } finally {
      setSnaggingLoading(false);
    }
  }, []);

  const handleLogSampleSnags = async () => {
    if (!dealRoomId || loggingSnags) return;
    setLoggingSnags(true);
    setSnaggingError(null);
    try {
      const updated = await api.logHandoverSnags(dealRoomId, {
        inspector_role: 'rics_certified_partner',
        inspection_date: '2026-11-22',
        rectification_deadline: '2026-12-05',
        snags: [
          {
            id: 'snag-001',
            category: 'electrical',
            title: 'Loose earthing connection in kitchen island power point',
            description: 'Grounding impedance exceeds RERA safety limits.',
            location: 'Modular Kitchen',
            severity: 'critical',
            status: 'open',
            photo_evidence_url: 'https://vault.teyrano.internal/evidence/kitchen-earthing.jpg',
            contractor_response: 'Electrician deployed for rewiring.',
          },
          {
            id: 'snag-002',
            category: 'finishing',
            title: 'Paint discoloration on foyer ceiling panel',
            description: 'Minor moisture staining near exhaust duct.',
            location: 'Entrance Foyer',
            severity: 'minor',
            status: 'verified_resolved',
            photo_evidence_url: 'https://vault.teyrano.internal/evidence/foyer-paint.jpg',
            contractor_response: 'Ceiling touched up with primer and top coat.',
          },
        ],
      });
      setSnaggingReport(updated);
    } catch (err) {
      setSnaggingError(errorMessage(err, 'Failed to log snagging items.'));
    } finally {
      setLoggingSnags(false);
    }
  };

  const handleSignoffSnags = async () => {
    if (!dealRoomId || signingOffSnags) return;
    setSigningOffSnags(true);
    setSnaggingError(null);
    try {
      const updated = await api.updateHandoverSnaggingStatus(dealRoomId, {
        status: 'signoff_completed',
        contractor_signoff: true,
        buyer_signoff: true,
      });
      setSnaggingReport(updated);
    } catch (err) {
      setSnaggingError(errorMessage(err, 'Failed to update snagging signoff.'));
    } finally {
      setSigningOffSnags(false);
    }
  };

  // Construction Defect Latent Warranty & Contractor Retention Escrow Desk (S84)
  const loadDefectWarranty = useCallback(async (roomId: string) => {
    setDefectWarrantyLoading(true);
    setDefectWarrantyError(null);
    try {
      const res = await api.getDefectWarranty(roomId);
      setDefectWarranty(res);
    } catch (err) {
      setDefectWarrantyError(errorMessage(err, 'Could not load defect warranty record.'));
    } finally {
      setDefectWarrantyLoading(false);
    }
  }, []);

  const handleCertifyRetentionRelease = async () => {
    if (!dealRoomId || updatingDefectWarranty) return;
    setUpdatingDefectWarranty(true);
    setDefectWarrantyError(null);
    try {
      const updated = await api.updateDefectWarrantyStatus(dealRoomId, {
        snagging_audit_cleared: true,
        retention_released: true,
        warranty_certificate_number: 'DEC-2026-DXB-CERT-01',
        escrow_retention_release_ref: 'RET-ESCROW-REL-9921',
        status: 'retention_released',
        notes: 'Snagging audit 100% rectified and certified by RERA engineer.',
      });
      setDefectWarranty(updated);
    } catch (err) {
      setDefectWarrantyError(errorMessage(err, 'Failed to certify defect warranty retention release.'));
    } finally {
      setUpdatingDefectWarranty(false);
    }
  };

  // Off-Plan Developer Delayed Handover Statutory Compensation Desk (S87)
  const loadDelayedHandoverCompensation = useCallback(async (roomId: string) => {
    setDelayedHandoverCompensationLoading(true);
    setDelayedHandoverCompensationError(null);
    try {
      const res = await api.getDelayedHandoverCompensation(roomId);
      setDelayedHandoverCompensation(res);
    } catch (err) {
      setDelayedHandoverCompensationError(errorMessage(err, 'Could not load delayed handover compensation record.'));
    } finally {
      setDelayedHandoverCompensationLoading(false);
    }
  }, []);

  const handleAcknowledgeCompensationSettlement = async () => {
    if (!dealRoomId || updatingDelayedHandoverCompensation) return;
    setUpdatingDelayedHandoverCompensation(true);
    setDelayedHandoverCompensationError(null);
    try {
      const updated = await api.updateDelayedHandoverCompensationStatus(dealRoomId, {
        developer_settlement_acknowledged: true,
        compensation_disbursed_to_buyer: true,
        status: 'settlement_credited',
        notes: 'Escrow offset executed directly between Mashreq Escrow and Buyer bank account.',
      });
      setDelayedHandoverCompensation(updated);
    } catch (err) {
      setDelayedHandoverCompensationError(errorMessage(err, 'Failed to acknowledge compensation settlement.'));
    } finally {
      setUpdatingDelayedHandoverCompensation(false);
    }
  };

  useEffect(() => {
    if (!dealRoomId) return;
    loadPossessionHandover(dealRoomId);
    loadUtilityDesk(dealRoomId);
    loadHandoverSnagging(dealRoomId);
    loadDefectWarranty(dealRoomId);
    loadDelayedHandoverCompensation(dealRoomId);
  }, [
    dealRoomId,
    loadPossessionHandover,
    loadUtilityDesk,
    loadHandoverSnagging,
    loadDefectWarranty,
    loadDelayedHandoverCompensation,
  ]);

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
          <div>
            <h3 className="font-bold text-sm text-[#1D1F1E]">Post-Closing Possession Handover &amp; Utility Transition Desk</h3>
            <p className="text-xs text-[#5C615D]">
              Pre-move-in walkthrough snag tracking, dual-key custody release &amp; buyer acknowledgment, and statutory utility meter reading handovers.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <span
              className={`px-3 py-1 rounded-xl text-xs font-bold uppercase tracking-wider ${
                possessionHandover?.status === 'completed'
                  ? 'bg-[#E5F3EC] text-[#0A6346]'
                  : possessionHandover?.status === 'snags_resolved' || possessionHandover?.status === 'inspected'
                  ? 'bg-[#E5F3EC] text-[#0A6346]'
                  : 'bg-[#F7F6F3] text-[#5C615D]'
              }`}
            >
              {possessionHandover ? humanize(possessionHandover.status) : 'Scheduled'}
            </span>
            <button
              type="button"
              onClick={() => dealRoomId && void loadPossessionHandover(dealRoomId)}
              aria-label="Refresh possession handover"
              className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${possessionLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {possessionError && (
          <div className="flex items-start space-x-2 p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{possessionError}</span>
          </div>
        )}

        {/* Statutory Honesty Banner */}
        <div className="p-4 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] text-xs space-y-1.5">
          <div className="flex items-center space-x-2 font-bold text-[#0A6346]">
            <ShieldCheck className="w-4 h-4" />
            <span>Statutory Honesty &amp; Physical Handover Notice</span>
          </div>
          <p className="text-[#4A4F4C] leading-relaxed">
            {possessionHandover?.disclaimer ||
              'Teyrano records possession inspection reports, snag checklists, and utility meter transition tokens as a technology platform. Physical handover of keys and utility service connections are executed directly between transacting parties and certified utility authorities.'}
          </p>
        </div>

        {possessionLoading && !possessionHandover ? (
          <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#0E7A55] mb-2" />
            <p className="text-xs text-[#5C615D]">Loading possession handover desk...</p>
          </div>
        ) : possessionHandover && typeof possessionHandover.keys_released_by_seller === 'boolean' ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1: Key Handover & Custody Release */}
            <div className="p-5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#F7F6F3]">
                <div className="flex items-center space-x-2">
                  <Key className="w-4 h-4 text-[#0E7A55]" />
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#1D1F1E]">Key Custody Release</h4>
                </div>
                <span className="text-xs font-mono font-bold text-[#0A6346] bg-[#E5F3EC] px-2 py-0.5 rounded-md">
                  {possessionHandover.handover_token || 'POSS-TOKEN'}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-[#F7F6F3]">
                  <span className="text-[#5C615D]">Seller Physical Release:</span>
                  <span className={`font-semibold ${possessionHandover.keys_released_by_seller ? 'text-[#0A6346]' : 'text-[#5C615D]'}`}>
                    {possessionHandover.keys_released_by_seller ? 'Released' : 'Pending'}
                  </span>
                </div>
                {possessionHandover.keys_released_at && (
                  <div className="text-[11px] text-[#5C615D]">
                    Released on {formatDateTime(possessionHandover.keys_released_at)}
                  </div>
                )}

                <div className="flex justify-between items-center py-1 border-b border-[#F7F6F3]">
                  <span className="text-[#5C615D]">Buyer Acknowledgment:</span>
                  <span className={`font-semibold ${possessionHandover.keys_acknowledged_by_buyer ? 'text-[#0A6346]' : 'text-[#5C615D]'}`}>
                    {possessionHandover.keys_acknowledged_by_buyer ? 'Acknowledged' : 'Pending'}
                  </span>
                </div>
                {possessionHandover.keys_acknowledged_at && (
                  <div className="text-[11px] text-[#5C615D]">
                    Acknowledged on {formatDateTime(possessionHandover.keys_acknowledged_at)}
                  </div>
                )}

                {possessionHandover.inspection_notes && (
                  <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[11px] text-[#4A4F4C]">
                    <span className="font-semibold block text-[#1D1F1E] mb-0.5">Condition Notes:</span>
                    {possessionHandover.inspection_notes}
                  </div>
                )}

                <div className="pt-2 space-y-2">
                  <input
                    type="text"
                    placeholder="Locker token or lockbox PIN"
                    value={keyTokenInput}
                    onChange={(e) => setKeyTokenInput(e.target.value)}
                    aria-label="Handover Token"
                    className="w-full px-3 py-1.5 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                  <input
                    type="text"
                    placeholder="Move-in condition verification note"
                    value={keyNotesInput}
                    onChange={(e) => setKeyNotesInput(e.target.value)}
                    aria-label="Inspection Notes"
                    className="w-full px-3 py-1.5 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleKeyHandover('seller_release')}
                      disabled={keyHandoverBusy || possessionHandover.keys_released_by_seller}
                      aria-label="Seller Release Keys"
                      className="w-full py-2 px-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] disabled:opacity-50 text-white font-semibold text-xs shadow-sm transition-all"
                    >
                      Release Keys
                    </button>
                    <button
                      type="button"
                      onClick={() => handleKeyHandover('buyer_acknowledge')}
                      disabled={keyHandoverBusy || possessionHandover.keys_acknowledged_by_buyer}
                      aria-label="Buyer Acknowledge Keys"
                      className="w-full py-2 px-2 rounded-xl bg-[#1D1F1E] hover:bg-[#333735] disabled:opacity-50 text-white font-semibold text-xs shadow-sm transition-all"
                    >
                      Acknowledge
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Move-in Snag-List & Defects */}
            <div className="p-5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#F7F6F3]">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0E7A55]" />
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#1D1F1E]">
                    Move-In Snags ({possessionHandover.snags_resolved_count}/{possessionHandover.snag_count})
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSnagModal(true)}
                  aria-label="Report New Snag"
                  className="py-1 px-2.5 rounded-lg bg-[#E5F3EC] hover:bg-[#D5EFE3] text-[#0A6346] text-xs font-semibold flex items-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Report Snag</span>
                </button>
              </div>

              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {possessionHandover.snags && possessionHandover.snags.length > 0 ? (
                  possessionHandover.snags.map((snag: PossessionSnagItem) => (
                    <div key={snag.id} className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-semibold text-xs text-[#1D1F1E] block">{snag.title}</span>
                          <span className="text-[11px] text-[#5C615D]">{snag.area_name} • Severity: {snag.severity}</span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                            snag.status === 'rectified' || snag.status === 'accepted_as_is'
                              ? 'bg-[#E5F3EC] text-[#0A6346]'
                              : 'bg-[#FBE9E6] text-[#C03A2B]'
                          }`}
                        >
                          {humanize(snag.status)}
                        </span>
                      </div>

                      {snag.resolution_note && (
                        <div className="text-[11px] text-[#4A4F4C] italic bg-[#FFFFFF] p-2 rounded-lg border border-[#E8E6E1]">
                          {snag.resolution_note}
                        </div>
                      )}

                      {snag.status === 'open' && (
                        <div className="flex items-center space-x-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleResolveSnag(snag.id, 'rectified')}
                            className="text-[11px] font-semibold text-[#0E7A55] hover:underline"
                          >
                            Mark Rectified
                          </button>
                          <span className="text-[#5C615D] text-[10px]">•</span>
                          <button
                            type="button"
                            onClick={() => handleResolveSnag(snag.id, 'accepted_as_is')}
                            className="text-[11px] font-semibold text-[#5C615D] hover:underline"
                          >
                            Accept As-Is
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-[#5C615D] text-xs bg-[#F7F6F3] rounded-xl">
                    No defects or snags logged. Walkthrough clean.
                  </div>
                )}
              </div>
            </div>

            {/* Card 3: Utility & Meter Readings */}
            <div className="p-5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#F7F6F3]">
                <div className="flex items-center space-x-2">
                  <Gauge className="w-4 h-4 text-[#0E7A55]" />
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#1D1F1E]">Utility Readings &amp; NOC</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowUtilityModal(true)}
                  aria-label="Record Meter Readings"
                  className="py-1 px-2.5 rounded-lg bg-[#E5F3EC] hover:bg-[#D5EFE3] text-[#0A6346] text-xs font-semibold flex items-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Update</span>
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                  <span className="text-[#5C615D] flex items-center space-x-1">
                    <Zap className="w-3 h-3 text-[#0E7A55]" />
                    <span>Electricity Meter:</span>
                  </span>
                  <span className="font-mono font-medium text-[#1D1F1E]">
                    {possessionHandover.electricity_meter_reading || 'Pending walk-through'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                  <span className="text-[#5C615D]">Water Meter:</span>
                  <span className="font-mono font-medium text-[#1D1F1E]">
                    {possessionHandover.water_meter_reading || 'Pending walk-through'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                  <span className="text-[#5C615D]">Gas / LPG Meter:</span>
                  <span className="font-mono font-medium text-[#1D1F1E]">
                    {possessionHandover.gas_meter_reading || 'Pending walk-through'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                  <span className="text-[#5C615D]">Utility NOC Status:</span>
                  <span
                    className={`font-semibold uppercase tracking-wider text-[11px] ${
                      possessionHandover.utility_noc_status === 'cleared'
                        ? 'text-[#0A6346]'
                        : 'text-[#5C615D]'
                    }`}
                  >
                    {possessionHandover.utility_noc_status}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                  <span className="text-[#5C615D]">Authority Clearance Ref:</span>
                  <span className="font-mono font-medium text-[#1D1F1E]">
                    {possessionHandover.utility_noc_ref || '—'}
                  </span>
                </div>
                {possessionHandover.utility_cleared_at && (
                  <div className="flex justify-between py-1">
                    <span className="text-[#5C615D]">Cleared Date:</span>
                    <span className="text-[#4A4F4C]">{formatDateTime(possessionHandover.utility_cleared_at)}</span>
                  </div>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowUtilityModal(true)}
                  className="w-full py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-semibold text-xs shadow-sm transition-all flex items-center justify-center space-x-1.5"
                >
                  <Gauge className="w-3.5 h-3.5" />
                  <span>Record Meter Readings</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
            <p className="text-xs text-[#5C615D]">No possession handover desk initialized for this deal room.</p>
          </div>
        )}

        {/* ----------------- S56: Post-Possession NRI Utility & Municipality Tax Auto-Debit Manager ----------------- */}
        <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="font-bold text-sm text-[#1D1F1E]">Post-Possession NRI Utility &amp; Municipality Tax Auto-Debit Desk</h4>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                  S56 Auto-Clearance
                </span>
              </div>
              <p className="text-xs text-[#5C615D] mt-0.5">
                Unified recurring utility billing schedules, BBMP/Dubai Municipality property taxes, and NRE/NRO direct debit auto-clearance tracking.
              </p>
            </div>
            {utilityDesk && Array.isArray(utilityDesk.accounts) && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono bg-[#F7F6F3] border border-[#E8E6E1] text-[#1D1F1E] px-2.5 py-1 rounded-lg">
                  Accounts: {utilityDesk.accounts.length} registered
                </span>
                <span className="text-xs font-mono bg-[#E5F3EC] border border-[#AFD5C6] text-[#0A6346] px-2.5 py-1 rounded-lg">
                  Auto-Debit: {utilityDesk.accounts.some((a) => a.mandate_status === 'active') ? 'active' : 'pending'}
                </span>
              </div>
            )}
          </div>

          {/* Honesty notice */}
          <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#5C615D]">
            <strong className="text-[#1D1F1E]">Statutory Notice:</strong> Teyrano is a technology platform and does not execute direct bank debits or process utility payments. Auto-debit mandates are registered directly with the buyer&apos;s NRE/NRO banking partner and regional utility boards.
          </div>

          {utilityDeskLoading && (
            <div className="text-xs text-[#5C615D] py-4 text-center">Loading NRI utility desk accounts and schedules…</div>
          )}

          {utilityDeskError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {utilityDeskError}
            </div>
          )}

          {utilityDesk && Array.isArray(utilityDesk.accounts) && (
            <div className="space-y-4">
              {/* Summary Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
                <div>
                  <span className="text-[#5C615D] block text-[11px]">Unpaid Local Balance</span>
                  <span className="font-bold text-[#C03A2B] text-sm">
                    {formatMoney(utilityDesk.total_unpaid_local, utilityDesk.currency_local)}
                  </span>
                </div>
                <div>
                  <span className="text-[#5C615D] block text-[11px]">Converted Foreign Balance</span>
                  <span className="font-bold text-[#1D1F1E] text-sm">
                    {formatMoney(utilityDesk.total_unpaid_converted, utilityDesk.currency_converted)}
                  </span>
                </div>
                <div>
                  <span className="text-[#5C615D] block text-[11px]">Registered Accounts</span>
                  <span className="font-bold text-[#1D1F1E] text-sm">
                    {utilityDesk.accounts.length} utilities
                  </span>
                </div>
                <div>
                  <span className="text-[#5C615D] block text-[11px]">Pending Invoices</span>
                  <span className="font-bold text-[#8A5200] text-sm">
                    {utilityDesk.accounts.flatMap((a) => a.bills).filter((b) => b.status === 'unpaid' || b.status === 'pending').length} bills due
                  </span>
                </div>
              </div>

              {/* Accounts Grid */}
              <div className="space-y-2">
                <h5 className="font-bold text-xs text-[#1D1F1E] uppercase tracking-wider">Registered Utility Accounts</h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {utilityDesk.accounts.map((acc) => (
                    <div key={acc.id} className="p-3.5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl flex items-center justify-between text-xs">
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <Zap className="w-3.5 h-3.5 text-[#0E7A55]" />
                          <strong className="text-[#1D1F1E]">{acc.provider_name}</strong>
                        </div>
                        <span className="text-[#5C615D] text-[11px] block mt-0.5">
                          Consumer #{acc.account_consumer_number} · Cycle: {acc.billing_cycle}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                        Mandate {acc.mandate_status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bills Table */}
              <div className="space-y-2">
                <h5 className="font-bold text-xs text-[#1D1F1E] uppercase tracking-wider">Recurring Bills &amp; Payment Clearance Status</h5>
                <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F7F6F3] text-[#5C615D] text-[11px] uppercase tracking-wider border-b border-[#E8E6E1]">
                      <tr>
                        <th className="p-3">Provider / Purpose</th>
                        <th className="p-3">Billing Cycle</th>
                        <th className="p-3">Due Date</th>
                        <th className="p-3 text-right">Amount</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E6E1]">
                      {utilityDesk.accounts
                        .flatMap((acc) => acc.bills.map((b) => ({ ...b, provider_name: acc.provider_name })))
                        .map((bill) => {
                          const isPaid = bill.status === 'paid';
                          return (
                            <tr key={bill.id} className="hover:bg-[#F7F6F3]/50">
                              <td className="p-3 font-medium text-[#1D1F1E]">
                                {bill.provider_name}
                              </td>
                              <td className="p-3 text-[#5C615D]">{bill.bill_period}</td>
                              <td className="p-3 text-[#5C615D]">{bill.due_date}</td>
                              <td className="p-3 text-right font-bold text-[#1D1F1E]">
                                {formatMoney(bill.amount_local, bill.currency_local)}
                              </td>
                              <td className="p-3">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                    isPaid
                                      ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                                      : 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                                  }`}
                                >
                                  {bill.status}
                                </span>
                              </td>
                              <td className="p-3 text-right">
                                {!isPaid ? (
                                  <button
                                    type="button"
                                    data-testid="record-payment-btn"
                                    disabled={recordingPaymentBillId === bill.id}
                                    onClick={() => handleRecordBillPayment(bill.id)}
                                    className="px-2.5 py-1 rounded-lg bg-[#0E7A55] hover:bg-[#0A6346] text-white text-[11px] font-semibold transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                                  >
                                    {recordingPaymentBillId === bill.id ? 'Clearing…' : 'Record Payment Clearance'}
                                  </button>
                                ) : (
                                  <span className="text-[11px] font-mono text-[#0A6346]">
                                    {bill.payment_clearance_ref || 'CLEARED'}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ----------------- S61: Handover Snagging Audit & Builder Defect Liability Manager ----------------- */}
        <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
            <div>
              <div className="flex items-center space-x-2">
                <ClipboardCheck className="w-4 h-4 text-[#0E7A55]" />
                <h4 className="font-bold text-sm text-[#1D1F1E]">Handover Snagging Audit &amp; Builder Defect Liability Desk</h4>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                  S61 RERA Defect Audit
                </span>
              </div>
              <p className="text-xs text-[#5C615D] mt-0.5">
                Itemized civil, MEP, and architectural snag inspection, photographic evidence, and statutory developer defect liability tracking.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                Status: {snaggingReport ? humanize(snaggingReport.status) : 'Pending Inspection'}
              </span>
              <button
                type="button"
                data-testid="log-sample-snags-btn"
                disabled={loggingSnags || snaggingLoading}
                onClick={handleLogSampleSnags}
                className="py-2 px-3 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] text-[#0A6346] border border-[#AFD5C6] text-xs font-bold flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
              >
                <Plus className={`w-3.5 h-3.5 ${loggingSnags ? 'animate-spin' : ''}`} />
                <span>Log Snags Audit</span>
              </button>
              <button
                type="button"
                data-testid="signoff-snags-btn"
                disabled={signingOffSnags || snaggingLoading}
                onClick={handleSignoffSnags}
                className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
              >
                <FileCheck2 className={`w-3.5 h-3.5 ${signingOffSnags ? 'animate-spin' : ''}`} />
                <span>{signingOffSnags ? 'Completing…' : 'Sign Off Rectification'}</span>
              </button>
            </div>
          </div>

          {snaggingLoading && (
            <div className="text-xs text-[#5C615D] py-4 text-center">Loading handover snagging audit report…</div>
          )}

          {snaggingError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {snaggingError}
            </div>
          )}

          {snaggingReport && Array.isArray(snaggingReport.snags_data) && (
            <div className="space-y-4">
              {/* Snag Counts Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
                <div>
                  <span className="text-[#5C615D] block text-[11px]">Total Snags Logged</span>
                  <span className="font-bold text-[#1D1F1E] text-sm">{snaggingReport.snags_total_count} items</span>
                </div>
                <div>
                  <span className="text-[#5C615D] block text-[11px]">Resolved &amp; Rectified</span>
                  <span className="font-bold text-[#0A6346] text-sm">{snaggingReport.snags_resolved_count} items</span>
                </div>
                <div>
                  <span className="text-[#5C615D] block text-[11px]">Critical Defects</span>
                  <span className="font-bold text-[#C03A2B] text-sm">{snaggingReport.critical_snags_count} critical</span>
                </div>
                <div>
                  <span className="text-[#5C615D] block text-[11px]">RERA Defect Liability</span>
                  <span className="font-bold text-[#0E7A55] text-sm">
                    {snaggingReport.rera_defect_liability_active ? 'Active (5-Year Statutory)' : 'Expired'}
                  </span>
                </div>
              </div>

              {/* Snag Items List */}
              <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
                <h5 className="font-bold text-xs text-[#1D1F1E] uppercase tracking-wider">Itemized Defect Log</h5>
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {snaggingReport.snags_data && snaggingReport.snags_data.length > 0 ? (
                    snaggingReport.snags_data.map((snag) => (
                      <div key={snag.id} className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl flex items-start justify-between gap-3 text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <span
                              className={`px-2 py-0.5 rounded text-[9.5px] font-bold uppercase ${
                                snag.severity === 'critical'
                                  ? 'bg-[#FBE9E6] text-[#C03A2B] border border-[#E7BDB7]'
                                  : snag.severity === 'major'
                                  ? 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                                  : 'bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]'
                              }`}
                            >
                              {snag.severity}
                            </span>
                            <strong className="text-[#1D1F1E]">{snag.title}</strong>
                          </div>
                          <span className="text-[11px] text-[#5C615D] block">
                            Location: {snag.location} · Category: {snag.category}
                          </span>
                          {snag.contractor_response && (
                            <p className="text-[11px] italic text-[#4A4F4C]">
                              Developer Response: {snag.contractor_response}
                            </p>
                          )}
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase shrink-0 ${
                            snag.status === 'verified_resolved'
                              ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                              : 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                          }`}
                        >
                          {humanize(snag.status)}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-[#5C615D] text-xs">No defect items recorded.</div>
                  )}
                </div>
              </div>

              {/* Sign-off Status */}
              <div className="grid grid-cols-2 gap-3 p-3.5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#5C615D]">Contractor Sign-off:</span>
                  <span className={`font-semibold ${snaggingReport.contractor_signoff ? 'text-[#0A6346]' : 'text-[#8A5200]'}`}>
                    {snaggingReport.contractor_signoff ? 'Signed & Confirmed' : 'Pending'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#5C615D]">Buyer Final Sign-off:</span>
                  <span className={`font-semibold ${snaggingReport.buyer_signoff ? 'text-[#0A6346]' : 'text-[#8A5200]'}`}>
                    {snaggingReport.buyer_signoff ? 'Signed & Confirmed' : 'Pending'}
                  </span>
                </div>
              </div>

              {/* Statutory Honesty Disclaimer */}
              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{snaggingReport.disclaimer}</p>
              </div>
            </div>
          )}
        </div>

        {showSpecialistDesks ? (
          <>
        {/* ----------------- S84: Construction Defect Latent Warranty & Contractor Retention Escrow Desk ----------------- */}
        <div data-testid="defect-warranty-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                  Slice S84
                </span>
                <h3 className="font-bold text-sm text-[#1D1F1E]">Construction Defect Latent Warranty &amp; Contractor Retention Escrow Desk</h3>
              </div>
              <p className="text-xs text-[#5C615D] mt-0.5">
                10-Year Decennial liability certification, RICS structural snagging audit clearance, and licensed bank retention escrow release.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                Status: {defectWarranty ? humanize(defectWarranty.status) : 'Retention Released'}
              </span>
              <button
                type="button"
                data-testid="certify-retention-release-btn"
                disabled={updatingDefectWarranty || defectWarrantyLoading}
                onClick={handleCertifyRetentionRelease}
                className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
              >
                <Award className={`w-3.5 h-3.5 ${updatingDefectWarranty ? 'animate-spin' : ''}`} />
                <span>{updatingDefectWarranty ? 'Certifying…' : 'Certify & Release Escrow Retention'}</span>
              </button>
            </div>
          </div>

          {defectWarrantyLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading defect warranty desk…</div>}
          {defectWarrantyError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {defectWarrantyError}
            </div>
          )}

          {defectWarranty && typeof defectWarranty.retention_escrow_amount_usd === 'number' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Primary Contractor</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{defectWarranty.contractor_name}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{defectWarranty.decennial_liability_years}-Year Decennial Liability</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Retention Escrow Amount</span>
                  <span className="font-bold text-[#0A6346] text-xs truncate block">${defectWarranty.retention_escrow_amount_usd.toLocaleString()}</span>
                  <span className="text-[10px] text-[#5C615D]">{defectWarranty.retention_pct}% Statutory Escrow Hold</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Snagging &amp; Release Status</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{defectWarranty.snagging_audit_cleared ? 'Audit Cleared' : 'Pending Audit'}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{defectWarranty.retention_released ? 'Escrow Released' : 'Funds Retained'}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Decennial Certificate No</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{defectWarranty.warranty_certificate_number || 'DEC-POLICY-PENDING'}</span>
                  <span className="text-[10px] text-[#5C615D]">Valid until {defectWarranty.defects_liability_end_date}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{defectWarranty.statutory_disclaimer}</p>
              </div>
            </div>
          )}
        </div>

        {/* ----------------- S87: Off-Plan Developer Delayed Handover Statutory Compensation Desk ----------------- */}
        <div data-testid="delayed-handover-compensation-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="font-bold text-xs text-[#1D1F1E]">Off-Plan Developer Delayed Handover Statutory Compensation &amp; Liquidated Damages Escrow Desk</h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5F3EC] text-[#0A6346]">S87</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D]">
                  {delayedHandoverCompensation ? humanize(delayedHandoverCompensation.status) : 'Claim Lodged'}
                </span>
              </div>
              <p className="text-[11px] text-[#5C615D] mt-0.5">
                Contractual vs actual handover date, 9% statutory penal interest, RERA compensation notice, and escrow offset.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => dealRoomId && void loadDelayedHandoverCompensation(dealRoomId)}
                className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
                aria-label="Refresh delayed handover compensation desk"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${delayedHandoverCompensationLoading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                data-testid="settle-delay-comp-btn"
                disabled={updatingDelayedHandoverCompensation || delayedHandoverCompensationLoading}
                onClick={handleAcknowledgeCompensationSettlement}
                className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
              >
                <Handshake className={`w-3.5 h-3.5 ${updatingDelayedHandoverCompensation ? 'animate-spin' : ''}`} />
                <span>{updatingDelayedHandoverCompensation ? 'Settling…' : 'Acknowledge & Settle Escrow Offset'}</span>
              </button>
            </div>
          </div>

          {delayedHandoverCompensationLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading delayed handover compensation desk…</div>}
          {delayedHandoverCompensationError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {delayedHandoverCompensationError}
            </div>
          )}

          {delayedHandoverCompensation && typeof delayedHandoverCompensation.accumulated_compensation_usd === 'number' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Handover Timeline &amp; Delay</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{delayedHandoverCompensation.delay_months} Months Delayed</span>
                  <span className="text-[10px] text-[#5C615D]">{delayedHandoverCompensation.contractual_completion_date} &rarr; {delayedHandoverCompensation.projected_actual_handover_date}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Statutory Penal Compensation</span>
                  <span className="font-bold text-[#0A6346] text-xs truncate block">${delayedHandoverCompensation.accumulated_compensation_usd.toLocaleString()}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{delayedHandoverCompensation.statutory_penal_rate_annual_pct}% p.a. Penal Rate</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">RERA Regulatory Notice</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{delayedHandoverCompensation.rera_notice_reference}</span>
                  <span className="text-[10px] text-[#5C615D] truncate block">{delayedHandoverCompensation.escrow_retention_depository_bank}</span>
                </div>
                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                  <span className="text-[#5C615D] block text-[11px]">Settlement &amp; Disbursement</span>
                  <span className="font-bold text-[#1D1F1E] text-xs truncate block">{delayedHandoverCompensation.developer_settlement_acknowledged ? 'Developer Acknowledged' : 'Pending Settlement'}</span>
                  <span className="text-[10px] text-[#0A6346] font-semibold">{delayedHandoverCompensation.compensation_disbursed_to_buyer ? 'Credited to Buyer' : 'Pending Escrow Release'}</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                <p className="leading-relaxed">{delayedHandoverCompensation.statutory_disclaimer}</p>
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
            + Expand Optional Specialist Desks (Defect Warranty Retention, Delayed Handover Compensation)
          </button>
        )}
      </div>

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
};
