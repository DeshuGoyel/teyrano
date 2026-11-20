"""S21 — data portability (export) and the right to erasure (account deletion).

Two questions this module answers with code, not policy prose:

**What do we hold about you?** ``build_export_payload`` walks every table that
carries a user key, or sits in a workspace you belong to, and writes it to a JSON
file on the storage backend. Secrets are never in it: password hashes, refresh
token hashes and integration credentials are excluded by a column whitelist, so a
leaked export file cannot mint a session.

**Can you get it back out of us?** ``erase_account`` destroys the identity, not
the ledger. This is the design decision a reviewer will ask about, so it is
recorded here rather than buried: erasure does **not** ``DELETE FROM users``.

A marketplace row is rarely one person's data. ``deal_rooms`` carries a
``buyer_id`` *and* a ``seller_id``; ``listings`` carry a seller **and** an agent;
``escrow_holds`` is the buyer's deposit and the licensed partner's compliance
record; ``audit_logs`` is an append-only hash chain that refuses UPDATE and
DELETE at the ORM boundary, and its hash covers ``user_id``, so rewriting that
column would break the chain it sits in. Hard-deleting the user would either
destroy the counterparty's half of those records, or breach the financial
retention duty the platform inherits from its escrow and payment partners — and
on Postgres the ``ON DELETE CASCADE`` clauses would quietly take the properties,
listings, deals and their evidence trail with them.

So erasure does three things:

1. **Destroys the identity.** Email becomes an irreversible hash tombstone, the
   name is replaced, phone and licence data are cleared, the password hash is
   replaced with one nobody knows, and ``erased_at`` is set — which is the
   session kill, because ``get_current_user`` refuses an erased account, so live
   tokens die on the next request instead of at JWT expiry.
2. **Deletes what was solely theirs.** Memberships, sessions, memories, chat
   history, AI conversations and proposed actions, reviews they wrote (with the
   affected agents' rating aggregates recomputed), export copies and files, and
   the contents of workspaces nobody else belongs to.
3. **Withdraws or anonymises what someone else relies on.** Listings go to
   ``withdrawn`` (public search serves active listings only, so they stop being
   discoverable), mandates are revoked, open offers are withdrawn, CRM contacts
   are stripped of the third parties' details they held. Deal rooms, deal
   messages, escrow references, wallet ledgers, verification evidence and the
   audit chain stay — pointing at a tombstone that resolves to nobody.

That is the "effectively erases" standard, not absolute deletion, and the
retained categories are named to the member in the response and in
``docs/DECISIONS.md`` instead of hiding in a policy page.
"""

from __future__ import annotations
import asyncio

import enum
import hashlib
import logging
import secrets
from datetime import datetime, timezone
from typing import Any, Iterable, Optional

from sqlalchemy import delete, func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_password_hash
from app.models.listing_requests import ViewingAgreement, ListingIssueReport
from app.models.owner_intake import OwnerIntake
from app.models.notifications import AppNotification
from app.models.agent_profile import (
    AgentAction,
    AgentProfile,
    AgentReview,
    AIConversation,
    AIConversationMessage,
    CoBrokeAgreement,
    Mandate,
    MandateStatus,
)
from app.models.crm import Contact, CommunicationLog, Lead, LeadActivity, SiteVisit
from app.models.deal import (
    DealDocument,
    DealMessage,
    DealMilestone,
    DealParticipant,
    DealRoom,
    Offer,
    OfferStatus,
)
from app.models.escrow import EscrowHold
from app.models.models import (
    AuditLog,
    ChatSession,
    Chunk,
    Citation,
    Document,
    Integration,
    Membership,
    Memory,
    Message,
    RefreshToken,
    Report,
    Task,
    Transcript,
    User,
    Workspace,
)
from app.models.oauth import OAuthIdentity, OAuthLoginTransaction
from app.models.privacy import DeletionRequest, ExportJob
from app.models.property import (
    Listing,
    ListingStatus,
    Property,
    PropertyDocument,
    PropertyMedia,
    ResidentReview,
    VerificationEvent,
)
from app.models.verification import VerificationRecord
from app.models.wallet import Wallet, WalletTransaction
from app.services import storage

logger = logging.getLogger(__name__)

# The tombstone address. The local part is a truncation of SHA-256 over the user
# id: derived, not secret, and not reversible to the person. The ".invalid" TLD
# (RFC 2606) can never receive mail, so a tombstone cannot be invited, contacted
# or password-reset by accident.
ERASED_EMAIL_DOMAIN = "erased.invalid"
DELETED_DISPLAY_NAME = "Deleted user"
DELETED_AGENT_NAME = "Deleted agent"
DELETED_WORKSPACE_NAME = "Deleted workspace"
DELETED_CONTACT_NAME = "Erased contact"


def erased_email_for(user_id: str) -> str:
    digest = hashlib.sha256(f"teyrano-erased:{user_id}".encode("utf-8")).hexdigest()[:24]
    return f"erased-{digest}@{ERASED_EMAIL_DOMAIN}"


def aware_dt(dt: Optional[datetime]) -> Optional[datetime]:
    """SQLite hands back naive datetimes; normalise so grace/expiry maths behave
    identically on every dialect. Used by the router for the same reason."""
    if dt is not None and dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


