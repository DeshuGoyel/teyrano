from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import func, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.core.rbac import get_current_user, log_audit_event
from app.models.models import User
from app.models.property import Property, Listing, ListingStatus
from app.models.agent_profile import (
    AIConversation,
    AIConversationMessage,
    ConversationMode,
    AgentAction,
    AgentActionStatus,
    utc_now,
)
from app.services.inquiry import create_listing_inquiry
from app.services import market_intel
from app.services import country_packs
from app.services.llm_adapter import LLMUnavailableError, llm_adapter
from app.schemas.property_os import (
    AIAgentRequest,
    AIAgentResponse,
    AIConversationResponse,
    AIMessageResponse,
    AgentActionCreate,
    AgentActionResponse,
    ValuationRequest,
    ValuationResponse,
    AllInCostResponse,
    PropertyResponse,
    ListingResponse,
    ListingSearchItem,
)

router = APIRouter(prefix="/ai", tags=["AI Agent"])


# ============================================================================
# Conversational AI Real Estate Agent
# ============================================================================

@router.post("/chat", response_model=AIAgentResponse)
async def chat_with_ai_agent(
    payload: AIAgentRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Conversational property assistant.

    Two honest paths:
    - Default (``mock`` provider, i.e. dev/test): a keyword matcher picks one of four
      canned paragraphs and, for a property-shaped question, attaches the healthiest
      ACTIVE listings of the public catalogue. No language model is called, so the
      reply carries ``ai_generated: false`` and ``generated_by: "template"``.
    - A live provider (openai / anthropic / novita / ollama): its answer is used and
      stored with ``ai_generated: true`` + the ``model_used`` id. If the provider is
      unreachable, has no key/balance, or returns an empty completion, we fall back to
      the template above rather than failing the chat - and it stays labelled
      ``ai_generated: false`` so a canned paragraph never reads as a model answer
      (`.qoder/rules/ai-honesty.md`, invariants 3 and 7).

    Either way:
    - Multi-turn: the conversation id threads the messages together; the template
      matcher has no memory of earlier turns
    - Intent buckets: property search, valuation, legal due diligence, other
    - Listings come from recorded rows, each with its stored verification level and
      health score; a low level is reported, never hidden. They are NOT filtered by
      the asker's words - ``listings_filtered_by_query`` says so
    - Follow-up guidance and next-step actions are fixed strings per bucket
    """
    user_query = payload.content.strip()
    query_lower = user_query.lower()

    # Load or create conversation session. The lookup is scoped to the caller:
    # without the user_id filter, anyone passing another user's conversation_id
    # would append their messages into that person's private thread (IDOR).
    conv = None
    if payload.conversation_id:
        c_res = await db.execute(
            select(AIConversation).where(
                AIConversation.id == payload.conversation_id,
                AIConversation.user_id == current_user.id,
            )
        )
        conv = c_res.scalar_one_or_none()

    if not conv:
        conv = AIConversation(
            user_id=current_user.id,
            mode=payload.mode or ConversationMode.GENERAL,
            language=payload.language or "en",
            context=payload.context or {},
        )
        db.add(conv)
        await db.flush()

    # Save user message. The timestamp is set explicitly because the turn order is
    # read back from it: two inserts flushed in one transaction land on the same
    # clock tick, which made "oldest first" a coin flip (the answer could sort
    # before the question it answers).
    user_msg = AIConversationMessage(
        conversation_id=conv.id,
        role="user",
        content=user_query,
        created_at=utc_now(),
    )
    db.add(user_msg)
    await db.flush()

    # Intelligent Real Estate Intent Detection
    intent = "general_inquiry"
    properties_to_suggest = []
    listings_to_suggest = []
    actions = []
    follow_ups = []
    # Real records offered to a live model as grounding, so it quotes rows rather than
    # inventing them. Empty when the intent is not a property search.
    listing_context = ""

    if any(k in query_lower for k in ["bhk", "bedroom", "buy", "flat", "apartment", "villa", "rent", "house", "plot", "sector", "gurgaon", "dubai", "mumbai", "noida"]):
        intent = "property_search"
        # Fetch matching active listings
        stmt = (
            select(Listing)
            .where(Listing.status == ListingStatus.ACTIVE)
            .order_by(Listing.listing_health_score.desc())
            .limit(3)
            .options(selectinload(Listing.property))
        )
        list_res = await db.execute(stmt)
        listings_found = list_res.scalars().all()
        # Serialize the ORM rows, not the response models: a ListingResponse has
        # no `.property`, so iterating over converted models raised AttributeError
        # and turned every property-search chat into a 500.
        listings_to_suggest = [ListingSearchItem.model_validate(l) for l in listings_found]
        properties_to_suggest = [l.property for l in listings_found if l.property is not None]

        # Grounding context read off the ORM rows (a ListingSearchItem has no
        # `.property`, so pulling fields off the response models would raise).
        context_lines = []
        for _l in listings_found[:3]:
            _p = _l.property
            _verif_obj = getattr(_p, "verification_level", None) or getattr(_l, "verification_level", None)
            _verif = getattr(_verif_obj, "value", _verif_obj)
            context_lines.append(
                f"- {_p.title if _p else '(unit)'} | city={_p.city if _p else 'unknown'} "
                f"| price={_l.asking_price} {_l.currency} | verification={_verif}"
            )
        listing_context = "\n".join(context_lines)

        # The matcher does not read the query against city/BHK/price, so the reply
        # must not claim it did. These are the healthiest ACTIVE rows of the public
        # catalogue - real records, wrong promise if described as "matches". A
        # listing has no workspace column, so nothing here is "this workspace's".
        if listings_found:
            ai_text = (
                f"[rule-based reply - koi language model call nahi hua] Aapke shabdon se "
                f"filter nahi hua: ye {len(listings_found)} ACTIVE listings mein se sabse "
                "healthy hain (listing_health_score se order kiye gaye), is platform ke "
                "catalogue se. Har card ka verification level aur trust score asli record se "
                "aata hai — proceed karne se pehle use check karein."
            )
        else:
            ai_text = (
                "[rule-based reply - koi language model call nahi hua] Abhi platform par koi "
                "ACTIVE listing record nahi hai, isliye dikhane ke liye kuch nahi hai. "
                "Listing go-live hone ke baad hi yahin aayegi."
            )
        actions.append({"type": "schedule_visit", "label": "Book Verified Site Visit"})
        actions.append({"type": "calculate_all_in", "label": "Calculate All-In Cost"})
        follow_ups = [
            "Kya aapko East facing aur Vastu-compliant options dekhne hain?",
            "Aapka loan pre-approval status kya hai ya cash purchase plan hai?",
            "Kya aap Family Decision Room mein link share karna chahte hain?",
        ]

    elif any(k in query_lower for k in ["valuation", "price", "rate", "cost", "value", "worth", "sasta", "mehenga"]):
        intent = "valuation_inquiry"
        # Matches what /ai/valuation really does, including its fallback: with no
        # local comparables it uses a labelled reference band, not listings.
        ai_text = (
            "Property OS valuation: price/sqft ya to comparable ACTIVE listings ke median se "
            "compute hota hai (age & floor adjust karke), aur jahan local comps nahi hain wahan "
            "ek labelled reference band se — response ka data_source batata hai kaunsa laga. "
            "Poora valuation report chalao: real price/sqft, comparable count aur confidence "
            "sample size ke hisaab se label ke saath milenge."
        )
        actions.append({"type": "open_avm", "label": "Run Full Property Valuation Report"})
        follow_ups = [
            "Kya aap exact carpet area aur floor number enter karke detailed AVM chahte hain?",
            "Kya aap All-In Cost breakdown (stamp duty, registration, society dues) dekhna chahte hain?",
        ]

    elif any(k in query_lower for k in ["legal", "document", "title", "registry", "rera", "encumbrance", "noc"]):
        intent = "legal_verification"
        # What the code enforces today: /listings/{id}/go-live refuses a home with no
        # verification evidence above "self declared" (admin override is audited). The
        # full title-chain / 30-year EC / RERA / dues pass is designed, not a gate.
        ai_text = (
            "Jo enforce hota hai: listing tabhi public hoti hai jab property par verification "
            "evidence ho (document uploaded ya usse upar ka level); admin override audited hota "
            "hai. Title chain, 30-year EC, RERA aur society dues ka full check abhi designed hai, "
            "har record ka apna evidence level card par dikhta hai — usse zyada ka claim copy mat "
            "kijiye."
        )
        actions.append({"type": "lawyer_review", "label": "Request Partner Lawyer Legal Audit"})
        follow_ups = [
            "Kya aap kisi specific property ka Property Passport scan/download karna chahte hain?",
        ]

    else:
        ai_text = (
            "[rule-based reply - koi language model call nahi hua] Main ek template assistant hoon: "
            "aapke shabd keyword se match karke ek tayar paragraph chunta hai. Property search, "
            "valuation, all-in cost aur legal verification ke baare me pooch sakte hain; numbers "
            "hamesha stored records ya jurisdiction pack se aate hain, kabhi anumaan se nahi."
        )
        follow_ups = [
            "Gurugram Sector 50 mein 3BHK ready-to-move dikhao",
            "Dubai Marina mein 1BHK rental yield kitna hai?",
            "Property purchase par stamp duty aur hidden charges calculate karo",
        ]

    # When a live model provider is configured and actually answers, the reply really
    # is model-generated, so it is stored with ai_generated=True and the model id.
    # Mock is dev-only (it returns a labelled dev string, not a user answer), so the
    # keyword template stays authoritative there. If the provider raises - missing key,
    # no balance, empty completion - we keep the template, honestly labelled
    # ai_generated=False, rather than failing the chat or passing off a canned
    # paragraph as an AI answer (ai-honesty invariants 3 and 7).
    ai_generated = False
    generated_by = "template"
    model_used = None
    if llm_adapter.provider != "mock":
        system_prompt = (
            "You are Teyrano's real-estate assistant. Answer the user's question using "
            "ONLY the facts in the CONTEXT below. Never claim you searched, matched or "
            "filtered listings by the user's words. If a fact is not in the CONTEXT, "
            "write 'CONFIRM: <what is needed>' instead of guessing. Never assert legal "
            "title, OC/CC, RERA approval, ROI or dues status. Keep it concise."
        )
        user_prompt = (
            f"QUESTION: {user_query}\n\nCONTEXT (real records, not filtered by the question):\n"
            f"{listing_context or '(no listing records supplied)'}"
        )
        try:
            model_answer = await llm_adapter.generate_response(system_prompt, user_prompt)
        except LLMUnavailableError:
            model_answer = None
        if model_answer:
            ai_text = model_answer
            ai_generated = True
            generated_by = "model"
            model_used = llm_adapter.active_model

    # Save assistant message. Provenance is stored, not derived from this response:
    # a badge that only the POST payload carries is gone after a reload, and then a
    # canned paragraph is indistinguishable from a model answer in the history.
    asst_msg = AIConversationMessage(
        conversation_id=conv.id,
        role="assistant",
        content=ai_text,
        tool_name=intent,
        ai_generated=ai_generated,
        model_used=model_used,
        created_at=user_msg.created_at + timedelta(microseconds=1),
    )
    db.add(asst_msg)
    await db.commit()

    return AIAgentResponse(
        response=ai_text,
        conversation_id=conv.id,
        mode=conv.mode,
        properties_suggested=properties_to_suggest,
        listings_suggested=listings_to_suggest,
        actions_taken=actions,
        follow_up_questions=follow_ups,
        intent_detected=intent,
        ai_generated=ai_generated,
        generated_by=generated_by,
        model_used=model_used,
        listings_filtered_by_query=False,
    )


@router.get("/conversations", response_model=List[AIConversationResponse])
async def list_ai_conversations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve the caller's own chat history with the AI real estate advisor."""
    stmt = (
        select(AIConversation)
        .where(AIConversation.user_id == current_user.id)
        .order_by(AIConversation.updated_at.desc())
    )
    convs = (await db.execute(stmt)).scalars().all()

    counts: Dict[str, int] = {}
    if convs:
        count_rows = await db.execute(
            select(AIConversationMessage.conversation_id, func.count())
            .where(AIConversationMessage.conversation_id.in_([c.id for c in convs]))
            .group_by(AIConversationMessage.conversation_id)
        )
        counts = {conversation_id: total for conversation_id, total in count_rows.all()}

    return [
        AIConversationResponse(
            id=c.id,
            user_id=c.user_id,
            workspace_id=c.workspace_id,
            mode=c.mode,
            language=c.language,
            summary=c.summary,
            messages_count=counts.get(c.id, 0),
            created_at=c.created_at,
            updated_at=c.updated_at,
        )
        for c in convs
    ]


@router.get("/conversations/{conversation_id}/messages", response_model=List[AIMessageResponse])
async def list_ai_conversation_messages(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """The caller's own transcript for one conversation, oldest first.

    This is what makes the provenance column readable after a reload: `/chat`
    stores ``ai_generated`` on the assistant row, and without this endpoint the
    console could only label a reply while the POST response was still in memory -
    the history it lists was a count with no content. Another user's conversation
    is 404, not 403, so the id does not confirm that a thread exists.
    """
    conv = (
        await db.execute(
            select(AIConversation).where(
                AIConversation.id == conversation_id,
                AIConversation.user_id == current_user.id,
            )
        )
    ).scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")

    stmt = (
        select(AIConversationMessage)
        .where(AIConversationMessage.conversation_id == conv.id)
        .order_by(AIConversationMessage.created_at.asc(), AIConversationMessage.id.asc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


# ============================================================================
# Automated Valuation Model (AVM) & All-In Cost
# ============================================================================

@router.post("/valuation", response_model=ValuationResponse)
async def calculate_valuation(
    payload: ValuationRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Automated Valuation Model (AVM). Uses the median price/sqft of comparable
    ACTIVE listings we actually hold (falling back to a labelled reference band
    when a market has no local comps yet), adjusted for building age & floor.
    Confidence and comparables_count reflect the real sample size.
    """
    base_sqft = payload.area_sqft or 1500.0
    country = (payload.country_code or "").upper()
    currency = {"IN": "INR", "AE": "AED", "UK": "GBP", "SG": "SGD"}.get(country, "USD")

    # ONE resolved basis: the price/sqft, its data_source, and the comparable
    # count all trace to the same row set, so a valuation can never read
    # "2 comparables" on one line and "no local comparables" on the next.
    ppsf, data_source, comps, comps_scope = await market_intel.valuation_basis(
        db, city=payload.city, country_code=country or None,
        property_type=payload.property_type,
    )
    trend = await market_intel.price_trend(
        db, city=payload.city, country_code=country or None,
    )

    # Age and floor adjustments
    age_factor = max(0.75, 1.0 - ((payload.building_age or 3) * 0.015))
    floor_factor = 1.0 + ((payload.floor or 5) * 0.005)

    adj_rate = ppsf * age_factor * floor_factor
    est_value = round(adj_rate * base_sqft, 2)
    range_low = round(est_value * 0.94, 2)
    range_high = round(est_value * 1.06, 2)

    # Calculate All-In Cost from the jurisdiction pack (state-wise statutory
    # stamp/registration, under-construction GST, buyer TDS) — the same single
    # source the standalone calculator uses, so the two can never disagree.
    try:
        pack = country_packs.resolve_pack(country, payload.state_code)
        all_in = AllInCostResponse(**country_packs.build_all_in_cost(
            est_value, pack, payload.construction_stage or country_packs.STAGE_READY,
        ))
    except country_packs.UnsupportedChargeRules:
        all_in = None

    if data_source == "comparable_active_listings":
        methodology = (
            f"Median price/sqft of {comps} comparable ACTIVE listings "
            f"({comps_scope}), adjusted for age & floor."
        )
    else:
        methodology = (
            "Reference rate band (no local comparable listings available), "
            "adjusted for age & floor. Confirm with a full report."
        )

    return ValuationResponse(
        estimated_value=est_value,
        currency=currency,
        confidence=market_intel.confidence_from_sample(comps),
        confidence_basis=f"{comps} comparable listing(s)",
        price_range_low=range_low,
        price_range_high=range_high,
        price_per_sqft=round(adj_rate, 2),
        comparables_count=comps,
        methodology=methodology,
        market_trend=trend["label"],
        price_trend_change_pct=trend["change_pct"],
        data_source=data_source,
        all_in_cost=all_in,
    )


@router.post("/all-in-cost", response_model=AllInCostResponse)
async def calculate_all_in_cost(
    price: float = Query(..., gt=0),
    country_code: str = Query("IN"),
    city: Optional[str] = None,
    state_code: Optional[str] = Query(None, max_length=16),
    construction: str = Query(
        country_packs.STAGE_READY,
        pattern=f"^({'|'.join(country_packs.CONSTRUCTION_STAGES)})$",
        description="ready | under_construction (GST applies only to the latter)",
    ),
):
    """Reference acquisition-cost estimate for implemented jurisdiction rules.

    Unsupported countries return 422 with code unsupported_charge_rules and no
    numeric total. Confirm supported reference rates locally before paying.
    """
    pack = country_packs.resolve_pack(country_code, state_code)
    return AllInCostResponse(**country_packs.build_all_in_cost(price, pack, construction))


@router.post("/generate-listing")
async def generate_listing_content(
    title: str,
    property_type: str,
    bedrooms: int,
    city: str,
    amenities: List[str] = [],
):
    """Draft listing copy from exactly the fields the caller supplied.

    Deterministic template, no model: the payload reports ``ai_generated: false``.
    The previous version asserted "100% verified legal title, clear OC/CC certification",
    "High ROI" and "zero society dues" on the basis of a bedroom count - unverifiable
    legal and financial claims handed to anyone who calls this public endpoint, ready to
    paste into a live listing. Anything the platform has not been told, or has not gone
    through the verification workflow for, stays a visible CONFIRM placeholder.
    """
    amenity_list = ", ".join(a.strip() for a in amenities if a.strip())
    type_label = (property_type.strip().capitalize() or "property")
    clean_title = title.strip()

    headline = f"{bedrooms} BHK {type_label} in {city.strip()}" + (f" - {clean_title}" if clean_title else "")
    description = (
        f"{bedrooms}-bedroom {type_label} in {city.strip()}."
        + (f" Supplied features: {amenity_list}." if amenity_list else "")
        + "\n\nTo confirm before publishing (not supplied, and not verified by the platform):"
        "\n- CONFIRM: carpet / built-up area and floor"
        "\n- CONFIRM: asking price and maintenance charges"
        "\n- CONFIRM: possession date and handover status"
        "\n- CONFIRM: project name and RERA registration number"
        "\n- CONFIRM: title, OC/CC and encumbrance status via the verification workflow"
    )
    first_amenity = amenity_list.split(",")[0].strip() if amenity_list else "the layout"
    reel_script = [
        {"timestamp": "0-3s", "visual": "Entrance and facade", "audio": f"{city.strip()} me {bedrooms} BHK - first look."},
        {"timestamp": "3-7s", "visual": "Living room + balcony", "audio": f"{bedrooms} bedrooms, {first_amenity} - walk through."},
        {"timestamp": "7-11s", "visual": "Kitchen and master bedroom", "audio": "On screen: carpet area, floor, possession date (add your confirmed figures)."},
        {"timestamp": "11-15s", "visual": "Call to action card + QR", "audio": "Site visit book karein - details bio mein."},
    ]

    return {
        "headline": headline,
        "description_en": description,
        "description_hi": (
            f"{city.strip()} में {bedrooms} BHK {type_label}"
            + (f" — दिए गए फ़ीचर: {amenity_list}." if amenity_list else ".")
            + "\n\nप्रकाशित करने से पहले स्वयं पुष्टि करें (प्लेटफ़ॉर्म ने सत्यापित नहीं किया):"
            "\n- CONFIRM: कारपेट / बिल्ट-अप क्षेत्र और फ़्लोर"
            "\n- CONFIRM: कीमत और मेंटेनेंस चार्ज"
            "\n- CONFIRM: पॉज़ेशन / हैंडओवर तिथि"
            "\n- CONFIRM: RERA पंजीकरण संख्या और टाइटल स्थिति"
        ),
        "tags": [t for t in [city.strip().lower(), f"{bedrooms}bhk", property_type.strip().lower()] if t] + ["newlisting"],
        "reel_script_15s": reel_script,
        # Provenance of the copy itself: a template verified nothing, so every factual
        # claim that goes live stays the seller's responsibility, not the platform's.
        "generated_by": "template",
        "ai_generated": False,
        "requires_human_review": True,
        "facts_used": {
            "title": clean_title,
            "property_type": type_label,
            "bedrooms": bedrooms,
            "city": city.strip(),
            "amenities": [a.strip() for a in amenities if a.strip()],
        },
        "unverified_claims_omitted": [
            "legal title / OC-CC status",
            "expected return on investment",
            "outstanding society dues",
            "legal clearance",
        ],
    }


@router.get("/market-insights")
async def get_market_insights(
    city: str = Query("Gurugram"),
    country_code: str = Query("IN"),
    db: AsyncSession = Depends(get_db),
):
    """Market trends & demand for one city, computed from the platform's own
    ACTIVE verified inventory (with provenance), not hard-coded figures."""
    return await market_intel.market_insights(db, city=city, country_code=country_code)


# ============================================================================
# Approval-gated agent actions (AI Safety Firewall)
#
# The assistant may PROPOSE an action, but nothing with a real-world effect
# happens until a human approves it. Proposals are persisted in PENDING state;
# approve runs the registered executor and records the outcome; reject retires
# it. Actions are strictly per-user — one user can never see or decide another's.
# ============================================================================

async def _exec_send_inquiry(db: AsyncSession, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
    listing_id = payload.get("listing_id")
    if not listing_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="send_inquiry requires payload.listing_id")
    lead = await create_listing_inquiry(db, listing_id, user, payload.get("notes"))
    return {"lead_id": lead.id, "listing_id": lead.listing_id}


# Only actions the platform can actually carry out are acceptable. Adding a
# type here is the single place that turns a proposal into a real capability.
EXECUTORS = {
    "send_inquiry": _exec_send_inquiry,
}


async def _action_or_404(db: AsyncSession, action_id: str, user: User) -> AgentAction:
    action = (await db.execute(
        select(AgentAction).where(AgentAction.id == action_id, AgentAction.user_id == user.id)
    )).scalar_one_or_none()
    if not action:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Action not found")
    return action


@router.post("/actions", response_model=AgentActionResponse, status_code=status.HTTP_201_CREATED)
async def propose_agent_action(
    payload: AgentActionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record an agent-proposed action. Creates NO side effects — the action
    stays PENDING until explicitly approved."""
    if payload.action_type not in EXECUTORS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported action type. Allowed: {sorted(EXECUTORS)}",
        )

    # If a conversation is referenced it must belong to the caller.
    conversation_id = None
    if payload.conversation_id:
        conv = (await db.execute(
            select(AIConversation).where(
                AIConversation.id == payload.conversation_id,
                AIConversation.user_id == current_user.id,
            )
        )).scalar_one_or_none()
        if not conv:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
        conversation_id = conv.id

    action = AgentAction(
        user_id=current_user.id,
        conversation_id=conversation_id,
        action_type=payload.action_type,
        payload=payload.payload,
        status=AgentActionStatus.PENDING,
    )
    db.add(action)
    await log_audit_event(
        db, current_user.id, "agent.action_proposed", "agent_action",
        {"action_id": action.id, "type": action.action_type},
    )
    await db.commit()
    await db.refresh(action)
    return action


@router.get("/actions", response_model=List[AgentActionResponse])
async def list_agent_actions(
    status_filter: Optional[AgentActionStatus] = Query(None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List the caller's proposed actions (own only)."""
    stmt = select(AgentAction).where(AgentAction.user_id == current_user.id)
    if status_filter:
        stmt = stmt.where(AgentAction.status == status_filter)
    stmt = stmt.order_by(AgentAction.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/actions/{id}", response_model=AgentActionResponse)
async def get_agent_action(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Fetch a single proposed action. Owner only."""
    return await _action_or_404(db, id, current_user)


@router.post("/actions/{id}/approve", response_model=AgentActionResponse)
async def approve_agent_action(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Human sign-off: execute the proposed action and record the result. Only
    the owner may approve, and only while it is still PENDING.

    The PENDING -> APPROVED transition is an *atomic, conditional UPDATE* that
    doubles as the single execution guard: under concurrent approvals (double
    click / client retry) exactly one caller affects 1 row and proceeds to run
    the executor, while every other caller affects 0 rows and stops with 409.
    Without it the old read-then-run pattern could execute the side effect twice
    (e.g. create two CRM leads for one inquiry) — unacceptable for real-world
    effects. This is at-most-once: if the process dies after the claim but before
    EXECUTED, the action stays APPROVED and is never silently re-run."""
    now = datetime.now(timezone.utc)
    claim = await db.execute(
        update(AgentAction)
        .where(
            AgentAction.id == id,
            AgentAction.user_id == current_user.id,
            AgentAction.status == AgentActionStatus.PENDING,
        )
        .values(status=AgentActionStatus.APPROVED, decided_at=now)
    )
    await db.commit()
    if claim.rowcount != 1:
        # Not the owner's row -> 404; already decided by someone else -> 409.
        action = await _action_or_404(db, id, current_user)
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Action already {action.status.value}",
        )

    # Re-fetch the row we just claimed (now APPROVED) to run its executor.
    action = await _action_or_404(db, id, current_user)
    try:
        executor = EXECUTORS[action.action_type]
    except KeyError:
        action.status = AgentActionStatus.FAILED
        action.error = "No executor registered for this action type"
        action.decided_at = now
        await db.commit()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=action.error)

    try:
        result = await executor(db, current_user, action.payload or {})
        action.status = AgentActionStatus.EXECUTED
        action.result = result
    except HTTPException as exc:
        # The intended effect failed (e.g. listing removed): persist the reason.
        action.status = AgentActionStatus.FAILED
        action.error = str(exc.detail)
        action.decided_at = now
        await db.commit()
        raise

    action.decided_at = now
    await log_audit_event(
        db, current_user.id, "agent.action_approved", "agent_action",
        {"action_id": action.id, "type": action.action_type, "result": action.result},
    )
    await db.commit()
    await db.refresh(action)
    return action


@router.post("/actions/{id}/reject", response_model=AgentActionResponse)
async def reject_agent_action(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Decline a proposed action. Nothing is executed. Owner only."""
    action = await _action_or_404(db, id, current_user)
    if action.status != AgentActionStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Action already {action.status.value}",
        )
    action.status = AgentActionStatus.REJECTED
    action.decided_at = datetime.now(timezone.utc)
    await log_audit_event(
        db, current_user.id, "agent.action_rejected", "agent_action", {"action_id": action.id}
    )
    await db.commit()
    await db.refresh(action)
    return action
