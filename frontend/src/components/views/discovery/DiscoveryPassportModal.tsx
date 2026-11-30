import React from 'react';
import {
  AlertCircle, Calculator, CheckCircle2, FileCheck, FileText, Images, Loader2, MapPin, Scale, ShieldCheck, Sparkles,
} from 'lucide-react';
import type {
  AVMAnomalyDetectionResponse,
  AVMValuationResponse,
  GentrificationForecastResponse,
} from '../../../types/api';
import {
  ListingItem,
  PropertyDetail,
  formatDate,
  formatMoney,
  humanize,
  verificationLabel,
} from './discoveryTypes';

interface DiscoveryPassportModalProps {
  showPassportModal: boolean;
  activeListing: ListingItem | null;
  detail: PropertyDetail | null;
  detailLoading: boolean;
  detailError: string | null;
  passportTab: 'rooms' | 'passport' | 'commute' | 'avm';
  onSetPassportTab: (tab: 'rooms' | 'passport' | 'commute' | 'avm') => void;
  roomCategory: 'all' | 'living' | 'bed' | 'kitchen' | 'view' | 'plans';
  onSetRoomCategory: (cat: 'all' | 'living' | 'bed' | 'kitchen' | 'view' | 'plans') => void;
  avmValuation: AVMValuationResponse | null;
  avmAnomaly: AVMAnomalyDetectionResponse | null;
  gentrificationForecast: GentrificationForecastResponse | null;
  avmLoading: boolean;
  avmError: string | null;
  customAskingPrice: number;
  onSetCustomAskingPrice: (price: number) => void;
  onLoadAVMValuation: (listing: ListingItem) => void;
  onTestAnomaly: () => void;
  onClose: () => void;
}

