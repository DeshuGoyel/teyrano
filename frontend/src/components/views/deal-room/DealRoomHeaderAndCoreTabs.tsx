import React from 'react';
import {
  FileText,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Upload,
  UserCheck,
  Send,
  Handshake,
  Landmark,
  Lock,
  Download,
  Scale,
  RefreshCw,
  FileCheck,
  PenTool,
  Key,
  TrendingUp,
  Plane,
} from 'lucide-react';
import { humanize, formatMoney, formatBytes, formatDate, formatDateTime } from './dealRoomFormatters';
import { DealRoom, DealRoomDetail, DealRoomTab, STAGE_LABEL, STAGE_ORDER } from './DealRoomTypes';

interface DeskTabsProps {
  activeTab: DealRoomTab;
  setActiveTab: (tab: DealRoomTab) => void;
  offersCount: number;
  conveyanceCount: number;
  detail: DealRoomDetail | null;
  isTabVisibleInJourney: (tabKey: string) => boolean;
}

export const DealRoomDeskTabs: React.FC<DeskTabsProps> = ({
  activeTab,
  setActiveTab,
  offersCount,
  conveyanceCount,
  detail,
  isTabVisibleInJourney,
}) => {
  const tabCls = (key: DealRoomTab) =>
    `py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
      activeTab === key
        ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
        : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
    }`;

  return (
    <div className="flex items-center space-x-2 border-b border-[#E8E6E1] pb-2 overflow-x-auto">
      {isTabVisibleInJourney('offers') && (
        <button onClick={() => setActiveTab('offers')} className={tabCls('offers')}>
          <Handshake className="w-3.5 h-3.5" />
          <span>Offers &amp; Negotiation ({offersCount})</span>
        </button>
      )}
      {isTabVisibleInJourney('escrow') && (
        <button
          type="button"
          data-testid="tab-escrow"
          onClick={() => setActiveTab('escrow')}
          aria-label="Milestone Tracker"
          className={tabCls('escrow')}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Escrow Milestone Tracker</span>
        </button>
      )}
      {isTabVisibleInJourney('conveyancing') && (
        <button
          type="button"
          data-testid="tab-conveyancing"
          onClick={() => setActiveTab('conveyancing')}
          aria-label="Legal & Title Desk"
          className={tabCls('conveyancing')}
        >
          <Scale className="w-3.5 h-3.5" />
          <span>Legal &amp; Title Desk ({conveyanceCount})</span>
        </button>
      )}
      {detail && (
        <>
          {isTabVisibleInJourney('milestones') && (
            <button
              onClick={() => setActiveTab('milestones')}
              aria-label="Transaction Milestones"
              className={tabCls('milestones')}
            >
              <FileCheck className="w-3.5 h-3.5" />
              <span>Stage Milestones &amp; Checklist</span>
            </button>
          )}
          {isTabVisibleInJourney('documents') && (
            <button onClick={() => setActiveTab('documents')} className={tabCls('documents')}>
              <FileText className="w-3.5 h-3.5" />
              <span>Documents ({detail.documents.length})</span>
            </button>
          )}
          {isTabVisibleInJourney('chat') && (
            <button
              onClick={() => setActiveTab('chat')}
              aria-label="Deal Room Audit Feed"
              className={tabCls('chat')}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Deal Room Audit Feed</span>
            </button>
          )}
          {isTabVisibleInJourney('closing') && (
            <button
              type="button"
              data-testid="tab-closing"
              onClick={() => setActiveTab('closing')}
              aria-label="Closing & Deeds"
              className={tabCls('closing')}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>Closing Deeds &amp; Notary</span>
            </button>
          )}
          {isTabVisibleInJourney('possession') && (
            <button
              type="button"
              data-testid="tab-possession"
              onClick={() => setActiveTab('possession')}
              aria-label="Possession & Handover"
              className={tabCls('possession')}
            >
              <Key className="w-3.5 h-3.5" />
              <span>Possession &amp; Handover Desk</span>
            </button>
          )}
          {isTabVisibleInJourney('asset_management') && (
            <button
              type="button"
              data-testid="tab-asset-management"
              onClick={() => setActiveTab('asset_management')}
              aria-label="Rental Yield & Asset Desk"
              className={tabCls('asset_management')}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Rental Yield &amp; Asset Desk</span>
            </button>
          )}
          {isTabVisibleInJourney('repatriation') && (
            <button
              type="button"
              data-testid="tab-repatriation"
              onClick={() => setActiveTab('repatriation')}
              aria-label="Repatriation & Tax Desk"
              className={tabCls('repatriation')}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>Repatriation &amp; Tax Desk</span>
            </button>
          )}
          {isTabVisibleInJourney('succession') && (
            <button
              type="button"
              data-testid="tab-succession"
              onClick={() => setActiveTab('succession')}
              aria-label="Estate & Succession Desk"
              className={tabCls('succession')}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Estate &amp; Succession Desk</span>
            </button>
          )}
          {isTabVisibleInJourney('passport') && (
            <button
              onClick={() => setActiveTab('passport')}
              aria-label="Digital Property Passport & Master Dossier"
              className={tabCls('passport')}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Digital Property Passport</span>
            </button>
          )}
          {isTabVisibleInJourney('tourism') && (
            <button
              onClick={() => setActiveTab('tourism')}
              aria-label="Holiday Home & Tourism Permit Desk"
              className={tabCls('tourism')}
            >
              <Plane className="w-3.5 h-3.5" />
              <span>Tourism Permit Desk</span>
            </button>
          )}
          {isTabVisibleInJourney('refinancing') && (
            <button
              onClick={() => setActiveTab('refinancing')}
              aria-label="Mortgage Refinancing Desk"
              className={tabCls('refinancing')}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refinancing Desk</span>
            </button>
          )}
        </>
      )}
    </div>
  );
};