# ---------------------------------------------------------------------------
# Export (right to access / portability)
# ---------------------------------------------------------------------------

def _jsonable(value: Any) -> Any:
    if isinstance(value, enum.Enum):
        return value.value
    if isinstance(value, datetime):
        return value.isoformat()
    return value


def _serialize(obj: Any, fields: Iterable[str]) -> dict:
    return {name: _jsonable(getattr(obj, name, None)) for name in fields}


# Column whitelists: what is *listed* is what is shared, so a new column holding
# a secret is not exported until someone decides to export it. Deliberately
# absent: users.password_hash, users.password_reset_token_hash,
# refresh_tokens.token_hash, integrations.config_encrypted, chunks.embedding.
_USER_FIELDS = ("id", "email", "name", "phone", "is_admin", "created_at", "password_changed_at", "erased_at")
_SESSION_FIELDS = ("id", "created_at", "expires_at", "revoked_at", "user_agent")
_OAUTH_IDENTITY_FIELDS = ("issuer", "subject", "created_at")
_WORKSPACE_FIELDS = ("id", "name", "plan", "created_at")
_MEMBERSHIP_FIELDS = ("id", "workspace_id", "role", "created_at")
_DOCUMENT_FIELDS = ("id", "workspace_id", "title", "type", "source_url", "status", "checksum", "file_size", "created_at", "updated_at")
_TRANSCRIPT_FIELDS = ("id", "document_id", "video_url", "language", "status", "created_at")
_CHAT_SESSION_FIELDS = ("id", "workspace_id", "title", "created_at")
_MESSAGE_FIELDS = ("id", "session_id", "role", "content", "feedback", "ai_generated", "model_provider", "created_at")
_MEMORY_FIELDS = ("id", "workspace_id", "key", "value", "editable", "consent", "created_at", "updated_at")
_TASK_FIELDS = ("id", "workspace_id", "title", "description", "assignee", "due_date", "status", "created_at")
_REPORT_FIELDS = ("id", "workspace_id", "type", "content", "format", "created_at")
_INTEGRATION_FIELDS = ("id", "workspace_id", "provider", "status", "created_at")
_WALLET_FIELDS = ("id", "workspace_id", "balance", "created_at", "updated_at")
_WALLET_TXN_FIELDS = ("id", "workspace_id", "kind", "amount", "balance_after", "reason", "reference_type", "reference_id", "created_at")
_PROPERTY_FIELDS = (
    "id", "owner_id", "country_id", "region_id", "title", "address_line1", "address_line2", "city",
    "state_province", "postal_code", "country_code", "geo_lat", "geo_lng", "property_type", "bedrooms",
    "bathrooms", "balconies", "carpet_area_sqft", "built_up_area_sqft", "plot_area_sqft", "floor_number",
    "total_floors", "facing", "building_age_years", "furnishing", "parking_covered", "parking_open",
    "amenities", "society_name", "oc_cc_status", "rera_id", "description", "is_verified",
    "verification_level", "trust_score", "created_at", "updated_at",
)
_LISTING_FIELDS = (
    "id", "property_id", "seller_id", "agent_id", "listing_type", "asking_price", "currency",
    "price_per_sqft", "is_negotiable", "deposit_amount", "maintenance_monthly", "status",
    "listing_health_score", "ai_description", "ai_description_local", "video_tour_url",
    "virtual_tour_url", "view_count", "inquiry_count", "featured", "promotion_bid",
    "promotion_currency", "promotion_expires_at", "freshness_expiry", "duplicate_flagged",
    "created_at", "updated_at",
)
_MEDIA_FIELDS = ("id", "property_id", "media_type", "url", "thumbnail_url", "caption", "sort_order", "is_primary", "ai_quality_score", "geo_tagged", "created_at")
_PROPERTY_DOC_FIELDS = ("id", "property_id", "uploaded_by", "document_type", "file_url", "file_name", "file_size", "verification_level", "verified_by", "verified_at", "source_name", "source_date", "expiry_date", "notes", "is_confidential", "created_at")
_VERIFICATION_EVENT_FIELDS = ("id", "property_id", "field_verified", "evidence_level", "source_name", "source_type", "source_date", "reviewer_id", "confidence", "limitations", "verified_at", "expires_at")
_VERIFICATION_RECORD_FIELDS = ("id", "property_id", "workspace_id", "property_title", "city", "status", "checks", "documents", "created_by", "updated_by", "created_at", "updated_at")
_REVIEW_FIELDS = ("id", "property_id", "is_verified_resident", "water_rating", "electricity_rating", "security_rating", "connectivity_rating", "noise_level", "parking_reality", "maintenance_experience", "overall_rating", "review_text", "is_anonymous", "created_at")
_AGENT_PROFILE_FIELDS = (
    "id", "display_name", "bio", "license_number", "license_verified", "license_country",
    "license_state", "specializations", "service_areas", "languages", "experience_years",
    "deals_closed", "avg_closing_days", "repeat_client_pct", "rating", "review_count",
    "response_time_minutes", "tier", "subscription_expires_at", "profile_photo_url",
    "cover_photo_url", "social_links", "is_active", "verified_at", "created_at", "updated_at",
)
_AGENT_REVIEW_FIELDS = ("id", "agent_id", "deal_room_id", "role_of_reviewer", "rating", "communication_rating", "knowledge_rating", "negotiation_rating", "responsiveness_rating", "review_text", "is_verified_deal", "created_at")
_MANDATE_FIELDS = ("id", "agent_id", "property_id", "mandate_type", "status", "commission_pct", "commission_fixed", "commission_currency", "valid_from", "valid_until", "co_broke_allowed", "co_broke_split_pct", "terms", "created_at")
_CO_BROKE_FIELDS = ("id", "listing_id", "listing_agent_id", "co_broker_id", "lead_id", "split_listing_agent_pct", "split_co_broker_pct", "status", "agreed_at", "completed_at", "deal_value", "notes", "created_at")
_CONTACT_FIELDS = (
    "id", "workspace_id", "first_name", "last_name", "email", "phone", "phone_country_code",
    "whatsapp", "company", "designation", "contact_type", "preferred_language",
    "preferred_contact_method", "country_code", "city", "address", "tags", "custom_fields",
    "source", "is_active", "last_contacted_at", "created_at", "updated_at",
)
_LEAD_FIELDS = (
    "id", "workspace_id", "contact_id", "listing_id", "property_id", "pipeline_id", "stage_id",
    "assigned_to", "source", "status", "budget_min", "budget_max", "budget_currency",
    "preferred_property_type", "preferred_bedrooms", "preferred_locations", "requirements_text",
    "ai_score", "ai_insights", "expected_close_date", "actual_close_date", "deal_value",
    "deal_currency", "lost_reason", "is_hot", "follow_up_date", "created_at", "updated_at",
)
_LEAD_ACTIVITY_FIELDS = ("id", "lead_id", "activity_type", "subject", "description", "metadata_json", "scheduled_at", "completed_at", "duration_minutes", "outcome", "next_action", "created_at")
_SITE_VISIT_FIELDS = ("id", "lead_id", "listing_id", "agent_id", "scheduled_at", "actual_visit_at", "status", "visitor_feedback", "agent_notes", "inspection_checklist", "rating", "follow_up_action", "created_at")
_COMMUNICATION_FIELDS = ("id", "workspace_id", "contact_id", "lead_id", "channel", "direction", "subject", "content", "status", "created_at")
_OFFER_FIELDS = ("id", "listing_id", "agent_id", "offer_amount", "currency", "conditions", "financing_type", "mortgage_pre_approval", "earnest_money_amount", "validity_hours", "status", "counter_offer_id", "response_note", "submitted_at", "responded_at")
_DEAL_ROOM_FIELDS = ("id", "listing_id", "offer_id", "buyer_id", "seller_id", "current_stage", "agreed_price", "currency", "earnest_money_amount", "earnest_money_status", "escrow_partner", "escrow_reference", "registration_date", "possession_date", "notes", "is_active", "created_at", "updated_at")
_DEAL_PARTICIPANT_FIELDS = ("id", "deal_room_id", "role", "permissions", "joined_at", "is_active")
_DEAL_MILESTONE_FIELDS = ("id", "deal_room_id", "title", "description", "stage", "status", "due_date", "completed_at", "completed_by", "dependencies", "documents_required", "notes", "sort_order", "created_at")
_DEAL_DOC_FIELDS = ("id", "deal_room_id", "milestone_id", "document_type", "file_url", "file_name", "file_size", "requires_signature", "signed_by", "signed_at", "status", "reviewer_notes", "created_at")
_DEAL_MESSAGE_FIELDS = ("id", "deal_room_id", "content", "message_type", "is_ai_generated", "created_at")
_ESCROW_FIELDS = ("id", "deal_id", "property_id", "amount", "currency", "status", "escrow_partner", "reference_id", "payment_verified", "payment_id", "gateway", "gateway_order_id", "conditions", "released_by", "release_reason", "refund_reason", "created_at", "updated_at")
_AI_CONVERSATION_FIELDS = ("id", "workspace_id", "mode", "language", "context", "property_ids_discussed", "listing_ids_discussed", "lead_id", "summary", "satisfaction_rating", "created_at", "updated_at")
_AI_MESSAGE_FIELDS = ("id", "conversation_id", "role", "content", "tool_name", "tool_input", "tool_output", "tokens_used", "latency_ms", "model_used", "created_at")
_AGENT_ACTION_FIELDS = ("id", "conversation_id", "workspace_id", "action_type", "payload", "status", "result", "error", "created_at", "decided_at")
_AUDIT_FIELDS = ("id", "action", "entity", "metadata_info", "ip", "created_at")
_DELETION_REQUEST_FIELDS = ("id", "status", "requested_at", "eligible_at", "cancelled_at", "completed_at", "scope", "reason", "created_at")

