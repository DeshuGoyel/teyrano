import React, { useState, useEffect } from 'react';
import {
  FileText,
  ShieldCheck,
  AlertTriangle,
  Building,
  CheckCircle2,
  Landmark,
  Receipt,
  Scale,
  X,
  Clock,
  ArrowDown,
  Info,
} from 'lucide-react';
import { api } from '../../services/apiClient';
import type { TitleChainResponse } from '../../types/api';

interface TitleChainGraphModalProps {
  propertyId: string;
  propertyTitle?: string;
  city?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const TitleChainGraphModal: React.FC<TitleChainGraphModalProps> = ({
  propertyId,
  propertyTitle,
  city,
  isOpen,
  onClose,
}) => {
  const [data, setData] = useState<TitleChainResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !propertyId) return;

    let mounted = true;
    setLoading(true);
    setError(null);

    api
      .getTitleChain(propertyId)
      .then((res) => {
        if (mounted) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Unable to retrieve title chain ledger');
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [isOpen, propertyId]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="title-chain-modal-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-[#E8E6E1] overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#E8E6E1] bg-[#F7F6F3] flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-[#E5F3EC] border border-[#AFD5C6] flex items-center justify-center text-[#0A6346]">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 id="title-chain-modal-title" className="text-base font-bold text-[#1D1F1E]">
                  15-Year Chain of Title &amp; Encumbrance Audit
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                  Landeed / TEAL Spec
                </span>
              </div>
              <p className="text-xs text-[#5C615D] mt-0.5 flex items-center space-x-1">
                <span>{propertyTitle || `Property #${propertyId.slice(0, 8)}`}</span>
                {city && <span>• {city}</span>}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close title chain modal"
            className="p-2 rounded-lg text-[#5C615D] hover:text-[#1D1F1E] hover:bg-white/80 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
          {/* Loading State */}
          {loading && (
            <div className="py-16 text-center space-y-3">
              <div className="w-8 h-8 border-3 border-[#0E7A55] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-medium text-[#5C615D]">
                Querying jurisdictional land registry index books &amp; encumbrance ledgers...
              </p>
            </div>
          )}

          {/* Error State */}
          {error && !loading && (
            <div className="p-4 rounded-xl bg-[#FDE8E8] border border-[#F8B4B4] text-[#9B1C1C] flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="text-sm font-bold">Ledger Retrieval Error</h4>
                <p className="text-xs mt-0.5">{error}</p>
                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setError(null);
                    api.getTitleChain(propertyId)
                      .then((res) => { setData(res); setLoading(false); })
                      .catch((err) => { setError(err.message); setLoading(false); });
                  }}
                  className="mt-2 text-xs font-bold underline focus:ring-2 focus:ring-[#0E7A55]"
                >
                  Retry query
                </button>
              </div>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && !data && (
            <div className="py-12 text-center space-y-2">
              <FileText className="w-8 h-8 text-[#5C615D] mx-auto" />
              <p className="text-xs text-[#5C615D]">No title deed entries found for this property identifier.</p>
            </div>
          )}

          {/* Populated Content */}
          {!loading && !error && data && (
            <>
              {/* Sample Indicator if applicable */}
              {data.is_sample && (
                <div className="px-3 py-1.5 rounded-lg bg-[#FDF2E2] border border-[#EBD3A8] text-[#8A5200] text-xs font-medium flex items-center justify-between">
                  <span className="flex items-center space-x-1.5">
                    <Info className="w-4 h-4 flex-shrink-0" />
                    <span>Sample Legal Chain: Representative historical record structure for demonstration.</span>
                  </span>
                  <span className="text-[10.5px] font-bold uppercase tracking-wider">Example/Sample</span>
                </div>
              )}

              {/* Verdict Banner */}
              <div
                className={`p-4 rounded-xl border flex items-start space-x-3.5 ${
                  data.verdict === 'clear_and_marketable'
                    ? 'bg-[#E5F3EC] border-[#AFD5C6] text-[#0A6346]'
                    : data.verdict === 'conditional_pending_noc'
                    ? 'bg-[#FEF7EA] border-[#F4D396] text-[#8A5200]'
                    : 'bg-[#FDE8E8] border-[#F8B4B4] text-[#9B1C1C]'
                }`}
              >
                {data.verdict === 'clear_and_marketable' ? (
                  <ShieldCheck className="w-6 h-6 mt-0.5 flex-shrink-0 text-[#0E7A55]" />
                ) : (
                  <AlertTriangle className="w-6 h-6 mt-0.5 flex-shrink-0" />
                )}
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Legal Lineage Verdict</span>
                    <span className="text-[11px] font-mono opacity-80">({data.search_period_years}-Year Search Window)</span>
                  </div>
                  <h4 className="text-sm font-extrabold mt-0.5">{data.verdict_headline}</h4>
                  <p className="text-xs mt-1 opacity-90">
                    Chain continuity:{' '}
                    <strong>{data.chain_continuity_verified ? 'Unbroken (No missing title links)' : 'Discrepancy Detected'}</strong>.
                  </p>
                </div>
              </div>

              {/* Visual Deed Transfer Timeline */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider flex items-center space-x-1.5">
                    <Clock className="w-4 h-4 text-[#0E7A55]" />
                    <span>Chronological Deed Lineage (Title Transfers)</span>
                  </h4>
                  <span className="text-[11px] text-[#5C615D]">{data.nodes.length} Registered Transfers</span>
                </div>

                <div className="relative pl-6 sm:pl-8 space-y-6 before:content-[''] before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-[#AFD5C6]">
                  {data.nodes.map((node, idx) => (
                    <div key={node.node_id} className="relative">
                      {/* Timeline Dot */}
                      <div className="absolute -left-6 sm:-left-8 top-1.5 w-6 h-6 rounded-full bg-white border-2 border-[#0E7A55] flex items-center justify-center text-[10px] font-extrabold text-[#0E7A55]">
                        {node.sequence_order}
                      </div>

                      {/* Card */}
                      <div className="p-3.5 sm:p-4 rounded-xl bg-white border border-[#E8E6E1] shadow-xs hover:border-[#AFD5C6] transition-colors space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-[#F7F6F3] text-xs font-extrabold text-[#1D1F1E] border border-[#E8E6E1]">
                            {node.year} • {node.registration_date}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10.5px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] flex items-center space-x-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{node.verification_status}</span>
                          </span>
                        </div>

                        <div>
                          <h5 className="text-xs font-extrabold text-[#1D1F1E]">{node.deed_type}</h5>
                          <p className="text-[11px] text-[#5C615D] font-mono mt-0.5">
                            Ref: {node.document_reference}
                          </p>
                        </div>

                        {/* Grantor -> Grantee Flow */}
                        <div className="p-2.5 rounded-lg bg-[#F7F6F3] border border-[#E8E6E1] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-[10px] text-[#5C615D] block uppercase font-medium">Transferor (Grantor)</span>
                            <span className="font-bold text-[#1D1F1E] line-clamp-1">{node.grantor_anonymized}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-[#5C615D] block uppercase font-medium">Transferee (Grantee)</span>
                            <span className="font-bold text-[#0A6346] line-clamp-1">{node.grantee_anonymized}</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between text-[11px] text-[#5C615D] pt-1">
                          <span className="flex items-center space-x-1">
                            <Building className="w-3.5 h-3.5 text-[#5C615D]" />
                            <span>{node.sub_registrar_office}</span>
                          </span>
                          {node.notes && <span className="italic">{node.notes}</span>}
                        </div>
                      </div>

                      {/* Continuity Arrow between nodes */}
                      {idx < data.nodes.length - 1 && (
                        <div className="flex justify-center -mb-3 my-1">
                          <ArrowDown className="w-4 h-4 text-[#0E7A55]/60" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Encumbrance & Mortgage Search */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider flex items-center space-x-1.5">
                  <Landmark className="w-4 h-4 text-[#0E7A55]" />
                  <span>Encumbrance &amp; Mortgage Registry (Form 15/16 Scan)</span>
                </h4>

                {data.encumbrances.length === 0 ? (
                  <div className="p-3.5 rounded-xl bg-[#E5F3EC] border border-[#AFD5C6] text-xs text-[#0A6346] flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                    <span>Nil Encumbrance: No mortgage, court attachment, or lien found in jurisdictional search.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {data.encumbrances.map((enc) => (
                      <div
                        key={enc.record_id}
                        className="p-3.5 rounded-xl bg-white border border-[#E8E6E1] flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-[#1D1F1E]">{enc.financial_institution}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] font-mono">
                              {enc.registered_year}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#5C615D]">{enc.charge_nature}</p>
                          {enc.noc_document_ref && (
                            <p className="text-[10.5px] font-mono text-[#0A6346]">Release Ref: {enc.noc_document_ref}</p>
                          )}
                        </div>

                        <div className="text-right">
                          <span
                            className={`px-2 py-0.5 rounded text-[10.5px] font-bold ${
                              enc.satisfaction_status === 'discharged_noc'
                                ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                                : 'bg-[#FEF7EA] text-[#8A5200] border border-[#F4D396]'
                            }`}
                          >
                            {enc.satisfaction_status === 'discharged_noc'
                              ? 'Discharged (Bank NOC on file)'
                              : 'Active Charge Pending'}
                          </span>
                          {enc.satisfaction_date && (
                            <span className="block text-[10px] text-[#5C615D] mt-0.5">
                              NOC Date: {enc.satisfaction_date}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Statutory & Society Clearances */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider flex items-center space-x-1.5">
                  <Receipt className="w-4 h-4 text-[#0E7A55]" />
                  <span>Statutory &amp; Association Clearance Records</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1 text-xs">
                    <span className="text-[10px] text-[#5C615D] block uppercase font-medium">Municipal Tax</span>
                    <p className="font-bold text-[#1D1F1E] line-clamp-1">{data.statutory_clearance.property_tax_status}</p>
                    {data.statutory_clearance.tax_receipt_ref && (
                      <span className="text-[10px] text-[#5C615D] font-mono block">
                        Receipt: {data.statutory_clearance.tax_receipt_ref}
                      </span>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1 text-xs">
                    <span className="text-[10px] text-[#5C615D] block uppercase font-medium">Society / HOA</span>
                    <p className="font-bold text-[#1D1F1E] line-clamp-1">{data.statutory_clearance.society_noc_status}</p>
                    <span className="text-[10px] text-[#0A6346] font-medium block">Clearance Verified</span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1 text-xs">
                    <span className="text-[10px] text-[#5C615D] block uppercase font-medium">Utilities</span>
                    <p className="font-bold text-[#1D1F1E] line-clamp-1">{data.statutory_clearance.utility_dues_status}</p>
                    <span className="text-[10px] text-[#5C615D] font-mono block">
                      Audit: {data.statutory_clearance.last_verified_date}
                    </span>
                  </div>
                </div>
              </div>

              {/* Statutory Legal Disclaimer */}
              <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[11px] text-[#5C615D] space-y-1">
                <span className="font-bold text-[#1D1F1E] block">Paralegal Due Diligence Disclaimer</span>
                <p>{data.provenance_note}</p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#E8E6E1] bg-[#F7F6F3] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#1D1F1E] hover:bg-black text-white text-xs font-bold focus:ring-2 focus:ring-[#0E7A55]"
          >
            Close Audit
          </button>
        </div>
      </div>
    </div>
  );
};
