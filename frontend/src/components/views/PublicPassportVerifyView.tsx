import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  XCircle,
  FileCheck2,
  Printer,
  Info,
  RefreshCw,
  Building2,
  MapPin,
  Calendar,
} from 'lucide-react';
import { api } from '../../services/apiClient';
import type { PropertyPassportVerificationResponse } from '../../types/api';

interface PublicPassportVerifyViewProps {
  initialPassportNumber?: string;
}

export const PublicPassportVerifyView: React.FC<PublicPassportVerifyViewProps> = ({
  initialPassportNumber = '',
}) => {
  const [query, setQuery] = useState(initialPassportNumber);
  const [result, setResult] = useState<PropertyPassportVerificationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleVerify = useCallback(async (passportId: string) => {
    const trimmed = passportId.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.verifyPropertyPassport(trimmed);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to query property passport verification ledger.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialPassportNumber) {
      handleVerify(initialPassportNumber);
    }
  }, [initialPassportNumber, handleVerify]);

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleVerify(query);
  };

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return '—';
    const d = new Date(isoString);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6 text-[#1D1F1E]">
      {/* Header with required h2 */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E8E6E1]">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-[#E5F3EC] border border-[#AFD5C6] flex items-center justify-center text-[#0A6346] shadow-xs">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-bold text-[#1D1F1E]">
                Public Property Passport &amp; Ledger Verification
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                Immutable Ledger V1
              </span>
            </div>
            <p className="text-xs text-[#5C615D] mt-0.5">
              Independent cryptographic verification portal for institutional lenders, partner banks, solicitors, and escrow authorities.
            </p>
          </div>
        </div>

        {result && result.is_valid && (
          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Print verification report"
            className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#E8E6E1] text-[#1D1F1E] hover:bg-[#F7F6F3] transition-all flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55]/20"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Verification Report</span>
          </button>
        )}
      </div>

      {/* Verification Lookup Input */}
      <form onSubmit={onSearchSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#5C615D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter Passport ID (e.g. TEY-PASSPORT-ROOM0000) or SHA-256 seal..."
            aria-label="Passport ID or Checksum Seal"
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E8E6E1] rounded-xl text-xs text-[#1D1F1E] placeholder-[#5C615D] focus:ring-2 focus:ring-[#0E7A55]/20 focus:border-[#0E7A55]"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          aria-label="Verify Ledger Authenticity"
          className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#0E7A55] hover:bg-[#0A6346] transition-all shadow-sm focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50 flex items-center space-x-1.5"
        >
          {loading ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <ShieldCheck className="w-3.5 h-3.5" />
          )}
          <span>{loading ? 'Verifying...' : 'Verify Authenticity'}</span>
        </button>
      </form>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-2xl bg-[#FDF2E2] border border-[#EBD3A8] text-xs text-[#8A5200] flex items-center space-x-2">
          <XCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Statutory Disclaimer Notice */}
      <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#5C615D] flex items-start space-x-2.5">
        <Info className="w-4 h-4 text-[#5C615D] mt-0.5 flex-shrink-0" />
        <div>
          <span className="font-semibold text-[#1D1F1E] block">Statutory Non-Brokerage &amp; Registration Notice</span>
          <p className="mt-0.5 leading-relaxed">
            {result?.statutory_disclaimer ||
              'Teyrano Property Passport is an immutable cryptographic transaction ledger record. Official statutory property registration remains vested with the government land department or sub-registrar in the governing jurisdiction.'}
          </p>
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="p-10 text-center bg-white border border-[#E8E6E1] rounded-2xl shadow-xs">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#0E7A55] mb-2" />
          <p className="text-xs text-[#5C615D]">Querying distributed SHA-256 ledger checksum records...</p>
        </div>
      )}

      {/* Empty state */}
      {!loading && !result && !error && (
        <div className="p-10 text-center bg-white border border-[#E8E6E1] rounded-2xl shadow-xs space-y-2">
          <ShieldCheck className="w-8 h-8 mx-auto text-[#5C615D]/60" />
          <h3 className="font-bold text-sm text-[#1D1F1E]">Enter a Property Passport Number to Verify</h3>
          <p className="text-xs text-[#5C615D] max-w-md mx-auto">
            Input a valid Teyrano passport reference or SHA-256 cryptographic seal to authenticate title, digital closing, possession, rental desk, and registered succession records.
          </p>
        </div>
      )}

      {/* Verified result display */}
      {!loading && result && (
        <div className="space-y-4">
          {result.is_valid ? (
            <>
              {/* Authenticated Banner */}
              <div className="p-5 rounded-2xl bg-white border-2 border-[#AFD5C6] shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8E6E1]">
                  <div>
                    <div className="flex items-center space-x-2">
                      <CheckCircle2 className="w-5 h-5 text-[#0A6346]" />
                      <span className="font-extrabold text-sm text-[#0A6346]">
                        Cryptographically Sealed &amp; Authentic
                      </span>
                    </div>
                    <h3 className="text-lg font-black font-mono text-[#1D1F1E] mt-1">{result.passport_number}</h3>
                  </div>
                  <div className="text-right">
                    <span className="text-[10.5px] uppercase tracking-wider font-bold text-[#5C615D] block">Jurisdiction Authority</span>
                    <span className="text-xs font-bold text-[#1D1F1E]">{result.jurisdiction || 'AE_DIFC'}</span>
                  </div>
                </div>

                {/* SHA-256 Hex Bar */}
                <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-2 min-w-0">
                    <span className="text-[11px] font-bold text-[#5C615D]">SHA-256 Ledger Checksum:</span>
                    <span className="font-mono text-xs text-[#1D1F1E] font-semibold truncate max-w-md" title={result.sha256_checksum}>
                      {result.sha256_checksum}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                    Tamper-Evident Record
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10.5px] text-[#5C615D] block flex items-center space-x-1">
                      <Building2 className="w-3 h-3" />
                      <span>Property Asset</span>
                    </span>
                    <span className="font-bold text-[#1D1F1E] truncate block">{result.property_title || 'Verified Residence'}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10.5px] text-[#5C615D] block flex items-center space-x-1">
                      <MapPin className="w-3 h-3" />
                      <span>Location</span>
                    </span>
                    <span className="font-bold text-[#1D1F1E]">{result.city || 'Dubai'}, {result.country_code || 'AE'}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10.5px] text-[#5C615D] block flex items-center space-x-1">
                      <Calendar className="w-3 h-3" />
                      <span>Sealed Timestamp</span>
                    </span>
                    <span className="font-bold text-[#1D1F1E]">{formatDate(result.sealed_at)}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10.5px] text-[#5C615D] block">Issued To</span>
                    <span className="font-bold text-[#0A6346]">{result.issued_to_name}</span>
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
                  {result.dossier_items.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-white border border-[#E8E6E1] space-y-2 shadow-xs"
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
            </>
          ) : (
            <div className="p-8 text-center bg-white border-2 border-[#EBD3A8] rounded-2xl shadow-xs space-y-3">
              <XCircle className="w-8 h-8 mx-auto text-[#8A5200]" />
              <h3 className="font-bold text-base text-[#1D1F1E]">Unverified or Non-Existent Passport Record</h3>
              <p className="text-xs text-[#5C615D] max-w-md mx-auto">
                No matching cryptographic record was found for "{result.passport_number || query}". Ensure the reference code was typed accurately or request a fresh digital passport from the property owner.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
