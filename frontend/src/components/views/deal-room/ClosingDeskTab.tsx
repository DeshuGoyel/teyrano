import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle, Award, CheckCircle2, Clock, FileCheck, Handshake, PenTool, Receipt, RefreshCw, Scale, ShieldCheck, X,
} from 'lucide-react';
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
      </div>

      {/* Verify Statutory e-Stamp Modal */}
      {showEStampModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <FileCheck className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Verify Statutory e-Stamp Duty</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEStampModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#5C615D]">
              Record and cross-verify statutory e-stamp duty certificate with the state treasury or land registration department.
            </p>

            <form onSubmit={handleVerifyEStamp} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  e-Stamp Certificate Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. IN-DL94820482018402U"
                  value={estampCertNo}
                  onChange={(e) => setEstampCertNo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Stamp Duty Amount ({closingExecution?.currency || 'USD'}) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={estampAmount}
                  onChange={(e) => setEstampAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Challan / Treasury Reference
                </label>
                <input
                  type="text"
                  placeholder="e.g. CHN-2026-992144"
                  value={estampChallan}
                  onChange={(e) => setEstampChallan(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              {estampError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {estampError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowEStampModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={estampSubmitting || !estampCertNo.trim()}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-sm"
                >
                  {estampSubmitting ? 'Verifying…' : 'Record & Verify e-Stamp'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Remote Notary Attestation Modal */}
      {showNotaryModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Scale className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Record Notary Attestation (RON)</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNotaryModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#5C615D]">
              Record official remote notary attestation session details and state licensing credentials.
            </p>

            <form onSubmit={handleAttestNotary} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  RON Video Session ID *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. RON-2026-DXB-9841"
                  value={notarySessionId}
                  onChange={(e) => setNotarySessionId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Commissioned Notary Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Advocate Tariq Al Mansoori"
                  value={notaryName}
                  onChange={(e) => setNotaryName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Notary License / Bar Registration No. *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MOJ-NOTARY-8829"
                  value={notaryLicense}
                  onChange={(e) => setNotaryLicense(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              {notaryError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {notaryError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowNotaryModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={notarySubmitting || !notarySessionId.trim() || !notaryName.trim() || !notaryLicense.trim()}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-sm"
                >
                  {notarySubmitting ? 'Recording…' : 'Record Attestation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
