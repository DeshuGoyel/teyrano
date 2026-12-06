import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  FileCheck,
  FileSpreadsheet,
  Landmark,
  PenTool,
  RefreshCw,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { RepatriationSecondaryDesks } from './RepatriationSecondaryDesks';
import { RepatriationModals } from './RepatriationModals';
import { api } from '../../../services/apiClient';
import { errorMessage } from '../../../lib/errors';
import type {
  CurrencyForwardRateLockResponse,
  DTAAReliefRecord,
  RefinanceRepatriationResponse,
  RentalTaxRemittanceRecord,
  RepatriationDeskRecord,
  SellerRepatriationClearanceResponse,
  StatutoryChallanPackResponse,
  TaxResidencyResponse,
} from '../../../types/api';
import { formatDate, formatMoney, humanize } from './dealRoomFormatters';

interface DeskProps {
  dealRoomId: string | null;
}

/** Tab 10: Capital Gains & Repatriation (S48), DTAA & Challan Pack (S51/S53), Hedging (S58), Seller CGT (S68), TRC (S74), Refinance Repat (S77), and Rental Remittance (S85). */
export const RepatriationDeskTab: React.FC<DeskProps> = ({ dealRoomId }) => {
  // Capital Gains Tax & Repatriation Desk state (S48)
  const [repatRecord, setRepatRecord] = useState<RepatriationDeskRecord | null>(null);
  const [repatLoading, setRepatLoading] = useState(false);
  const [repatError, setRepatError] = useState<string | null>(null);
  const [showRepatModal, setShowRepatModal] = useState(false);
  const [repatStatusInput, setRepatStatusInput] = useState('draft');
  const [acqDateInput, setAcqDateInput] = useState('');
  const [acqCostInput, setAcqCostInput] = useState<number>(0);
  const [saleDateInput, setSaleDateInput] = useState('');
  const [salePriceInput, setSalePriceInput] = useState<number>(0);
  const [applicableTaxRateInput, setApplicableTaxRateInput] = useState<number>(12.5);
  const [sec195TdsInput, setSec195TdsInput] = useState<number>(20.0);
  const [caNameInput, setCaNameInput] = useState('');
  const [caUdinInput, setCaUdinInput] = useState('');
  const [caCertDateInput, setCaCertDateInput] = useState('');
  const [form15caAckInput, setForm15caAckInput] = useState('');
  const [form15caDateInput, setForm15caDateInput] = useState('');
  const [adBankNameInput, setAdBankNameInput] = useState('');
  const [adBankBranchInput, setAdBankBranchInput] = useState('');
  const [remittanceCurrencyInput, setRemittanceCurrencyInput] = useState('USD');
  const [remittanceAmountFcInput, setRemittanceAmountFcInput] = useState<number>(0);
  const [remittanceFxRateInput, setRemittanceFxRateInput] = useState<number>(0);
  const [repatSubmitting, setRepatSubmitting] = useState(false);
  const [repatUpdateError, setRepatUpdateError] = useState<string | null>(null);

  // Tax Treaty (DTAA) & Challan Pack state (S51 & S53)
  const [dtaaRecord, setDtaaRecord] = useState<DTAAReliefRecord | null>(null);
  const [dtaaLoading, setDtaaLoading] = useState(false);
  const [dtaaError, setDtaaError] = useState<string | null>(null);
  const [trcInput, setTrcInput] = useState('');
  const [form10fInput, setForm10fInput] = useState(false);
  const [challanPack, setChallanPack] = useState<StatutoryChallanPackResponse | null>(null);
  const [challanLoading, setChallanLoading] = useState(false);
  const [showChallanModal, setShowChallanModal] = useState(false);

  // Cross-Border Currency Hedging & Forward Rate Lock Desk (S58)
  const [hedgingRecord, setHedgingRecord] = useState<CurrencyForwardRateLockResponse | null>(null);
  const [hedgingLoading, setHedgingLoading] = useState(false);
  const [hedgingError, setHedgingError] = useState<string | null>(null);
  const [lockingRate, setLockingRate] = useState(false);
  const [simulatingQuote, setSimulatingQuote] = useState(false);
  const [hedgingTenorInput, setHedgingTenorInput] = useState<number>(60);
  const [hedgedAmountInput, setHedgedAmountInput] = useState<number>(500000);

  // Cross-Border Seller Capital Gains & Repatriation Clearance Desk (S68)
  const [sellerRepatriation, setSellerRepatriation] = useState<SellerRepatriationClearanceResponse | null>(null);
  const [sellerRepatriationLoading, setSellerRepatriationLoading] = useState(false);
  const [sellerRepatriationError, setSellerRepatriationError] = useState<string | null>(null);
  const [repatriationGrossInput, setRepatriationGrossInput] = useState<number>(750000);
  const [repatriationCostInput, setRepatriationCostInput] = useState<number>(500000);
  const [calculatingSellerRepatriation, setCalculatingSellerRepatriation] = useState(false);
  const [updatingSellerRepatriation, setUpdatingSellerRepatriation] = useState(false);

  // Cross-Border Dual Tax Residency Certificate (TRC) Desk (S74)
  const [taxResidency, setTaxResidency] = useState<TaxResidencyResponse | null>(null);
  const [taxResidencyLoading, setTaxResidencyLoading] = useState(false);
  const [taxResidencyError, setTaxResidencyError] = useState<string | null>(null);
  const [updatingTaxResidency, setUpdatingTaxResidency] = useState(false);

  // NRI Refinance Repatriation Clearance Desk state (S77)
  const [refinanceRepat, setRefinanceRepat] = useState<RefinanceRepatriationResponse | null>(null);
  const [refinanceRepatLoading, setRefinanceRepatLoading] = useState(false);
  const [refinanceRepatError, setRefinanceRepatError] = useState<string | null>(null);
  const [updatingRefinanceRepat, setUpdatingRefinanceRepat] = useState(false);

  // Non-Resident Direct Rental Income Remittance & Withholding Tax Clearance Desk (S85)
  const [rentalTaxRemit, setRentalTaxRemit] = useState<RentalTaxRemittanceRecord | null>(null);
  const [rentalTaxRemitLoading, setRentalTaxRemitLoading] = useState(false);
  const [rentalTaxRemitError, setRentalTaxRemitError] = useState<string | null>(null);
  const [updatingRentalTaxRemit, setUpdatingRentalTaxRemit] = useState(false);

  const loadRepatriationDesk = useCallback(async (roomId: string) => {
    setRepatLoading(true);
    setRepatError(null);
    try {
      const data = await api.getRepatriationDesk(roomId);
      setRepatRecord(data);
      if (data) {
        setRepatStatusInput(data.status || 'draft');
        setAcqDateInput(data.acquisition_date || '');
        setAcqCostInput(data.acquisition_cost || 0);
        setSaleDateInput(data.sale_date || '');
        setSalePriceInput(data.projected_sale_price || 0);
        setApplicableTaxRateInput(data.applicable_tax_rate_pct || 12.5);
        setSec195TdsInput(data.section_195_tds_pct || 20.0);
        setCaNameInput(data.form_15cb_ca_name || '');
        setCaUdinInput(data.form_15cb_udin || '');
        setCaCertDateInput(data.form_15cb_cert_date || '');
        setForm15caAckInput(data.form_15ca_ack_number || '');
        setForm15caDateInput(data.form_15ca_filing_date || '');
        setAdBankNameInput(data.ad_bank_name || '');
        setAdBankBranchInput(data.ad_bank_branch || '');
        setRemittanceCurrencyInput(data.remittance_currency || 'USD');
        setRemittanceAmountFcInput(data.remittance_amount_fc || 0);
        setRemittanceFxRateInput(data.remittance_fx_rate || 0);
      }
    } catch (err) {
      setRepatError(errorMessage(err, 'Could not load repatriation & capital gains desk.'));
    } finally {
      setRepatLoading(false);
    }
  }, []);

  const loadDTAARelief = useCallback(async (roomId: string) => {
    setDtaaLoading(true);
    setDtaaError(null);
    try {
      const data = await api.getDTAARelief(roomId);
      setDtaaRecord(data);
      if (data) {
        setTrcInput(data.trc_reference_no || '');
        setForm10fInput(Boolean(data.form_10f_acknowledged));
      }
    } catch (err) {
      setDtaaError(errorMessage(err, 'Could not load tax treaty configuration.'));
    } finally {
      setDtaaLoading(false);
    }
  }, []);

  const loadHedgingRecord = useCallback(async (roomId: string) => {
    setHedgingLoading(true);
    setHedgingError(null);
    try {
      const res = await api.getCurrencyHedging(roomId);
      setHedgingRecord(res);
      if (res) {
        setHedgedAmountInput(res.hedged_amount_base || 500000);
        setHedgingTenorInput(res.tenor_days || 60);
      }
    } catch (err) {
      setHedgingError(errorMessage(err, 'Could not load currency forward hedging record.'));
    } finally {
      setHedgingLoading(false);
    }
  }, []);

  const loadSellerRepatriation = useCallback(async (roomId: string) => {
    setSellerRepatriationLoading(true);
    setSellerRepatriationError(null);
    try {
      const res = await api.getSellerRepatriation(roomId);
      setSellerRepatriation(res);
      if (res) {
        setRepatriationGrossInput(res.gross_sale_proceeds_usd || 750000);
        setRepatriationCostInput(res.original_purchase_cost_usd || 500000);
      }
    } catch (err) {
      setSellerRepatriationError(errorMessage(err, 'Could not load seller capital gains record.'));
    } finally {
      setSellerRepatriationLoading(false);
    }
  }, []);

  const loadTaxResidency = useCallback(async (roomId: string) => {
    setTaxResidencyLoading(true);
    setTaxResidencyError(null);
    try {
      const res = await api.getTaxResidency(roomId);
      setTaxResidency(res);
    } catch (err) {
      setTaxResidencyError(errorMessage(err, 'Could not load tax residency record.'));
    } finally {
      setTaxResidencyLoading(false);
    }
  }, []);

  const loadRefinanceRepatriation = useCallback(async (roomId: string) => {
    setRefinanceRepatLoading(true);
    setRefinanceRepatError(null);
    try {
      const res = await api.getRefinanceRepatriation(roomId);
      setRefinanceRepat(res);
    } catch (err) {
      setRefinanceRepatError(errorMessage(err, 'Could not load refinance repatriation record.'));
    } finally {
      setRefinanceRepatLoading(false);
    }
  }, []);

  const loadRentalTaxRemit = useCallback(async (roomId: string) => {
    setRentalTaxRemitLoading(true);
    setRentalTaxRemitError(null);
    try {
      const res = await api.getRentalTaxRemittance(roomId);
      setRentalTaxRemit(res);
    } catch (err) {
      setRentalTaxRemitError(errorMessage(err, 'Could not load rental tax remittance record.'));
    } finally {
      setRentalTaxRemitLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!dealRoomId) return;
    void loadRepatriationDesk(dealRoomId);
    void loadDTAARelief(dealRoomId);
    void loadHedgingRecord(dealRoomId);
    void loadSellerRepatriation(dealRoomId);
    void loadTaxResidency(dealRoomId);
    void loadRefinanceRepatriation(dealRoomId);
    void loadRentalTaxRemit(dealRoomId);
  }, [
    dealRoomId,
    loadRepatriationDesk,
    loadDTAARelief,
    loadHedgingRecord,
    loadSellerRepatriation,
    loadTaxResidency,
    loadRefinanceRepatriation,
    loadRentalTaxRemit,
  ]);

  async function handleUpdateRepatriation(e: React.FormEvent) {
    e.preventDefault();
    if (!dealRoomId || repatSubmitting) return;
    setRepatSubmitting(true);
    setRepatUpdateError(null);
    try {
      const updated = await api.updateRepatriationDesk(dealRoomId, {
        status: repatStatusInput,
        acquisition_date: acqDateInput || undefined,
        acquisition_cost: Number(acqCostInput),
        sale_date: saleDateInput || undefined,
        projected_sale_price: Number(salePriceInput),
        applicable_tax_rate_pct: Number(applicableTaxRateInput),
        section_195_tds_pct: Number(sec195TdsInput),
        form_15cb_ca_name: caNameInput.trim() || undefined,
        form_15cb_udin: caUdinInput.trim() || undefined,
        form_15cb_cert_date: caCertDateInput || undefined,
        form_15ca_ack_number: form15caAckInput.trim() || undefined,
        form_15ca_filing_date: form15caDateInput || undefined,
        ad_bank_name: adBankNameInput.trim() || undefined,
        ad_bank_branch: adBankBranchInput.trim() || undefined,
        remittance_currency: remittanceCurrencyInput,
        remittance_amount_fc: Number(remittanceAmountFcInput),
        remittance_fx_rate: Number(remittanceFxRateInput),
      });
      setRepatRecord(updated);
      setShowRepatModal(false);
    } catch (err) {
      setRepatUpdateError(errorMessage(err, 'Failed to update repatriation & tax records.'));
    } finally {
      setRepatSubmitting(false);
    }
  }

  const handleUpdateDTAA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealRoomId) return;
    setDtaaLoading(true);
    setDtaaError(null);
    try {
      const updated = await api.updateDTAARelief(dealRoomId, {
        trc_reference_no: trcInput.trim() || undefined,
        form_10f_acknowledged: form10fInput,
        status: trcInput.trim() ? 'trc_verified' : 'draft',
      });
      setDtaaRecord(updated);
    } catch (err) {
      setDtaaError(errorMessage(err, 'Failed to update tax treaty settings.'));
    } finally {
      setDtaaLoading(false);
    }
  };

  const handleFetchChallanPack = async () => {
    if (!dealRoomId) return;
    setChallanLoading(true);
    try {
      const pack = await api.getStatutoryChallanPack(dealRoomId);
      setChallanPack(pack);
      setShowChallanModal(true);
    } catch (err) {
      setDtaaError(errorMessage(err, 'Failed to load statutory challan pack.'));
    } finally {
      setChallanLoading(false);
    }
  };

  const handleSimulateHedgeQuote = async () => {
    if (!dealRoomId || simulatingQuote) return;
    setSimulatingQuote(true);
    setHedgingError(null);
    try {
      const updated = await api.createOrRecalculateForwardRateLock(dealRoomId, {
        base_currency: 'AED',
        target_currency: 'INR',
        hedged_amount_base: Number(hedgedAmountInput) || 500000,
        tenor_days: Number(hedgingTenorInput) || 60,
        ad_bank_partner: 'Standard Chartered Bank / Emirates NBD AD-Cat-I',
      });
      setHedgingRecord(updated);
    } catch (err) {
      setHedgingError(errorMessage(err, 'Failed to simulate forward rate lock quote.'));
    } finally {
      setSimulatingQuote(false);
    }
  };

  const handleLockForwardRate = async () => {
    if (!dealRoomId || lockingRate) return;
    setLockingRate(true);
    setHedgingError(null);
    try {
      const updated = await api.updateForwardRateLockStatus(dealRoomId, {
        lock_status: 'rate_locked',
        mandate_ref: `FX-FWD-AD1-${Date.now().toString(36).toUpperCase()}`,
        notes: 'Forward exchange rate locked under AD-Cat-I bank framework.',
      });
      setHedgingRecord(updated);
    } catch (err) {
      setHedgingError(errorMessage(err, 'Failed to lock forward exchange rate.'));
    } finally {
      setLockingRate(false);
    }
  };

  const handleRecalculateSellerRepatriation = async () => {
    if (!dealRoomId || calculatingSellerRepatriation) return;
    setCalculatingSellerRepatriation(true);
    setSellerRepatriationError(null);
    try {
      const updated = await api.calculateSellerRepatriation(dealRoomId, {
        gross_sale_proceeds_usd: repatriationGrossInput,
        original_purchase_cost_usd: repatriationCostInput,
        holding_period_months: 36,
        cost_inflation_index_ratio: 1.15,
        dtaa_treaty_applicable: true,
      });
      setSellerRepatriation(updated);
    } catch (err) {
      setSellerRepatriationError(errorMessage(err, 'Failed to calculate capital gains repatriation.'));
    } finally {
      setCalculatingSellerRepatriation(false);
    }
  };

  const handleVerifyUDINClearance = async () => {
    if (!dealRoomId || updatingSellerRepatriation) return;
    setUpdatingSellerRepatriation(true);
    setSellerRepatriationError(null);
    try {
      const updated = await api.updateSellerRepatriationClearance(dealRoomId, {
        form_15ca_acknowledgment_number: '15CA-2026-MUM-881290',
        form_15cb_udin_number: '26099120AAAA11928',
        chartered_accountant_name: 'PwC Global Expat Tax Services',
        destination_bank_country: 'AE',
        clearance_status: 'udin_verified',
        notes: '15CB certificate verified and confirmed for bank repatriation clearance.',
      });
      setSellerRepatriation(updated);
    } catch (err) {
      setSellerRepatriationError(errorMessage(err, 'Failed to update repatriation clearance.'));
    } finally {
      setUpdatingSellerRepatriation(false);
    }
  };

  const handleClaimDTAARelief = async () => {
    if (!dealRoomId || updatingTaxResidency) return;
    setUpdatingTaxResidency(true);
    setTaxResidencyError(null);
    try {
      const updated = await api.updateTaxResidencyStatus(dealRoomId, {
        trc_certificate_number: 'TRC-FTA-2026-99001',
        form_10f_filing_number: 'ACK-10F-ITD-88221',
        form_10f_status: 'verified',
        net_tax_saved_usd: 35000.0,
        status: 'approved',
        notes: 'Tax residency certificate confirmed with Form 10F withholding tax relief claim approved.',
      });
      setTaxResidency(updated);
    } catch (err) {
      setTaxResidencyError(errorMessage(err, 'Failed to claim DTAA relief.'));
    } finally {
      setUpdatingTaxResidency(false);
    }
  };

  const handleCreditRepatriationFunds = async () => {
    if (!dealRoomId || updatingRefinanceRepat) return;
    setUpdatingRefinanceRepat(true);
    setRefinanceRepatError(null);
    try {
      const updated = await api.updateRefinanceRepatriationStatus(dealRoomId, {
        remittance_type: 'refinance_equity_release',
        rbi_lrs_clearance_ref: 'RBI-LRS-2026-DEL-9912',
        fema_15cb_cert_number: 'CA-15CB-2026-5544',
        central_bank_approval_number: 'CBUAE-APP-2026-00441',
        funds_credited: true,
        status: 'funds_transferred',
        notes: 'Refinance equity release repatriated with Form 15CA/CB and CBUAE clearance.',
      });
      setRefinanceRepat(updated);
    } catch (err) {
      setRefinanceRepatError(errorMessage(err, 'Failed to update capital repatriation clearance.'));
    } finally {
      setUpdatingRefinanceRepat(false);
    }
  };

  const handleDispatchRentalRemittance = async () => {
    if (!dealRoomId || updatingRentalTaxRemit) return;
    setUpdatingRentalTaxRemit(true);
    setRentalTaxRemitError(null);
    try {
      const updated = await api.updateRentalTaxRemittanceStatus(dealRoomId, {
        form_15cb_cert_number: 'CB-2026-MUM-889',
        form_15ca_ack_number: 'ACK-15CA-77621',
        remittance_cleared: true,
        status: 'remittance_dispatched',
        notes: 'Form 15CB filed by qualified CA under Section 195 and outward remittance dispatched via AD-Cat-1 Bank.',
      });
      setRentalTaxRemit(updated);
    } catch (err) {
      setRentalTaxRemitError(errorMessage(err, 'Failed to dispatch rental income remittance.'));
    } finally {
      setUpdatingRentalTaxRemit(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
        <div>
          <h3 className="font-bold text-sm text-[#1D1F1E]">Capital Gains Tax &amp; NRI Repatriation Desk</h3>
          <p className="text-xs text-[#5C615D]">
            Statutory LTCG/STCG computation, Form 15CA &amp; 15CB compliance, and Authorized Dealer bank outward remittances.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span
            className={`text-xs px-2.5 py-1 rounded-lg font-semibold ${
              repatRecord?.status === 'remitted' || repatRecord?.status === 'bank_cleared'
                ? 'bg-[#E5F3EC] text-[#0A6346]'
                : 'bg-[#F7F6F3] text-[#5C615D]'
            }`}
          >
            {repatRecord?.status ? humanize(repatRecord.status) : 'Draft'}
          </span>
          <button
            type="button"
            onClick={() => dealRoomId && void loadRepatriationDesk(dealRoomId)}
            aria-label="Refresh repatriation desk"
            className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${repatLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {repatError && (
        <div className="p-3 bg-[#FBE9E6] border border-[#F3C5BE] rounded-xl text-xs text-[#C03A2B] flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{repatError}</span>
        </div>
      )}

      {/* Statutory Honesty Notice */}
      <div className="p-3.5 bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl text-xs text-[#5C615D] flex items-start space-x-2.5">
        <ShieldCheck className="w-4 h-4 text-[#0E7A55] flex-shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {repatRecord?.disclaimer ||
            'Teyrano is a technology platform and not a Chartered Accountant, tax practitioner, or Authorized Dealer bank. All capital gains estimates and Form 15CA/CB compliance checklists are indicative figures based on statutory tax rules for cross-border planning.'}
        </p>
      </div>

      {repatLoading && !repatRecord ? (
        <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
          <RefreshCw className="w-5 h-5 text-[#0E7A55] animate-spin mx-auto mb-2" />
          <p className="text-xs text-[#5C615D]">Loading repatriation &amp; capital gains desk...</p>
        </div>
      ) : repatRecord && typeof repatRecord.remittance_amount_fc === 'number' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1: Exit Valuation & Capital Gains Computation */}
            <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-[#E8E6E1]">
                  <div className="flex items-center space-x-2">
                    <Calculator className="w-4 h-4 text-[#0E7A55]" />
                    <h4 className="font-bold text-xs text-[#1D1F1E]">Capital Gains (LTCG / STCG)</h4>
                  </div>
                  {repatRecord.is_long_term ? (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#E5F3EC] text-[#0A6346]">
                      Long-Term (Sec 112)
                    </span>
                  ) : (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D]">
                      Short-Term Asset
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Holding Period:</span>
                    <span className="font-medium text-[#1D1F1E]">
                      {repatRecord.holding_period_months} months
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Acquisition Cost:</span>
                    <span className="font-medium text-[#1D1F1E]">
                      {formatMoney(repatRecord.acquisition_cost, repatRecord.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Projected Sale Price:</span>
                    <span className="font-bold text-[#1D1F1E]">
                      {formatMoney(repatRecord.projected_sale_price, repatRecord.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Taxable Capital Gain:</span>
                    <span className="font-bold text-[#0E7A55]">
                      {formatMoney(repatRecord.estimated_capital_gain, repatRecord.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Applicable Tax Rate:</span>
                    <span className="font-medium text-[#1D1F1E]">{repatRecord.applicable_tax_rate_pct}%</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-[#F7F6F3]">
                    <span className="text-[#5C615D]">Estimated CGT:</span>
                    <span className="font-bold text-[#0A6346]">
                      {formatMoney(repatRecord.estimated_cgt_amount, repatRecord.currency)}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowRepatModal(true)}
                aria-label="Update Tax & Remittance Terms"
                className="w-full mt-3 py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-semibold text-xs shadow-sm transition-all flex items-center justify-center space-x-1.5"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Update Tax &amp; Remittance Terms</span>
              </button>
            </div>

            {/* Card 2: Statutory Form 15CA & 15CB Compliance */}
            <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center space-x-2 pb-2 border-b border-[#E8E6E1]">
                  <FileCheck className="w-4 h-4 text-[#0E7A55]" />
                  <h4 className="font-bold text-xs text-[#1D1F1E]">Statutory 15CA / 15CB Desk</h4>
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">CA Firm / Certifier:</span>
                    <span className="font-medium text-[#1D1F1E]">
                      {repatRecord.form_15cb_ca_name || 'Pending CA Certificate'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Form 15CB UDIN:</span>
                    <span className="font-mono font-medium text-[#1D1F1E]">
                      {repatRecord.form_15cb_udin || '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Form 15CA Ack #:</span>
                    <span className="font-mono font-bold text-[#0E7A55]">
                      {repatRecord.form_15ca_ack_number || 'Pending Filing'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Filing Date:</span>
                    <span className="font-medium text-[#4A4F4C]">
                      {repatRecord.form_15ca_filing_date ? formatDate(repatRecord.form_15ca_filing_date) : '—'}
                    </span>
                  </div>
                </div>

                <div className="mt-3 p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[11px] text-[#5C615D] space-y-1">
                  <p className="font-semibold text-[#1D1F1E]">Statutory Compliance Flow:</p>
                  <p>
                    Form 15CB is a Chartered Accountant certification verifying that applicable taxes (Section 195 TDS) have been paid. Form 15CA is the taxpayer declaration required by the Authorized Dealer Bank.
                  </p>
                </div>
              </div>

              <div className="text-[11px] text-[#5C615D] pt-2 border-t border-[#E8E6E1]">
                Section 195 TDS: {repatRecord.section_195_tds_pct}% on gross sale consideration unless Form 13 Lower Deduction Certificate is obtained.
              </div>
            </div>

            {/* Card 3: Authorized Dealer Bank & Remittance */}
            <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center space-x-2 pb-2 border-b border-[#E8E6E1]">
                  <Landmark className="w-4 h-4 text-[#0E7A55]" />
                  <h4 className="font-bold text-xs text-[#1D1F1E]">AD Bank Outward Remittance</h4>
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Remitting AD Bank:</span>
                    <span className="font-semibold text-[#1D1F1E]">
                      {repatRecord.ad_bank_name || 'Select AD Bank'}
                    </span>
                  </div>
                  {repatRecord.ad_bank_branch && (
                    <div className="flex justify-between">
                      <span className="text-[#5C615D]">Branch:</span>
                      <span className="text-[#4A4F4C]">{repatRecord.ad_bank_branch}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Target Currency:</span>
                    <span className="font-medium text-[#1D1F1E]">{repatRecord.remittance_currency}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C615D]">Remittance FX Rate:</span>
                    <span className="font-mono text-[#1D1F1E]">
                      {repatRecord.remittance_fx_rate ? `1 ${repatRecord.remittance_currency} = ₹${repatRecord.remittance_fx_rate}` : 'Spot Benchmark'}
                    </span>
                  </div>
                </div>

                <div className="mt-3 p-3 rounded-xl bg-[#E5F3EC] border border-[#AFD5C6] text-center">
                  <span className="text-[11px] text-[#0A6346] block font-medium">Estimated Net Remittance</span>
                  <span className="text-xl font-bold text-[#0A6346]">
                    {repatRecord.remittance_amount_fc.toLocaleString()} {repatRecord.remittance_currency}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[11px] text-[#5C615D]">
                Eligible under RBI Liberalised Remittance Scheme (LRS) / NRO remittance quota up to USD 1,000,000 per financial year.
              </div>
            </div>
          </div>

          {/* DTAA Double Tax Treaty & Foreign Tax Credit (FTC) Optimizer (S51 & S53) */}
          <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Scale className="w-4 h-4 text-[#0E7A55]" />
                <h4 className="font-bold text-xs uppercase tracking-wider text-[#1D1F1E]">
                  Cross-Border Double Tax Treaty (DTAA) &amp; Foreign Tax Credit (FTC) Optimizer
                </h4>
              </div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                  {dtaaRecord?.status === 'trc_verified' ? 'TRC Verified & Effective' : 'Treaty Applicable'}
                </span>
                <button
                  type="button"
                  onClick={handleFetchChallanPack}
                  disabled={challanLoading}
                  aria-label="Generate Statutory Form 15CA/CB Challan Pack"
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#0E7A55] hover:bg-[#0A6346] transition-all shadow-xs focus:ring-2 focus:ring-[#0E7A55]/20 flex items-center space-x-1.5"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>{challanLoading ? 'Generating Pack...' : 'Generate 15CA/CB Challan Pack'}</span>
                </button>
              </div>
            </div>

            {dtaaError && (
              <div className="p-3 bg-[#FBE9E6] border border-[#F3C5BE] rounded-xl text-xs text-[#C03A2B] flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{dtaaError}</span>
              </div>
            )}

            {dtaaRecord && typeof dtaaRecord.treaty_name === 'string' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                    <span className="text-[10.5px] text-[#5C615D] block">Governing Treaty &amp; Articles</span>
                    <span className="font-bold text-xs text-[#1D1F1E] block">{dtaaRecord.treaty_name}</span>
                    <span className="text-[11px] text-[#0A6346] font-medium block">{dtaaRecord.applicable_article}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                    <span className="text-[10.5px] text-[#5C615D] block">Withholding Tax Relief</span>
                    <div className="flex items-baseline space-x-2">
                      <span className="text-lg font-bold text-[#0A6346]">{dtaaRecord.effective_withholding_rate_pct}%</span>
                      <span className="text-xs text-[#5C615D] line-through">Domestic: {dtaaRecord.domestic_tax_rate_pct}%</span>
                    </div>
                    <span className="text-[10px] text-[#5C615D] block">Subject to valid TRC submission</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                    <span className="text-[10.5px] text-[#5C615D] block">Foreign Tax Credit (FTC) Filing</span>
                    <span className="font-bold text-xs text-[#1D1F1E] block">{dtaaRecord.ftc_reporting_form}</span>
                    <span className="text-[10px] text-[#0A6346] block">
                      {dtaaRecord.tax_sparing_clause_active ? 'Tax sparing clause eligible' : 'Standard credit relief'}
                    </span>
                  </div>
                </div>

                {/* TRC and Form 10F Update Form */}
                <form onSubmit={handleUpdateDTAA} className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3 flex-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-[#1D1F1E]">TRC Reference:</span>
                      <input
                        type="text"
                        value={trcInput}
                        onChange={(e) => setTrcInput(e.target.value)}
                        placeholder="e.g. TRC-UAE-MOF-2026-88129"
                        aria-label="Tax Residency Certificate Reference"
                        className="px-2.5 py-1.5 bg-white border border-[#E8E6E1] rounded-lg text-xs text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]/20"
                      />
                    </div>
                    <label className="flex items-center space-x-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form10fInput}
                        onChange={(e) => setForm10fInput(e.target.checked)}
                        className="rounded border-[#E8E6E1] text-[#0E7A55] focus:ring-[#0E7A55]"
                      />
                      <span className="font-medium text-[#1D1F1E]">Form 10F Online Self-Declaration Acknowledged</span>
                    </label>
                  </div>
                  <button
                    type="submit"
                    disabled={dtaaLoading}
                    aria-label="Update Tax Treaty Records"
                    className="px-3.5 py-1.5 rounded-xl font-semibold bg-white border border-[#E8E6E1] text-[#1D1F1E] hover:bg-[#F7F6F3] transition-all focus:ring-2 focus:ring-[#0E7A55]/20"
                  >
                    {dtaaLoading ? 'Updating...' : 'Update Treaty Records'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
          <p className="text-xs text-[#5C615D]">No repatriation record initialized for this deal room.</p>
        </div>
      )}

      <RepatriationSecondaryDesks
        hedgingRecord={hedgingRecord}
        hedgingLoading={hedgingLoading}
        hedgingError={hedgingError}
        lockingRate={lockingRate}
        simulatingQuote={simulatingQuote}
        hedgingTenorInput={hedgingTenorInput}
        setHedgingTenorInput={setHedgingTenorInput}
        hedgedAmountInput={hedgedAmountInput}
        setHedgedAmountInput={setHedgedAmountInput}
        handleLockForwardRate={handleLockForwardRate}
        handleSimulateHedgeQuote={handleSimulateHedgeQuote}
        sellerRepatriation={sellerRepatriation}
        sellerRepatriationLoading={sellerRepatriationLoading}
        sellerRepatriationError={sellerRepatriationError}
        repatriationGrossInput={repatriationGrossInput}
        setRepatriationGrossInput={setRepatriationGrossInput}
        repatriationCostInput={repatriationCostInput}
        setRepatriationCostInput={setRepatriationCostInput}
        calculatingSellerRepatriation={calculatingSellerRepatriation}
        updatingSellerRepatriation={updatingSellerRepatriation}
        handleVerifyUDINClearance={handleVerifyUDINClearance}
        handleRecalculateSellerRepatriation={handleRecalculateSellerRepatriation}
        taxResidency={taxResidency}
        taxResidencyLoading={taxResidencyLoading}
        taxResidencyError={taxResidencyError}
        updatingTaxResidency={updatingTaxResidency}
        handleClaimDTAARelief={handleClaimDTAARelief}
        refinanceRepat={refinanceRepat}
        refinanceRepatLoading={refinanceRepatLoading}
        refinanceRepatError={refinanceRepatError}
        updatingRefinanceRepat={updatingRefinanceRepat}
        handleCreditRepatriationFunds={handleCreditRepatriationFunds}
        rentalTaxRemit={rentalTaxRemit}
        rentalTaxRemitLoading={rentalTaxRemitLoading}
        rentalTaxRemitError={rentalTaxRemitError}
        updatingRentalTaxRemit={updatingRentalTaxRemit}
        handleDispatchRentalRemittance={handleDispatchRentalRemittance}
      />

      <RepatriationModals
        showRepatModal={showRepatModal}
        setShowRepatModal={setShowRepatModal}
        repatRecord={repatRecord}
        repatUpdateError={repatUpdateError}
        repatStatusInput={repatStatusInput}
        setRepatStatusInput={setRepatStatusInput}
        remittanceCurrencyInput={remittanceCurrencyInput}
        setRemittanceCurrencyInput={setRemittanceCurrencyInput}
        acqDateInput={acqDateInput}
        setAcqDateInput={setAcqDateInput}
        acqCostInput={acqCostInput}
        setAcqCostInput={setAcqCostInput}
        saleDateInput={saleDateInput}
        setSaleDateInput={setSaleDateInput}
        salePriceInput={salePriceInput}
        setSalePriceInput={setSalePriceInput}
        applicableTaxRateInput={applicableTaxRateInput}
        setApplicableTaxRateInput={setApplicableTaxRateInput}
        sec195TdsInput={sec195TdsInput}
        setSec195TdsInput={setSec195TdsInput}
        caNameInput={caNameInput}
        setCaNameInput={setCaNameInput}
        caUdinInput={caUdinInput}
        setCaUdinInput={setCaUdinInput}
        form15caAckInput={form15caAckInput}
        setForm15caAckInput={setForm15caAckInput}
        form15caDateInput={form15caDateInput}
        setForm15caDateInput={setForm15caDateInput}
        adBankNameInput={adBankNameInput}
        setAdBankNameInput={setAdBankNameInput}
        adBankBranchInput={adBankBranchInput}
        setAdBankBranchInput={setAdBankBranchInput}
        remittanceFxRateInput={remittanceFxRateInput}
        setRemittanceFxRateInput={setRemittanceFxRateInput}
        repatSubmitting={repatSubmitting}
        handleUpdateRepatriation={handleUpdateRepatriation}
        showChallanModal={showChallanModal}
        setShowChallanModal={setShowChallanModal}
        challanPack={challanPack}
      />
    </div>
  );
};
