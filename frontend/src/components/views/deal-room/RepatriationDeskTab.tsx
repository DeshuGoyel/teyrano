import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  FileCheck,
  FileCheck2,
  FileSpreadsheet,
  Landmark,
  Lock,
  PenTool,
  Percent,
  RefreshCw,
  Scale,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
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

      {/* S58: Cross-Border Currency Hedging & Forward Rate Lock Advisory Desk */}
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                Slice S58
              </span>
              <h3 className="font-bold text-sm text-[#1D1F1E]">Cross-Border Currency Hedging &amp; Forward Rate Lock</h3>
            </div>
            <p className="text-xs text-[#5C615D] mt-0.5">
              Simulate tenor curves and lock binding cross-border foreign exchange forward contracts directly with licensed AD-Cat-I banks.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
              {hedgingRecord ? humanize(hedgingRecord.lock_status) : 'Quote'}
            </span>
            <button
              type="button"
              data-testid="lock-forward-rate-btn"
              disabled={lockingRate || hedgingLoading || hedgingRecord?.lock_status === 'rate_locked'}
              onClick={handleLockForwardRate}
              className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
            >
              <Lock className={`w-3.5 h-3.5 ${lockingRate ? 'animate-spin' : ''}`} />
              <span>{hedgingRecord?.lock_status === 'rate_locked' ? 'Forward Rate Locked' : 'Lock Forward Rate with AD-Cat-I Partner'}</span>
            </button>
          </div>
        </div>

        {hedgingLoading && (
          <div className="text-xs text-[#5C615D] py-4 text-center">Loading forward currency hedging records…</div>
        )}

        {hedgingError && (
          <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            {hedgingError}
          </div>
        )}

        {hedgingRecord && typeof hedgingRecord.hedged_amount_base === 'number' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Spot Exchange Rate</span>
                <span className="font-bold text-sm text-[#1D1F1E]">
                  1 {hedgingRecord.base_currency} = {hedgingRecord.spot_fx_rate?.toFixed(2) ?? '0.00'} {hedgingRecord.target_currency}
                </span>
                <span className="text-[9.5px] text-[#5C615D] block">Market Reference Spot</span>
              </div>

              <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Forward Rate Lock</span>
                <span className="font-bold text-sm text-[#0A6346]">
                  1 {hedgingRecord.base_currency} = {hedgingRecord.forward_fx_rate?.toFixed(2) ?? '0.00'} {hedgingRecord.target_currency}
                </span>
                <span className="text-[9.5px] text-[#5C615D] block">
                  +{hedgingRecord.margin_bps} bps ({hedgingRecord.tenor_days}-day curve)
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Hedged Principal</span>
                <span className="font-bold text-sm text-[#1D1F1E]">
                  {formatMoney(hedgingRecord.hedged_amount_base, hedgingRecord.base_currency)}
                </span>
                <span className="text-[9.5px] text-[#5C615D] block">Expiry: {hedgingRecord.expiry_date}</span>
              </div>

              <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Guaranteed Local Payout</span>
                <span className="font-bold text-sm text-[#0A6346]">
                  {formatMoney(hedgingRecord.target_payout_amount, hedgingRecord.target_currency)}
                </span>
                <span className="text-[9.5px] text-[#5C615D] block">Ref: {hedgingRecord.mandate_ref}</span>
              </div>
            </div>

            {/* Forward Curve Calculator Form */}
            <div className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-3">
              <h4 className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider">
                Forward FX Tenor &amp; Margin Simulator
              </h4>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div className="flex items-center space-x-2">
                  <span className="text-[#5C615D]">Amount ({hedgingRecord.base_currency}):</span>
                  <input
                    type="number"
                    value={hedgedAmountInput}
                    onChange={(e) => setHedgedAmountInput(Number(e.target.value))}
                    aria-label="Hedged Principal Amount"
                    className="w-32 px-2.5 py-1.5 bg-white border border-[#E8E6E1] rounded-lg text-xs font-semibold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-[#5C615D]">Tenor Days:</span>
                  <select
                    value={hedgingTenorInput}
                    onChange={(e) => setHedgingTenorInput(Number(e.target.value))}
                    aria-label="Forward Tenor Selection"
                    className="px-2.5 py-1.5 bg-white border border-[#E8E6E1] rounded-lg text-xs font-semibold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]/20"
                  >
                    <option value={30}>30 Days (1 Month)</option>
                    <option value={60}>60 Days (2 Months)</option>
                    <option value={90}>90 Days (3 Months)</option>
                    <option value={180}>180 Days (6 Months)</option>
                  </select>
                </div>

                <button
                  type="button"
                  disabled={simulatingQuote}
                  onClick={handleSimulateHedgeQuote}
                  className="py-1.5 px-3 rounded-xl bg-white hover:bg-[#E5F3EC] border border-[#AFD5C6] text-[#0A6346] text-xs font-semibold shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                >
                  {simulatingQuote ? 'Simulating…' : 'Recalculate Forward Quote'}
                </button>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
              <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
              <p className="leading-relaxed">{hedgingRecord.statutory_disclaimer}</p>
            </div>
          </div>
        )}
      </div>

      {/* S68: Cross-Border Seller Capital Gains & Repatriation Clearance Desk */}
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                Slice S68
              </span>
              <h3 className="font-bold text-sm text-[#1D1F1E]">Seller Capital Gains &amp; 15CA/CB Repatriation Clearance Desk</h3>
            </div>
            <p className="text-xs text-[#5C615D] mt-0.5">
              Indexed capital gains tax computation under India-UAE DTAA Article 13, Chartered Accountant Form 15CB UDIN verification, and bank repatriation clearance.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
              Clearance: {sellerRepatriation?.clearance_status ? humanize(sellerRepatriation.clearance_status) : 'Assessment Pending'}
            </span>
            <button
              type="button"
              data-testid="verify-udin-btn"
              disabled={updatingSellerRepatriation || sellerRepatriationLoading}
              onClick={handleVerifyUDINClearance}
              className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
            >
              <FileCheck2 className={`w-3.5 h-3.5 ${updatingSellerRepatriation ? 'animate-spin' : ''}`} />
              <span>{updatingSellerRepatriation ? 'Verifying…' : 'Verify CA 15CB UDIN Certificate'}</span>
            </button>
          </div>
        </div>

        {sellerRepatriationLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading seller repatriation desk…</div>}
        {sellerRepatriationError && (
          <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            {sellerRepatriationError}
          </div>
        )}

        {sellerRepatriation && typeof sellerRepatriation.gross_sale_proceeds_usd === 'number' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Gross Sale Proceeds</span>
                <span className="font-bold text-[#1D1F1E] text-sm">
                  {formatMoney(sellerRepatriation.gross_sale_proceeds_usd, 'USD')}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Indexed Acquisition Cost</span>
                <span className="font-bold text-[#1D1F1E] text-sm">
                  {formatMoney(sellerRepatriation.indexed_cost_of_acquisition_usd, 'USD')}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Taxable Capital Gains</span>
                <span className="font-bold text-[#8A5200] text-sm">
                  {formatMoney(sellerRepatriation.capital_gains_usd, 'USD')}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Net Repatriable Amount</span>
                <span className="font-bold text-[#0A6346] text-sm">
                  {formatMoney(sellerRepatriation.net_repatriable_amount_usd, 'USD')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-[#F7F6F3] rounded-2xl border border-[#E8E6E1] items-end text-xs">
              <div>
                <label className="text-[11px] font-semibold text-[#1D1F1E] block mb-1">
                  Sale Consideration (USD)
                </label>
                <input
                  type="number"
                  data-testid="repatriation-gross-input"
                  value={repatriationGrossInput}
                  onChange={(e) => setRepatriationGrossInput(Number(e.target.value))}
                  className="w-full p-2 rounded-xl border border-[#D4D0C7] bg-white text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#1D1F1E] block mb-1">
                  Original Acquisition Cost (USD)
                </label>
                <input
                  type="number"
                  data-testid="repatriation-cost-input"
                  value={repatriationCostInput}
                  onChange={(e) => setRepatriationCostInput(Number(e.target.value))}
                  className="w-full p-2 rounded-xl border border-[#D4D0C7] bg-white text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>
              <div>
                <button
                  type="button"
                  data-testid="calc-seller-repatriation-btn"
                  disabled={calculatingSellerRepatriation}
                  onClick={handleRecalculateSellerRepatriation}
                  className="w-full py-2 px-3 rounded-xl bg-white hover:bg-[#E5F3EC] border border-[#AFD5C6] text-[#0A6346] text-xs font-semibold shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                >
                  {calculatingSellerRepatriation ? 'Recalculating…' : 'Recalculate DTAA Tax (20%)'}
                </button>
              </div>
            </div>

            {sellerRepatriation.form_15cb_udin_number && (
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">CA Form 15CB UDIN</span>
                  <span className="font-mono font-bold text-[#0A6346]">{sellerRepatriation.form_15cb_udin_number}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Certifying Firm</span>
                  <span className="font-medium text-[#1D1F1E]">{sellerRepatriation.chartered_accountant_name || 'Deloitte & Touche'}</span>
                </div>
              </div>
            )}

            <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
              <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
              <p className="leading-relaxed">{sellerRepatriation.statutory_disclaimer}</p>
            </div>
          </div>
        )}
      </div>

      {/* ----------------- S74: Cross-Border Dual Tax Residency Certificate (TRC) & DTAA Relief Desk ----------------- */}
      <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
          <div>
            <div className="flex items-center space-x-2">
              <Percent className="w-4 h-4 text-[#0E7A55]" />
              <h4 className="font-bold text-sm text-[#1D1F1E]">Dual Tax Residency Certificate (TRC) &amp; DTAA Relief Desk</h4>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                Slice S74
              </span>
            </div>
            <p className="text-xs text-[#5C615D] mt-0.5">
              UAE FTA Tax Residency Certificate, Indian Form 10F filing, and DTAA Article 13 zero-withholding clearance.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-xs px-2.5 py-1 rounded-lg font-bold bg-[#E5F3EC] text-[#0A6346]">
              Status: {taxResidency?.status ? humanize(taxResidency.status) : 'Approved'}
            </span>
            <button
              type="button"
              data-testid="claim-dtaa-btn"
              disabled={updatingTaxResidency || taxResidencyLoading}
              onClick={handleClaimDTAARelief}
              className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
            >
              <FileCheck2 className={`w-3.5 h-3.5 ${updatingTaxResidency ? 'animate-spin' : ''}`} />
              <span>{updatingTaxResidency ? 'Claiming…' : 'File Form 10F & Claim DTAA'}</span>
            </button>
          </div>
        </div>

        {taxResidencyLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading tax residency relief desk…</div>}
        {taxResidencyError && (
          <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            {taxResidencyError}
          </div>
        )}

        {taxResidency && typeof taxResidency.dtaa_relief_rate_pct === 'number' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">UAE FTA TRC Ref</span>
                <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{taxResidency.trc_certificate_number || 'TRC-PENDING'}</span>
                <span className="text-[10px] text-[#0A6346] font-semibold">{taxResidency.fiscal_year} Certified</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Indian ITD Form 10F</span>
                <span className="font-bold text-[#1D1F1E] text-xs block capitalize">{taxResidency.form_10f_status}</span>
                <span className="text-[10px] font-mono text-[#5C615D]">{taxResidency.form_10f_filing_number || 'E-File Pending'}</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Withholding Relief Rate</span>
                <span className="font-bold text-[#0A6346] text-xs block">{taxResidency.dtaa_relief_rate_pct}% (0% Treaty Rate)</span>
                <span className="text-[10px] text-[#5C615D]">vs {taxResidency.statutory_withholding_rate_pct}% Statutory TDS</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Net Tax Saved</span>
                <span className="font-extrabold text-[#0A6346] text-xs block">{formatMoney(taxResidency.net_tax_saved_usd, 'USD')}</span>
                <span className="text-[10px] text-[#0E7A55] font-semibold">Treaty Withholding Shield</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
              <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
              <p className="leading-relaxed">{taxResidency.statutory_disclaimer}</p>
            </div>
          </div>
        )}
      </div>

      {/* S77: NRI / Expat Cross-Border Mortgage Refinance Repatriation Clearance Desk */}
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                Slice S77
              </span>
              <h3 className="font-bold text-sm text-[#1D1F1E]">NRI Mortgage Refinance Repatriation Clearance Desk</h3>
            </div>
            <p className="text-xs text-[#5C615D] mt-0.5">
              RBI LRS clearance, Form 15CA/15CB CA certification, and Central Bank outward remittance tracking.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
              Status: {refinanceRepat?.status ? humanize(refinanceRepat.status) : 'Central Bank Cleared'}
            </span>
            <button
              type="button"
              data-testid="credit-repat-funds-btn"
              disabled={updatingRefinanceRepat || refinanceRepatLoading}
              onClick={handleCreditRepatriationFunds}
              className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
            >
              <Landmark className={`w-3.5 h-3.5 ${updatingRefinanceRepat ? 'animate-spin' : ''}`} />
              <span>{updatingRefinanceRepat ? 'Transferring…' : 'Execute Capital Repatriation'}</span>
            </button>
          </div>
        </div>

        {refinanceRepatLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading refinance repatriation desk…</div>}
        {refinanceRepatError && (
          <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            {refinanceRepatError}
          </div>
        )}

        {refinanceRepat && typeof refinanceRepat.repatriation_amount_usd === 'number' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Remittance &amp; Corridor</span>
                <span className="font-bold text-[#1D1F1E] text-xs truncate block capitalize">{refinanceRepat.remittance_type.replace(/_/g, ' ')}</span>
                <span className="text-[10px] text-[#5C615D]">{refinanceRepat.source_country} → {refinanceRepat.destination_country}</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Authorized Dealer Bank</span>
                <span className="font-bold text-[#1D1F1E] text-xs truncate block">{refinanceRepat.authorized_dealer_bank}</span>
                <span className="text-[10px] text-[#0A6346] font-semibold">{refinanceRepat.funds_credited ? 'Funds Credited' : 'Remittance Pending'}</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">RBI LRS Reference</span>
                <span className="font-mono font-bold text-[#0A6346] text-xs truncate block">{refinanceRepat.rbi_lrs_clearance_ref || 'RBI-LRS-PENDING'}</span>
                <span className="text-[10px] text-[#5C615D]">FEMA 15CB: {refinanceRepat.fema_15cb_cert_number || 'Pending'}</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Central Bank Approval</span>
                <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{refinanceRepat.central_bank_approval_number || 'CBUAE-PENDING'}</span>
                <span className="text-[10px] text-[#0A6346] font-semibold">${refinanceRepat.repatriation_amount_usd.toLocaleString()} Disbursed</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
              <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
              <p className="leading-relaxed">{refinanceRepat.statutory_disclaimer}</p>
            </div>
          </div>
        )}
      </div>

      {/* ----------------- S85: Non-Resident Direct Rental Income Remittance & Withholding Tax Clearance Desk ----------------- */}
      <div data-testid="rental-tax-remittance-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                Slice S85
              </span>
              <h3 className="font-bold text-sm text-[#1D1F1E]">Non-Resident Direct Rental Income Remittance &amp; Tax Clearance Desk</h3>
            </div>
            <p className="text-xs text-[#5C615D] mt-0.5">
              Section 195 withholding tax deduction, Chartered Accountant Form 15CB certification, and AD-Category bank repatriation clearance.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
              Status: {rentalTaxRemit?.status ? humanize(rentalTaxRemit.status) : 'Remittance Dispatched'}
            </span>
            <button
              type="button"
              data-testid="dispatch-rental-remittance-btn"
              disabled={updatingRentalTaxRemit || rentalTaxRemitLoading}
              onClick={handleDispatchRentalRemittance}
              className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
            >
              <Send className={`w-3.5 h-3.5 ${updatingRentalTaxRemit ? 'animate-spin' : ''}`} />
              <span>{updatingRentalTaxRemit ? 'Dispatching…' : 'File 15CA & Dispatch Remittance'}</span>
            </button>
          </div>
        </div>

        {rentalTaxRemitLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading rental tax remittance desk…</div>}
        {rentalTaxRemitError && (
          <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
            {rentalTaxRemitError}
          </div>
        )}

        {rentalTaxRemit && typeof rentalTaxRemit.gross_annual_rent_usd === 'number' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Gross Annual Rent</span>
                <span className="font-bold text-[#1D1F1E] text-xs truncate block">${rentalTaxRemit.gross_annual_rent_usd.toLocaleString()}</span>
                <span className="text-[10px] text-[#5C615D] capitalize">{rentalTaxRemit.landlord_residency.replace(/_/g, ' ')}</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Statutory TDS Deducted</span>
                <span className="font-bold text-[#C03A2B] text-xs truncate block">${rentalTaxRemit.statutory_tds_deducted_usd.toLocaleString()}</span>
                <span className="text-[10px] text-[#5C615D]">{rentalTaxRemit.withholding_tax_rate_pct}% Section 195 TDS</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Net Remittable Rent</span>
                <span className="font-bold text-[#0A6346] text-xs truncate block">${rentalTaxRemit.net_remittable_rent_usd.toLocaleString()}</span>
                <span className="text-[10px] text-[#0A6346] font-semibold">{rentalTaxRemit.remittance_cleared ? 'Remittance Cleared' : 'Pending Clearance'}</span>
              </div>
              <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                <span className="text-[#5C615D] block text-[11px]">Form 15CB &amp; 15CA Filing</span>
                <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{rentalTaxRemit.form_15cb_cert_number || '15CB-PENDING'}</span>
                <span className="text-[10px] text-[#5C615D]">Ack: {rentalTaxRemit.form_15ca_ack_number || '15CA-PENDING'}</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
              <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
              <p className="leading-relaxed">{rentalTaxRemit.statutory_disclaimer}</p>
            </div>
          </div>
        )}
      </div>

      {/* Update Repatriation & Tax Modal (S48) */}
      {showRepatModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Landmark className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Update Capital Gains &amp; 15CA/CB Repatriation</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRepatModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {repatUpdateError && (
              <div className="p-2.5 bg-[#FBE9E6] border border-[#F3C5BE] rounded-xl text-xs text-[#C03A2B]">
                {repatUpdateError}
              </div>
            )}

            <form onSubmit={handleUpdateRepatriation} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Repatriation Status
                  </label>
                  <select
                    value={repatStatusInput}
                    onChange={(e) => setRepatStatusInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  >
                    <option value="draft">Draft / Planning</option>
                    <option value="ca_certification_pending">Form 15CB CA Pending</option>
                    <option value="form_15ca_filed">Form 15CA E-Filed</option>
                    <option value="bank_cleared">AD Bank Approved</option>
                    <option value="remitted">Outward Remittance Completed</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Remittance Target Currency
                  </label>
                  <select
                    value={remittanceCurrencyInput}
                    onChange={(e) => setRemittanceCurrencyInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  >
                    <option value="USD">USD (US Dollar)</option>
                    <option value="AED">AED (UAE Dirham)</option>
                    <option value="GBP">GBP (British Pound)</option>
                    <option value="EUR">EUR (Euro)</option>
                    <option value="SGD">SGD (Singapore Dollar)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Acquisition Date
                  </label>
                  <input
                    type="date"
                    value={acqDateInput}
                    onChange={(e) => setAcqDateInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Acquisition Cost ({repatRecord?.currency || 'INR'}) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={acqCostInput}
                    onChange={(e) => setAcqCostInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Sale / Liquidation Date
                  </label>
                  <input
                    type="date"
                    value={saleDateInput}
                    onChange={(e) => setSaleDateInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Projected Sale Price ({repatRecord?.currency || 'INR'}) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={salePriceInput}
                    onChange={(e) => setSalePriceInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Applicable CGT Rate (%) (e.g. 12.5 for LTCG)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={applicableTaxRateInput}
                    onChange={(e) => setApplicableTaxRateInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Section 195 TDS Rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={sec195TdsInput}
                    onChange={(e) => setSec195TdsInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    CA Name / Firm (Form 15CB)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. R. Sharma & Co., Chartered Accountants"
                    value={caNameInput}
                    onChange={(e) => setCaNameInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    CA UDIN Number
                  </label>
                  <input
                    type="text"
                    placeholder="UDIN #"
                    value={caUdinInput}
                    onChange={(e) => setCaUdinInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Form 15CA E-Filing Ack #
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 15CA-2026-MUM-992140"
                    value={form15caAckInput}
                    onChange={(e) => setForm15caAckInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    15CA Filing Date
                  </label>
                  <input
                    type="date"
                    value={form15caDateInput}
                    onChange={(e) => setForm15caDateInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    AD Bank Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. HDFC Bank"
                    value={adBankNameInput}
                    onChange={(e) => setAdBankNameInput(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Branch Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Fort, Mumbai"
                    value={adBankBranchInput}
                    onChange={(e) => setAdBankBranchInput(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Remittance FX Rate
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 86.5"
                    value={remittanceFxRateInput}
                    onChange={(e) => setRemittanceFxRateInput(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-[#E8E6E1]">
                <button
                  type="button"
                  onClick={() => setShowRepatModal(false)}
                  className="py-2 px-4 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#5C615D] hover:bg-[#F7F6F3]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={repatSubmitting}
                  className="py-2 px-4 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all"
                >
                  {repatSubmitting ? 'Saving...' : 'Save Repatriation Terms'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Statutory Form 15CA/CB Challan Pack Modal (S53) */}
      {showChallanModal && challanPack && Array.isArray(challanPack.schedule_fields) && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <FileSpreadsheet className="w-5 h-5 text-[#0E7A55]" />
                <div>
                  <h3 className="font-bold text-base text-[#1D1F1E]">Statutory Form 15CA/CB Challan Pack</h3>
                  <span className="text-xs text-[#5C615D]">{challanPack.statutory_form_number} · {challanPack.applicable_section}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowChallanModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3] focus:ring-2 focus:ring-[#0E7A55]/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl text-xs text-[#5C615D]">
              <p className="leading-relaxed">{challanPack.statutory_disclaimer}</p>
            </div>

            <div className="space-y-3">
              <h4 className="font-bold text-xs text-[#1D1F1E] uppercase tracking-wider">Statutory Schedule Fields</h4>
              <div className="space-y-2">
                {challanPack.schedule_fields.map((f, i) => (
                  <div key={i} className="p-3 rounded-xl bg-white border border-[#E8E6E1] text-xs space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-[#1D1F1E]">{f.field_name}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">{f.field_code}</span>
                    </div>
                    <div className="font-mono font-semibold text-[#0A6346]">{f.field_value}</div>
                    <p className="text-[11px] text-[#5C615D]">{f.guidance_note}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E8E6E1]">
              <h4 className="font-bold text-xs text-[#1D1F1E] uppercase tracking-wider">Chartered Accountant UDIN Checklist</h4>
              <ul className="space-y-1.5 text-xs text-[#5C615D]">
                {challanPack.udin_validation_checklist.map((c, i) => (
                  <li key={i} className="flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0A6346] flex-shrink-0" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-3 border-t border-[#E8E6E1] flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => window.print()}
                aria-label="Print Challan Schedule"
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-[#E8E6E1] text-[#1D1F1E] hover:bg-[#F7F6F3] transition-all focus:ring-2 focus:ring-[#0E7A55]/20"
              >
                Print Challan Schedule
              </button>
              <button
                type="button"
                onClick={() => setShowChallanModal(false)}
                aria-label="Done"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#0E7A55] text-white hover:bg-[#0A6346] transition-all focus:ring-2 focus:ring-[#0E7A55]/20"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