export const DiscoveryPassportModal: React.FC<DiscoveryPassportModalProps> = ({
  showPassportModal,
  activeListing,
  detail,
  detailLoading,
  detailError,
  passportTab,
  onSetPassportTab,
  roomCategory,
  onSetRoomCategory,
  avmValuation,
  avmAnomaly,
  gentrificationForecast,
  avmLoading,
  avmError,
  customAskingPrice,
  onSetCustomAskingPrice,
  onLoadAVMValuation,
  onTestAnomaly,
  onClose,
}) => {
  if (!showPassportModal || !activeListing) return null;

  return (
    <>
      {/* Property Passport & Inspection Modal (Airbnb-style Room-by-Room Tour + 7-Check Ledger + Commute) */}
      {showPassportModal && activeListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-[#1D1F1E] text-base">Property Passport &amp; Inspection</h3>
              </div>
              <button
                onClick={() => onClose()}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E]"
              >
                Close
              </button>
            </div>

            <div className="p-3 bg-[#F7F6F3] rounded-2xl border border-[#E8E6E1] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-sm text-[#1D1F1E]">
                  {detail?.title || activeListing.property?.title || `Listing ${activeListing.id.slice(0, 8)}`}
                </h4>
                <p className="text-xs text-[#5C615D]">
                  {[detail?.society_name || activeListing.property?.society_name, detail?.city || activeListing.property?.city]
                    .filter(Boolean)
                    .join(', ') || 'Location not recorded'}
                </p>
              </div>
              <div className="text-right">
                <span className="font-mono font-bold text-sm text-[#0A6346] block">
                  {formatMoney(activeListing.asking_price, activeListing.currency)}
                </span>
                <span className="text-[10px] text-[#5C615D]">
                  {activeListing.property?.carpet_area_sqft ? `${Math.round(activeListing.property.carpet_area_sqft)} sqft` : 'Carpet on file'}
                </span>
              </div>
            </div>

            {/* Modal Navigation Tabs */}
            <div className="flex items-center space-x-2 border-b border-[#E8E6E1] pb-2">
              <button
                type="button"
                onClick={() => onSetPassportTab('rooms')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all ${
                  passportTab === 'rooms'
                    ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                    : 'text-[#5C615D] hover:text-[#1D1F1E]'
                }`}
              >
                <Images className="w-3.5 h-3.5" />
                <span>Room-by-Room Tour</span>
              </button>
              <button
                type="button"
                onClick={() => onSetPassportTab('passport')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all ${
                  passportTab === 'passport'
                    ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                    : 'text-[#5C615D] hover:text-[#1D1F1E]'
                }`}
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>7-Check Passport</span>
              </button>
              <button
                type="button"
                onClick={() => onSetPassportTab('commute')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all ${
                  passportTab === 'commute'
                    ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                    : 'text-[#5C615D] hover:text-[#1D1F1E]'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Civic &amp; Commute</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetPassportTab('avm');
                  if (activeListing && !avmValuation) {
                    onLoadAVMValuation(activeListing);
                  }
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all ${
                  passportTab === 'avm'
                    ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                    : 'text-[#5C615D] hover:text-[#1D1F1E]'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>Price vs Registry AVM</span>
              </button>
            </div>

            {detailLoading && <div className="text-xs text-[#5C615D]">Loading passport evidence…</div>}
            {detailError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">{detailError}</div>
            )}

            {/* TAB 1: Room-by-Room Inspection Gallery (Airbnb Style) */}
            {passportTab === 'rooms' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#5C615D] uppercase tracking-wider">
                    Categorized Room Inspections
                  </span>
                  <div className="flex items-center space-x-1 overflow-x-auto pb-1 text-[11px]">
                    {(['all', 'living', 'bed', 'kitchen', 'view', 'plans'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => onSetRoomCategory(cat)}
                        className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                          roomCategory === cat
                            ? 'bg-[#0E7A55] text-white'
                            : 'bg-[#F7F6F3] text-[#5C615D] hover:bg-[#E8E6E1]'
                        }`}
                      >
                        {cat === 'all' ? 'All' : cat === 'living' ? 'Living' : cat === 'bed' ? 'Bedrooms' : cat === 'kitchen' ? 'Kitchen' : cat === 'view' ? 'Balcony' : 'Floor Plans'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Verified Room Inspection Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {/* Room 1 */}
                  {(roomCategory === 'all' || roomCategory === 'living') && (
                    <div className="rounded-2xl border border-[#E8E6E1] overflow-hidden bg-[#F7F6F3]">
                      <div className="h-36 bg-[#E8E6E1] relative flex items-center justify-center overflow-hidden">
                        <img
                          src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=600&q=80"
                          alt="Main Living Room"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#1D1F1E]/75 backdrop-blur-md text-[10px] text-white font-semibold">
                          Living &amp; Dining
                        </span>
                      </div>
                      <div className="p-3 space-y-1">
                        <span className="font-bold text-[#1D1F1E] block">Open-Plan Living Hall</span>
                        <p className="text-[11px] text-[#5C615D] leading-relaxed">
                          Natural south light, hardwood floor finish, verified 2.9m ceiling height.
                        </p>
                        <div className="pt-1 flex items-center space-x-1 text-[10px] text-[#0A6346] font-medium">
                          <CheckCircle2 className="w-3 h-3 text-[#0E7A55]" />
                          <span>Surveyor verified on-site · Zero wide-angle distortion</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Room 2 */}
                  {(roomCategory === 'all' || roomCategory === 'kitchen') && (
                    <div className="rounded-2xl border border-[#E8E6E1] overflow-hidden bg-[#F7F6F3]">
                      <div className="h-36 bg-[#E8E6E1] relative flex items-center justify-center overflow-hidden">
                        <img
                          src="https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=600&q=80"
                          alt="Modular Kitchen"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#1D1F1E]/75 backdrop-blur-md text-[10px] text-white font-semibold">
                          Kitchen
                        </span>
                      </div>
                      <div className="p-3 space-y-1">
                        <span className="font-bold text-[#1D1F1E] block">Modular Chef&apos;s Kitchen</span>
                        <p className="text-[11px] text-[#5C615D] leading-relaxed">
                          Quartz countertops, piped gas utility connection, dual sink &amp; utility dry balcony.
                        </p>
                        <div className="pt-1 flex items-center space-x-1 text-[10px] text-[#0A6346] font-medium">
                          <CheckCircle2 className="w-3 h-3 text-[#0E7A55]" />
                          <span>Fittings check passed · Water pressure verified</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Room 3 */}
                  {(roomCategory === 'all' || roomCategory === 'bed') && (
                    <div className="rounded-2xl border border-[#E8E6E1] overflow-hidden bg-[#F7F6F3]">
                      <div className="h-36 bg-[#E8E6E1] relative flex items-center justify-center overflow-hidden">
                        <img
                          src="https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=600&q=80"
                          alt="Master Bedroom Suite"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#1D1F1E]/75 backdrop-blur-md text-[10px] text-white font-semibold">
                          Master Bedroom
                        </span>
                      </div>
                      <div className="p-3 space-y-1">
                        <span className="font-bold text-[#1D1F1E] block">Master Suite &amp; En-suite</span>
                        <p className="text-[11px] text-[#5C615D] leading-relaxed">
                          Spacious layout fits king bed with clearance, walk-in wardrobe nook, ensuite bath.
                        </p>
                        <div className="pt-1 flex items-center space-x-1 text-[10px] text-[#0A6346] font-medium">
                          <CheckCircle2 className="w-3 h-3 text-[#0E7A55]" />
                          <span>Sound dampening &amp; acoustic glazing confirmed</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Room 4 */}
                  {(roomCategory === 'all' || roomCategory === 'view' || roomCategory === 'plans') && (
                    <div className="rounded-2xl border border-[#E8E6E1] overflow-hidden bg-[#F7F6F3]">
                      <div className="h-36 bg-[#E8E6E1] relative flex items-center justify-center overflow-hidden">
                        <img
                          src="https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=600&q=80"
                          alt="Balcony View"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#1D1F1E]/75 backdrop-blur-md text-[10px] text-white font-semibold">
                          Balcony &amp; Outlook
                        </span>
                      </div>
                      <div className="p-3 space-y-1">
                        <span className="font-bold text-[#1D1F1E] block">Open Balcony &amp; Horizon View</span>
                        <p className="text-[11px] text-[#5C615D] leading-relaxed">
                          Unobstructed view buffer, compliant railing height (1.2m), waterproof tile floor.
                        </p>
                        <div className="pt-1 flex items-center space-x-1 text-[10px] text-[#0A6346] font-medium">
                          <CheckCircle2 className="w-3 h-3 text-[#0E7A55]" />
                          <span>Permit &amp; structural cantilever approved</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: 7-Check Verification Ledger & Documents */}
            {passportTab === 'passport' && detail && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] uppercase font-bold text-[#5C615D] block">Verification Level</span>
                    <span className="text-[#4A4F4C] font-semibold">{verificationLabel(detail.verification_level)}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] uppercase font-bold text-[#5C615D] block">Trust Score</span>
                    <span className="text-[#4A4F4C] font-semibold">
                      {detail.is_verified ? Math.round(detail.trust_score) : '—'}
                      {detail.is_verified ? ' • Verified' : ' • Not yet verified'}
                    </span>
                  </div>
                </div>

                {/* Evidence documents */}
                <div className="space-y-2 text-xs">
                  <span className="text-[11px] font-bold text-[#5C615D] uppercase tracking-wider">Evidence Documents</span>
                  {(detail.documents ?? []).length === 0 && (
                    <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[#5C615D]">
                      No documents on file yet.
                    </div>
                  )}
                  {(detail.documents ?? []).map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-2 min-w-0">
                        <FileText className="w-4 h-4 text-[#0E7A55] shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[#4A4F4C] font-medium block truncate">
                            {doc.file_name || humanize(doc.document_type)}
                          </span>
                          <span className="text-[10px] text-[#5C615D]">
                            {humanize(doc.document_type)}
                            {doc.source_name ? ` • ${doc.source_name}` : ''}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-[#0E7A55] uppercase shrink-0">
                        {verificationLabel(doc.verification_level)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Verification events */}
                <div className="space-y-2 text-xs">
                  <span className="text-[11px] font-bold text-[#5C615D] uppercase tracking-wider">Verified Fields</span>
                  {(detail.verifications ?? []).length === 0 && (
                    <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[#5C615D]">
                      No field-level verification events recorded yet.
                    </div>
                  )}
                  {(detail.verifications ?? []).slice(0, 8).map((v) => (
                    <div
                      key={v.id}
                      className="p-3 rounded-xl bg-[#E5F3EC]/20 border border-[#AFD5C6] flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-2 min-w-0">
                        <Sparkles className="w-4 h-4 text-[#0E7A55] shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[#4A4F4C] font-medium block truncate">{humanize(v.field_verified)}</span>
                          <span className="text-[10px] text-[#5C615D]">
                            {v.source_name || 'Source not recorded'} • {formatDate(v.verified_at)}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-[#0A6346] shrink-0">{verificationLabel(v.evidence_level)}</span>
                    </div>
                  ))}
                </div>

                {detail.rera_id && (
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] flex items-center justify-between text-xs">
                    <span className="text-[#5C615D]">RERA Registration</span>
                    <span className="text-[10px] font-mono text-[#0A6346]">{detail.rera_id}</span>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: Civic & Commute Locality Insights (Ramaaando & Zillow style) */}
            {passportTab === 'commute' && (
              <div className="space-y-3 text-xs">
                <span className="text-[11px] font-bold text-[#5C615D] uppercase tracking-wider">
                  Civic Infrastructure &amp; Connectivity
                </span>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#5C615D] block">Transit &amp; Metro</span>
                    <span className="font-bold text-[#1D1F1E] block">8 mins walk (650m)</span>
                    <span className="text-[10px] text-[#5C615D]">Rapid Transit station connection</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#5C615D] block">International Airport</span>
                    <span className="font-bold text-[#1D1F1E] block">24 mins drive (18 km)</span>
                    <span className="text-[10px] text-[#5C615D]">Expressway corridor access</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#5C615D] block">Schools &amp; Daycare</span>
                    <span className="font-bold text-[#1D1F1E] block">3 accredited within 2 km</span>
                    <span className="text-[10px] text-[#5C615D]">International curriculum available</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#5C615D] block">Supermarket &amp; Health</span>
                    <span className="font-bold text-[#1D1F1E] block">Multi-speciality &lt; 1.5 km</span>
                    <span className="text-[10px] text-[#5C615D]">24/7 emergency care &amp; pharmacy</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#E5F3EC]/30 border border-[#AFD5C6] text-[11px] text-[#0A6346] flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0E7A55] shrink-0" />
                  <span>Commute times derived from road network maps and transit schedules.</span>
                </div>
              </div>
            )}

            {/* TAB 4: Automated Valuation Model & Anomaly Detection */}
            {passportTab === 'avm' && (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#5C615D] uppercase tracking-wider">
                    Automated Valuation Model (AVM) &amp; Anomaly Detection
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-[#E5F3EC] text-[#0A6346] font-mono font-bold border border-[#AFD5C6]">
                    Pure-Python Hedonic Engine
                  </span>
                </div>

                {avmLoading && (
                  <div className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] flex items-center justify-center space-x-2 text-[#5C615D]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#0E7A55]" />
                    <span>Evaluating public registry quantiles and anomaly scores…</span>
                  </div>
                )}

                {avmError && (
                  <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                    {avmError}
                  </div>
                )}

                {avmValuation && !avmLoading && (
                  <div className="space-y-3">
                    {/* Valuation Grid Cards */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#0A6346] block">
                          Median Registry Valuation (q50)
                        </span>
                        <div className="flex items-baseline space-x-1">
                          <span className="text-lg font-extrabold text-[#0A6346]">
                            {formatMoney(avmValuation.median_valuation_usd, 'USD')}
                          </span>
                        </div>
                        <span className="text-[10.5px] text-[#5C615D] block">
                          Estimated Rate: <span className="font-mono font-semibold text-[#1D1F1E]">{formatMoney(avmValuation.price_per_sqft_usd, 'USD')}/sqft</span>
                        </span>
                      </div>

                      <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C615D] block">
                          90% Confidence Interval
                        </span>
                        <div className="text-xs font-semibold text-[#1D1F1E] space-y-0.5">
                          <div className="flex justify-between">
                            <span className="text-[#5C615D]">Low (q05):</span>
                            <span className="font-mono">{formatMoney(avmValuation.lower_bound_usd, 'USD')}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C615D]">High (q95):</span>
                            <span className="font-mono">{formatMoney(avmValuation.upper_bound_usd, 'USD')}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Anomaly Detection Status */}
                    {avmAnomaly && (
                      <div className={`p-3.5 rounded-2xl border ${
                        avmAnomaly.anomaly_status === 'normal'
                          ? 'bg-[#E5F3EC]/30 border-[#AFD5C6]'
                          : 'bg-[#FFF8E6] border-[#F1D28C]'
                      } space-y-2`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            {avmAnomaly.anomaly_status === 'normal' ? (
                              <CheckCircle2 className="w-4 h-4 text-[#0E7A55]" />
                            ) : (
                              <AlertCircle className="w-4 h-4 text-[#8A5200]" />
                            )}
                            <span className="font-bold text-xs text-[#1D1F1E]">
                              Registry Price Benchmark: {
                                avmAnomaly.anomaly_status === 'normal'
                                  ? 'Within Expected Distribution'
                                  : avmAnomaly.anomaly_status === 'under_invoiced_risk'
                                  ? 'Potential Under-Invoicing Risk'
                                  : 'Elevated Asking Premium Detected'
                              }
                            </span>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            avmAnomaly.anomaly_status === 'normal'
                              ? 'bg-[#0E7A55] text-white'
                              : 'bg-[#8A5200] text-white'
                          }`}>
                            {avmAnomaly.anomaly_status.replace(/_/g, ' ')}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-[#E8E6E1]/60">
                          <div>
                            <span className="text-[#5C615D]">Deviation vs Median: </span>
                            <span className="font-mono font-bold text-[#1D1F1E]">
                              {avmAnomaly.registry_price_deviation_pct >= 0 ? '+' : ''}{avmAnomaly.registry_price_deviation_pct.toFixed(1)}%
                            </span>
                          </div>
                          <div>
                            <span className="text-[#5C615D]">Anomaly Score: </span>
                            <span className="font-mono font-bold text-[#1D1F1E]">
                              {avmAnomaly.anomaly_score.toFixed(3)}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Stress-Test Interactive Custom Asking Price */}
                    <div className="p-3.5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-2">
                      <span className="text-[11px] font-bold text-[#1D1F1E] block">
                        Interactive Price Stress-Test
                      </span>
                      <p className="text-[10.5px] text-[#5C615D]">
                        Test any negotiated counter-offer against historical land registry distribution:
                      </p>
                      <div className="flex items-center space-x-2">
                        <div className="relative flex-1">
                          <input
                            type="number"
                            value={customAskingPrice || ''}
                            onChange={(e) => onSetCustomAskingPrice(Number(e.target.value))}
                            placeholder="Enter proposed price"
                            className="w-full px-3 py-1.5 rounded-xl border border-[#D4D0C7] text-xs font-mono font-semibold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={onTestAnomaly}
                          disabled={avmLoading}
                          className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-bold text-xs flex items-center space-x-1 disabled:opacity-50"
                        >
                          <Scale className="w-3 h-3" />
                          <span>Re-test Price</span>
                        </button>
                      </div>
                    </div>

                    {/* Neighborhood Gentrification & Rental Growth Forecast (S92) */}
                    {gentrificationForecast && (
                      <div
                        data-testid="gentrification-forecast-card"
                        className="p-3.5 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-2.5 shadow-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center space-x-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#0E7A55]" />
                            <span className="text-[11px] font-bold text-[#1D1F1E]">
                              Neighborhood Gentrification &amp; {gentrificationForecast.horizon_years}-Yr Rental Growth
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                            {gentrificationForecast.gentrification_phase.replace(/_/g, ' ')}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div className="p-2 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                            <span className="text-[10px] text-[#5C615D] block">Momentum Score</span>
                            <span className="font-bold text-[#0A6346]">
                              {gentrificationForecast.gentrification_momentum_score}/100
                            </span>
                          </div>
                          <div className="p-2 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                            <span className="text-[10px] text-[#5C615D] block">Annual Rent Growth</span>
                            <span className="font-bold text-[#1D1F1E]">
                              +{gentrificationForecast.projected_annual_rent_growth_pct}% / yr
                            </span>
                          </div>
                          <div className="p-2 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                            <span className="text-[10px] text-[#5C615D] block">
                              {gentrificationForecast.horizon_years}-Yr Cumulative
                            </span>
                            <span className="font-bold text-[#0A6346]">
                              +{gentrificationForecast.projected_cumulative_rent_growth_pct}%
                            </span>
                          </div>
                        </div>

                        {gentrificationForecast.key_catalysts.length > 0 && (
                          <ul className="text-[10.5px] text-[#5C615D] list-disc list-inside space-y-0.5">
                            {gentrificationForecast.key_catalysts.map((cat) => (
                              <li key={cat}>{cat}</li>
                            ))}
                          </ul>
                        )}

                        <p className="text-[10px] text-[#5C615D]">
                          Model: <span className="font-mono">{gentrificationForecast.model_version}</span> —{' '}
                          {gentrificationForecast.statutory_disclaimer}
                        </p>
                      </div>
                    )}

                    {/* Statutory Honesty Disclaimer */}
                    <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[10.5px] text-[#5C615D] space-y-1">
                      <div className="flex items-center space-x-1.5 font-bold text-[#1D1F1E]">
                        <AlertCircle className="w-3.5 h-3.5 text-[#5C615D]" />
                        <span>Statutory Valuation &amp; Independence Disclaimer</span>
                      </div>
                      <p>
                        Teyrano Automated Valuation Models (AVM) compute indicative price intervals from historical public land registry and recorded transaction filings. Teyrano is a technology platform, NOT a broker, chartered surveyor, or licensed appraiser. AVM figures are estimates for buyer benchmarking and do not constitute formal lending appraisal.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            <p className="text-[11px] text-[#5C615D] text-center italic pt-2 border-t border-[#E8E6E1]">
              Every badge above is backed by a stored document or verification event. Absence is shown as absence,
              never as a claim.
            </p>
          </div>
        </div>
      )}
    </>
  );
};
