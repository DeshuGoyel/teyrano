import React from 'react';
import { Calendar, Building2, Gift, X, Sparkles } from 'lucide-react';

export interface LeadFormState {
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  requirements_text: string;
}

export interface IntakeFormState {
  title: string;
  country_code: string;
  city: string;
  state_province: string;
  society_name: string;
  property_type: string;
  listing_type: string;
  asking_price: number;
  currency: string;
  carpet_area_sqft: number;
  bedrooms: number;
  bathrooms: number;
  rera_id: string;
  description: string;
  image_url: string;
  is_sponsored: boolean;
}

interface CrmModalsProps {
  showScheduleModal: boolean;
  setShowScheduleModal: (v: boolean) => void;
  selectedLead: { id: string; name: string; property: string } | null;
  visitAt: string;
  setVisitAt: (v: string) => void;
  scheduleError: string | null;
  scheduling: boolean;
  onScheduleVisit: () => Promise<void>;
  showLeadModal: boolean;
  setShowLeadModal: (v: boolean) => void;
  leadForm: LeadFormState;
  setLeadForm: React.Dispatch<React.SetStateAction<LeadFormState>>;
  leadError: string | null;
  creatingLead: boolean;
  onCreateLead: () => Promise<void>;
  showIntakeModal: boolean;
  setShowIntakeModal: (v: boolean) => void;
  pilotFreeRemaining: number;
  intakeError: string | null;
  intakeForm: IntakeFormState;
  setIntakeForm: React.Dispatch<React.SetStateAction<IntakeFormState>>;
  onCountryChange: (countryCode: string) => void;
  intakeLoading: boolean;
  onFastIntakeSubmit: (e: React.FormEvent) => Promise<void>;
}

