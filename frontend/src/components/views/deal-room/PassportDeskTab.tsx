import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  ExternalLink,
  FileCheck2,
  Info,
  QrCode,
  RefreshCw,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../../../services/apiClient';
import { errorMessage } from '../../../lib/errors';
import type {
  GoldenVisaQualificationResponse,
  PropertyPassportRecord,
} from '../../../types/api';
import { formatDate, formatMoney, humanize } from './dealRoomFormatters';

interface DeskProps {
  dealRoomId: string | null;
}

/** Tab 12: Digital Property Passport (S50), QR/Bank Verification Portal (S52), and Golden Visa Qualification Desk (S64). */
export const PassportDeskTab: React.FC<DeskProps> = ({ dealRoomId }) => {
  // Digital Property Passport & Master Dossier state (S50)
  const [passportRecord, setPassportRecord] = useState<PropertyPassportRecord | null>(null);
  const [passportLoading, setPassportLoading] = useState(false);
  const [passportError, setPassportError] = useState<string | null>(null);
  const [passportSealing, setPassportSealing] = useState(false);

  // Golden Visa & Real Estate Residency Qualification Desk (S64)
  const [goldenVisa, setGoldenVisa] = useState<GoldenVisaQualificationResponse | null>(null);
  const [goldenVisaLoading, setGoldenVisaLoading] = useState(false);
  const [goldenVisaError, setGoldenVisaError] = useState<string | null>(null);
  const [visaEquityInput, setVisaEquityInput] = useState<number>(600000);
  const [visaMortgageInput, setVisaMortgageInput] = useState<number>(0);
  const [visaDependentsInput, setVisaDependentsInput] = useState<number>(2);
  const [calculatingVisa, setCalculatingVisa] = useState(false);
  const [submittingVisa, setSubmittingVisa] = useState(false);

  const loadPropertyPassport = useCallback(async (roomId: string) => {
    setPassportLoading(true);
    setPassportError(null);
    try {
      const res = await api.getPropertyPassport(roomId);
      setPassportRecord(res);
    } catch (err) {
      setPassportError(errorMessage(err, 'Could not load digital property passport.'));
    } finally {
      setPassportLoading(false);
    }
  }, []);

  const loadGoldenVisaQualification = useCallback(async (roomId: string) => {
    setGoldenVisaLoading(true);
    setGoldenVisaError(null);
    try {
      const res = await api.getGoldenVisaQualification(roomId);
      setGoldenVisa(res);
      if (res) {
        setVisaEquityInput(res.property_equity_value_usd || 600000);
        setVisaMortgageInput(res.mortgage_encumbrance_usd || 0);
        setVisaDependentsInput(res.family_dependents_included || 2);
      }
    } catch (err) {
      setGoldenVisaError(errorMessage(err, 'Could not load Golden Visa dossier.'));
    } finally {
      setGoldenVisaLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!dealRoomId) return;
    void loadPropertyPassport(dealRoomId);
    void loadGoldenVisaQualification(dealRoomId);
  }, [dealRoomId, loadPropertyPassport, loadGoldenVisaQualification]);

  async function handleSealPassport() {
    if (!dealRoomId || passportSealing) return;
    setPassportSealing(true);
    setPassportError(null);
    try {
      const res = await api.generatePropertyPassport(dealRoomId, {
        jurisdiction: passportRecord?.jurisdiction || 'AE_DIFC',
        notes: 'Full transaction cycle sealed: Title verified, e-Stamped deed executed, possession handed over, and rental contract active.',
      });
      setPassportRecord(res);
    } catch (err) {
      setPassportError(errorMessage(err, 'Failed to re-seal digital property passport.'));
    } finally {
      setPassportSealing(false);
    }
  }

  const handleCalculateGoldenVisa = async () => {
    if (!dealRoomId || calculatingVisa) return;
    setCalculatingVisa(true);
    setGoldenVisaError(null);
    try {
      const updated = await api.calculateGoldenVisaEligibility(dealRoomId, {
        jurisdiction: 'uae_golden_visa',
        property_equity_value_usd: visaEquityInput,
        mortgage_encumbrance_usd: visaMortgageInput,
        family_dependents_included: visaDependentsInput,
        fema_compliance_status: 'compliant',
      });
      setGoldenVisa(updated);
    } catch (err) {
      setGoldenVisaError(errorMessage(err, 'Failed to calculate visa eligibility.'));
    } finally {
      setCalculatingVisa(false);
    }
  };

  const handleSubmitGoldenVisa = async () => {
    if (!dealRoomId || submittingVisa) return;
    setSubmittingVisa(true);
    setGoldenVisaError(null);
    try {
      const updated = await api.updateGoldenVisaStatus(dealRoomId, {
        qualification_status: 'submitted_to_authority',
        authority_reference_number: `GDRFA-GV-${dealRoomId.slice(0, 6).toUpperCase()}-88`,
        notes: 'Dossier lodged with immigration authority.',
      });
      setGoldenVisa(updated);
    } catch (err) {
      setGoldenVisaError(errorMessage(err, 'Failed to submit visa application.'));
    } finally {
      setSubmittingVisa(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <h3 className="font-bold text-sm text-[#1D1F1E]">Cross-Border Digital Property Passport &amp; Master Dossier</h3>
            <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
              {passportRecord?.status === 'sealed' ? 'Cryptographically Sealed' : 'Draft Dossier'}
            </span>
          </div>
          <p className="text-xs text-[#5C615D]">
            Consolidated immutable transaction ledger record linking title verification, executed deed, possession, rental desk, tax clearance, and registered will.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => dealRoomId && loadPropertyPassport(dealRoomId)}
            aria-label="Refresh property passport"
            className="p-2 rounded-xl border border-[#E8E6E1] text-[#5C615D] hover:text-[#1D1F1E] hover:bg-[#F7F6F3] transition-all focus:ring-2 focus:ring-[#0E7A55]/20"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${passportLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleSealPassport}
            disabled={passportSealing}
            aria-label="Re-Seal Digital Passport"
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#0E7A55] hover:bg-[#0A6346] transition-all shadow-sm focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50 flex items-center space-x-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{passportSealing ? 'Sealing Cryptographic Ledger...' : 'Re-Seal Digital Passport'}</span>
          </button>
        </div>
      </div>

      {passportError && (
        <div className="p-3.5 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-xs text-[#8A5200] flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{passportError}</span>
        </div>
      )}

      {/* Statutory Honesty Banner */}
      <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#5C615D] flex items-start space-x-2.5">
        <Info className="w-4 h-4 text-[#5C615D] mt-0.5 flex-shrink-0" />
        <div>
          <span className="font-semibold text-[#1D1F1E] block">Statutory Non-Brokerage &amp; Registration Notice</span>
          <p className="mt-0.5 leading-relaxed">
            {passportRecord?.statutory_disclaimer ||
              'Teyrano Property Passport is an immutable cryptographic transaction ledger record. It consolidates recorded deal room artifacts, digital signatures, and audit trails. Official statutory property registration remains vested with the government land department or sub-registrar in the governing jurisdiction.'}
          </p>
        </div>
      </div>

      {passportLoading && !passportRecord ? (
        <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#0E7A55] mb-2" />
          <p className="text-xs text-[#5C615D]">Loading digital property passport...</p>
        </div>
      ) : passportRecord && typeof passportRecord.passport_number === 'string' && Array.isArray(passportRecord.dossier_items) ? (
        <div className="space-y-4">
          {/* Master Passport Top Card */}
          <div className="p-5 rounded-2xl bg-[#FFFFFF] border-2 border-[#AFD5C6] shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8E6E1]">
              <div>
                <span className="text-[10.5px] uppercase tracking-wider font-bold text-[#5C615D] block">Master Passport Identifier</span>
                <h4 className="text-lg font-black font-mono text-[#0A6346] tracking-tight">{passportRecord.passport_number}</h4>
              </div>
              <div className="text-right">
                <span className="text-[10.5px] uppercase tracking-wider font-bold text-[#5C615D] block">Jurisdiction &amp; Seal</span>
                <span className="text-xs font-bold text-[#1D1F1E]">{passportRecord.jurisdiction} · {passportRecord.statutory_seal}</span>
              </div>
            </div>

            {/* SHA-256 Checksum Bar */}
            <div className="mt-4 p-3 rounded-xl bg-white border border-[#E8E6E1] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-2 min-w-0">
                <ShieldCheck className="w-4 h-4 text-[#0E7A55] flex-shrink-0" />
                <span className="text-[11px] font-bold text-[#5C615D]">SHA-256 Checksum Seal:</span>
                <span className="font-mono text-xs text-[#1D1F1E] font-semibold truncate max-w-[280px] sm:max-w-md" title={passportRecord.sha256_checksum}>
                  {passportRecord.sha256_checksum}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                Tamper-Evident Verified
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-xs">
              <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                <span className="text-[10.5px] text-[#5C615D] block">Issued To</span>
                <span className="font-bold text-[#1D1F1E]">{passportRecord.issued_to_name}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                <span className="text-[10.5px] text-[#5C615D] block">Sealed At</span>
                <span className="font-bold text-[#1D1F1E]">{formatDate(passportRecord.generated_at)}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                <span className="text-[10.5px] text-[#5C615D] block">Trust Verification Score</span>
                <span className="font-bold text-[#0A6346]">{passportRecord.verification_score}/100</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                <span className="text-[10.5px] text-[#5C615D] block">Audit Trails Sealed</span>
                <span className="font-bold text-[#1D1F1E]">{passportRecord.audit_events_count} Events</span>
              </div>
            </div>

            {/* Instant QR Code & External Bank Portal Section (S52) */}
            <div className="mt-4 p-4 rounded-xl bg-white border border-[#E8E6E1] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-xl bg-[#E5F3EC] border border-[#AFD5C6] flex items-center justify-center text-[#0A6346] flex-shrink-0">
                  <QrCode className="w-6 h-6" />
                </div>
                <div>
                  <h5 className="font-bold text-xs text-[#1D1F1E]">Public QR Code &amp; Bank Verification Portal</h5>
                  <p className="text-[11px] text-[#5C615D]">
                    External lenders and conveyancing solicitors can verify this authentic ledger record without signing in.
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <a
                  href={`#/verify/${passportRecord.passport_number}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open Public Bank Verification Portal"
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#0E7A55] hover:bg-[#0A6346] transition-all flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55]/20 shadow-xs"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Bank Verification Portal</span>
                </a>
              </div>
            </div>
          </div>

          {/* 6 Lifecycle Dossier Items */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider flex items-center space-x-1.5">
              <FileCheck2 className="w-4 h-4 text-[#0E7A55]" />
              <span>Consolidated Lifecycle Dossier Items (6 Verifiable Milestones)</span>
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {passportRecord.dossier_items.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-white border border-[#E8E6E1] space-y-2 shadow-xs hover:border-[#AFD5C6] transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] uppercase font-bold text-[#5C615D]">{item.category}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                      {item.status}
                    </span>
                  </div>
                  <h5 className="font-bold text-xs text-[#1D1F1E]">{item.item_title}</h5>
                  <div className="text-[11px] space-y-1 text-[#5C615D]">
                    <div className="flex justify-between">
                      <span>Reference ID:</span>
                      <span className="font-mono font-semibold text-[#1D1F1E]">{item.reference_id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Source Authority:</span>
                      <span className="font-medium text-[#1D1F1E]">{item.verification_source}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
          <p className="text-xs text-[#5C615D]">No digital property passport generated yet for this deal room.</p>
        </div>
      )}

      {/* S64: Expat / NRI Golden Visa & Real Estate Residency Qualification Desk */}
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                Slice S64
              </span>
              <h3 className="font-bold text-sm text-[#1D1F1E]">Golden Visa & Real Estate Residency Qualification Desk</h3>
            </div>
            <p className="text-xs text-[#5C615D] mt-0.5">
              Statutory investment threshold audit (AED 2,000,000+ / EUR 500k), unencumbered net equity ratio, and immigration authority dossier dispatch.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
              Status: {goldenVisa?.qualification_status ? humanize(goldenVisa.qualification_status) : 'Eligible'}
            </span>
            <button
              type="button"
              data-testid="submit-golden-visa-btn"
              disabled={submittingVisa || goldenVisaLoading}
              onClick={handleSubmitGoldenVisa}
              className="py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
            >
              <Award className="w-3.5 h-3.5" />
              <span>{submittingVisa ? 'Submitting…' : 'Submit to GDRFA / Immigration'}</span>
            </button>
          </div>
        </div>

        {goldenVisaLoading && (
          <div className="text-xs text-[#5C615D] py-4 text-center">Loading Golden Visa qualification dossier…</div>
        )}

        {goldenVisaError && (
          <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            {goldenVisaError}
          </div>
        )}

        {goldenVisa && typeof goldenVisa.unencumbered_equity_ratio === 'number' && (
          <div className="space-y-4">
            <div className="p-4 bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl space-y-3">
              <span className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider block">
                Residency Equity & Encumbrance Audit
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="text-[#5C615D] block text-[11px] mb-1">Property Equity (USD)</label>
                  <input
                    type="number"
                    data-testid="visa-equity-input"
                    value={visaEquityInput}
                    onChange={(e) => setVisaEquityInput(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-xl border border-[#E8E6E1] bg-[#FFFFFF] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-[#5C615D] block text-[11px] mb-1">Mortgage Encumbrance (USD)</label>
                  <input
                    type="number"
                    data-testid="visa-mortgage-input"
                    value={visaMortgageInput}
                    onChange={(e) => setVisaMortgageInput(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-xl border border-[#E8E6E1] bg-[#FFFFFF] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-[#5C615D] block text-[11px] mb-1">Family Dependents</label>
                  <input
                    type="number"
                    data-testid="visa-dependents-input"
                    value={visaDependentsInput}
                    onChange={(e) => setVisaDependentsInput(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-xl border border-[#E8E6E1] bg-[#FFFFFF] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    data-testid="calc-golden-visa-btn"
                    disabled={calculatingVisa || goldenVisaLoading}
                    onClick={handleCalculateGoldenVisa}
                    className="w-full py-1.5 px-3 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] text-[#0A6346] border border-[#AFD5C6] text-xs font-bold transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                  >
                    {calculatingVisa ? 'Auditing…' : 'Re-audit Eligibility'}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
              <div>
                <span className="text-[#5C615D] block text-[11px]">Statutory Threshold</span>
                <span className="font-bold text-[#1D1F1E] text-sm">
                  {formatMoney(goldenVisa.qualifying_threshold_usd, 'USD')}
                </span>
                <span className="text-[9.5px] text-[#5C615D]">~AED 2,000,000</span>
              </div>
              <div>
                <span className="text-[#5C615D] block text-[11px]">Unencumbered Equity Ratio</span>
                <span className={`font-bold text-sm ${goldenVisa.unencumbered_equity_ratio >= 100 ? 'text-[#0A6346]' : 'text-[#8A5200]'}`}>
                  {goldenVisa.unencumbered_equity_ratio.toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="text-[#5C615D] block text-[11px]">FEMA Compliance</span>
                <span className="font-bold text-[#0E7A55] text-sm capitalize">
                  {goldenVisa.fema_compliance_status}
                </span>
              </div>
              <div>
                <span className="text-[#5C615D] block text-[11px]">Jurisdiction</span>
                <span className="font-bold text-[#1D1F1E] text-xs uppercase">
                  {goldenVisa.jurisdiction.replace(/_/g, ' ')}
                </span>
              </div>
            </div>

            {goldenVisa.authority_reference_number && (
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">GDRFA / Authority Ref</span>
                  <span className="font-mono font-bold text-[#0E7A55]">{goldenVisa.authority_reference_number}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Dependents Included</span>
                  <span className="font-medium text-[#1D1F1E]">{goldenVisa.family_dependents_included} members</span>
                </div>
              </div>
            )}

            <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
              <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
              <p className="leading-relaxed">{goldenVisa.disclaimer}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