SCOPE_NOTE = (
    "This file is the row data the platform holds for your account, as your own "
    "authenticated session can read it. Password hashes, refresh-token hashes and "
    "integration API credentials are never included - a leaked export cannot open "
    "a session. Workspace-scoped sections (documents, tasks, reports, wallets) "
    "contain every row in each workspace you belong to, which in a shared "
    "workspace includes your teammates' records. Raw document and media bytes are "
    "not embedded; those rows list name, size and status only."
)

RETENTION_NOTE = (
    "Deleting your account overwrites your identity and removes records that were "
    "only yours. It does not delete rows a counterparty or a licensed partner "
    "relies on: deal rooms and deal messages, escrow deposit references, wallet "
    "and payment ledger entries, verification evidence, and the append-only audit "
    "chain. Those stop identifying you, because the account they point at has "
    "every identifying value stripped in the same transaction - that is what "
    "'effectively erases' means here. Listings you sold or represented are set to "
    "'withdrawn' and public search stops serving them. CRM contacts are "
    "anonymised too: third-party details must not outlive your account either."
)


async def build_export_payload(db: AsyncSession, user: User) -> tuple[dict, dict]:
    """Collect every record held for ``user``. Returns ``(payload, counts)``."""
    uid = user.id
    sections: dict[str, list] = {}
    counts: dict[str, int] = {}

    async def collect(name: str, stmt, fields: tuple[str, ...]) -> list:
        rows = (await db.execute(stmt)).scalars().all()
        items = [_serialize(r, fields) for r in rows]
        sections[name] = items
        counts[name] = len(items)
        return items

    def nothing(name: str) -> None:
        sections[name] = []
        counts[name] = 0

    # --- identity, sessions, their own audit trail --------------------------
    sections["profile"] = [_serialize(user, _USER_FIELDS)]
    counts["profile"] = 1
    await collect("sessions", select(RefreshToken).where(RefreshToken.user_id == uid), _SESSION_FIELDS)
    await collect("oauth_identities", select(OAuthIdentity).where(OAuthIdentity.user_id == uid), _OAUTH_IDENTITY_FIELDS)
    await collect("audit_log", select(AuditLog).where(AuditLog.user_id == uid).order_by(AuditLog.created_at), _AUDIT_FIELDS)
    await collect("deletion_requests", select(DeletionRequest).where(DeletionRequest.user_id == uid).order_by(DeletionRequest.requested_at), _DELETION_REQUEST_FIELDS)

    await collect('owner_intakes', select(OwnerIntake).where(OwnerIntake.user_id == uid), ('id','details','status','version','rights_asserted_at','review_note','created_at','updated_at'))

    intake_by_id = {record.id: record for record in (await db.execute(select(OwnerIntake).where(OwnerIntake.user_id == uid))).scalars().all()}
    for exported_intake in sections['owner_intakes']:
        exported_intake['files'] = [{k: entry[k] for k in ('id','purpose','size')} for entry in intake_by_id[exported_intake['id']].files]

    await collect('app_notifications',select(AppNotification).where(AppNotification.user_id==uid),('id','title','target_tab','created_at','read_at'))

    viewing_fields = ('id', 'listing_id', 'buyer_id', 'proposed_by', 'proposed_at', 'status', 'version', 'confirmed_at', 'created_at', 'updated_at')
    await collect('viewing_requests_as_buyer', select(ViewingAgreement).where(ViewingAgreement.buyer_id == uid), viewing_fields)
    await collect('viewing_requests_as_manager', select(ViewingAgreement).join(Listing, ViewingAgreement.listing_id == Listing.id).where(
        or_(Listing.seller_id == uid, Listing.agent_id == uid)), viewing_fields)
    await collect('listing_issue_reports', select(ListingIssueReport).where(ListingIssueReport.reporter_id == uid),
        ('id', 'listing_id', 'category', 'description', 'status', 'version', 'created_at', 'updated_at'))

    # --- workspaces ---------------------------------------------------------
    owned_ws = (await db.execute(select(Workspace).where(Workspace.owner_id == uid))).scalars().all()
    memberships = (await db.execute(select(Membership).where(Membership.user_id == uid))).scalars().all()
    sections["workspaces_owned"] = [_serialize(w, _WORKSPACE_FIELDS) for w in owned_ws]
    counts["workspaces_owned"] = len(owned_ws)
    sections["memberships"] = [_serialize(m, _MEMBERSHIP_FIELDS) for m in memberships]
    counts["memberships"] = len(memberships)

    ws_ids = sorted({m.workspace_id for m in memberships} | {w.id for w in owned_ws})
    if ws_ids:
        await collect("documents", select(Document).where(Document.workspace_id.in_(ws_ids)), _DOCUMENT_FIELDS)
        doc_ids = [d["id"] for d in sections["documents"]]
        if doc_ids:
            await collect(
                "transcripts",
                select(Transcript).where(Transcript.document_id.in_(doc_ids)),
                _TRANSCRIPT_FIELDS,
            )
        else:
            nothing("transcripts")
        await collect("tasks", select(Task).where(Task.workspace_id.in_(ws_ids)), _TASK_FIELDS)
        await collect("reports", select(Report).where(Report.workspace_id.in_(ws_ids)), _REPORT_FIELDS)
        await collect("integrations", select(Integration).where(Integration.workspace_id.in_(ws_ids)), _INTEGRATION_FIELDS)
        await collect("wallets", select(Wallet).where(Wallet.workspace_id.in_(ws_ids)), _WALLET_FIELDS)
    else:
        for name in ("documents", "transcripts", "tasks", "reports", "integrations", "wallets"):
            nothing(name)

    await collect("wallet_transactions", select(WalletTransaction).where(WalletTransaction.created_by == uid), _WALLET_TXN_FIELDS)

    # --- personal AI surface (theirs, not the workspace's) ------------------
    await collect("memories", select(Memory).where(Memory.user_id == uid), _MEMORY_FIELDS)
    await collect("chat_sessions", select(ChatSession).where(ChatSession.user_id == uid), _CHAT_SESSION_FIELDS)
    await collect(
        "chat_messages",
        select(Message).join(ChatSession, Message.session_id == ChatSession.id).where(ChatSession.user_id == uid),
        _MESSAGE_FIELDS,
    )
    await collect("ai_conversations", select(AIConversation).where(AIConversation.user_id == uid), _AI_CONVERSATION_FIELDS)
    await collect(
        "ai_conversation_messages",
        select(AIConversationMessage)
        .join(AIConversation, AIConversationMessage.conversation_id == AIConversation.id)
        .where(AIConversation.user_id == uid),
        _AI_MESSAGE_FIELDS,
    )
    await collect("agent_actions", select(AgentAction).where(AgentAction.user_id == uid), _AGENT_ACTION_FIELDS)

    # --- marketplace footprint ----------------------------------------------
    properties = await collect("properties", select(Property).where(Property.owner_id == uid), _PROPERTY_FIELDS)
    own_property_ids = [p["id"] for p in properties]
    if own_property_ids:
        await collect("property_media", select(PropertyMedia).where(PropertyMedia.property_id.in_(own_property_ids)), _MEDIA_FIELDS)
    else:
        nothing("property_media")
    await collect(
        "property_documents",
        select(PropertyDocument).where(PropertyDocument.uploaded_by == uid),
        _PROPERTY_DOC_FIELDS,
    )
    await collect(
        "verification_events_reviewed",
        select(VerificationEvent).where(VerificationEvent.reviewer_id == uid),
        _VERIFICATION_EVENT_FIELDS,
    )
    await collect(
        "verification_records_authored",
        select(VerificationRecord).where(or_(
            VerificationRecord.created_by == uid, VerificationRecord.updated_by == uid,
        )),
        _VERIFICATION_RECORD_FIELDS,
    )
    await collect("listings_as_seller", select(Listing).where(Listing.seller_id == uid), _LISTING_FIELDS)
    await collect("listings_as_agent", select(Listing).where(Listing.agent_id == uid), _LISTING_FIELDS)
    await collect("resident_reviews_written", select(ResidentReview).where(ResidentReview.reviewer_id == uid), _REVIEW_FIELDS)
    await collect("agent_reviews_written", select(AgentReview).where(AgentReview.reviewer_id == uid), _AGENT_REVIEW_FIELDS)

    # --- agent business -------------------------------------------------------
    agent_profile = (await db.execute(select(AgentProfile).where(AgentProfile.user_id == uid))).scalar_one_or_none()
    if agent_profile is not None:
        sections["agent_profile"] = [_serialize(agent_profile, _AGENT_PROFILE_FIELDS)]
        counts["agent_profile"] = 1
        await collect(
            "co_broke_agreements",
            select(CoBrokeAgreement).where(or_(
                CoBrokeAgreement.listing_agent_id == agent_profile.id,
                CoBrokeAgreement.co_broker_id == agent_profile.id,
            )),
            _CO_BROKE_FIELDS,
        )
        await collect("mandates_given", select(Mandate).where(Mandate.seller_id == uid), _MANDATE_FIELDS)
    else:
        nothing("agent_profile")
        nothing("co_broke_agreements")
        nothing("mandates_given")

    # --- CRM -----------------------------------------------------------------
    contacts = await collect("contacts", select(Contact).where(Contact.owner_id == uid), _CONTACT_FIELDS)
    contact_ids = [c["id"] for c in contacts]
    lead_conditions = [Lead.assigned_to == uid]
    if contact_ids:
        lead_conditions.insert(0, Lead.contact_id.in_(contact_ids))
    leads = await collect("leads", select(Lead).where(or_(*lead_conditions)), _LEAD_FIELDS)
    lead_ids = [l["id"] for l in leads]
    if lead_ids:
        await collect("lead_activities", select(LeadActivity).where(LeadActivity.lead_id.in_(lead_ids)), _LEAD_ACTIVITY_FIELDS)
    else:
        nothing("lead_activities")
    await collect("site_visits_as_visitor", select(SiteVisit).where(SiteVisit.visitor_id == uid), _SITE_VISIT_FIELDS)
    await collect("site_visits_as_agent", select(SiteVisit).where(SiteVisit.agent_id == uid), _SITE_VISIT_FIELDS)
    await collect("communication_logs", select(CommunicationLog).where(CommunicationLog.user_id == uid), _COMMUNICATION_FIELDS)

    # --- deals, money, escrow --------------------------------------------------
    await collect("offers_as_buyer", select(Offer).where(Offer.buyer_id == uid), _OFFER_FIELDS)
    await collect("offers_as_agent", select(Offer).where(Offer.agent_id == uid), _OFFER_FIELDS)
    await collect("deal_rooms_as_buyer", select(DealRoom).where(DealRoom.buyer_id == uid), _DEAL_ROOM_FIELDS)
    await collect("deal_rooms_as_seller", select(DealRoom).where(DealRoom.seller_id == uid), _DEAL_ROOM_FIELDS)
    await collect("deal_participations", select(DealParticipant).where(DealParticipant.user_id == uid), _DEAL_PARTICIPANT_FIELDS)
    await collect("deal_milestones_assigned", select(DealMilestone).where(DealMilestone.assigned_to == uid), _DEAL_MILESTONE_FIELDS)
    await collect("deal_documents_uploaded", select(DealDocument).where(DealDocument.uploaded_by == uid), _DEAL_DOC_FIELDS)
    await collect("deal_messages_sent", select(DealMessage).where(DealMessage.sender_id == uid), _DEAL_MESSAGE_FIELDS)
    await collect("escrow_holds", select(EscrowHold).where(EscrowHold.buyer_id == uid), _ESCROW_FIELDS)

    payload = {
        "export_kind": "teyrano.account_snapshot",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        # Honest about how it was produced: assembled inside this request. There
        # is no export worker in this build, so no "queued" state exists.
        "mode": "synchronous",
        "subject_user_id": uid,
        "sections": sections,
        "row_counts": counts,
        "total_rows": sum(counts.values()),
        "scope_note": SCOPE_NOTE,
        "retention_note": RETENTION_NOTE,
    }
    return payload, counts


