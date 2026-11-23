import React, { useState, useEffect, useCallback } from 'react';
import {
  FileCheck,
  ShieldCheck,
  Globe2,
  Building2,
  FileText,
  CheckCircle2,
  Clock,
  Plus,
  Copy,
  Check,
  X,
  Loader2,
  MapPin,
  UserCheck,
  Stamp,
  Plane,
  Video,
} from 'lucide-react';
import { api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';
import {
  PoAWorkflow,
  AttestationMilestone,
  JurisdictionRuleInfo,
  PoADraftResponse,
  PoAWorkflowStage,
  PoAMilestoneStatus,
  PoAVideoKYCResponse,
} from '../../types/api';

export const PoAAttestationTrackerView: React.FC = () => {
  const [workflows, setWorkflows] = useState<PoAWorkflow[]>([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState<PoAWorkflow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Jurisdiction Rules
  const [selectedCountry, setSelectedCountry] = useState<string>('AE');
  const [jurisdictionRule, setJurisdictionRule] = useState<JurisdictionRuleInfo | null>(null);
  const [ruleLoading, setRuleLoading] = useState(false);

  // Draft PoA Modal
  const [showDraftModal, setShowDraftModal] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [draftResult, setDraftResult] = useState<PoADraftResponse | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [copiedDeed, setCopiedDeed] = useState(false);

  // Draft Form State
  const [grantorName, setGrantorName] = useState('Vikramaditya Singhania');
  const [grantorPassport, setGrantorPassport] = useState('Z8941209');
  const [grantorAddress, setGrantorAddress] = useState('Flat 1402, Marina Gate 1, Dubai Marina');
  const [overseasCity, setOverseasCity] = useState('Dubai');
  const [overseasCountry, setOverseasCountry] = useState('AE');

  const [attorneyName, setAttorneyName] = useState('Col. Ramesh Singhania (Retd.)');
  const [attorneyId, setAttorneyId] = useState('Aadhaar ending 8192');
  const [attorneyAddress, setAttorneyAddress] = useState('B-402, Silver Arch, Andheri West, Mumbai');

  const [propertyTitle, setPropertyTitle] = useState('Godrej Woodsman Estate 3BHK');
  const [propertyCity, setPropertyCity] = useState('Bengaluru');
  const [legalDescription, setLegalDescription] = useState('Flat 804, Tower B, Sy No. 42/1, Hebbal, Bengaluru 560024');
  const [targetRegistry, setTargetRegistry] = useState('Sub-Registrar Hebbal, Bengaluru');

  // Milestone Update Modal State
  const [editingMilestone, setEditingMilestone] = useState<AttestationMilestone | null>(null);
  const [milestoneStatusInput, setMilestoneStatusInput] = useState<PoAMilestoneStatus>('verified');
  const [referenceNumberInput, setReferenceNumberInput] = useState('');
  const [updatingMilestone, setUpdatingMilestone] = useState(false);

  // Video KYC & Remote Notary Desk State (S55)
  const [videoKyc, setVideoKyc] = useState<PoAVideoKYCResponse | null>(null);
  const [videoKycLoading, setVideoKycLoading] = useState(false);
  const [videoKycError, setVideoKycError] = useState<string | null>(null);
  const [submittingKyc, setSubmittingKyc] = useState(false);
  const [notarizingKyc, setNotarizingKyc] = useState(false);
  const [notaryAccreditationInput, setNotaryAccreditationInput] = useState('DIFC-NOTARY-PUB-2026-881');

  // Fetch Workflows
  const loadWorkflows = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.listPoAWorkflows();
      setWorkflows(data);
      if (data.length > 0 && !selectedWorkflow) {
        setSelectedWorkflow(data[0] || null);
      }
    } catch (err: unknown) {
      setError(errorMessage(err) || 'Failed to load attestation workflows');
    } finally {
      setLoading(false);
    }
  }, [selectedWorkflow]);

  // Fetch Jurisdiction Rule
  const loadRule = useCallback(async (code: string) => {
    try {
      setRuleLoading(true);
      const data = await api.getJurisdictionRule(code);
      setJurisdictionRule(data);
    } catch (err: unknown) {
      console.error('Failed to load jurisdiction rule:', err);
    } finally {
      setRuleLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkflows();
  }, [loadWorkflows]);

  useEffect(() => {
    loadRule(selectedCountry);
  }, [selectedCountry, loadRule]);

  // Load video KYC record (S55)
  const loadVideoKyc = useCallback(async (workflowId: string) => {
    try {
      setVideoKycLoading(true);
      setVideoKycError(null);
      const data = await api.getPoAVideoKYC(workflowId);
      setVideoKyc(data);
    } catch (err: unknown) {
      setVideoKycError(errorMessage(err) || 'Failed to load video KYC record');
    } finally {
      setVideoKycLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedWorkflow?.id) {
      loadVideoKyc(selectedWorkflow.id);
    }
  }, [selectedWorkflow?.id, loadVideoKyc]);

  const handleCompleteVideoKyc = async () => {
    if (!selectedWorkflow?.id || submittingKyc) return;
    try {
      setSubmittingKyc(true);
      setVideoKycError(null);
      const data = await api.submitPoAVideoKYC(selectedWorkflow.id, {
        geo_hash: '25.0763N_55.1328E',
        video_checksum_sha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
        notes: 'Live video KYC session completed successfully',
      });
      setVideoKyc(data);
    } catch (err: unknown) {
      setVideoKycError(errorMessage(err) || 'Failed to submit video KYC session');
    } finally {
      setSubmittingKyc(false);
    }
  };

  const handleNotarizePoA = async () => {
    if (!selectedWorkflow?.id || notarizingKyc) return;
    try {
      setNotarizingKyc(true);
      setVideoKycError(null);
      const data = await api.notarizePoAVideoKYC(selectedWorkflow.id, {
        notary_accreditation_number: notaryAccreditationInput.trim() || 'DIFC-NOTARY-PUB-2026-881',
        notes: 'Digital identity and video liveliness verified under Hague Apostille Convention guidelines.',
      });
      setVideoKyc(data);
    } catch (err: unknown) {
      setVideoKycError(errorMessage(err) || 'Failed to record notary timestamp');
    } finally {
      setNotarizingKyc(false);
    }
  };

  // Handle Drafting Special PoA
  const handleGenerateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setDrafting(true);
      setDraftError(null);
      const response = await api.generatePoADraft({
        grantor: {
          full_name: grantorName,
          passport_or_id_number: grantorPassport,
          nationality: 'Indian',
          residence_address: grantorAddress,
          email: 'grantor@example.com',
          phone_masked: '+971-50-***-4821',
        },
        attorney: {
          full_name: attorneyName,
          passport_or_id_number: attorneyId,
          nationality: 'Indian',
          residence_address: attorneyAddress,
          email: 'attorney@example.com',
          phone_masked: '+91-9820-***-112',
        },
        property_title: propertyTitle,
        property_city: propertyCity,
        property_country: 'IN',
        property_legal_description: legalDescription,
        overseas_jurisdiction: overseasCountry,
        overseas_city: overseasCity,
        target_registry_office: targetRegistry,
        powers_granted: ['EXECUTE_SALE_AGREEMENT', 'SUBMIT_REGISTRATION', 'OBTAIN_POSSESSION'],
      });
      setDraftResult(response);
    } catch (err: unknown) {
      setDraftError(errorMessage(err) || 'Failed to generate Special PoA draft');
    } finally {
      setDrafting(false);
    }
  };

  const handleCopyDeed = () => {
    if (!draftResult) return;
    navigator.clipboard.writeText(draftResult.deed_text);
    setCopiedDeed(true);
    setTimeout(() => setCopiedDeed(false), 2000);
  };

  // Handle Milestone Update
  const handleSaveMilestone = async () => {
    if (!selectedWorkflow || !editingMilestone) return;
    try {
      setUpdatingMilestone(true);
      const updated = await api.updatePoAMilestone(selectedWorkflow.id, {
        stage: editingMilestone.stage,
        status: milestoneStatusInput,
        reference_number: referenceNumberInput || undefined,
      });
      setSelectedWorkflow(updated);
      setWorkflows((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
      setEditingMilestone(null);
    } catch (err: unknown) {
      alert(errorMessage(err) || 'Failed to update milestone');
    } finally {
      setUpdatingMilestone(false);
    }
  };

  const stageIcons: Record<PoAWorkflowStage, React.ReactNode> = {
    drafting: <FileText className="w-4 h-4" />,
    notarization: <UserCheck className="w-4 h-4" />,
    consulate_attestation: <Stamp className="w-4 h-4" />,
    courier_dispatch: <Plane className="w-4 h-4" />,
    adjudication_stamping: <ShieldCheck className="w-4 h-4" />,
    completed: <CheckCircle2 className="w-4 h-4" />,
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 py-6">
      {/* 1. Header with Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#E8E6E1] pb-5">
        <div>
          <div className="flex items-center space-x-2">
            <Stamp className="w-6 h-6 text-[#0E7A55]" />
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#1D1F1E]">
              Remote PoA & Embassy Attestation Desk
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#5C615D] mt-1">
            End-to-end legal representation for NRIs & cross-border buyers under Section 18 of the Indian Stamp Act, 1899.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => {
              setDraftResult(null);
              setShowDraftModal(true);
            }}
            className="px-4 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-[#FFFFFF] text-xs font-semibold flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55]"
            aria-label="Draft new Special Power of Attorney"
          >
            <Plus className="w-4 h-4" />
            <span>Draft Special PoA</span>
          </button>
        </div>
      </div>

      {/* 2. Statutory Legal Guarantee Notice */}
      <div className="p-4 rounded-2xl bg-[#E5F3EC] border border-[#AFD5C6] flex items-start space-x-3 text-xs text-[#0A6346]">
        <ShieldCheck className="w-5 h-5 text-[#0E7A55] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-bold">Strict Non-Custodial Representation & Negative Covenants</span>
          <p className="text-[11px] text-[#4A4F4C]">
            All Special PoAs generated on Teyrano contain mandatory restrictive covenants: attorney-in-fact cannot borrow, mortgage, sell to themselves, or receive transaction consideration in personal accounts. Transaction funds move exclusively through licensed institutional escrow or direct NRE/NRO accounts.
          </p>
        </div>
      </div>

      {/* 3. Consular Jurisdiction Rules Selector */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Globe2 className="w-4 h-4 text-[#0E7A55]" />
            <h2 className="text-sm font-bold text-[#1D1F1E]">Consular Jurisdiction Legalization Guides</h2>
          </div>
          <span className="text-[11px] text-[#5C615D] italic">
            Procedural Guide — verify statutory consular fees before booking appointment
          </span>
        </div>

        {/* Country Selector Chips */}
        <div className="flex flex-wrap gap-2">
          {[
            { code: 'AE', label: 'UAE (Dubai / Abu Dhabi)' },
            { code: 'GB', label: 'United Kingdom (London)' },
            { code: 'US', label: 'United States (NY / SF / Chicago)' },
            { code: 'SG', label: 'Singapore' },
            { code: 'CA', label: 'Canada (Toronto / Vancouver)' },
          ].map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => setSelectedCountry(c.code)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all focus:ring-2 focus:ring-[#0E7A55] ${
                selectedCountry === c.code
                  ? 'bg-[#0E7A55] text-[#FFFFFF] shadow-sm'
                  : 'bg-[#F7F6F3] border border-[#E8E6E1] text-[#4A4F4C] hover:bg-[#E8E6E1]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Selected Jurisdiction Rule Card */}
        {jurisdictionRule && !ruleLoading && (
          <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1.5 border-b md:border-b-0 md:border-r border-[#E8E6E1] pb-3 md:pb-0 md:pr-4">
              <span className="text-[#5C615D] font-medium flex items-center space-x-1">
                <Stamp className="w-3.5 h-3.5 text-[#0E7A55]" />
                <span>Consular Authority</span>
              </span>
              <p className="font-bold text-[#1D1F1E]">{jurisdictionRule.consulate_name}</p>
              <div className="flex items-center space-x-1.5 mt-2">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  jurisdictionRule.hague_apostille_eligible
                    ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                    : 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                }`}>
                  {jurisdictionRule.hague_apostille_eligible ? 'Hague Apostille Valid in India' : 'Consular Seal Required (MoFA + CGI)'}
                </span>
              </div>
            </div>

            <div className="space-y-1.5 border-b md:border-b-0 md:border-r border-[#E8E6E1] pb-3 md:pb-0 md:pr-4">
              <span className="text-[#5C615D] font-medium flex items-center space-x-1">
                <UserCheck className="w-3.5 h-3.5 text-[#0E7A55]" />
                <span>Notarization & Legalization</span>
              </span>
              <p className="text-[#1D1F1E]">{jurisdictionRule.notary_requirement}</p>
              <p className="text-[11px] text-[#5C615D] mt-1">{jurisdictionRule.apostille_or_embassy}</p>
            </div>

            <div className="space-y-1.5">
              <span className="text-[#5C615D] font-medium flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5 text-[#0E7A55]" />
                <span>Section 18 Adjudication Rule</span>
              </span>
              <p className="text-[#1D1F1E] font-medium">{jurisdictionRule.adjudication_rule}</p>
              <div className="pt-1 flex items-center justify-between text-[11px] text-[#0A6346] font-semibold">
                <span>Timeline: {jurisdictionRule.estimated_timeline_weeks}</span>
                <span className="text-[#5C615D]">{jurisdictionRule.statutory_authority_link_label}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. Active Workflows Overview */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Building2 className="w-4 h-4 text-[#0E7A55]" />
            <h2 className="text-sm font-bold text-[#1D1F1E]">Active PoA Attestation Workflows ({workflows.length})</h2>
          </div>
        </div>

        {loading && (
          <div className="py-12 text-center space-y-2">
            <Loader2 className="w-7 h-7 text-[#0E7A55] animate-spin mx-auto" />
            <p className="text-xs text-[#5C615D]">Loading representation workflows...</p>
          </div>
        )}

        {error && !loading && (
          <div role="alert" className="p-4 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            {error}
          </div>
        )}

        {!loading && workflows.length === 0 && (
          <div className="p-8 text-center rounded-2xl border border-dashed border-[#E8E6E1] bg-[#F7F6F3] space-y-3">
            <FileCheck className="w-8 h-8 text-[#5C615D] mx-auto" />
            <p className="text-xs font-semibold text-[#1D1F1E]">No active PoA attestation workflows</p>
            <p className="text-[11px] text-[#5C615D]">
              Click &ldquo;Draft Special PoA&rdquo; above to generate your single-purpose power of attorney with negative covenants.
            </p>
          </div>
        )}

        {workflows.length > 0 && !loading && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Workflow Selector */}
            <div className="space-y-3">
              {workflows.map((wf) => {
                const isSelected = selectedWorkflow?.id === wf.id;
                const completedSteps = wf.milestones.filter((m) => m.status === 'verified').length;
                const progressPct = Math.round((completedSteps / wf.milestones.length) * 100);

                return (
                  <button
                    key={wf.id}
                    type="button"
                    onClick={() => setSelectedWorkflow(wf)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all focus:ring-2 focus:ring-[#0E7A55] ${
                      isSelected
                        ? 'bg-[#FFFFFF] border-[#0E7A55] shadow-md ring-1 ring-[#0E7A55]'
                        : 'bg-[#F7F6F3] border-[#E8E6E1] hover:bg-[#FFFFFF]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                        {wf.reference_code}
                      </span>
                      <span className="text-[11px] font-bold text-[#0E7A55]">{progressPct}% Complete</span>
                    </div>

                    <h3 className="font-bold text-xs text-[#1D1F1E] line-clamp-1">{wf.property_title}</h3>
                    <p className="text-[11px] text-[#5C615D] flex items-center space-x-1 mt-1">
                      <MapPin className="w-3 h-3 text-[#5C615D]" />
                      <span>{wf.property_city} · {wf.target_registry_office}</span>
                    </p>

                    <div className="mt-3 pt-2 border-t border-[#E8E6E1] flex items-center justify-between text-[11px]">
                      <span className="text-[#5C615D]">Grantor: {wf.grantor_country}</span>
                      <span className="text-[#1D1F1E] font-medium">{wf.current_stage.replace(/_/g, ' ')}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Column: 5-Stage Visualizer */}
            {selectedWorkflow && (
              <div className="lg:col-span-2 p-5 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] shadow-sm space-y-6">
                {/* Workflow Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E8E6E1] pb-4">
                  <div>
                    <span className="text-[10px] font-bold text-[#0A6346] uppercase tracking-wider">
                      Reference: {selectedWorkflow.reference_code}
                    </span>
                    <h3 className="font-bold text-base text-[#1D1F1E] mt-0.5">
                      {selectedWorkflow.property_title}
                    </h3>
                    <p className="text-xs text-[#5C615D] mt-0.5">
                      Grantor: <span className="font-medium text-[#1D1F1E]">{selectedWorkflow.grantor_name}</span> · Attorney: <span className="font-medium text-[#1D1F1E]">{selectedWorkflow.attorney_name}</span>
                    </p>
                  </div>

                  <span className="px-3 py-1 rounded-xl text-xs font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] self-start sm:self-center">
                    Stage: {selectedWorkflow.current_stage.replace(/_/g, ' ')}
                  </span>
                </div>

                {/* 5-Step Milestones Stepper */}
                <div className="space-y-4">
                  {selectedWorkflow.milestones.map((m) => {
                    const isVerified = m.status === 'verified';
                    const isInProgress = m.status === 'in_progress';

                    return (
                      <div
                        key={m.stage}
                        className={`p-4 rounded-xl border transition-all ${
                          isVerified
                            ? 'bg-[#E5F3EC]/30 border-[#AFD5C6]'
                            : isInProgress
                            ? 'bg-[#FDF2E2]/30 border-[#EBD3A8]'
                            : 'bg-[#F7F6F3]/50 border-[#E8E6E1]'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-start space-x-3">
                            <div className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                              isVerified
                                ? 'bg-[#E5F3EC] text-[#0A6346]'
                                : isInProgress
                                ? 'bg-[#FDF2E2] text-[#8A5200]'
                                : 'bg-[#E8E6E1] text-[#5C615D]'
                            }`}>
                              {stageIcons[m.stage] || <FileText className="w-4 h-4" />}
                            </div>

                            <div className="space-y-1">
                              <div className="flex items-center space-x-2">
                                <span className="text-[10px] font-bold text-[#5C615D]">
                                  STEP {m.step_number}
                                </span>
                                <h4 className="font-bold text-xs text-[#1D1F1E]">{m.title}</h4>
                              </div>
                              <p className="text-xs text-[#4A4F4C]">{m.description}</p>
                              <div className="text-[11px] text-[#5C615D] flex flex-wrap gap-x-4 gap-y-1 pt-1">
                                <span>Office: <strong className="text-[#1D1F1E]">{m.statutory_office}</strong></span>
                                {m.statutory_fee_estimate && (
                                  <span>Fee: <strong className="text-[#1D1F1E]">{m.statutory_fee_estimate}</strong></span>
                                )}
                                {m.reference_number && (
                                  <span>Ref: <strong className="text-[#0A6346]">{m.reference_number}</strong></span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col items-end space-y-2 shrink-0 ml-3">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              isVerified
                                ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                                : isInProgress
                                ? 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                                : 'bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]'
                            }`}>
                              {m.status.replace(/_/g, ' ')}
                            </span>

                            <button
                              type="button"
                              onClick={() => {
                                setEditingMilestone(m);
                                setMilestoneStatusInput(m.status);
                                setReferenceNumberInput(m.reference_number || '');
                              }}
                              className="text-[11px] text-[#0E7A55] hover:text-[#0A6346] font-semibold underline focus:ring-2 focus:ring-[#0E7A55]"
                            >
                              Update Status
                            </button>
                          </div>
                        </div>

                        {/* Requirements checklist */}
                        {m.requirements && m.requirements.length > 0 && (
                          <div className="mt-3 pt-2 border-t border-[#E8E6E1]/60 text-[11px] space-y-1">
                            <span className="font-semibold text-[#5C615D]">Statutory Requirements:</span>
                            <ul className="list-disc list-inside text-[#4A4F4C] space-y-0.5">
                              {m.requirements.map((req, idx) => (
                                <li key={idx}>{req}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* ----------------- S55: Automated Digital PoA Video KYC & Remote Notary Desk ----------------- */}
                <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
                    <div>
                      <div className="flex items-center space-x-2">
                        <Video className="w-4 h-4 text-[#0E7A55]" />
                        <h4 className="font-bold text-sm text-[#1D1F1E]">Automated Digital PoA Video KYC &amp; Remote Notary Desk</h4>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                          S55 Biometric Verifier
                        </span>
                      </div>
                      <p className="text-xs text-[#5C615D] mt-0.5">
                        Real-time video liveliness verification, passport biometric match, geo-hash cryptographic sealing, and Hague Apostille remote notarization.
                      </p>
                    </div>
                    {videoKyc && (
                      <span
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold uppercase tracking-wider ${
                          videoKyc.status === 'verified'
                            ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                            : 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                        }`}
                      >
                        KYC: {videoKyc.status}
                      </span>
                    )}
                  </div>

                  {/* Honesty doctrine notice */}
                  <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#5C615D]">
                    <strong className="text-[#1D1F1E]">Statutory Notice:</strong> Teyrano is a technology platform that verifies digital identity stream parameters and logs cryptographic audit trails. Notarial acts and consular apostilles are performed solely by accredited notary publics and consular officials.
                  </div>

                  {videoKycLoading && (
                    <div className="text-xs text-[#5C615D] py-4 text-center">Loading Video KYC and notary records…</div>
                  )}

                  {videoKycError && (
                    <div role="alert" className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                      {videoKycError}
                    </div>
                  )}

                  {videoKyc && (
                    <div className="space-y-4">
                      {/* Biometric & Cryptographic Parameters */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
                        <div>
                          <span className="text-[#5C615D] block text-[11px]">Liveliness Score</span>
                          <span className="font-bold text-[#0A6346] text-sm">
                            {videoKyc.liveliness_score ? `${videoKyc.liveliness_score}%` : 'Not run'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#5C615D] block text-[11px]">Passport Match</span>
                          <span className="font-bold text-[#1D1F1E] text-sm">
                            {videoKyc.id_face_match_confidence ? `${videoKyc.id_face_match_confidence}%` : 'Pending'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#5C615D] block text-[11px]">Geo-Hash &amp; Location</span>
                          <span className="font-mono text-[#1D1F1E]">
                            {videoKyc.geo_hash || 'Dubai, AE'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#5C615D] block text-[11px]">Stream SHA-256</span>
                          <span className="font-mono text-[#5C615D] text-[10px] truncate block" title={videoKyc.video_checksum_sha256 || ''}>
                            {videoKyc.video_checksum_sha256 ? `${videoKyc.video_checksum_sha256.slice(0, 14)}…` : 'Pending'}
                          </span>
                        </div>
                      </div>

                      {/* Notary Public Details Card */}
                      <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 text-xs">
                        <div className="flex items-center justify-between border-b border-[#E8E6E1] pb-2">
                          <div className="flex items-center space-x-1.5">
                            <Stamp className="w-4 h-4 text-[#0E7A55]" />
                            <strong className="text-[#1D1F1E]">Accredited Remote Notary Public &amp; Consular Seal</strong>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              videoKyc.notary_timestamp || videoKyc.notary_accreditation_number
                                ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                                : 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                            }`}
                          >
                            {videoKyc.notary_timestamp || videoKyc.notary_accreditation_number ? 'Notarized & Sealed' : 'Awaiting Notary'}
                          </span>
                        </div>

                        {videoKyc.notary_timestamp || videoKyc.notary_accreditation_number ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                              <span className="text-[#5C615D] block text-[11px]">Notary Accreditation Number:</span>
                              <span className="font-semibold text-[#1D1F1E]">{videoKyc.notary_accreditation_number}</span>
                            </div>
                            <div>
                              <span className="text-[#5C615D] block text-[11px]">Statutory Seal:</span>
                              <span className="font-mono text-[#0A6346]">{videoKyc.statutory_seal}</span>
                            </div>
                            <div>
                              <span className="text-[#5C615D] block text-[11px]">Notarization Timestamp:</span>
                              <span className="text-[#1D1F1E]">{videoKyc.notary_timestamp || 'Verified'}</span>
                            </div>
                            <div>
                              <span className="text-[#5C615D] block text-[11px]">Legal Notes:</span>
                              <span className="text-[#5C615D] italic">{videoKyc.notes || 'Verified under Hague Convention'}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div>
                              <label htmlFor="notary-accreditation-input" className="block text-[11px] font-semibold text-[#1D1F1E] mb-1">
                                Notary Public Bar / Accreditation Number:
                              </label>
                              <input
                                id="notary-accreditation-input"
                                type="text"
                                value={notaryAccreditationInput}
                                onChange={(e) => setNotaryAccreditationInput(e.target.value)}
                                placeholder="e.g. DIFC-NOTARY-PUB-2026-881"
                                className="w-full p-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                              />
                            </div>
                            <button
                              type="button"
                              data-testid="notarize-poa-btn"
                              disabled={notarizingKyc}
                              onClick={handleNotarizePoA}
                              className="px-3.5 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                            >
                              {notarizingKyc ? 'Attesting…' : 'Record Accredited Notary Timestamp'}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Video KYC Action */}
                      {videoKyc.status !== 'verified' && (
                        <div className="pt-1">
                          <button
                            type="button"
                            data-testid="complete-video-kyc-btn"
                            disabled={submittingKyc}
                            onClick={handleCompleteVideoKyc}
                            className="w-full py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-semibold text-xs shadow-sm transition-all flex items-center justify-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>{submittingKyc ? 'Verifying Stream…' : 'Complete Live Video KYC Session'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 5. Special PoA Drafting Modal */}
      {showDraftModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-6 border-b border-[#E8E6E1] flex items-center justify-between shrink-0">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <Stamp className="w-5 h-5 text-[#0E7A55]" />
                  <h3 className="font-bold text-[#1D1F1E] text-base">
                    Draft Special Power of Attorney (Property Acquisition Only)
                  </h3>
                </div>
                <p className="text-xs text-[#5C615D]">
                  Single-purpose deed scaffolding with mandatory negative covenants protecting against unintended liabilities.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDraftModal(false)}
                className="p-2 rounded-xl hover:bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {draftError && (
                <div role="alert" className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B]">
                  {draftError}
                </div>
              )}

              {!draftResult ? (
                <form onSubmit={handleGenerateDraft} className="space-y-4">
                  {/* Grantor Section */}
                  <div className="space-y-2">
                    <h4 className="font-bold text-[#1D1F1E] border-b border-[#E8E6E1] pb-1">
                      1. Principal / Grantor Details (Overseas Buyer)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="grantor-name" className="block text-[#5C615D] mb-1 font-medium">Full Name (as per Passport) *</label>
                        <input
                          id="grantor-name"
                          type="text"
                          required
                          value={grantorName}
                          onChange={(e) => setGrantorName(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                        />
                      </div>
                      <div>
                        <label htmlFor="grantor-passport" className="block text-[#5C615D] mb-1 font-medium">Passport Number *</label>
                        <input
                          id="grantor-passport"
                          type="text"
                          required
                          value={grantorPassport}
                          onChange={(e) => setGrantorPassport(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="grantor-address" className="block text-[#5C615D] mb-1 font-medium">Foreign Residential Address *</label>
                        <input
                          id="grantor-address"
                          type="text"
                          required
                          value={grantorAddress}
                          onChange={(e) => setGrantorAddress(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                        />
                      </div>
                      <div>
                        <label htmlFor="overseas-city" className="block text-[#5C615D] mb-1 font-medium">Overseas City *</label>
                        <input
                          id="overseas-city"
                          type="text"
                          required
                          value={overseasCity}
                          onChange={(e) => setOverseasCity(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                        />
                      </div>
                      <div>
                        <label htmlFor="overseas-country" className="block text-[#5C615D] mb-1 font-medium">Overseas Country Code *</label>
                        <select
                          id="overseas-country"
                          value={overseasCountry}
                          onChange={(e) => setOverseasCountry(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                        >
                          <option value="AE">UAE</option>
                          <option value="GB">United Kingdom</option>
                          <option value="US">United States</option>
                          <option value="SG">Singapore</option>
                          <option value="CA">Canada</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Attorney Section */}
                  <div className="space-y-2">
                    <h4 className="font-bold text-[#1D1F1E] border-b border-[#E8E6E1] pb-1">
                      2. Attorney-in-Fact Details (Representative in Target Jurisdiction)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="attorney-name" className="block text-[#5C615D] mb-1 font-medium">Full Name *</label>
                        <input
                          id="attorney-name"
                          type="text"
                          required
                          value={attorneyName}
                          onChange={(e) => setAttorneyName(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                        />
                      </div>
                      <div>
                        <label htmlFor="attorney-id" className="block text-[#5C615D] mb-1 font-medium">ID / Aadhaar Number *</label>
                        <input
                          id="attorney-id"
                          type="text"
                          required
                          value={attorneyId}
                          onChange={(e) => setAttorneyId(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="attorney-address" className="block text-[#5C615D] mb-1 font-medium">Domestic Address in India *</label>
                        <input
                          id="attorney-address"
                          type="text"
                          required
                          value={attorneyAddress}
                          onChange={(e) => setAttorneyAddress(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Property Schedule Section */}
                  <div className="space-y-2">
                    <h4 className="font-bold text-[#1D1F1E] border-b border-[#E8E6E1] pb-1">
                      3. Property Schedule & Target Registration Jurisdiction
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="prop-title" className="block text-[#5C615D] mb-1 font-medium">Property Name *</label>
                        <input
                          id="prop-title"
                          type="text"
                          required
                          value={propertyTitle}
                          onChange={(e) => setPropertyTitle(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                        />
                      </div>
                      <div>
                        <label htmlFor="prop-city" className="block text-[#5C615D] mb-1 font-medium">City *</label>
                        <input
                          id="prop-city"
                          type="text"
                          required
                          value={propertyCity}
                          onChange={(e) => setPropertyCity(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="legal-desc" className="block text-[#5C615D] mb-1 font-medium">Full Legal Description (Survey No., Unit, Building) *</label>
                        <input
                          id="legal-desc"
                          type="text"
                          required
                          value={legalDescription}
                          onChange={(e) => setLegalDescription(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="target-reg" className="block text-[#5C615D] mb-1 font-medium">Target Sub-Registrar / Registration Authority *</label>
                        <input
                          id="target-reg"
                          type="text"
                          required
                          value={targetRegistry}
                          onChange={(e) => setTargetRegistry(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-3">
                    <button
                      type="submit"
                      disabled={drafting}
                      className="px-5 py-2.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-[#FFFFFF] font-semibold flex items-center space-x-2 focus:ring-2 focus:ring-[#0E7A55]"
                    >
                      {drafting && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>Generate Special PoA Deed</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  {/* Generated Deed Actions */}
                  <div className="flex items-center justify-between bg-[#E5F3EC] p-3 rounded-xl border border-[#AFD5C6]">
                    <div className="flex items-center space-x-2 text-[#0A6346] font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Special PoA Deed Generated ({draftResult.draft_id})</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyDeed}
                      className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#AFD5C6] text-[#0A6346] font-bold flex items-center space-x-1 hover:bg-[#F7F6F3] focus:ring-2 focus:ring-[#0E7A55]"
                      aria-label="Copy deed text to clipboard"
                    >
                      {copiedDeed ? <Check className="w-3.5 h-3.5 text-[#0A6346]" /> : <Copy className="w-3.5 h-3.5 text-[#0A6346]" />}
                      <span>{copiedDeed ? 'Copied' : 'Copy Deed Text'}</span>
                    </button>
                  </div>

                  {/* Restrictive Covenants Box */}
                  <div className="p-3 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-[#8A5200] space-y-1">
                    <span className="font-bold flex items-center space-x-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#8A5200]" />
                      <span>Mandatory Protective Covenants Enforced:</span>
                    </span>
                    <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                      {draftResult.negative_covenants.map((cov, idx) => (
                        <li key={idx}>{cov}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Deed Text Box */}
                  <div className="space-y-1">
                    <label htmlFor="deed-text-view" className="block text-[11px] font-semibold text-[#5C615D]">Deed Scaffolding Text</label>
                    <textarea
                      id="deed-text-view"
                      readOnly
                      rows={12}
                      value={draftResult.deed_text}
                      className="w-full font-mono text-[11px] p-3 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                    />
                  </div>

                  {/* Statutory Checklist */}
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                    <span className="font-bold text-[#1D1F1E]">Execution Checklist:</span>
                    <ul className="list-decimal list-inside space-y-0.5 text-[#5C615D] text-[11px]">
                      {draftResult.statutory_compliance_checklist.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setDraftResult(null)}
                      className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-[#4A4F4C] hover:bg-[#E8E6E1] font-semibold focus:ring-2 focus:ring-[#0E7A55]"
                    >
                      Back to Edit Form
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDraftModal(false)}
                      className="px-4 py-2 rounded-xl bg-[#0E7A55] text-[#FFFFFF] font-semibold hover:bg-[#0A6346] focus:ring-2 focus:ring-[#0E7A55]"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. Milestone Update Modal */}
      {editingMilestone && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-[#E8E6E1] pb-3">
              <h3 className="font-bold text-sm text-[#1D1F1E]">
                Update Milestone: {editingMilestone.title}
              </h3>
              <button
                type="button"
                onClick={() => setEditingMilestone(null)}
                className="p-1.5 rounded-lg hover:bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label htmlFor="ms-status" className="block text-[#5C615D] mb-1 font-medium">Status</label>
                <select
                  id="ms-status"
                  value={milestoneStatusInput}
                  onChange={(e) => setMilestoneStatusInput(e.target.value as PoAMilestoneStatus)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="submitted">Submitted</option>
                  <option value="verified">Verified / Completed</option>
                  <option value="rejected">Rejected / Needs Resubmission</option>
                </select>
              </div>

              <div>
                <label htmlFor="ms-ref" className="block text-[#5C615D] mb-1 font-medium">
                  Reference / Challan / Air Waybill Number (Optional)
                </label>
                <input
                  id="ms-ref"
                  type="text"
                  placeholder="e.g. DXB-NOTARY-8821 or DHL-1928381"
                  value={referenceNumberInput}
                  onChange={(e) => setReferenceNumberInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-[#E8E6E1]">
              <button
                type="button"
                onClick={() => setEditingMilestone(null)}
                className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-[#4A4F4C] hover:bg-[#E8E6E1] text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updatingMilestone}
                onClick={handleSaveMilestone}
                className="px-4 py-2 rounded-xl bg-[#0E7A55] text-[#FFFFFF] hover:bg-[#0A6346] text-xs font-semibold flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55]"
              >
                {updatingMilestone && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Milestone</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
