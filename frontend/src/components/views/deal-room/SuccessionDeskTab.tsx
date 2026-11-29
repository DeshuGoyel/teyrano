import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  FileCheck2,
  Handshake,
  PenTool,
  RefreshCw,
  Scale,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { api } from '../../../services/apiClient';
import { errorMessage } from '../../../lib/errors';
import type {
  DualCitizenProbateRecord,
  EstateSuccessionRecord,
  OwnershipPartitionResponse,
  SuccessionWillResponse,
} from '../../../types/api';
import { formatDate, humanize } from './dealRoomFormatters';

interface DeskProps {
  dealRoomId: string | null;
}

/** Tab 11: Estate Succession & Will Registration (S49), Mirror Will (S72), Partition (S76), and Dual-Citizen Probate (S86). */
export const SuccessionDeskTab: React.FC<DeskProps> = ({ dealRoomId }) => {
  // Estate Succession & Will Registration Desk state (S49)
  const [successionRecord, setSuccessionRecord] = useState<EstateSuccessionRecord | null>(null);
  const [successionLoading, setSuccessionLoading] = useState(false);
  const [successionError, setSuccessionError] = useState<string | null>(null);
  const [showSuccessionModal, setShowSuccessionModal] = useState(false);
  const [succStatusInput, setSuccStatusInput] = useState('draft');
  const [succJurisdictionInput, setSuccJurisdictionInput] = useState('AE_DIFC');
  const [succAuthorityInput, setSuccAuthorityInput] = useState('DIFC Wills Service Centre');
  const [succWillRefInput, setSuccWillRefInput] = useState('');
  const [succRegDateInput, setSuccRegDateInput] = useState('');
  const [succPrimaryNameInput, setSuccPrimaryNameInput] = useState('');
  const [succPrimaryRelInput, setSuccPrimaryRelInput] = useState('');
  const [succPrimaryAllocInput, setSuccPrimaryAllocInput] = useState<number>(100.0);
  const [succContingentNameInput, setSuccContingentNameInput] = useState('');
  const [succContingentAllocInput, setSuccContingentAllocInput] = useState<number>(0.0);
  const [succExecutorNameInput, setSuccExecutorNameInput] = useState('');
  const [succExecutorContactInput, setSuccExecutorContactInput] = useState('');
  const [succCustodyLocationInput, setSuccCustodyLocationInput] = useState('');
  const [succWitnessCountInput, setSuccWitnessCountInput] = useState<number>(0);
  const [succIsNotarizedInput, setSuccIsNotarizedInput] = useState(false);
  const [succNotesInput, setSuccNotesInput] = useState('');
  const [succSubmitting, setSuccSubmitting] = useState(false);
  const [succUpdateError, setSuccUpdateError] = useState<string | null>(null);

  // Cross-Border Inheritance & Succession Will Desk (S72)
  const [successionWill, setSuccessionWill] = useState<SuccessionWillResponse | null>(null);
  const [successionWillLoading, setSuccessionWillLoading] = useState(false);
  const [successionWillError, setSuccessionWillError] = useState<string | null>(null);
  const [updatingWill, setUpdatingWill] = useState(false);

  // Cross-Border Joint Ownership Partition & Separation Desk (S76)
  const [ownershipPartition, setOwnershipPartition] = useState<OwnershipPartitionResponse | null>(null);
  const [ownershipPartitionLoading, setOwnershipPartitionLoading] = useState(false);
  const [ownershipPartitionError, setOwnershipPartitionError] = useState<string | null>(null);
  const [updatingOwnershipPartition, setUpdatingOwnershipPartition] = useState(false);

  // Dual-Citizen Estate Stamp Duty & Cross-Border Succession Probate Desk (S86)
  const [dualCitizenProbate, setDualCitizenProbate] = useState<DualCitizenProbateRecord | null>(null);
  const [dualCitizenProbateLoading, setDualCitizenProbateLoading] = useState(false);
  const [dualCitizenProbateError, setDualCitizenProbateError] = useState<string | null>(null);
  const [updatingDualCitizenProbate, setUpdatingDualCitizenProbate] = useState(false);

  const loadSuccessionDesk = useCallback(async (roomId: string) => {
    setSuccessionLoading(true);
    setSuccessionError(null);
    try {
      const data = await api.getEstateSuccession(roomId);
      setSuccessionRecord(data);
      if (data) {
        setSuccStatusInput(data.status || 'draft');
        setSuccJurisdictionInput(data.jurisdiction || 'AE_DIFC');
        setSuccAuthorityInput(data.registry_authority || 'DIFC Wills Service Centre');
        setSuccWillRefInput(data.will_registration_ref || '');
        setSuccRegDateInput(data.registration_date || '');
        setSuccPrimaryNameInput(data.primary_beneficiary_name || '');
        setSuccPrimaryRelInput(data.primary_beneficiary_relationship || '');
        setSuccPrimaryAllocInput(data.primary_beneficiary_allocation_pct ?? 100.0);
        setSuccContingentNameInput(data.contingent_beneficiary_name || '');
        setSuccContingentAllocInput(data.contingent_beneficiary_allocation_pct ?? 0.0);
        setSuccExecutorNameInput(data.executor_name || '');
        setSuccExecutorContactInput(data.executor_contact || '');
        setSuccCustodyLocationInput(data.custody_location || '');
        setSuccWitnessCountInput(data.witness_count ?? 0);
        setSuccIsNotarizedInput(Boolean(data.is_notarized));
        setSuccNotesInput(data.notes || '');
      }
    } catch (err) {
      setSuccessionError(errorMessage(err, 'Could not load estate succession desk.'));
    } finally {
      setSuccessionLoading(false);
    }
  }, []);

  const loadSuccessionWill = useCallback(async (roomId: string) => {
    setSuccessionWillLoading(true);
    setSuccessionWillError(null);
    try {
      const res = await api.getSuccessionWill(roomId);
      setSuccessionWill(res);
    } catch (err) {
      setSuccessionWillError(errorMessage(err, 'Could not load succession will record.'));
    } finally {
      setSuccessionWillLoading(false);
    }
  }, []);

  const loadOwnershipPartition = useCallback(async (roomId: string) => {
    setOwnershipPartitionLoading(true);
    setOwnershipPartitionError(null);
    try {
      const res = await api.getOwnershipPartition(roomId);
      setOwnershipPartition(res);
    } catch (err) {
      setOwnershipPartitionError(errorMessage(err, 'Could not load ownership partition record.'));
    } finally {
      setOwnershipPartitionLoading(false);
    }
  }, []);

  const loadDualCitizenProbate = useCallback(async (roomId: string) => {
    setDualCitizenProbateLoading(true);
    setDualCitizenProbateError(null);
    try {
      const res = await api.getDualCitizenProbate(roomId);
      setDualCitizenProbate(res);
    } catch (err) {
      setDualCitizenProbateError(errorMessage(err, 'Could not load dual-citizen probate record.'));
    } finally {
      setDualCitizenProbateLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!dealRoomId) return;
    void loadSuccessionDesk(dealRoomId);
    void loadSuccessionWill(dealRoomId);
    void loadOwnershipPartition(dealRoomId);
    void loadDualCitizenProbate(dealRoomId);
  }, [dealRoomId, loadSuccessionDesk, loadSuccessionWill, loadOwnershipPartition, loadDualCitizenProbate]);

  async function handleUpdateSuccession(e: React.FormEvent) {
    e.preventDefault();
    if (!dealRoomId || succSubmitting) return;
    setSuccSubmitting(true);
    setSuccUpdateError(null);
    try {
      const updated = await api.updateEstateSuccession(dealRoomId, {
        status: succStatusInput,
        jurisdiction: succJurisdictionInput,
        registry_authority: succAuthorityInput.trim() || undefined,
        will_registration_ref: succWillRefInput.trim() || undefined,
        registration_date: succRegDateInput || undefined,
        primary_beneficiary_name: succPrimaryNameInput.trim() || undefined,
        primary_beneficiary_relationship: succPrimaryRelInput.trim() || undefined,
        primary_beneficiary_allocation_pct: Number(succPrimaryAllocInput),
        contingent_beneficiary_name: succContingentNameInput.trim() || undefined,
        contingent_beneficiary_allocation_pct: Number(succContingentAllocInput),
        executor_name: succExecutorNameInput.trim() || undefined,
        executor_contact: succExecutorContactInput.trim() || undefined,
        custody_location: succCustodyLocationInput.trim() || undefined,
        witness_count: Number(succWitnessCountInput),
        is_notarized: succIsNotarizedInput,
        notes: succNotesInput.trim() || undefined,
      });
      setSuccessionRecord(updated);
      setShowSuccessionModal(false);
    } catch (err) {
      setSuccUpdateError(errorMessage(err, 'Failed to update estate succession records.'));
    } finally {
      setSuccSubmitting(false);
    }
  }

  const handleLodgeWill = async () => {
    if (!dealRoomId || updatingWill) return;
    setUpdatingWill(true);
    setSuccessionWillError(null);
    try {
      const updated = await api.updateSuccessionWillStatus(dealRoomId, {
        will_registration_number: 'DIFC-PROBATE-2026-9901',
        executor_name: 'Baker McKenzie Senior Partner',
        status: 'registered',
        notarized: true,
        notes: 'Will formally lodged and registered with DIFC Wills & Probate Registry.',
      });
      setSuccessionWill(updated);
    } catch (err) {
      setSuccessionWillError(errorMessage(err, 'Failed to lodge will record.'));
    } finally {
      setUpdatingWill(false);
    }
  };

  const handleFundBuyoutSettlement = async () => {
    if (!dealRoomId || updatingOwnershipPartition) return;
    setUpdatingOwnershipPartition(true);
    setOwnershipPartitionError(null);
    try {
      const updated = await api.updateOwnershipPartitionStatus(dealRoomId, {
        partition_type: 'partner_buyout',
        agreed_buyout_valuation_usd: 500000.0,
        buyout_escrow_deposit_usd: 50000.0,
        exit_party_name: 'Sanjay Verma',
        settlement_agreement_ref: 'SETTLE-DXB-2026-9901',
        status: 'partition_registered',
        notes: 'Partner buyout settlement executed and registered at Dubai Land Department.',
      });
      setOwnershipPartition(updated);
    } catch (err) {
      setOwnershipPartitionError(errorMessage(err, 'Failed to register partition settlement.'));
    } finally {
      setUpdatingOwnershipPartition(false);
    }
  };

  const handleIssueLettersOfAdministration = async () => {
    if (!dealRoomId || updatingDualCitizenProbate) return;
    setUpdatingDualCitizenProbate(true);
    setDualCitizenProbateError(null);
    try {
      const updated = await api.updateDualCitizenProbateStatus(dealRoomId, {
        probate_grant_reference: 'DIFC-PROB-2026-904',
        letters_of_administration_issued: true,
        statutory_stamp_duty_cleared: true,
        status: 'probate_granted',
        notes: 'Letters of administration stamped by DIFC Registrar and verified with High Court of Delhi.',
      });
      setDualCitizenProbate(updated);
    } catch (err) {
      setDualCitizenProbateError(errorMessage(err, 'Failed to update dual-citizen probate grant.'));
    } finally {
      setUpdatingDualCitizenProbate(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
        <div>
          <h3 className="font-bold text-sm text-[#1D1F1E]">Cross-Border Estate Succession &amp; Will Desk</h3>
          <p className="text-xs text-[#5C615D]">
            Statutory will registration (DIFC / Sub-Registrar), legal beneficiary allocations, and custody vault.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span
            className={`text-xs px-2.5 py-1 rounded-lg font-semibold ${
              successionRecord?.status === 'registered_with_authority' || successionRecord?.status === 'probate_ready'
                ? 'bg-[#E5F3EC] text-[#0A6346]'
                : 'bg-[#F7F6F3] text-[#5C615D]'
            }`}
          >
            {successionRecord?.status ? humanize(successionRecord.status) : 'Draft'}
          </span>
          <button
            type="button"
            onClick={() => dealRoomId && void loadSuccessionDesk(dealRoomId)}
            aria-label="Refresh succession desk"
            className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${successionLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {successionError && (
        <div className="p-3 bg-[#FBE9E6] border border-[#F3C5BE] rounded-xl text-xs text-[#C03A2B] flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{successionError}</span>
        </div>
      )}

      {/* Statutory Honesty Notice */}
      <div className="p-3.5 bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl text-xs text-[#5C615D] flex items-start space-x-2.5">
        <ShieldCheck className="w-4 h-4 text-[#0E7A55] flex-shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {successionRecord?.statutory_disclaimer ||
            'Teyrano provides technology recordkeeping and document templates, not legal representation, formal probate administration, or statutory will execution. Cross-border estate succession plans must be executed before accredited legal authorities in the governing jurisdiction.'}
        </p>
      </div>

      {successionLoading && !successionRecord ? (
        <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
          <RefreshCw className="w-5 h-5 text-[#0E7A55] animate-spin mx-auto mb-2" />
          <p className="text-xs text-[#5C615D]">Loading estate succession desk...</p>
        </div>
      ) : successionRecord && typeof successionRecord.registry_authority === 'string' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Will Registration & Legal Registry */}
          <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-[#E8E6E1]">
                <div className="flex items-center space-x-2">
                  <Scale className="w-4 h-4 text-[#0E7A55]" />
                  <h4 className="font-bold text-xs text-[#1D1F1E]">Will Registration &amp; Registry</h4>
                </div>
                {successionRecord.is_notarized ? (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#E5F3EC] text-[#0A6346]">
                    Notarized
                  </span>
                ) : (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D]">
                    Unnotarized
                  </span>
                )}
              </div>

              <div className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#5C615D]">Governing Jurisdiction:</span>
                  <span className="font-bold text-[#1D1F1E]">
                    {successionRecord.jurisdiction}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C615D]">Registry Authority:</span>
                  <span className="font-medium text-[#1D1F1E]">
                    {successionRecord.registry_authority}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C615D]">Will Registration Ref:</span>
                  <span className="font-mono font-bold text-[#0E7A55]">
                    {successionRecord.will_registration_ref || 'Draft / Unregistered'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C615D]">Registration Date:</span>
                  <span className="font-medium text-[#4A4F4C]">
                    {successionRecord.registration_date ? formatDate(successionRecord.registration_date) : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C615D]">Witness Count:</span>
                  <span className="font-medium text-[#1D1F1E]">
                    {successionRecord.witness_count} Attesting Witnesses
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowSuccessionModal(true)}
              aria-label="Update Will & Beneficiaries"
              className="w-full mt-3 py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-semibold text-xs shadow-sm transition-all flex items-center justify-center space-x-1.5"
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>Update Will &amp; Beneficiaries</span>
            </button>
          </div>

          {/* Card 2: Beneficiary Allocation & Nominees */}
          <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center space-x-2 pb-2 border-b border-[#E8E6E1]">
                <UserCheck className="w-4 h-4 text-[#0E7A55]" />
                <h4 className="font-bold text-xs text-[#1D1F1E]">Beneficiaries &amp; Allocations</h4>
              </div>

              <div className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#5C615D]">Primary Beneficiary:</span>
                  <span className="font-bold text-[#1D1F1E]">
                    {successionRecord.primary_beneficiary_name || 'Not Nominated'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C615D]">Relationship:</span>
                  <span className="font-medium text-[#1D1F1E]">
                    {successionRecord.primary_beneficiary_relationship || '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C615D]">Primary Allocation:</span>
                  <span className="font-bold text-[#0E7A55]">
                    {successionRecord.primary_beneficiary_allocation_pct}%
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-[#F7F6F3]">
                  <span className="text-[#5C615D]">Contingent Nominee:</span>
                  <span className="font-medium text-[#1D1F1E]">
                    {successionRecord.contingent_beneficiary_name || 'None'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C615D]">Contingent Allocation:</span>
                  <span className="font-medium text-[#5C615D]">
                    {successionRecord.contingent_beneficiary_allocation_pct}%
                  </span>
                </div>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[11px] text-[#5C615D]">
              Succession allocations reflect registered testamentary intentions under non-Muslim wills jurisdiction or testamentary law.
            </div>
          </div>

          {/* Card 3: Executor & Will Custody Vault */}
          <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center space-x-2 pb-2 border-b border-[#E8E6E1]">
                <ShieldCheck className="w-4 h-4 text-[#0E7A55]" />
                <h4 className="font-bold text-xs text-[#1D1F1E]">Executor &amp; Custody Vault</h4>
              </div>

              <div className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#5C615D]">Appointed Executor:</span>
                  <span className="font-bold text-[#1D1F1E]">
                    {successionRecord.executor_name || 'Designate Executor'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C615D]">Executor Contact:</span>
                  <span className="font-medium text-[#4A4F4C]">
                    {successionRecord.executor_contact || '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C615D]">Custody Vault Location:</span>
                  <span className="font-medium text-[#1D1F1E] truncate max-w-[160px]" title={successionRecord.custody_location || '—'}>
                    {successionRecord.custody_location || 'Safe Custody Not Specified'}
                  </span>
                </div>
              </div>

              <div className="mt-3 p-3 rounded-xl bg-[#E5F3EC] border border-[#AFD5C6] text-center">
                <span className="text-[11px] text-[#0A6346] block font-medium">Testamentary Status</span>
                <span className="text-base font-bold text-[#0A6346]">
                  {successionRecord.status === 'registered_with_authority'
                    ? 'Registered & In Effect'
                    : successionRecord.status === 'probate_ready'
                    ? 'Probate Dossier Ready'
                    : 'Drafting / Pre-Registration'}
                </span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[11px] text-[#5C615D]">
              Physical and digital copies must be lodged in accredited custody vaults for cross-border probate validity.
            </div>
          </div>
        </div>
      ) : (
        <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
          <p className="text-xs text-[#5C615D]">No estate succession record initialized for this deal room.</p>
        </div>
      )}

      {/* ----------------- S72: Cross-Border Inheritance & Succession Will Desk ----------------- */}
      <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
          <div>
            <div className="flex items-center space-x-2">
              <Scale className="w-4 h-4 text-[#0E7A55]" />
              <h4 className="font-bold text-sm text-[#1D1F1E]">Cross-Border Succession &amp; Mirror Will Desk</h4>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                Slice S72
              </span>
            </div>
            <p className="text-xs text-[#5C615D] mt-0.5">
              DIFC Wills &amp; Probate Registry, cross-border multi-heir distribution matrix, and registered mirror wills.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-xs px-2.5 py-1 rounded-lg font-bold bg-[#E5F3EC] text-[#0A6346]">
              Status: {successionWill?.status ? humanize(successionWill.status) : 'Registered'}
            </span>
            <button
              type="button"
              data-testid="lodge-will-btn"
              disabled={updatingWill || successionWillLoading}
              onClick={handleLodgeWill}
              className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
            >
              <FileCheck2 className={`w-3.5 h-3.5 ${updatingWill ? 'animate-spin' : ''}`} />
              <span>{updatingWill ? 'Lodging…' : 'Lodge with DIFC Probate Registry'}</span>
            </button>
          </div>
        </div>

        {successionWillLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading succession will desk…</div>}
        {successionWillError && (
          <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            {successionWillError}
          </div>
        )}

        {successionWill && typeof successionWill.will_type === 'string' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Will Registration No</span>
                <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{successionWill.will_registration_number || 'DIFC-WILL-PENDING'}</span>
                <span className="text-[10px] text-[#0A6346] font-semibold">{successionWill.notarized ? 'Notarized & Sealed' : 'Draft'}</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Nominated Executor</span>
                <span className="font-bold text-[#1D1F1E] text-xs truncate block">{successionWill.executor_name}</span>
                <span className="text-[10px] text-[#5C615D]">{successionWill.probate_registry}</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Beneficiary Shares</span>
                <span className="font-bold text-[#0A6346] text-xs truncate block">{successionWill.beneficiaries_summary || '100% Equal Allocation'}</span>
                <span className="text-[10px] text-[#5C615D]">{successionWill.witness_count} Statutory Witnesses</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Jurisdiction</span>
                <span className="font-bold text-[#1D1F1E] text-xs uppercase block">{successionWill.jurisdiction}</span>
                <span className="text-[10px] text-[#0A6346] font-semibold">{successionWill.will_type.replace(/_/g, ' ')}</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
              <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
              <p className="leading-relaxed">{successionWill.statutory_disclaimer}</p>
            </div>
          </div>
        )}
      </div>

      {/* S76: Cross-Border Joint Ownership Partition & Tenancy-in-Common Separation Desk */}
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                Slice S76
              </span>
              <h3 className="font-bold text-sm text-[#1D1F1E]">Cross-Border Joint Ownership Partition &amp; Separation Desk</h3>
            </div>
            <p className="text-xs text-[#5C615D] mt-0.5">
              Tenancy-in-common fractional exit settlement, partner buyout escrow, and Land Registry title re-issuance.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
              Status: {ownershipPartition?.status ? humanize(ownershipPartition.status) : 'Draft / Under Review'}
            </span>
            <button
              type="button"
              data-testid="fund-buyout-btn"
              disabled={updatingOwnershipPartition || ownershipPartitionLoading}
              onClick={handleFundBuyoutSettlement}
              className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
            >
              <Handshake className={`w-3.5 h-3.5 ${updatingOwnershipPartition ? 'animate-spin' : ''}`} />
              <span>{updatingOwnershipPartition ? 'Executing Settlement…' : 'Execute Partner Buyout'}</span>
            </button>
          </div>
        </div>

        {ownershipPartitionLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading ownership partition desk…</div>}
        {ownershipPartitionError && (
          <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            {ownershipPartitionError}
          </div>
        )}

        {ownershipPartition && typeof ownershipPartition.agreed_buyout_valuation_usd === 'number' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Property Title Ref</span>
                <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{ownershipPartition.property_title_ref}</span>
                <span className="text-[10px] text-[#5C615D] capitalize">{ownershipPartition.ownership_structure.replace(/_/g, ' ')}</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Exit Party</span>
                <span className="font-bold text-[#1D1F1E] text-xs truncate block">{ownershipPartition.exit_party_name || 'Exiting Co-Owner'}</span>
                <span className="text-[10px] text-[#0A6346] font-semibold">{ownershipPartition.partition_type.replace(/_/g, ' ')}</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Agreed Valuation</span>
                <span className="font-bold text-[#0A6346] text-xs truncate block">${ownershipPartition.agreed_buyout_valuation_usd.toLocaleString()}</span>
                <span className="text-[10px] text-[#5C615D]">Deposit: ${ownershipPartition.buyout_escrow_deposit_usd.toLocaleString()}</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Settlement Agreement</span>
                <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{ownershipPartition.settlement_agreement_ref || 'SETTLE-DXB-2026-9901'}</span>
                <span className="text-[10px] text-[#0A6346] font-semibold">DLD Partition Recorded</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
              <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
              <p className="leading-relaxed">{ownershipPartition.statutory_disclaimer}</p>
            </div>
          </div>
        )}
      </div>

      {/* ----------------- S86: Dual-Citizen Estate Stamp Duty & Cross-Border Succession Probate Desk ----------------- */}
      <div data-testid="dual-citizen-probate-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <h4 className="font-bold text-xs text-[#1D1F1E]">Dual-Citizen Estate Stamp Duty &amp; Cross-Border Succession Probate Fast-Track Desk</h4>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5F3EC] text-[#0A6346]">S86</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D]">
                {dualCitizenProbate?.status ? humanize(dualCitizenProbate.status) : 'Dossier Compilation'}
              </span>
            </div>
            <p className="text-[11px] text-[#5C615D] mt-0.5">
              DIFC Wills Court, High Court of India enforcement, treaty protocol, and probate grant.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => dealRoomId && void loadDualCitizenProbate(dealRoomId)}
              className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
              aria-label="Refresh dual citizen probate desk"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${dualCitizenProbateLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              data-testid="issue-probate-grant-btn"
              disabled={updatingDualCitizenProbate || dualCitizenProbateLoading}
              onClick={handleIssueLettersOfAdministration}
              className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
            >
              <Handshake className={`w-3.5 h-3.5 ${updatingDualCitizenProbate ? 'animate-spin' : ''}`} />
              <span>{updatingDualCitizenProbate ? 'Granting…' : 'Grant Probate & Issue Letters of Admin'}</span>
            </button>
          </div>
        </div>

        {dualCitizenProbateLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading dual-citizen probate desk…</div>}
        {dualCitizenProbateError && (
          <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            {dualCitizenProbateError}
          </div>
        )}

        {dualCitizenProbate && typeof dualCitizenProbate.estate_gross_value_usd === 'number' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Citizenship &amp; Jurisdiction</span>
                <span className="font-bold text-[#1D1F1E] text-xs truncate block">{dualCitizenProbate.primary_citizenship.replace(/_/g, ' ')} / {dualCitizenProbate.secondary_citizenship.replace(/_/g, ' ')}</span>
                <span className="text-[10px] text-[#0A6346] font-semibold uppercase">{dualCitizenProbate.probate_jurisdiction.replace(/_/g, ' ')}</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Gross Estate &amp; Stamp Duty</span>
                <span className="font-bold text-[#0A6346] text-xs truncate block">${dualCitizenProbate.estate_gross_value_usd.toLocaleString()}</span>
                <span className="text-[10px] text-[#5C615D]">Duty: ${dualCitizenProbate.estimated_stamp_duty_usd.toLocaleString()}</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Statutory Executor</span>
                <span className="font-bold text-[#1D1F1E] text-xs truncate block">{dualCitizenProbate.testamentary_executor_name}</span>
                <span className="text-[10px] text-[#5C615D] truncate block">{dualCitizenProbate.applicable_treaty}</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Probate Grant &amp; Letters</span>
                <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{dualCitizenProbate.probate_grant_reference || 'DIFC-PROB-PENDING'}</span>
                <span className="text-[10px] text-[#0A6346] font-semibold">{dualCitizenProbate.letters_of_administration_issued ? 'Letters Issued' : 'Dossier Filed'}</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
              <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
              <p className="leading-relaxed">{dualCitizenProbate.statutory_disclaimer}</p>
            </div>
          </div>
        )}
      </div>

      {/* Update Estate Succession & Will Registration Modal (S49) */}
      {showSuccessionModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Scale className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Update Cross-Border Will &amp; Succession</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSuccessionModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[#E5F3EC]/40 border border-[#AFD5C6] rounded-xl text-xs text-[#0A6346] leading-relaxed">
              <strong>Statutory Recordkeeping:</strong> Record registered testamentary instruments, beneficiary quotas, and accredited custody vaults across cross-border jurisdictions.
            </div>

            {succUpdateError && (
              <div className="p-3 bg-[#FBE9E6] border border-[#F3C5BE] rounded-xl text-xs text-[#C03A2B] flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{succUpdateError}</span>
              </div>
            )}

            <form onSubmit={handleUpdateSuccession} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Will Registration Status
                  </label>
                  <select
                    value={succStatusInput}
                    onChange={(e) => setSuccStatusInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  >
                    <option value="draft">Drafting / Pre-Registration</option>
                    <option value="will_drafted">Will Executed &amp; Witnessed</option>
                    <option value="registered_with_authority">Registered with Authority</option>
                    <option value="probate_ready">Probate Dossier Ready</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Governing Jurisdiction
                  </label>
                  <select
                    value={succJurisdictionInput}
                    onChange={(e) => setSuccJurisdictionInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  >
                    <option value="AE_DIFC">AE — DIFC Non-Muslim Wills</option>
                    <option value="IN_SUB_REGISTRAR">IN — Sub-Registrar Registered Will</option>
                    <option value="GB_PROBATE">GB — UK Common Law Testamentary</option>
                    <option value="US_ESTATE">US — Common Law Estate Trust</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Registry Authority / Court
                </label>
                <input
                  type="text"
                  placeholder="e.g. DIFC Wills Service Centre, Dubai"
                  value={succAuthorityInput}
                  onChange={(e) => setSuccAuthorityInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Will Registration Reference
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. DIFC-WSC-2026-9812"
                    value={succWillRefInput}
                    onChange={(e) => setSuccWillRefInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Registration Date
                  </label>
                  <input
                    type="date"
                    value={succRegDateInput}
                    onChange={(e) => setSuccRegDateInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="border-t border-[#E8E6E1] pt-3">
                <span className="text-[11px] font-bold text-[#0E7A55] uppercase block mb-2">
                  Beneficiaries &amp; Asset Allocation
                </span>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="col-span-2">
                    <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                      Primary Beneficiary Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Priya Sharma"
                      value={succPrimaryNameInput}
                      onChange={(e) => setSuccPrimaryNameInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                      Allocation (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={succPrimaryAllocInput}
                      onChange={(e) => setSuccPrimaryAllocInput(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                      Relationship
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Spouse / Child / Sibling"
                      value={succPrimaryRelInput}
                      onChange={(e) => setSuccPrimaryRelInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                      Contingent (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={succContingentAllocInput}
                      onChange={(e) => setSuccContingentAllocInput(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                    />
                  </div>
                </div>

                <div className="mt-2">
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Contingent Beneficiary Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Aarav Sharma"
                    value={succContingentNameInput}
                    onChange={(e) => setSuccContingentNameInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="border-t border-[#E8E6E1] pt-3">
                <span className="text-[11px] font-bold text-[#0E7A55] uppercase block mb-2">
                  Legal Executor &amp; Custody Vault
                </span>
                <div className="grid grid-cols-2 gap-3 mb-2">
                  <div>
                    <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                      Appointed Executor Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Emirates Legal Custody Partners LLP"
                      value={succExecutorNameInput}
                      onChange={(e) => setSuccExecutorNameInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                      Executor Contact Email / Phone
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. probate@emirateslegal.ae"
                      value={succExecutorContactInput}
                      onChange={(e) => setSuccExecutorContactInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Custody Vault Location
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. DIFC Registered Digital Vault & Physical Registry Box 44"
                    value={succCustodyLocationInput}
                    onChange={(e) => setSuccCustodyLocationInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="border-t border-[#E8E6E1] pt-3 grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Witness Count
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={succWitnessCountInput}
                    onChange={(e) => setSuccWitnessCountInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div className="pt-4">
                  <label className="flex items-center space-x-2 text-xs font-semibold text-[#1D1F1E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={succIsNotarizedInput}
                      onChange={(e) => setSuccIsNotarizedInput(e.target.checked)}
                      className="rounded border-[#D4D0C7] text-[#0E7A55] focus:ring-[#0E7A55]/20"
                    />
                    <span>Statutorily Notarized Instrument</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-[#E8E6E1]">
                <button
                  type="button"
                  onClick={() => setShowSuccessionModal(false)}
                  className="py-2 px-4 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#5C615D] hover:bg-[#F7F6F3]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={succSubmitting}
                  className="py-2 px-4 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all"
                >
                  {succSubmitting ? 'Saving...' : 'Save Will & Beneficiaries'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