# ---------------------------------------------------------------------------
# Erasure (right to deletion)
# ---------------------------------------------------------------------------

async def _recompute_agent_ratings(db: AsyncSession, agent_ids: Iterable[str]) -> None:
    """Rebuild the public rating aggregates of agents whose reviews were
    removed. Leaving a stale average on the profile would advertise a score no
    reviewer still stands behind."""
    for agent_id in set(agent_ids):
        count, average = (await db.execute(
            select(func.count(AgentReview.id), func.avg(AgentReview.rating)).where(AgentReview.agent_id == agent_id)
        )).one()
        count = count or 0
        await db.execute(
            update(AgentProfile)
            .where(AgentProfile.id == agent_id)
            .values(review_count=count, rating=float(average) if (count and average is not None) else 0.0)
        )


async def _count(db: AsyncSession, stmt) -> int:
    return (await db.execute(stmt)).scalar_one()


async def erase_account(db: AsyncSession, user: User) -> dict:
    """Erase ``user``'s identity and personal data. Returns a counts summary.

    The caller checks the grace period, then logs the audit event before
    committing. Every statement here is explicit rather than relying on
    ``ON DELETE CASCADE``: SQLite does not enforce foreign keys by default, so a
    cascade-only design would leave orphans in development and tests while
    behaving differently on Postgres.
    """
    now = datetime.now(timezone.utc)
    uid = user.id
    scope: dict[str, Any] = {}

    intake_records = (await db.execute(select(OwnerIntake).where(OwnerIntake.user_id == uid))).scalars().all()
    for intake_record in intake_records:
        for entry in intake_record.files:
            await asyncio.to_thread(storage.delete_document, entry['storage_path'])
    scope['app_notifications_removed'] = await _count(db,select(func.count(AppNotification.id)).where(AppNotification.user_id==uid))
    await db.execute(delete(AppNotification).where(AppNotification.user_id==uid))
    scope['owner_intakes_removed'] = await _count(db, select(func.count(OwnerIntake.id)).where(OwnerIntake.user_id == uid))
    await db.execute(delete(OwnerIntake).where(OwnerIntake.user_id == uid))

    scope['viewing_requests_removed'] = await _count(db, select(func.count(ViewingAgreement.id)).where(ViewingAgreement.buyer_id == uid))
    await db.execute(delete(ViewingAgreement).where(ViewingAgreement.buyer_id == uid))
    managed = select(Listing.id).where(or_(Listing.seller_id == uid, Listing.agent_id == uid))
    await db.execute(update(ViewingAgreement).where(ViewingAgreement.listing_id.in_(managed),
        ViewingAgreement.status.in_(('requested', 'proposed', 'confirmed'))).values(
        status='cancelled', active_slot=None, updated_at=now, version=ViewingAgreement.version + 1))
    scope['listing_issue_reports_anonymised'] = await _count(db, select(func.count(ListingIssueReport.id)).where(ListingIssueReport.reporter_id == uid))
    await db.execute(update(ListingIssueReport).where(ListingIssueReport.reporter_id == uid).values(
        description='', status='dismissed', active_slot=None, review_note=None, reviewed_by=None,
        reviewed_at=None, updated_at=now, version=ListingIssueReport.version + 1))

    # ---- 1. workspaces: pass the shared ones on, empty the private ones ----
    owned_ws = list((await db.execute(select(Workspace).where(Workspace.owner_id == uid))).scalars().all())
    scope["workspaces_owned"] = len(owned_ws)
    transferred = 0
    emptied: list[str] = []
    for ws in owned_ws:
        other = (await db.execute(
            select(Membership)
            .where(Membership.workspace_id == ws.id, Membership.user_id != uid)
            .order_by(Membership.created_at.asc())
            .limit(1)
        )).scalar_one_or_none()
        if other is not None:
            ws.owner_id = other.user_id
            transferred += 1
        else:
            emptied.append(ws.id)
            ws.name = DELETED_WORKSPACE_NAME
    scope["workspaces_transferred_to_members"] = transferred
    scope["workspaces_emptied"] = len(emptied)
    # The container row itself is never deleted: escrow holds, wallet ledger
    # entries and verification records are anchored to it, and a financial row
    # pointing at a missing workspace is worse than an empty one.

    if emptied:
        docs = list((await db.execute(select(Document).where(Document.workspace_id.in_(emptied)))).scalars().all())
        doc_ids = [d.id for d in docs]
        if doc_ids:
            chunk_ids = select(Chunk.id).where(Chunk.document_id.in_(doc_ids))
            # Citations reference documents and chunks by id. With FK enforcement
            # off in SQLite they would survive as dangling claims, so clear them.
            await db.execute(delete(Citation).where(or_(
                Citation.document_id.in_(doc_ids), Citation.chunk_id.in_(chunk_ids),
            )))
            await db.execute(delete(Transcript).where(Transcript.document_id.in_(doc_ids)))
            await db.execute(delete(Chunk).where(Chunk.document_id.in_(doc_ids)))
        removed_files = 0
        for doc in docs:
            if await asyncio.to_thread(storage.delete_document, doc.storage_path):
                removed_files += 1
            await db.delete(doc)
        scope["documents_deleted"] = len(docs)
        scope["document_files_removed_from_storage"] = removed_files
        await db.execute(delete(Task).where(Task.workspace_id.in_(emptied)))
        await db.execute(delete(Report).where(Report.workspace_id.in_(emptied)))
        scope["integrations_removed"] = await _count(
            db, select(func.count(Integration.id)).where(Integration.workspace_id.in_(emptied))
        )
        await db.execute(delete(Integration).where(Integration.workspace_id.in_(emptied)))

    # ---- 2. export copies must not outlive the person ----------------------
    jobs = list((await db.execute(select(ExportJob).where(ExportJob.user_id == uid))).scalars().all())
    for job in jobs:
        await asyncio.to_thread(storage.delete_document, job.storage_path)
    await db.execute(delete(ExportJob).where(ExportJob.user_id == uid))
    scope["export_files_removed"] = len(jobs)

    # ---- 3. rows that were solely theirs ----------------------------------
    session_ids = select(ChatSession.id).where(ChatSession.user_id == uid)
    message_ids = select(Message.id).where(Message.session_id.in_(session_ids))
    await db.execute(delete(Citation).where(Citation.message_id.in_(message_ids)))
    await db.execute(delete(Message).where(Message.session_id.in_(session_ids)))
    await db.execute(delete(ChatSession).where(ChatSession.user_id == uid))

    conversation_ids = select(AIConversation.id).where(AIConversation.user_id == uid)
    await db.execute(delete(AIConversationMessage).where(AIConversationMessage.conversation_id.in_(conversation_ids)))
    await db.execute(delete(AIConversation).where(AIConversation.user_id == uid))

    await db.execute(delete(Memory).where(Memory.user_id == uid))
    await db.execute(delete(AgentAction).where(AgentAction.user_id == uid))
    await db.execute(delete(CommunicationLog).where(CommunicationLog.user_id == uid))

    own_lead_ids = select(Lead.id).where(Lead.contact_id.in_(
        select(Contact.id).where(Contact.owner_id == uid)
    ))
    await db.execute(delete(LeadActivity).where(or_(
        LeadActivity.user_id == uid, LeadActivity.lead_id.in_(own_lead_ids),
    )))

    # Their reviews are their own content; their removal changes what an agent's
    # score means, so the aggregate is rebuilt in the same transaction.
    reviewed_agent_ids = list((await db.execute(
        select(AgentReview.agent_id).where(AgentReview.reviewer_id == uid).distinct()
    )).scalars().all())
    scope["agent_reviews_removed"] = await _count(
        db, select(func.count(AgentReview.id)).where(AgentReview.reviewer_id == uid)
    )
    await db.execute(delete(AgentReview).where(AgentReview.reviewer_id == uid))
    await _recompute_agent_ratings(db, reviewed_agent_ids)

    scope["resident_reviews_removed"] = await _count(
        db, select(func.count(ResidentReview.id)).where(ResidentReview.reviewer_id == uid)
    )
    await db.execute(delete(ResidentReview).where(ResidentReview.reviewer_id == uid))

    # Their seat at a table; the room belongs to the deal, so the room stays.
    scope["deal_participations_removed"] = await _count(
        db, select(func.count(DealParticipant.id)).where(DealParticipant.user_id == uid)
    )
    await db.execute(delete(DealParticipant).where(DealParticipant.user_id == uid))

    # Sessions die with the person. `get_current_user` already refuses an erased
    # account, so a live access token is useless — but a refresh row would still
    # mint new ones forever, and "every session was revoked" would be a claim about
    # a gate rather than about the data.
    scope["sessions_revoked"] = await _count(
        db, select(func.count(RefreshToken.id)).where(RefreshToken.user_id == uid)
    )
    await db.execute(delete(RefreshToken).where(RefreshToken.user_id == uid))

    # External provider subjects and unredeemed login grants are identifying
    # credentials too; erase them instead of relying only on the tombstone gate.
    scope["oauth_identities_removed"] = await _count(
        db, select(func.count(OAuthIdentity.id)).where(OAuthIdentity.user_id == uid)
    )
    await db.execute(delete(OAuthIdentity).where(OAuthIdentity.user_id == uid))
    await db.execute(delete(OAuthLoginTransaction).where(OAuthLoginTransaction.user_id == uid))

    # Memberships are removed after the ownership handbacks above have read them.
    scope["memberships_removed"] = await _count(
        db, select(func.count(Membership.id)).where(Membership.user_id == uid)
    )
    await db.execute(delete(Membership).where(Membership.user_id == uid))

    # ---- 4. withdraw what a counterparty reads ------------------------------
    their_listings = or_(Listing.seller_id == uid, Listing.agent_id == uid)
    scope["listings_withdrawn"] = await _count(db, select(func.count(Listing.id)).where(their_listings))
    await db.execute(
        update(Listing).where(their_listings).values(
            status=ListingStatus.WITHDRAWN,
            # The marketing copy is theirs and can name them. Registry facts about
            # the property (RERA id, approvals, area) stay: the verification
            # ledger and any open deal reference them.
            ai_description=None,
            ai_description_local=None,
            # A bid is a live money instruction from someone who no longer exists.
            promotion_bid=0.0,
            promotion_expires_at=now,
        )
    )
    await db.execute(update(Listing).where(Listing.agent_id == uid).values(agent_id=None))

    scope["properties_anonymised"] = await _count(
        db, select(func.count(Property.id)).where(Property.owner_id == uid)
    )
    await db.execute(update(Property).where(Property.owner_id == uid).values(description=None))

    scope["mandates_revoked"] = await _count(db, select(func.count(Mandate.id)).where(Mandate.seller_id == uid))
    await db.execute(update(Mandate).where(Mandate.seller_id == uid).values(status=MandateStatus.REVOKED, valid_until=now))

    open_offers = select(Offer.id).where(
        Offer.buyer_id == uid, Offer.status.in_([OfferStatus.PENDING, OfferStatus.COUNTERED])
    )
    scope["offers_withdrawn"] = await _count(db, select(func.count(Offer.id)).where(Offer.id.in_(open_offers)))
    await db.execute(update(Offer).where(Offer.id.in_(open_offers)).values(status=OfferStatus.WITHDRAWN))

    # ---- 5. anonymise rows that must keep existing -------------------------
    # Contacts hold other people's PII. Letting names, phones and addresses
    # survive the erasure of the account that collected them would be a second
    # breach, so the identity columns are stripped while the pipeline rows that
    # reference them stay intact.
    scope["contacts_anonymised"] = await _count(db, select(func.count(Contact.id)).where(Contact.owner_id == uid))
    await db.execute(update(Contact).where(Contact.owner_id == uid).values(
        first_name=DELETED_CONTACT_NAME, last_name=None, email=None, phone=None,
        whatsapp=None, company=None, designation=None, address=None,
        tags=None, custom_fields=None,
    ))

    profile = (await db.execute(select(AgentProfile).where(AgentProfile.user_id == uid))).scalar_one_or_none()
    if profile is not None:
        await db.execute(update(AgentProfile).where(AgentProfile.id == profile.id).values(
            display_name=DELETED_AGENT_NAME,
            bio=None,
            # The licence was verified against this person. With the person gone
            # the credential has no subject, so leaving license_verified=True
            # would advertise a guarantee nothing backs any more.
            license_number=None,
            license_verified=False,
            license_state=None,
            verified_at=None,
            specializations=[],
            service_areas=[],
            languages=[],
            profile_photo_url=None,
            cover_photo_url=None,
            social_links=None,
            is_active=False,
        ))
        await db.execute(
            update(CoBrokeAgreement).where(
                or_(
                    CoBrokeAgreement.listing_agent_id == profile.id,
                    CoBrokeAgreement.co_broker_id == profile.id,
                ),
                CoBrokeAgreement.status.in_(["proposed", "accepted", "active"]),
            ).values(status="cancelled")
        )
        scope["agent_profile_anonymised"] = 1

    # The deletion record stays as proof the right was honoured; the free-text
    # reason and the requester IP do not.
    await db.execute(update(DeletionRequest).where(DeletionRequest.user_id == uid).values(reason=None, ip=None))

    # ---- 6. destroy the identity ------------------------------------------
    user.email = erased_email_for(uid)
    user.name = DELETED_DISPLAY_NAME
    user.phone = None
    # A bcrypt hash of entropy nobody is given, so no password - including the
    # one they used a moment ago - can ever verify against this row again.
    user.password_hash = get_password_hash(secrets.token_urlsafe(48))
    user.password_changed_at = now
    user.password_reset_token_hash = None
    user.password_reset_expires_at = None
    user.failed_login_attempts = 0
    user.locked_until = None
    # An erased account must not keep cross-tenant powers.
    user.is_admin = False
    user.erased_at = now

    await db.flush()
    logger.info("Account erased for user %s (scope keys: %s)", uid[:8], ",".join(sorted(scope)))
    scope["erased_at"] = now.isoformat()
    return scope