export const CrmModals: React.FC<CrmModalsProps> = ({
  showScheduleModal,
  setShowScheduleModal,
  selectedLead,
  visitAt,
  setVisitAt,
  scheduleError,
  scheduling,
  onScheduleVisit,
  showLeadModal,
  setShowLeadModal,
  leadForm,
  setLeadForm,
  leadError,
  creatingLead,
  onCreateLead,
  showIntakeModal,
  setShowIntakeModal,
  pilotFreeRemaining,
  intakeError,
  intakeForm,
  setIntakeForm,
  onCountryChange,
  intakeLoading,
  onFastIntakeSubmit,
}) => (
  <>
    {showScheduleModal && selectedLead && (
      <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-lg animate-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
            <div className="flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-[#0E7A55]" />
              <h3 className="font-bold text-[#1D1F1E] text-base">Schedule Site Visit</h3>
            </div>
            <button
              onClick={() => setShowScheduleModal(false)}
              className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E]"
            >
              Close
            </button>
          </div>

          <div className="p-3 bg-[#F7F6F3] rounded-2xl border border-[#E8E6E1] text-xs">
            <span className="text-[#5C615D] block">Lead: <strong className="text-[#1D1F1E]">{selectedLead.name}</strong></span>
            <span className="text-[#5C615D] block">Property: <strong className="text-[#1D1F1E]">{selectedLead.property}</strong></span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label htmlFor="crm-visit-at" className="text-[#5C615D] block mb-1">Select Date &amp; Time:</label>
              <input
                id="crm-visit-at"
                type="datetime-local"
                value={visitAt}
                onChange={(e) => setVisitAt(e.target.value)}
                className="w-full bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#4A4F4C]"
              />
            </div>

            <p className="text-[11px] text-[#5C615D] p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
              This books the visit in the workspace CRM only. WhatsApp / email invites are
              not wired yet, so nothing is sent to the visitor automatically.
            </p>

            {scheduleError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-[11px]">
                {scheduleError}
              </div>
            )}

            <button
              onClick={() => void onScheduleVisit()}
              disabled={scheduling || !visitAt}
              className="w-full py-2.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] disabled:opacity-50 text-white font-semibold text-xs shadow-md shadow-[#0E7A55]/10"
            >
              {scheduling ? 'Booking…' : 'Schedule Site Visit'}
            </button>
          </div>
        </div>
      </div>
    )}

    {showLeadModal && (
      <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-lg animate-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
            <h3 className="font-bold text-[#1D1F1E] text-base">New Lead / Contact</h3>
            <button
              onClick={() => setShowLeadModal(false)}
              className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E]"
            >
              Close
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <input
              aria-label="First name"
              placeholder="First name *"
              value={leadForm.first_name}
              onChange={(e) => setLeadForm((f) => ({ ...f, first_name: e.target.value }))}
              className="w-full bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#4A4F4C]"
            />
            <input
              aria-label="Last name"
              placeholder="Last name"
              value={leadForm.last_name}
              onChange={(e) => setLeadForm((f) => ({ ...f, last_name: e.target.value }))}
              className="w-full bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#4A4F4C]"
            />
            <input
              aria-label="Phone"
              placeholder="Phone"
              value={leadForm.phone}
              onChange={(e) => setLeadForm((f) => ({ ...f, phone: e.target.value }))}
              className="w-full bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#4A4F4C]"
            />
            <input
              aria-label="Email"
              placeholder="Email"
              type="email"
              value={leadForm.email}
              onChange={(e) => setLeadForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#4A4F4C]"
            />
            <textarea
              aria-label="What are they looking for"
              placeholder="What are they looking for?"
              value={leadForm.requirements_text}
              onChange={(e) => setLeadForm((f) => ({ ...f, requirements_text: e.target.value }))}
              rows={3}
              className="w-full bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#4A4F4C]"
            />

            {leadError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-[11px]">
                {leadError}
              </div>
            )}

            <button
              onClick={() => void onCreateLead()}
              disabled={creatingLead || !leadForm.first_name.trim()}
              className="w-full py-2.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] disabled:opacity-50 text-white font-semibold text-xs shadow-md shadow-[#0E7A55]/10"
            >
              {creatingLead ? 'Saving…' : 'Add lead to pipeline'}
            </button>
          </div>
        </div>
      </div>
    )}

    {showIntakeModal && (
      <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-[#E5F3EC] text-[#0E7A55] flex items-center justify-center">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-[#1D1F1E] text-base leading-tight">Fast Property Intake</h3>
                <span className="text-[10px] text-[#5C615D]">Brokket-style rapid listing • first 5 free</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowIntakeModal(false)}
              className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E]"
              aria-label="Close intake modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 bg-[#E5F3EC]/50 border border-[#AFD5C6] rounded-xl flex items-center space-x-2 text-xs">
            <Gift className="w-4 h-4 text-[#0E7A55] shrink-0" />
            <span className="text-[#0A6346] font-medium">
              <strong>Pilot Benefit Active:</strong> This listing uses 1 of your {pilotFreeRemaining} remaining free quota (₹0 fee).
            </span>
          </div>

          {intakeError && (
            <div role="alert" className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {intakeError}
            </div>
          )}

          <form onSubmit={onFastIntakeSubmit} className="space-y-3.5 text-xs">
            <div>
              <label htmlFor="intake-title" className="block font-semibold text-[#1D1F1E] mb-1">
                Property Headline / Project Name *
              </label>
              <input
                id="intake-title"
                type="text"
                required
                placeholder="e.g. 3BHK Premium Residence with Sea/Marina View"
                value={intakeForm.title}
                onChange={(e) => setIntakeForm((f) => ({ ...f, title: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="intake-country" className="block font-semibold text-[#1D1F1E] mb-1">
                  Country *
                </label>
                <select
                  id="intake-country"
                  value={intakeForm.country_code}
                  onChange={(e) => onCountryChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                >
                  <option value="AE">UAE (Dubai)</option>
                  <option value="IN">India (Mumbai / BLR)</option>
                  <option value="GB">United Kingdom (London)</option>
                </select>
              </div>
              <div>
                <label htmlFor="intake-city" className="block font-semibold text-[#1D1F1E] mb-1">
                  City / Hub *
                </label>
                <input
                  id="intake-city"
                  type="text"
                  required
                  value={intakeForm.city}
                  onChange={(e) => setIntakeForm((f) => ({ ...f, city: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="intake-society" className="block font-semibold text-[#1D1F1E] mb-1">
                  Locality / Society / Building
                </label>
                <input
                  id="intake-society"
                  type="text"
                  placeholder="e.g. Dubai Marina / Bandra West"
                  value={intakeForm.society_name}
                  onChange={(e) => setIntakeForm((f) => ({ ...f, society_name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>
              <div>
                <label htmlFor="intake-type" className="block font-semibold text-[#1D1F1E] mb-1">
                  Property Type
                </label>
                <select
                  id="intake-type"
                  value={intakeForm.property_type}
                  onChange={(e) => setIntakeForm((f) => ({ ...f, property_type: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                >
                  <option value="apartment">Apartment / Flat</option>
                  <option value="builder_floor">Builder Floor</option>
                  <option value="villa">Luxury Villa</option>
                  <option value="penthouse">Penthouse</option>
                  <option value="plot">Plot / Land</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="intake-price" className="block font-semibold text-[#1D1F1E] mb-1">
                  Price *
                </label>
                <input
                  id="intake-price"
                  type="number"
                  min={1}
                  required
                  value={intakeForm.asking_price}
                  onChange={(e) => setIntakeForm((f) => ({ ...f, asking_price: Number(e.target.value) }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>
              <div>
                <label htmlFor="intake-currency" className="block font-semibold text-[#1D1F1E] mb-1">
                  Currency *
                </label>
                <select
                  id="intake-currency"
                  value={intakeForm.currency}
                  onChange={(e) => setIntakeForm((f) => ({ ...f, currency: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                >
                  <option value="AED">AED (د.إ)</option>
                  <option value="INR">INR (₹)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
              <div>
                <label htmlFor="intake-area" className="block font-semibold text-[#1D1F1E] mb-1">
                  Carpet Sqft *
                </label>
                <input
                  id="intake-area"
                  type="number"
                  min={50}
                  required
                  value={intakeForm.carpet_area_sqft}
                  onChange={(e) => setIntakeForm((f) => ({ ...f, carpet_area_sqft: Number(e.target.value) }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="intake-beds" className="block font-semibold text-[#1D1F1E] mb-1">
                  Bedrooms
                </label>
                <input
                  id="intake-beds"
                  type="number"
                  min={0}
                  max={10}
                  value={intakeForm.bedrooms}
                  onChange={(e) => setIntakeForm((f) => ({ ...f, bedrooms: Number(e.target.value) }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>
              <div>
                <label htmlFor="intake-baths" className="block font-semibold text-[#1D1F1E] mb-1">
                  Bathrooms
                </label>
                <input
                  id="intake-baths"
                  type="number"
                  min={0}
                  max={10}
                  value={intakeForm.bathrooms}
                  onChange={(e) => setIntakeForm((f) => ({ ...f, bathrooms: Number(e.target.value) }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>
              <div>
                <label htmlFor="intake-rera" className="block font-semibold text-[#1D1F1E] mb-1">
                  RERA ID (if registered)
                </label>
                <input
                  id="intake-rera"
                  type="text"
                  placeholder="e.g. P518000452"
                  value={intakeForm.rera_id}
                  onChange={(e) => setIntakeForm((f) => ({ ...f, rera_id: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="intake-image" className="block font-semibold text-[#1D1F1E] mb-1">
                Property Photo / Image URL
              </label>
              <div className="flex gap-2">
                <input
                  id="intake-image"
                  type="url"
                  placeholder="https://images.unsplash.com/photo-..."
                  value={intakeForm.image_url}
                  onChange={(e) => setIntakeForm((f) => ({ ...f, image_url: e.target.value }))}
                  className="flex-1 px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
                {intakeForm.image_url ? (
                  <img
                    src={intakeForm.image_url}
                    alt="Property preview"
                    className="w-10 h-10 rounded-lg object-cover border border-[#E8E6E1] shrink-0"
                  />
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                <span className="text-[11px] text-[#5C615D]">Quick presets:</span>
                <button
                  type="button"
                  onClick={() => setIntakeForm((f) => ({ ...f, image_url: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80' }))}
                  className="text-[10px] px-2 py-0.5 rounded-md bg-[#FFFFFF] border border-[#D4D0C7] hover:border-[#0E7A55] text-[#4A4F4C] hover:text-[#0E7A55] font-semibold"
                >
                  Dubai Marina
                </button>
                <button
                  type="button"
                  onClick={() => setIntakeForm((f) => ({ ...f, image_url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80' }))}
                  className="text-[10px] px-2 py-0.5 rounded-md bg-[#FFFFFF] border border-[#D4D0C7] hover:border-[#0E7A55] text-[#4A4F4C] hover:text-[#0E7A55] font-semibold"
                >
                  Modern Villa
                </button>
                <button
                  type="button"
                  onClick={() => setIntakeForm((f) => ({ ...f, image_url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80' }))}
                  className="text-[10px] px-2 py-0.5 rounded-md bg-[#FFFFFF] border border-[#D4D0C7] hover:border-[#0E7A55] text-[#4A4F4C] hover:text-[#0E7A55] font-semibold"
                >
                  Luxury Penthouse
                </button>
              </div>
            </div>

            <div className="p-3 bg-[#FDF2E2]/70 border border-[#EBD3A8] rounded-xl flex items-start space-x-2.5">
              <input
                id="intake-sponsor"
                type="checkbox"
                checked={intakeForm.is_sponsored}
                onChange={(e) => setIntakeForm((f) => ({ ...f, is_sponsored: e.target.checked }))}
                className="mt-0.5 rounded text-[#0E7A55] focus:ring-[#0E7A55]"
              />
              <div className="text-xs text-[#8A5200]">
                <label htmlFor="intake-sponsor" className="font-bold cursor-pointer block">
                  Bid for Featured Top-of-Feed Slot (Pilot Preview)
                </label>
                <p className="mt-0.5 text-[11px] text-[#8A5200]/90">
                  Listing displays a transparent <code>SPONSORED</code> badge. Organic trust verification score remains 100% independent.
                </p>
                <div className="mt-2 p-2 bg-[#FFF9F0] border border-[#F0D5AC] rounded-lg text-[11px] text-[#A64B00] font-medium">
                  ⚠️ <strong>Notice:</strong> Bid &amp; promotion fees are strictly <u>non-refundable</u> (ye paise wapas nahi aayenge). Placement does not alter legal verification scores.
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={() => setShowIntakeModal(false)}
                className="px-4 py-2 rounded-xl border border-[#D4D0C7] text-[#4A4F4C] hover:bg-[#F7F6F3] font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={intakeLoading}
                className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-bold flex items-center space-x-1.5 shadow-md shadow-[#0E7A55]/15 disabled:opacity-50"
              >
                {intakeLoading ? (
                  <span>Publishing…</span>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Publish (0 Fee)</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    )}
  </>
);
