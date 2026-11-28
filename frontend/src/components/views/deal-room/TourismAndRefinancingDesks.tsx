import React, { useCallback, useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { api } from '../../../services/apiClient';
import { errorMessage } from '../../../lib/errors';
import type {
  MortgageRefinancingResponse,
  TourismPermitResponse,
  UpdateMortgageRefinancingRequest,
  UpdateTourismPermitRequest,
} from '../../../types/api';

interface DeskProps {
  dealRoomId: string | null;
}

/** S69 Holiday Home & Tourism Permit compliance desk scoped to one deal room. */
export const TourismPermitDesk: React.FC<DeskProps> = ({ dealRoomId }) => {
  const [tourismPermit, setTourismPermit] = useState<TourismPermitResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<UpdateTourismPermitRequest>({});

  const load = useCallback(async (roomId: string) => {
    setLoading(true);
    setError(null);
    try {
      setTourismPermit(await api.getTourismPermit(roomId));
    } catch (err) {
      setError(errorMessage(err, 'Could not load tourism permit desk.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (dealRoomId) void load(dealRoomId);
  }, [dealRoomId, load]);

  return (
    <div className="space-y-4">
      <div className="bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl p-4 flex items-start space-x-2">
        <Info className="w-4 h-4 text-[#5C615D] shrink-0 mt-0.5" />
        <p className="text-xs text-[#5C615D]">
          {tourismPermit?.disclaimer ||
            'Checklist only — Teyrano is not a permit issuer. Confirm holiday-home and tourism-permit requirements, fees and tax with the market\u2019s tourism authority.'}
        </p>
      </div>

      {loading && (
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-6 text-sm text-[#5C615D]" role="status">
          Loading tourism permit desk…
        </div>
      )}
      {error && (
        <div className="bg-[#FDF2F2] border border-[#E7BDBD] rounded-2xl p-4 text-sm text-[#8C3B3B]" role="alert">
          {error}
        </div>
      )}

      {!loading && tourismPermit && (
        <form
          className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-5 space-y-4 shadow-sm"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!dealRoomId || saving) return;
            setSaving(true);
            setError(null);
            try {
              setTourismPermit(await api.updateTourismPermit(dealRoomId, form));
              setForm({});
            } catch (err) {
              setError(errorMessage(err, 'Could not save tourism permit details.'));
            } finally {
              setSaving(false);
            }
          }}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1D1F1E]">Tourism Permit Record</h3>
            <span className="text-xs px-2.5 py-1 rounded-full bg-[#F7F6F3] border border-[#E8E6E1] text-[#5C615D] capitalize">
              {tourismPermit.compliance_status.replace('_', ' ')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-[#5C615D] space-y-1">
              <span>Compliance status</span>
              <select
                value={form.compliance_status ?? tourismPermit.compliance_status}
                onChange={(e) => setForm({ ...form, compliance_status: e.target.value })}
                className="w-full py-2 px-3 rounded-xl border border-[#D4D0C7] text-sm text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              >
                {['not_started', 'applied', 'active', 'expired', 'revoked'].map((s) => (
                  <option key={s} value={s}>
                    {s.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#5C615D] space-y-1">
              <span>Permit number</span>
              <input
                type="text"
                value={form.permit_number ?? tourismPermit.permit_number ?? ''}
                onChange={(e) => setForm({ ...form, permit_number: e.target.value })}
                className="w-full py-2 px-3 rounded-xl border border-[#D4D0C7] text-sm text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              />
            </label>
            <label className="block text-xs font-semibold text-[#5C615D] space-y-1">
              <span>Operator name</span>
              <input
                type="text"
                value={form.operator_name ?? tourismPermit.operator_name ?? ''}
                onChange={(e) => setForm({ ...form, operator_name: e.target.value })}
                className="w-full py-2 px-3 rounded-xl border border-[#D4D0C7] text-sm text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              />
            </label>
            <label className="block text-xs font-semibold text-[#5C615D] space-y-1">
              <span>Expiry date</span>
              <input
                type="date"
                value={form.expiry_date ?? tourismPermit.expiry_date ?? ''}
                onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                className="w-full py-2 px-3 rounded-xl border border-[#D4D0C7] text-sm text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              />
            </label>
          </div>

          <div className="border-t border-[#E8E6E1] pt-3 space-y-1">
            <label className="block text-xs font-semibold text-[#5C615D] space-y-1">
              <span>Recorded permit fee (from your source — we do not supply rates)</span>
              <input
                type="text"
                inputMode="decimal"
                value={form.tourism_fee_amount ?? String(tourismPermit.tourism_fee_amount ?? '')}
                onChange={(e) => setForm({ ...form, tourism_fee_amount: e.target.value })}
                className="w-full py-2 px-3 rounded-xl border border-[#D4D0C7] text-sm text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              />
            </label>
            <label className="block text-xs font-semibold text-[#5C615D] space-y-1">
              <span>Fee source citation (required with a fee)</span>
              <input
                type="text"
                placeholder="e.g. Goa DTW fee schedule, retrieved 2026-11-23"
                value={form.fee_source_citation ?? tourismPermit.fee_source_citation ?? ''}
                onChange={(e) => setForm({ ...form, fee_source_citation: e.target.value })}
                className="w-full py-2 px-3 rounded-xl border border-[#D4D0C7] text-sm text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="py-2 px-4 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save Tourism Permit Details'}
            </button>
          </div>
        </form>
      )}

      {!loading && !tourismPermit && !error && (
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-6 text-sm text-[#5C615D]">
          No tourism permit record yet for this deal room.
        </div>
      )}
    </div>
  );
};

/** S70 Mortgage Refinancing & Equity Release desk scoped to one deal room. */
export const MortgageRefinancingDesk: React.FC<DeskProps> = ({ dealRoomId }) => {
  const [record, setRecord] = useState<MortgageRefinancingResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<UpdateMortgageRefinancingRequest>({});
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async (roomId: string) => {
    setLoading(true);
    setError(null);
    try {
      setRecord(await api.getMortgageRefinancing(roomId));
    } catch (err) {
      setError(errorMessage(err, 'Could not load mortgage refinancing desk.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (dealRoomId) void load(dealRoomId);
  }, [dealRoomId, load]);

  return (
    <div className="space-y-4">
      <div className="bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl p-4 flex items-start space-x-2">
        <Info className="w-4 h-4 text-[#5C615D] shrink-0 mt-0.5" />
        <p className="text-xs text-[#5C615D]">
          {record?.disclaimer ||
            'Estimate — verify before paying. Equity-release figures are arithmetic from the amounts you enter, not a lender offer.'}
        </p>
      </div>

      {loading && (
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-6 text-sm text-[#5C615D]" role="status">
          Loading refinancing desk…
        </div>
      )}
      {error && (
        <div className="bg-[#FDF2F2] border border-[#E7BDBD] rounded-2xl p-4 text-sm text-[#8C3B3B]" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="bg-[#F0F7F4] border border-[#CBE3D8] rounded-2xl p-4 text-sm text-[#0A5237]" role="status">
          {message}
        </div>
      )}

      {!loading && record && (
        <form
          className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-5 space-y-4 shadow-sm"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!dealRoomId || saving) return;
            setSaving(true);
            setError(null);
            setMessage(null);
            try {
              setRecord(await api.updateMortgageRefinancing(dealRoomId, form));
              setForm({});
              setMessage('Refinancing details saved. Figures shown are estimates only.');
            } catch (err) {
              setError(errorMessage(err, 'Could not save refinancing details.'));
            } finally {
              setSaving(false);
            }
          }}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1D1F1E]">Refinancing &amp; Equity Release</h3>
            <span className="text-xs px-2.5 py-1 rounded-full bg-[#F7F6F3] border border-[#E8E6E1] text-[#5C615D] capitalize">
              {record.refinance_status.replace('_', ' ')}
            </span>
          </div>

          {record.eligible_equity_release != null && (
            <div className="bg-[#F0F7F4] border border-[#CBE3D8] rounded-xl p-3 text-sm text-[#14201B]">
              <span className="font-semibold">Estimated eligible equity release: </span>
              {record.currency} {record.eligible_equity_release}{' '}
              <span className="text-xs text-[#5C615D]">(Estimate — verify before paying)</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-[#5C615D] space-y-1">
              <span>Existing loan balance</span>
              <input
                type="text"
                inputMode="decimal"
                value={form.existing_loan_balance ?? String(record.existing_loan_balance ?? '')}
                onChange={(e) => setForm({ ...form, existing_loan_balance: e.target.value })}
                className="w-full py-2 px-3 rounded-xl border border-[#D4D0C7] text-sm text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              />
            </label>
            <label className="block text-xs font-semibold text-[#5C615D] space-y-1">
              <span>Current property valuation</span>
              <input
                type="text"
                inputMode="decimal"
                value={form.current_property_valuation ?? String(record.current_property_valuation ?? '')}
                onChange={(e) => setForm({ ...form, current_property_valuation: e.target.value })}
                className="w-full py-2 px-3 rounded-xl border border-[#D4D0C7] text-sm text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              />
            </label>
            <label className="block text-xs font-semibold text-[#5C615D] space-y-1">
              <span>Max LTV % (from your lender — cited)</span>
              <input
                type="text"
                inputMode="decimal"
                value={form.maximum_ltv_pct ?? String(record.maximum_ltv_pct ?? '')}
                onChange={(e) => setForm({ ...form, maximum_ltv_pct: e.target.value })}
                className="w-full py-2 px-3 rounded-xl border border-[#D4D0C7] text-sm text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              />
            </label>
            <label className="block text-xs font-semibold text-[#5C615D] space-y-1">
              <span>LTV source citation (required with LTV)</span>
              <input
                type="text"
                placeholder="e.g. Lender product sheet, retrieved 2026-11-23"
                value={form.ltv_source_citation ?? record.ltv_source_citation ?? ''}
                onChange={(e) => setForm({ ...form, ltv_source_citation: e.target.value })}
                className="w-full py-2 px-3 rounded-xl border border-[#D4D0C7] text-sm text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              />
            </label>
            <label className="block text-xs font-semibold text-[#5C615D] space-y-1">
              <span>Status</span>
              <select
                value={form.refinance_status ?? record.refinance_status}
                onChange={(e) => setForm({ ...form, refinance_status: e.target.value })}
                className="w-full py-2 px-3 rounded-xl border border-[#D4D0C7] text-sm text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              >
                {['not_started', 'exploring', 'offer_received', 'in_progress', 'completed', 'abandoned'].map((s) => (
                  <option key={s} value={s}>
                    {s.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#5C615D] space-y-1">
              <span>Offer bank (if any)</span>
              <input
                type="text"
                value={form.refinance_offer_bank ?? record.refinance_offer_bank ?? ''}
                onChange={(e) => setForm({ ...form, refinance_offer_bank: e.target.value })}
                className="w-full py-2 px-3 rounded-xl border border-[#D4D0C7] text-sm text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="py-2 px-4 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save Refinancing Details'}
            </button>
          </div>
        </form>
      )}

      {!loading && !record && !error && (
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-6 text-sm text-[#5C615D]">
          No refinancing record yet for this deal room.
        </div>
      )}
    </div>
  );
};