interface CommonBannerProps {
  rooms: DealRoom[];
  selectedId: string | null;
  setSelectedId: (id: string) => void;
  detail: DealRoomDetail | null;
  detailLoading: boolean;
  buyerName?: string;
  sellerName?: string;
  currentIndex: number;
  onViewEscrow: () => void;
}

export const DealRoomCommonBanner: React.FC<CommonBannerProps> = ({
  rooms,
  selectedId,
  setSelectedId,
  detail,
  detailLoading,
  buyerName,
  sellerName,
  currentIndex,
  onViewEscrow,
}) => (
  <div className="space-y-4">
    {rooms.length > 1 && (
      <div className="flex flex-wrap items-center gap-2">
        {rooms.map((r) => (
          <button
            key={r.id}
            onClick={() => setSelectedId(r.id)}
            className={`py-1.5 px-3 rounded-xl text-[11px] font-semibold border transition-all ${
              r.id === selectedId
                ? 'bg-[#0E7A55] text-white border-[#0E7A55] shadow-md shadow-[#0E7A55]/10'
                : 'bg-[#F7F6F3] text-[#4A4F4C] border-[#E8E6E1] hover:border-[#AFD5C6]'
            }`}
          >
            #{r.id.slice(0, 8)} • {humanize(r.current_stage)}
          </button>
        ))}
      </div>
    )}

    {detailLoading && !detail && <div className="text-xs text-[#5C615D]">Loading deal room…</div>}

    {rooms.length === 0 && !detail && (
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-8 text-center space-y-2 shadow-xl">
        <Lock className="w-6 h-6 text-[#5C615D] mx-auto" />
        <h3 className="text-sm font-bold text-[#4A4F4C]">No active deal rooms opened</h3>
        <p className="text-xs text-[#5C615D] max-w-md mx-auto">
          Once a seller accepts a buyer&apos;s digital offer, this space opens the 5-stage licensed escrow schedule.
        </p>
      </div>
    )}

    {detail && (
      <div className="space-y-4">
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-lg space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase tracking-wider">
                  Deal Room #{detail.id.slice(0, 8)}
                </span>
                <span className="text-xs text-[#5C615D]">Stage: {humanize(detail.current_stage)}</span>
                {!detail.is_active && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F7F6F3] text-[#4A4F4C] font-bold uppercase">
                    Closed
                  </span>
                )}
              </div>
              <h2 className="text-2xl font-extrabold font-display tracking-tight text-[#1D1F1E] mt-1">
                Transaction Room · Listing {detail.listing_id.slice(0, 8)}
              </h2>
              <p className="text-xs text-[#5C615D]">
                Buyer: {buyerName || detail.buyer_id.slice(0, 8)} • Seller: {sellerName || detail.seller_id.slice(0, 8)}
              </p>
            </div>

            <div className="flex items-center space-x-4 bg-[#F7F6F3] p-3 rounded-2xl border border-[#E8E6E1]">
              <div>
                <span className="text-[10px] uppercase font-bold text-[#5C615D] block">Agreed Deal Value</span>
                <span className="text-xl font-extrabold text-[#1D1F1E]">
                  {formatMoney(detail.agreed_price, detail.currency)}
                </span>
              </div>
              <div className="border-l border-[#E8E6E1] pl-4">
                <span className="text-[10px] uppercase font-bold text-[#0E7A55] block">Earnest Money</span>
                <span className="text-sm font-bold text-[#0A6346]">
                  {formatMoney(detail.earnest_money_amount, detail.currency)}
                </span>
                <span className="block text-[10px] text-[#5C615D]">
                  {detail.earnest_money_status ? humanize(detail.earnest_money_status) : 'Not recorded'}
                </span>
                <button
                  onClick={onViewEscrow}
                  className="mt-1 text-[11px] font-bold text-[#0E7A55] hover:text-[#0A6346] underline flex items-center space-x-1"
                >
                  <span>View Escrow Tracker</span>
                </button>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-center text-xs">
              {STAGE_ORDER.map((stage, i) => {
                const status =
                  currentIndex >= STAGE_ORDER.length || i < currentIndex
                    ? 'done'
                    : i === currentIndex
                    ? 'active'
                    : 'pending';
                return (
                  <div
                    key={stage}
                    className={`py-2 px-1 rounded-xl border text-[11px] font-semibold transition-all ${
                      status === 'done'
                        ? 'bg-[#E5F3EC]/40 border-[#AFD5C6] text-[#0A6346]'
                        : status === 'active'
                        ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346] shadow-lg shadow-[#0E7A55]/10'
                        : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D]'
                    }`}
                  >
                    {STAGE_LABEL[stage]}
                  </div>
                );
              })}
            </div>
            {detail.current_stage === 'cancelled' || detail.current_stage === 'disputed' ? (
              <div className="mt-2 flex items-center space-x-1.5 text-[11px] text-[#C03A2B]">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>This room is {humanize(detail.current_stage)} — stage gates are frozen.</span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-md">
          <span className="text-xs text-[#5C615D] font-medium">
            Deal Participants ({detail.participants.length}):
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {detail.participants.length === 0 && (
              <span className="text-[11px] text-[#5C615D]">No participants recorded</span>
            )}
            {detail.participants.map((p) => (
              <div
                key={p.id}
                className="px-2.5 py-1 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-xs font-medium flex items-center space-x-1.5 text-[#4A4F4C]"
              >
                <UserCheck className="w-3 h-3" />
                <span>
                  <strong className="text-[#1D1F1E]">{p.role}:</strong> {p.user?.name || p.user_id.slice(0, 8)}
                </span>
              </div>
            ))}
            {detail.escrow_partner && (
              <div className="px-2.5 py-1 rounded-xl border border-[#AFD5C6] bg-[#E5F3EC] text-xs font-medium flex items-center space-x-1.5 text-[#0A6346]">
                <ShieldCheck className="w-3 h-3" />
                <span>
                  <strong>Escrow:</strong> {detail.escrow_partner}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    )}
  </div>
);

interface CoreTabsProps {
  activeTab: DealRoomTab;
  detail: DealRoomDetail | null;
  docFormOpen: boolean;
  setDocFormOpen: React.Dispatch<React.SetStateAction<boolean>>;
  docName: string;
  setDocName: (v: string) => void;
  docUrl: string;
  setDocUrl: (v: string) => void;
  docType: string;
  setDocType: (v: string) => void;
  docSaving: boolean;
  docError: string | null;
  setDocError: (v: string | null) => void;
  onAddDocument: () => Promise<void>;
  draft: string;
  setDraft: (v: string) => void;
  sending: boolean;
  onSendMessage: () => Promise<void>;
}

export const DealRoomCoreTabs: React.FC<CoreTabsProps> = ({
  activeTab,
  detail,
  docFormOpen,
  setDocFormOpen,
  docName,
  setDocName,
  docUrl,
  setDocUrl,
  docType,
  setDocType,
  docSaving,
  docError,
  setDocError,
  onAddDocument,
  draft,
  setDraft,
  sending,
  onSendMessage,
}) => (
  <>
    {activeTab === 'milestones' && detail && (
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-5 shadow-xl space-y-3">
        {detail.milestones.length === 0 && (
          <div className="text-xs text-[#5C615D] text-center py-6">No milestones recorded yet.</div>
        )}
        {detail.milestones.map((m) => (
          <div
            key={m.id}
            className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs transition-all ${
              m.status === 'completed'
                ? 'bg-[#E5F3EC]/20 border-[#AFD5C6] text-[#4A4F4C]'
                : m.status === 'in_progress'
                ? 'bg-[#E5F3EC]/30 border-[#AFD5C6] text-[#1D1F1E] shadow-md'
                : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D]'
            }`}
          >
            <div className="flex items-center space-x-3">
              {m.status === 'completed' ? (
                <CheckCircle2 className="w-5 h-5 text-[#0E7A55] shrink-0" />
              ) : m.status === 'in_progress' ? (
                <Clock className="w-5 h-5 text-[#0E7A55] animate-spin shrink-0" />
              ) : (
                <div className="w-5 h-5 rounded-full border border-[#E8E6E1] shrink-0" />
              )}
              <div>
                <h4 className="font-bold text-sm text-[#1D1F1E]">{m.title}</h4>
                <span className="text-[11px] text-[#5C615D]">
                  {humanize(m.stage)} Phase •{' '}
                  {m.status === 'completed' ? formatDate(m.completed_at) : `Due ${formatDate(m.due_date)}`}
                </span>
              </div>
            </div>

            <span
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                m.status === 'completed'
                  ? 'bg-[#E5F3EC] text-[#0A6346]'
                  : m.status === 'in_progress'
                  ? 'bg-[#E5F3EC] text-[#0A6346]'
                  : m.status === 'blocked'
                  ? 'bg-[#FBE9E6] text-[#C03A2B]'
                  : 'bg-[#F7F6F3] text-[#5C615D]'
              }`}
            >
              {humanize(m.status)}
            </span>
          </div>
        ))}
      </div>
    )}

    {activeTab === 'documents' && (
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-5 shadow-xl space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
          <span className="text-xs text-[#5C615D] font-medium">Deal Document Vault</span>
          <button
            onClick={() => {
              setDocError(null);
              setDocFormOpen((v) => !v);
            }}
            className="py-1.5 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-semibold text-xs flex items-center space-x-1.5 shadow-md"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Link Deed / NOC</span>
          </button>
        </div>

        {docFormOpen && (
          <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-2 text-xs">
            <input
              aria-label="Document name"
              placeholder="File name (e.g. sale-draft.pdf)"
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              className="w-full bg-[#FFFFFF] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#1D1F1E]"
            />
            <input
              aria-label="Document URL"
              placeholder="https:// hosted-document-link"
              value={docUrl}
              onChange={(e) => setDocUrl(e.target.value)}
              className="w-full bg-[#FFFFFF] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#1D1F1E]"
            />
            <select
              aria-label="Document type"
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full bg-[#FFFFFF] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#1D1F1E]"
            >
              <option value="contract">Contract</option>
              <option value="sale_deed">Sale deed draft</option>
              <option value="noc">Bank / society NOC</option>
              <option value="other">Other</option>
            </select>
            <p className="text-[10px] text-[#5C615D]">
              The room stores this link against your account. Direct file upload is not
              wired yet: the document itself must already be hosted where you can open it.
            </p>
            {docError && (
              <div className="p-2 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-[11px]">{docError}</div>
            )}
            <button
              onClick={() => void onAddDocument()}
              disabled={docSaving || !docUrl.trim() || !docName.trim()}
              className="py-1.5 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] disabled:opacity-50 text-white font-semibold text-xs"
            >
              {docSaving ? 'Saving…' : 'Attach to deal room'}
            </button>
          </div>
        )}

        <div className="space-y-2">
          {detail?.documents?.length === 0 && (
            <div className="text-xs text-[#5C615D] text-center py-6">No documents uploaded yet.</div>
          )}
          {(detail?.documents ?? []).map((doc) => (
            <div
              key={doc.id}
              className="p-3 bg-[#F7F6F3] rounded-2xl border border-[#E8E6E1] flex items-center justify-between text-xs hover:border-[#AFD5C6] transition-colors"
            >
              <div className="flex items-center space-x-3 min-w-0">
                <FileText className="w-5 h-5 text-[#0E7A55] shrink-0" />
                <div className="min-w-0">
                  <h4 className="font-bold text-[#1D1F1E] flex items-center space-x-1.5 truncate">
                    <span className="truncate">{doc.file_name}</span>
                    {doc.is_confidential && (
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#FBE9E6] text-[#C03A2B] border border-[#E7BDB7] shrink-0">
                        Private
                      </span>
                    )}
                    {doc.requires_signature && (
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8] shrink-0">
                        Signature
                      </span>
                    )}
                  </h4>
                  <span className="text-[11px] text-[#5C615D]">
                    {humanize(doc.document_type)} • {formatBytes(doc.file_size)}
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                  {humanize(doc.status)}
                </span>
                <a
                  href={doc.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1.5 rounded-lg bg-[#F7F6F3] text-[#4A4F4C] hover:text-[#1D1F1E]"
                >
                  <Download className="w-4 h-4" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    )}

    {activeTab === 'chat' && (
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-5 shadow-xl space-y-4">
        <div className="space-y-3 text-xs">
          {detail?.messages?.length === 0 && (
            <div className="text-xs text-[#5C615D] text-center py-6">No messages in this deal room yet.</div>
          )}
          {(detail?.messages ?? []).map((m) => (
            <div key={m.id} className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
              <div className="flex items-center justify-between mb-1">
                <strong className={m.is_ai_generated ? 'text-[#0A6346]' : 'text-[#0F766E]'}>
                  {m.sender?.name || (m.is_ai_generated ? 'AI Assistant' : 'System')}
                  {m.is_ai_generated && (
                    <span className="ml-1.5 text-[9px] px-1.5 py-0.2 rounded bg-[#E5F3EC] border border-[#AFD5C6]">
                      AI
                    </span>
                  )}
                </strong>
                <span className="text-[10px] text-[#5C615D]">{formatDateTime(m.created_at)}</span>
              </div>
              <p className="text-[#4A4F4C] whitespace-pre-wrap">{m.content}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center space-x-2 pt-2 border-t border-[#E8E6E1]">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void onSendMessage();
              }
            }}
            disabled={sending}
            aria-label="Message this deal room"
            placeholder="Message the buyer, seller and participants…"
            className="flex-1 bg-[#FFFFFF] border border-[#D4D0C7] rounded-xl px-3 py-2 text-xs text-[#1D1F1E] placeholder:text-[#5C615D] disabled:opacity-60"
          />
          <button
            type="button"
            onClick={() => void onSendMessage()}
            disabled={sending || draft.trim().length === 0}
            aria-label="Send message"
            className="p-2 rounded-xl bg-[#0E7A55] text-white hover:bg-[#0A6346] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    )}
  </>
);
