import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle, CheckCircle2, Clock, FileCheck, PenTool, RefreshCw, Scale, ShieldCheck,
} from 'lucide-react';
import { ClosingSecondaryDesks } from './ClosingSecondaryDesks';
import { ClosingModals } from './ClosingModals';
import { api } from '../../../services/apiClient';
import { errorMessage } from '../../../lib/errors';
import type {
  ClosingDeedExecutionResponse,
  CommercialVatResponse,
  DistressedLiquidationAuctionRecord,
  FamilyOfficeGovernanceRecord,
  FractionalTrustRecord,
  GoldenVisaClearanceResponse,
  RemotePoAResponse,
  ResaleNocResponse,
} from '../../../types/api';
import { formatDate, formatDateTime, formatMoney, humanize } from './dealRoomFormatters';

interface ClosingDeskTabProps {
  dealRoomId: string | null;
  agreedPrice?: number;
  userId?: string;
  userEmail?: string;
  showSpecialistDesks: boolean;
  onExpandSpecialistDesks: () => void;
}

/** Tab 7: Closing Execution & Notary (S45), Resale NOC (S71), Commercial VAT (S79), Golden Visa (S81), Remote PoA (S82), Fractional Trust (S83), Family Office (S88), and Auction (S90). */
export const ClosingDeskTab: React.FC<ClosingDeskTabProps> = ({
  dealRoomId,
  agreedPrice,
  userId,
  userEmail,
  showSpecialistDesks,
  onExpandSpecialistDesks,
}) => {
  // Closing Execution & Notary Desk state (S45)
  const [closingExecution, setClosingExecution] = useState<ClosingDeedExecutionResponse | null>(null);
  const [closingLoading, setClosingLoading] = useState(false);
  const [closingError, setClosingError] = useState<string | null>(null);
  const [signingBusy, setSigningBusy] = useState(false);
  const [signingMethod, setSigningMethod] = useState('uae_pass');
  const [showEStampModal, setShowEStampModal] = useState(false);
  const [estampCertNo, setEstampCertNo] = useState('');
  const [estampAmount, setEstampAmount] = useState<number>(0);
  const [estampChallan, setEstampChallan] = useState('');
  const [estampSubmitting, setEstampSubmitting] = useState(false);
  const [estampError, setEstampError] = useState<string | null>(null);
  const [showNotaryModal, setShowNotaryModal] = useState(false);
  const [notarySessionId, setNotarySessionId] = useState('');
  const [notaryName, setNotaryName] = useState('');
  const [notaryLicense, setNotaryLicense] = useState('');
  const [notarySubmitting, setNotarySubmitting] = useState(false);
  const [notaryError, setNotaryError] = useState<string | null>(null);

  // Secondary Market Developer Resale NOC & Clearance Desk (S71)
  const [resaleNoc, setResaleNoc] = useState<ResaleNocResponse | null>(null);
  const [resaleNocLoading, setResaleNocLoading] = useState(false);
  const [resaleNocError, setResaleNocError] = useState<string | null>(null);
  const [updatingResaleNoc, setUpdatingResaleNoc] = useState(false);

  // Commercial Property VAT Apportionment & Reverse Charge Desk state (S79)
  const [commercialVat, setCommercialVat] = useState<CommercialVatResponse | null>(null);
  const [commercialVatLoading, setCommercialVatLoading] = useState(false);
  const [commercialVatError, setCommercialVatError] = useState<string | null>(null);
  const [updatingCommercialVat, setUpdatingCommercialVat] = useState(false);

  // Golden Visa Real Estate Investment Desk state (S81)
  const [goldenVisaClearance, setGoldenVisaClearance] = useState<GoldenVisaClearanceResponse | null>(null);
  const [goldenVisaClearanceLoading, setGoldenVisaClearanceLoading] = useState(false);
  const [goldenVisaClearanceError, setGoldenVisaClearanceError] = useState<string | null>(null);
  const [updatingGoldenVisaClearance, setUpdatingGoldenVisaClearance] = useState(false);

  // Cross-Border Remote PoA & Apostille Desk state (S82)
  const [remotePoA, setRemotePoA] = useState<RemotePoAResponse | null>(null);
  const [remotePoALoading, setRemotePoALoading] = useState(false);
  const [remotePoAError, setRemotePoAError] = useState<string | null>(null);
  const [updatingRemotePoA, setUpdatingRemotePoA] = useState(false);

  // Cross-Border Fractional Ownership & Co-Investment Trust Desk (S83)
  const [fractionalTrust, setFractionalTrust] = useState<FractionalTrustRecord | null>(null);
  const [fractionalTrustLoading, setFractionalTrustLoading] = useState(false);
  const [fractionalTrustError, setFractionalTrustError] = useState<string | null>(null);
  const [updatingFractionalTrust, setUpdatingFractionalTrust] = useState(false);

  // High-Net-Worth Cross-Border Family Office Governance Desk (S88)
  const [familyOfficeGovernance, setFamilyOfficeGovernance] = useState<FamilyOfficeGovernanceRecord | null>(null);
  const [familyOfficeGovernanceLoading, setFamilyOfficeGovernanceLoading] = useState(false);
  const [familyOfficeGovernanceError, setFamilyOfficeGovernanceError] = useState<string | null>(null);
  const [updatingFamilyOfficeGovernance, setUpdatingFamilyOfficeGovernance] = useState(false);

  // Expat Distressed Property Fire-Sale Auction & Sub-Registrar NOC Expedited Liquidation Desk (S90)
  const [distressedLiquidationAuction, setDistressedLiquidationAuction] = useState<DistressedLiquidationAuctionRecord | null>(null);
  const [distressedLiquidationAuctionLoading, setDistressedLiquidationAuctionLoading] = useState(false);
  const [distressedLiquidationAuctionError, setDistressedLiquidationAuctionError] = useState<string | null>(null);
  const [updatingDistressedLiquidationAuction, setUpdatingDistressedLiquidationAuction] = useState(false);

  // Load the closing execution & notary desk for the selected room (S45)
  const loadClosingExecution = useCallback(async (roomId: string) => {
    setClosingLoading(true);
    setClosingError(null);
    try {
      const data = await api.getClosingExecution(roomId);
      setClosingExecution(data);
      if (data && data.stamp_duty_amount) {
        setEstampAmount(data.stamp_duty_amount);
      }
    } catch (err) {
      setClosingError(errorMessage(err, 'Could not load closing deed execution desk.'));
    } finally {
      setClosingLoading(false);
    }
  }, []);


  async function handleSignDeed() {
    if (!dealRoomId || signingBusy) return;
    setSigningBusy(true);
    setClosingError(null);
    try {
      const updated = await api.signClosingDeed(dealRoomId, {
        signing_method: signingMethod,
        signature_ref: `${signingMethod.toUpperCase()}-${Date.now().toString(36)}`,
      });
      setClosingExecution(updated);
    } catch (err) {
      setClosingError(errorMessage(err, 'Failed to sign closing deed.'));
    } finally {
      setSigningBusy(false);
    }
  }

  async function handleVerifyEStamp(e: React.FormEvent) {
    e.preventDefault();
    if (!dealRoomId || estampSubmitting) return;
    setEstampSubmitting(true);
    setEstampError(null);
    try {
      const updated = await api.verifyClosingEStamp(dealRoomId, {
        e_stamp_certificate_no: estampCertNo.trim(),
        stamp_duty_amount: Number(estampAmount),
        currency: closingExecution?.currency || 'USD',
        e_stamp_challan_ref: estampChallan.trim() || undefined,
      });
      setClosingExecution(updated);
      setShowEStampModal(false);
      setEstampCertNo('');
      setEstampChallan('');
    } catch (err) {
      setEstampError(errorMessage(err, 'Verification of statutory e-stamp failed.'));
    } finally {
      setEstampSubmitting(false);
    }
  }

  async function handleAttestNotary(e: React.FormEvent) {
    e.preventDefault();
    if (!dealRoomId || notarySubmitting) return;
    setNotarySubmitting(true);
    setNotaryError(null);
    try {
      const updated = await api.attestClosingNotary(dealRoomId, {
        notary_session_id: notarySessionId.trim(),
        notary_name: notaryName.trim(),
        notary_license_no: notaryLicense.trim(),
      });
      setClosingExecution(updated);
      setShowNotaryModal(false);
      setNotarySessionId('');
      setNotaryName('');
      setNotaryLicense('');
    } catch (err) {
      setNotaryError(errorMessage(err, 'Remote notary attestation recording failed.'));
    } finally {
      setNotarySubmitting(false);
    }
  }

  // Secondary Market Developer Resale NOC & Clearance Desk (S71)
  const loadResaleNoc = useCallback(async (roomId: string) => {
    setResaleNocLoading(true);
    setResaleNocError(null);
    try {
      const res = await api.getResaleNoc(roomId);
      setResaleNoc(res);
    } catch (err) {
      setResaleNocError(errorMessage(err, 'Could not load resale NOC record.'));
    } finally {
      setResaleNocLoading(false);
    }
  }, []);

  const handleClearServiceCharges = async () => {
    if (!dealRoomId || updatingResaleNoc) return;
    setUpdatingResaleNoc(true);
    setResaleNocError(null);
    try {
      const updated = await api.updateResaleNocStatus(dealRoomId, {
        noc_application_number: 'NOC-EMAAR-2026-9988',
        service_charge_cleared: true,
        outstanding_service_charges_usd: 0.0,
        transfer_trustee_office: 'Dubai Land Department Trustee Al Barsha',
        transfer_appointment_date: '2026-12-02',
        status: 'noc_issued',
        notes: 'Emaar NOC issued with zero pending service charges.',
      });
      setResaleNoc(updated);
    } catch (err) {
      setResaleNocError(errorMessage(err, 'Failed to clear developer service charges.'));
    } finally {
      setUpdatingResaleNoc(false);
    }
  };

  // Commercial Property VAT Apportionment & Reverse Charge Desk (S79)
  const loadCommercialVat = useCallback(async (roomId: string) => {
    setCommercialVatLoading(true);
    setCommercialVatError(null);
    try {
      const res = await api.getCommercialVat(roomId);
      setCommercialVat(res);
    } catch (err) {
      setCommercialVatError(errorMessage(err, 'Could not load commercial VAT record.'));
    } finally {
      setCommercialVatLoading(false);
    }
  }, []);

  const handleDeclareReverseCharge = async () => {
    if (!dealRoomId || updatingCommercialVat) return;
    setUpdatingCommercialVat(true);
    setCommercialVatError(null);
    try {
      const updated = await api.updateCommercialVatStatus(dealRoomId, {
        property_classification: 'retail_shop',
        buyer_fta_trn: '100889977665544',
        taxable_consideration_usd: 700000.0,
        vat_rate_pct: 5.0,
        reverse_charge_applicable: true,
        input_tax_recoverable: true,
        fta_tax_invoice_number: 'FTA-TAX-INV-2026-9900',
        status: 'rcm_declared',
        notes: 'VAT Reverse Charge Mechanism (RCM) declared for commercial transaction.',
      });
      setCommercialVat(updated);
    } catch (err) {
      setCommercialVatError(errorMessage(err, 'Failed to declare commercial VAT reverse charge.'));
    } finally {
      setUpdatingCommercialVat(false);
    }
  };

  // Golden Visa Real Estate Investment Desk (S81)
  const loadGoldenVisaClearance = useCallback(async (roomId: string) => {
    setGoldenVisaClearanceLoading(true);
    setGoldenVisaClearanceError(null);
    try {
      const res = await api.getGoldenVisaClearance(roomId);
      setGoldenVisaClearance(res);
    } catch (err) {
      setGoldenVisaClearanceError(errorMessage(err, 'Could not load Golden Visa clearance record.'));
    } finally {
      setGoldenVisaClearanceLoading(false);
    }
  }, []);

  const handleAttestGoldenVisaClearance = async () => {
    if (!dealRoomId || updatingGoldenVisaClearance) return;
    setUpdatingGoldenVisaClearance(true);
    setGoldenVisaClearanceError(null);
    try {
      const updated = await api.updateGoldenVisaClearanceStatus(dealRoomId, {
        mortgage_equity_paid_aed: 2200000.0,
        status: 'approved_in_principle',
        gdrfa_application_number: 'GDRFA-2026-88009',
        medical_insurance_cleared: true,
        notes: 'Property investment meets AED 2,000,000 threshold. GDRFA clearance approved.',
      });
      setGoldenVisaClearance(updated);
    } catch (err) {
      setGoldenVisaClearanceError(errorMessage(err, 'Failed to update Golden Visa clearance.'));
    } finally {
      setUpdatingGoldenVisaClearance(false);
    }
  };

  // Cross-Border Remote PoA & Apostille Desk (S82)
  const loadRemotePoA = useCallback(async (roomId: string) => {
    setRemotePoALoading(true);
    setRemotePoAError(null);
    try {
      const res = await api.getRemotePoA(roomId);
      setRemotePoA(res);
    } catch (err) {
      setRemotePoAError(errorMessage(err, 'Could not load Remote PoA record.'));
    } finally {
      setRemotePoALoading(false);
    }
  }, []);

  const handleAttestRemotePoA = async () => {
    if (!dealRoomId || updatingRemotePoA) return;
    setUpdatingRemotePoA(true);
    setRemotePoAError(null);
    try {
      const updated = await api.updateRemotePoAStatus(dealRoomId, {
        status: 'mofa_attested',
        notarization_completed: true,
        apostille_sticker_number: 'MEA-APOSTILLE-2026-559',
        mofa_digital_stamp_id: 'MOFA-EATTEST-2026-118',
        notes: 'Remote video notarization verified and UAE MoFA e-Attested.',
      });
      setRemotePoA(updated);
    } catch (err) {
      setRemotePoAError(errorMessage(err, 'Failed to attest remote PoA.'));
    } finally {
      setUpdatingRemotePoA(false);
    }
  };

  // Cross-Border Fractional Ownership & Co-Investment Trust Desk (S83)
  const loadFractionalTrust = useCallback(async (roomId: string) => {
    setFractionalTrustLoading(true);
    setFractionalTrustError(null);
    try {
      const res = await api.getFractionalTrust(roomId);
      setFractionalTrust(res);
    } catch (err) {
      setFractionalTrustError(errorMessage(err, 'Could not load fractional trust structure.'));
    } finally {
      setFractionalTrustLoading(false);
    }
  }, []);

  const handleExecuteTrustDeed = async () => {
    if (!dealRoomId || updatingFractionalTrust) return;
    setUpdatingFractionalTrust(true);
    setFractionalTrustError(null);
    try {
      const updated = await api.updateFractionalTrustStatus(dealRoomId, {
        investor_fraction_count: 25,
        investor_equity_share_pct: 25.0,
        status: 'deed_executed',
        trust_deed_sealed: true,
        spv_registration_number: 'DIFC-PRESPI-2026-0042',
        notes: '25% equity syndicate co-investment registered with DIFC Registrar.',
      });
      setFractionalTrust(updated);
    } catch (err) {
      setFractionalTrustError(errorMessage(err, 'Failed to execute fractional trust deed.'));
    } finally {
      setUpdatingFractionalTrust(false);
    }
  };

  // High-Net-Worth Cross-Border Family Office Governance Desk (S88)
  const loadFamilyOfficeGovernance = useCallback(async (roomId: string) => {
    setFamilyOfficeGovernanceLoading(true);
    setFamilyOfficeGovernanceError(null);
    try {
      const res = await api.getFamilyOfficeGovernance(roomId);
      setFamilyOfficeGovernance(res);
    } catch (err) {
      setFamilyOfficeGovernanceError(errorMessage(err, 'Could not load family office governance record.'));
    } finally {
      setFamilyOfficeGovernanceLoading(false);
    }
  }, []);

  const handleRatifyGovernanceCharter = async () => {
    if (!dealRoomId || updatingFamilyOfficeGovernance) return;
    setUpdatingFamilyOfficeGovernance(true);
    setFamilyOfficeGovernanceError(null);
    try {
      const updated = await api.updateFamilyOfficeGovernanceStatus(dealRoomId, {
        charter_document_ref: 'DIFC-SFO-CHARTER-2026-08',
        governance_charter_ratified: true,
        status: 'regulatory_stamped',
        notes: 'Charter ratified by Supervisory Council and filed with DIFC Registrar of Companies.',
      });
      setFamilyOfficeGovernance(updated);
    } catch (err) {
      setFamilyOfficeGovernanceError(errorMessage(err, 'Failed to ratify family office charter.'));
    } finally {
      setUpdatingFamilyOfficeGovernance(false);
    }
  };

  // Expat Distressed Property Fire-Sale Auction & Sub-Registrar NOC Expedited Liquidation Desk (S90)
  const loadDistressedLiquidationAuction = useCallback(async (roomId: string) => {
    setDistressedLiquidationAuctionLoading(true);
    setDistressedLiquidationAuctionError(null);
    try {
      const res = await api.getDistressedLiquidationAuction(roomId);
      setDistressedLiquidationAuction(res);
    } catch (err) {
      setDistressedLiquidationAuctionError(errorMessage(err, 'Could not load distressed liquidation auction record.'));
    } finally {
      setDistressedLiquidationAuctionLoading(false);
    }
  }, []);

  const handleClearAuctionBankNoc = async () => {
    if (!dealRoomId || updatingDistressedLiquidationAuction) return;
    setUpdatingDistressedLiquidationAuction(true);
    setDistressedLiquidationAuctionError(null);
    try {
      const updated = await api.updateDistressedLiquidationAuctionStatus(dealRoomId, {
        bank_liability_noc_reference: 'ENBD-NOC-LIQ-2026-773',
        sub_registrar_expedite_slot: 'DLD-FAST-SLOT-2026-19',
        bank_debt_noc_cleared: true,
        auction_reserve_met: true,
        status: 'noc_cleared_settled',
        notes: 'Reserve met; Emirates NBD liability NOC issued and DLD fast-track slot booked.',
      });
      setDistressedLiquidationAuction(updated);
    } catch (err) {
      setDistressedLiquidationAuctionError(errorMessage(err, 'Failed to clear distressed auction bank NOC.'));
    } finally {
      setUpdatingDistressedLiquidationAuction(false);
    }
  };

  useEffect(() => {
    if (!dealRoomId) return;
    loadClosingExecution(dealRoomId);
    loadResaleNoc(dealRoomId);
    loadCommercialVat(dealRoomId);
    loadGoldenVisaClearance(dealRoomId);
    loadRemotePoA(dealRoomId);
    loadFractionalTrust(dealRoomId);
    loadFamilyOfficeGovernance(dealRoomId);
    loadDistressedLiquidationAuction(dealRoomId);
  }, [
    dealRoomId,
    loadClosingExecution,
    loadResaleNoc,
    loadCommercialVat,
    loadGoldenVisaClearance,
    loadRemotePoA,
    loadFractionalTrust,
    loadFamilyOfficeGovernance,
    loadDistressedLiquidationAuction,
  ]);

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
          <div>
            <h3 className="font-bold text-sm text-[#1D1F1E]">Closing Deeds, Statutory e-Stamp &amp; Remote Notary (RON)</h3>
            <p className="text-xs text-[#5C615D]">
              Multi-party authenticated digital deed signatures, verifiable treasury e-stamp duty and commissioned notary attestation.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <span
              className={`px-3 py-1 rounded-xl text-xs font-bold uppercase tracking-wider ${
                closingExecution?.status === 'recorded' || closingExecution?.status === 'fully_signed'
                  ? 'bg-[#E5F3EC] text-[#0A6346]'
                  : closingExecution?.status === 'attested'
                  ? 'bg-[#E5F3EC] text-[#0A6346]'
                  : 'bg-[#F7F6F3] text-[#5C615D]'
              }`}
            >
              {closingExecution ? humanize(closingExecution.status) : 'Draft'}
            </span>
            <button
              type="button"
              onClick={() => dealRoomId && void loadClosingExecution(dealRoomId)}
              aria-label="Refresh closing execution"
              className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${closingLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {closingError && (
          <div className="flex items-start space-x-2 p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{closingError}</span>
          </div>
        )}

        {/* Statutory Honesty Banner */}
        <div className="p-4 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] text-xs space-y-1.5">
          <div className="flex items-center space-x-2 font-bold text-[#0A6346]">
            <ShieldCheck className="w-4 h-4" />
            <span>Statutory Honesty &amp; Land Registry Notice</span>
          </div>
          <p className="text-[#4A4F4C] leading-relaxed">
            {closingExecution?.disclaimer ||
              'Teyrano records digital signatures and verification tokens as a technology platform. Teyrano is not a certifying notary or land registry; legal conveyance requires government registry recording.'}
          </p>
        </div>

        {closingLoading && !closingExecution ? (
          <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#0E7A55] mb-2" />
            <p className="text-xs text-[#5C615D]">Loading closing deed execution envelope…</p>
          </div>
        ) : closingExecution && Array.isArray(closingExecution.signers) ? (
          <div className="space-y-4">
            {/* Deed Envelope Overview */}
            <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E6E1] pb-3">
                <div>
                  <h4 className="font-bold text-sm text-[#1D1F1E]">{closingExecution.deed_title}</h4>
                  <span className="text-xs text-[#5C615D]">
                    Envelope Ref: <code className="bg-[#F7F6F3] px-1.5 py-0.5 rounded text-[#1D1F1E] font-mono">{closingExecution.envelope_id}</code>
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-[#5C615D] block">Deed Value</span>
                  <span className="font-mono font-bold text-[#1D1F1E] text-sm">
                    {formatMoney(agreedPrice || closingExecution.stamp_duty_amount, closingExecution.currency)}
                  </span>
                </div>
              </div>

              {/* Multi-Party Signers Grid */}
              <div className="space-y-2">
                <h5 className="font-semibold text-xs text-[#1D1F1E] flex items-center space-x-1.5">
                  <PenTool className="w-3.5 h-3.5 text-[#0E7A55]" />
                  <span>Execution Signatories &amp; Identity Verification</span>
                </h5>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {closingExecution.signers.map((signer) => {
                    const isCurrentUser = Boolean(userId || userEmail) && (signer.user_id === userId || (userEmail && userEmail === signer.signer_email));
                    return (
                      <div
                        key={signer.id}
                        className={`p-3.5 rounded-xl border flex flex-col justify-between text-xs space-y-2 ${
                          signer.status === 'signed'
                            ? 'bg-[#E5F3EC]/20 border-[#AFD5C6]'
                            : 'bg-[#F7F6F3] border-[#E8E6E1]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-xs text-[#1D1F1E]">{signer.signer_name}</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                signer.status === 'signed'
                                  ? 'bg-[#E5F3EC] text-[#0A6346]'
                                  : 'bg-[#F7F6F3] text-[#5C615D]'
                              }`}
                            >
                              {humanize(signer.status)}
                            </span>
                          </div>
                          <span className="text-[11px] text-[#5C615D] block">Role: {humanize(signer.role)}</span>
                          <span className="text-[11px] text-[#5C615D] block font-mono">{signer.signer_email}</span>
                        </div>

                        <div className="pt-2 border-t border-[#E8E6E1]/60">
                          {signer.status === 'signed' ? (
                            <div className="text-[11px] text-[#0A6346] flex items-center space-x-1">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Signed via {signer.signing_method?.toUpperCase()} ({formatDate(signer.signed_at)})</span>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <div className="text-[11px] text-[#5C615D] flex items-center space-x-1">
                                <Clock className="w-3.5 h-3.5 shrink-0 text-[#5C615D]" />
                                <span>Pending digital signature</span>
                              </div>
                              {isCurrentUser && (
                                <div className="flex items-center space-x-1.5 pt-1">
                                  <select
                                    aria-label="Signing method"
                                    value={signingMethod}
                                    onChange={(e) => setSigningMethod(e.target.value)}
                                    className="text-[11px] px-2 py-1 rounded-lg border border-[#D4D0C7] bg-[#FFFFFF] text-[#1D1F1E]"
                                  >
                                    <option value="uae_pass">UAE PASS</option>
                                    <option value="digilocker">DigiLocker</option>
                                    <option value="docu_sign">Digital Certificate</option>
                                  </select>
                                  <button
                                    type="button"
                                    disabled={signingBusy}
                                    onClick={() => void handleSignDeed()}
                                    className="flex-1 py-1 px-2.5 rounded-lg bg-[#0E7A55] hover:bg-[#0A6346] text-white text-[11px] font-bold shadow-sm flex items-center justify-center space-x-1"
                                  >
                                    <PenTool className="w-3 h-3" />
                                    <span>{signingBusy ? 'Signing…' : 'Sign Deed'}</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Two Column Grid: Statutory e-Stamp Duty + Remote Online Notary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Statutory e-Stamp Card */}
              <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-[#E8E6E1] pb-2">
                  <div className="flex items-center space-x-2">
                    <FileCheck className="w-4 h-4 text-[#0E7A55]" />
                    <h5 className="font-bold text-xs text-[#1D1F1E]">Statutory e-Stamp Duty Verification</h5>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      closingExecution.e_stamp_verified_at
                        ? 'bg-[#E5F3EC] text-[#0A6346]'
                        : 'bg-[#F7F6F3] text-[#5C615D]'
                    }`}
                  >
                    {closingExecution.e_stamp_verified_at ? 'Verified' : 'Pending'}
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                    <span className="text-[#5C615D]">Stamp Duty Certificate:</span>
                    <span className="font-mono font-medium text-[#1D1F1E]">
                      {closingExecution.e_stamp_certificate_no || 'Not verified yet'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                    <span className="text-[#5C615D]">Challan / Treasury Ref:</span>
                    <span className="font-mono font-medium text-[#1D1F1E]">
                      {closingExecution.e_stamp_challan_ref || '—'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                    <span className="text-[#5C615D]">Verified Duty Amount:</span>
                    <span className="font-bold text-[#1D1F1E]">
                      {formatMoney(closingExecution.stamp_duty_amount, closingExecution.currency)}
                    </span>
                  </div>
                  {closingExecution.e_stamp_verified_at && (
                    <div className="flex justify-between py-1">
                      <span className="text-[#5C615D]">Verified At:</span>
                      <span className="text-[#4A4F4C]">{formatDateTime(closingExecution.e_stamp_verified_at)}</span>
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowEStampModal(true)}
                    className="w-full py-2 px-3 rounded-xl border border-[#0E7A55] text-[#0E7A55] hover:bg-[#E5F3EC]/50 font-semibold text-xs transition-all flex items-center justify-center space-x-1.5"
                  >
                    <FileCheck className="w-3.5 h-3.5" />
                    <span>{closingExecution.e_stamp_verified_at ? 'Re-Verify Statutory e-Stamp' : 'Verify Statutory e-Stamp'}</span>
                  </button>
                </div>
              </div>

              {/* Remote Online Notary (RON) Card */}
              <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-[#E8E6E1] pb-2">
                  <div className="flex items-center space-x-2">
                    <Scale className="w-4 h-4 text-[#0E7A55]" />
                    <h5 className="font-bold text-xs text-[#1D1F1E]">Remote Online Notary (RON) Workflow</h5>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      closingExecution.notary_status === 'completed'
                        ? 'bg-[#E5F3EC] text-[#0A6346]'
                        : 'bg-[#F7F6F3] text-[#5C615D]'
                    }`}
                  >
                    {closingExecution.notary_status === 'completed' ? 'Attested' : 'Unattested'}
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                    <span className="text-[#5C615D]">RON Session ID:</span>
                    <span className="font-mono font-medium text-[#1D1F1E]">
                      {closingExecution.notary_session_id || 'Session uninitiated'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                    <span className="text-[#5C615D]">Commissioned Notary:</span>
                    <span className="font-medium text-[#1D1F1E]">
                      {closingExecution.notary_name || 'Awaiting appointment'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                    <span className="text-[#5C615D]">Notary Bar / License No:</span>
                    <span className="font-mono font-medium text-[#1D1F1E]">
                      {closingExecution.notary_license_no || '—'}
                    </span>
                  </div>
                  {closingExecution.notary_attested_at && (
                    <div className="flex justify-between py-1">
                      <span className="text-[#5C615D]">Attested At:</span>
                      <span className="text-[#4A4F4C]">{formatDateTime(closingExecution.notary_attested_at)}</span>
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowNotaryModal(true)}
                    className="w-full py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-semibold text-xs shadow-sm transition-all flex items-center justify-center space-x-1.5"
                  >
                    <Scale className="w-3.5 h-3.5" />
                    <span>Record Notary Attestation</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
            <p className="text-xs text-[#5C615D]">No closing execution envelope initialized for this deal room.</p>
          </div>
        )}

        <ClosingSecondaryDesks
          dealRoomId={dealRoomId}
          showSpecialistDesks={showSpecialistDesks}
          onExpandSpecialistDesks={onExpandSpecialistDesks}
          resaleNoc={resaleNoc}
          resaleNocLoading={resaleNocLoading}
          resaleNocError={resaleNocError}
          updatingResaleNoc={updatingResaleNoc}
          handleClearServiceCharges={handleClearServiceCharges}
          commercialVat={commercialVat}
          commercialVatLoading={commercialVatLoading}
          commercialVatError={commercialVatError}
          updatingCommercialVat={updatingCommercialVat}
          handleDeclareReverseCharge={handleDeclareReverseCharge}
          goldenVisaClearance={goldenVisaClearance}
          goldenVisaClearanceLoading={goldenVisaClearanceLoading}
          goldenVisaClearanceError={goldenVisaClearanceError}
          updatingGoldenVisaClearance={updatingGoldenVisaClearance}
          handleAttestGoldenVisaClearance={handleAttestGoldenVisaClearance}
          remotePoA={remotePoA}
          remotePoALoading={remotePoALoading}
          remotePoAError={remotePoAError}
          updatingRemotePoA={updatingRemotePoA}
          handleAttestRemotePoA={handleAttestRemotePoA}
          fractionalTrust={fractionalTrust}
          fractionalTrustLoading={fractionalTrustLoading}
          fractionalTrustError={fractionalTrustError}
          updatingFractionalTrust={updatingFractionalTrust}
          handleExecuteTrustDeed={handleExecuteTrustDeed}
          familyOfficeGovernance={familyOfficeGovernance}
          familyOfficeGovernanceLoading={familyOfficeGovernanceLoading}
          familyOfficeGovernanceError={familyOfficeGovernanceError}
          updatingFamilyOfficeGovernance={updatingFamilyOfficeGovernance}
          loadFamilyOfficeGovernance={loadFamilyOfficeGovernance}
          handleRatifyGovernanceCharter={handleRatifyGovernanceCharter}
          distressedLiquidationAuction={distressedLiquidationAuction}
          distressedLiquidationAuctionLoading={distressedLiquidationAuctionLoading}
          distressedLiquidationAuctionError={distressedLiquidationAuctionError}
          updatingDistressedLiquidationAuction={updatingDistressedLiquidationAuction}
          loadDistressedLiquidationAuction={loadDistressedLiquidationAuction}
          handleClearAuctionBankNoc={handleClearAuctionBankNoc}
        />
      </div>

      <ClosingModals
        closingExecution={closingExecution}
        showEStampModal={showEStampModal}
        setShowEStampModal={setShowEStampModal}
        estampCertNo={estampCertNo}
        setEstampCertNo={setEstampCertNo}
        estampAmount={estampAmount}
        setEstampAmount={setEstampAmount}
        estampChallan={estampChallan}
        setEstampChallan={setEstampChallan}
        estampSubmitting={estampSubmitting}
        estampError={estampError}
        handleVerifyEStamp={handleVerifyEStamp}
        showNotaryModal={showNotaryModal}
        setShowNotaryModal={setShowNotaryModal}
        notarySessionId={notarySessionId}
        setNotarySessionId={setNotarySessionId}
        notaryName={notaryName}
        setNotaryName={setNotaryName}
        notaryLicense={notaryLicense}
        setNotaryLicense={setNotaryLicense}
        notarySubmitting={notarySubmitting}
        notaryError={notaryError}
        handleAttestNotary={handleAttestNotary}
      />
    </>
  );
};
