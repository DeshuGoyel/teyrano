from typing import List, Optional
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy import func, case, and_, or_
from app.core.database import get_db
from app.core.rbac import get_current_user, get_optional_user, log_audit_event, require_ws_editor
from app.models.models import User, Membership
from app.models.property import Property, Listing, ListingStatus, ListingType, VerificationLevel
from app.services.inquiry import create_listing_inquiry
from app.services.fx import to_usd_sql, to_usd, usd_multiplier, usd_multiplier_live
from app.services import wallet as wallet_service
from app.services.wallet import InsufficientCredits
from app.services.email import send_email
from app.schemas.property_os import (
    ListingCreate,
    ListingUpdate,
    ListingResponse,
    ListingOwnerItem,
    ListingDetailResponse,
    ListingSearchItem,
    ListingSearchResults,
    ListingPromoteRequest,
    ListingPromotionStatusResponse,
    PromotionBenchmarkResponse,
)

router = APIRouter(prefix="/listings", tags=["Listings"])


def _contains_pattern(value: str) -> str:
    """Build a literal, case-insensitive substring pattern for a SQL LIKE query."""
    escaped = value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"

# Any evidence level above "self declared" is enough to publish; a plain owner
# assertion is not. Admins may override deliberately (audited).
_PUBLISHABLE_LEVELS = {
    VerificationLevel.DOCUMENT_UPLOADED,
    VerificationLevel.SOURCE_CHECKED,
    VerificationLevel.PROFESSIONAL_REVIEWED,
}


async def _require_publishable(db: AsyncSession, listing: Listing, current_user: User) -> None:
    """Refuse to make a listing public unless the home has verification evidence.

    The promise is "know everything before you pay"; a home that is searchable
    with 0 checks contradicts it. Admins may publish deliberately."""
    if current_user.is_admin:
        return
    prop = (
        await db.execute(select(Property).where(Property.id == listing.property_id))
    ).scalar_one_or_none()
    if prop is not None and (prop.is_verified or prop.verification_level in _PUBLISHABLE_LEVELS):
        return
    raise HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail=(
            "This home has no verification evidence yet, so it cannot go live. "
            "Upload a document or wait for a reviewer; the listing stays a draft."
        ),
    )


@router.post("/", response_model=ListingResponse, status_code=status.HTTP_201_CREATED)
async def create_listing(
    payload: ListingCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Publish a new listing (Zero fee, algorithmic relevance)."""
    # Verify property exists and the caller is its owner — otherwise anyone
    # could publish listings on someone else's property.
    prop_res = await db.execute(select(Property).where(Property.id == payload.property_id))
    prop = prop_res.scalar_one_or_none()
    if not prop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")
    if prop.owner_id != current_user.id and not getattr(current_user, "is_admin", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the property owner or platform admin can publish a listing",
        )

    is_active_initial = bool(
        getattr(current_user, "is_admin", False)
        or getattr(prop, "is_verified", False)
        or getattr(prop, "verification_level", None) in _PUBLISHABLE_LEVELS
    )
    new_listing = Listing(
        seller_id=current_user.id,
        status=ListingStatus.ACTIVE if is_active_initial else ListingStatus.DRAFT,
        **payload.model_dump(),
    )
    db.add(new_listing)
    await db.commit()
    await db.refresh(new_listing)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="listing.create",
        entity="listing",
        metadata_info={"listing_id": new_listing.id, "price": new_listing.asking_price},
    )
    return new_listing


@router.get("/", response_model=ListingSearchResults)
async def search_listings(
    city: Optional[str] = None,
    search: Optional[str] = Query(None, min_length=1, max_length=120),
    country_code: Optional[str] = None,
    listing_type: Optional[ListingType] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    bedrooms: Optional[int] = None,
    sort_by: str = Query("newest", pattern="^(newest|price_asc|price_desc|relevance)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """Search active database listings; market coverage depends on records present."""
    stmt = select(Listing).join(Property).where(Listing.status == ListingStatus.ACTIVE)

    if country_code:
        stmt = stmt.where(Property.country_code == country_code.upper())
    if city and city.strip():
        stmt = stmt.where(Property.city.ilike(_contains_pattern(city.strip()), escape="\\"))
    if search and search.strip():
        pattern = _contains_pattern(search.strip())
        stmt = stmt.where(
            or_(
                Property.title.ilike(pattern, escape="\\"),
                Property.city.ilike(pattern, escape="\\"),
                Property.society_name.ilike(pattern, escape="\\"),
            )
        )
    if listing_type:
        stmt = stmt.where(Listing.listing_type == listing_type)
    if min_price is not None:
        stmt = stmt.where(Listing.asking_price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Listing.asking_price <= max_price)
    if bedrooms is not None:
        stmt = stmt.where(Property.bedrooms >= bedrooms)

    # Count
    count_stmt = select(func.count()).select_from(stmt.subquery())
    total_res = await db.execute(count_stmt)
    total = total_res.scalar() or 0

    # Sorting. Paid placement first: any listing with an active promotion bid
    # outranks organic results, ordered by bid value. Because the marketplace is
    # multi-currency, bids are ranked on a USD-equivalent basis (see fx service)
    # so a 5,000 USD placement correctly outranks a 100,000 INR one — the raw
    # stored amount is never changed, only the comparison key. Within the same
    # placement tier (or for non-promoted rows) the caller's chosen sort applies
    # as the stable secondary order (price sorts are likewise USD-normalised).
    now = datetime.now(timezone.utc)
    bid_usd = to_usd_sql(Listing.promotion_bid, Listing.promotion_currency)
    price_usd = to_usd_sql(Listing.asking_price, Listing.currency)
    promoted_rank = case(
        (and_(Listing.promotion_bid > 0, Listing.promotion_expires_at > now), bid_usd),
        else_=0.0,
    )

    if sort_by == "price_asc":
        secondary = (price_usd.asc(),)
    elif sort_by == "price_desc":
        secondary = (price_usd.desc(),)
    elif sort_by == "relevance":
        secondary = (Listing.listing_health_score.desc(), Listing.created_at.desc())
    else:
        secondary = (Listing.created_at.desc(),)

    stmt = stmt.order_by(promoted_rank.desc(), *secondary)

    stmt = stmt.offset((page - 1) * page_size).limit(page_size).options(selectinload(Listing.property))
    result = await db.execute(stmt)
    items = result.scalars().all()

    return ListingSearchResults(
        results=[ListingSearchItem.model_validate(it) for it in items],
        total=total,
        page=page,
        page_size=page_size,
        has_more=(page * page_size) < total,
    )


@router.get("/featured", response_model=List[ListingSearchItem])
async def get_featured_listings(
    limit: int = Query(6, ge=1, le=20),
    db: AsyncSession = Depends(get_db),
):
    """Get algorithmically curated high-trust listings."""
    stmt = (
        select(Listing)
        .where(Listing.status == ListingStatus.ACTIVE)
        .order_by(Listing.featured.desc(), Listing.listing_health_score.desc())
        .limit(limit)
        .options(selectinload(Listing.property))
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/my", response_model=List[ListingOwnerItem])
async def get_my_listings(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Fetch current user's active/draft listings as seller or agent.

    The embedded property fields are the same privacy-safe brief used by the public
    catalogue; the owner's exact address and coordinates are not added here.
    """
    stmt = (
        select(Listing)
        .where((Listing.seller_id == current_user.id) | (Listing.agent_id == current_user.id))
        .order_by(Listing.created_at.desc())
        .options(selectinload(Listing.property))
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/promotion-benchmark", response_model=PromotionBenchmarkResponse)
async def get_promotion_benchmark(
    city: str = Query(..., description="Target city to benchmark (e.g. Dubai, Mumbai, Bengaluru)"),
    db: AsyncSession = Depends(get_db),
):
    """City/market level benchmark for agents to see the leading bid to beat."""
    now = datetime.now(timezone.utc)
    city_stmt = (
        select(Listing)
        .join(Property, Listing.property_id == Property.id)
        .where(
            Listing.status == ListingStatus.ACTIVE,
            Listing.promotion_bid > 0,
            Listing.promotion_expires_at > now,
            func.lower(Property.city) == city.strip().lower(),
        )
    )
    active_promotions = (await db.execute(city_stmt)).scalars().all()
    if not active_promotions:
        return PromotionBenchmarkResponse(
            city=city,
            total_active_promotions=0,
            top_bid_amount=None,
            top_bid_currency=None,
            top_bid_usd_approx=None,
            minimum_bid_to_rank_first=10.0,
        )

    promotions_sorted = sorted(
        active_promotions,
        key=lambda item: to_usd(item.promotion_bid, item.promotion_currency),
        reverse=True,
    )
    leader = promotions_sorted[0]
    leader_usd = round(to_usd(leader.promotion_bid, leader.promotion_currency), 2)
    min_bid = round(leader.promotion_bid + 1.0, 2)

    return PromotionBenchmarkResponse(
        city=city,
        total_active_promotions=len(active_promotions),
        top_bid_amount=leader.promotion_bid,
        top_bid_currency=leader.promotion_currency,
        top_bid_usd_approx=leader_usd,
        minimum_bid_to_rank_first=min_bid,
    )


def _party_can_see(listing: Listing, viewer: Optional[User]) -> bool:
    """Whether a not-yet-public listing may be shown to this caller.

    Its seller, its named agent and a platform admin. Nobody else: a draft, a
    paused home or a sold one is the party's own business until they publish it,
    and the id is not a password."""
    if viewer is None:
        return False
    return bool(
        getattr(viewer, "is_admin", False)
        or listing.seller_id == viewer.id
        or listing.agent_id == viewer.id
    )


@router.get("/{listing_id}", response_model=ListingDetailResponse)
async def get_listing_detail(
    listing_id: str,
    viewer: Optional[User] = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    """Fetch a published listing profile and count the view.

    Anything that is not ACTIVE is readable by its seller, its agent and an admin
    only; everyone else gets 404, since 403 would confirm that the id belongs to a
    home somebody has not published yet. The counter moves only on a published
    listing: an owner previewing their own draft, a buyer reloading a sold home or
    a stranger probing ids must not inflate the "N people have seen this" number
    that sellers are shown and charged against."""
    stmt = (
        select(Listing)
        .where(Listing.id == listing_id)
        .options(selectinload(Listing.property), selectinload(Listing.seller))
    )
    result = await db.execute(stmt)
    listing = result.scalar_one_or_none()
    if not listing or (listing.status != ListingStatus.ACTIVE and not _party_can_see(listing, viewer)):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")

    # Increment view counter
    if listing.status == ListingStatus.ACTIVE:
        listing.view_count += 1
        await db.commit()
        await db.refresh(listing)

    return listing


@router.put("/{listing_id}", response_model=ListingResponse)
async def update_listing(
    listing_id: str,
    payload: ListingUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update listing details, pricing or media assets."""
    stmt = select(Listing).where(Listing.id == listing_id)
    result = await db.execute(stmt)
    listing = result.scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")
    if (
        listing.seller_id != current_user.id
        and listing.agent_id != current_user.id
        and not getattr(current_user, "is_admin", False)
    ):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized")

    update_dict = payload.model_dump(exclude_unset=True)
    if update_dict.get("status") == ListingStatus.ACTIVE and listing.status != ListingStatus.ACTIVE:
        await _require_publishable(db, listing, current_user)
    for key, value in update_dict.items():
        setattr(listing, key, value)

    await db.commit()
    await db.refresh(listing)
    return listing


@router.put("/{listing_id}/status", response_model=ListingResponse)
async def update_listing_status(
    listing_id: str,
    new_status: ListingStatus,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Change listing status (ACTIVE, UNDER_OFFER, SOLD, WITHDRAWN)."""
    stmt = select(Listing).where(Listing.id == listing_id)
    result = await db.execute(stmt)
    listing = result.scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")
    if (
        listing.seller_id != current_user.id
        and listing.agent_id != current_user.id
        and not getattr(current_user, "is_admin", False)
    ):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized")

    if new_status == ListingStatus.ACTIVE and listing.status != ListingStatus.ACTIVE:
        await _require_publishable(db, listing, current_user)

    listing.status = new_status
    await db.commit()
    await db.refresh(listing)
    return listing


@router.delete("/{listing_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_listing(
    listing_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a listing (owner, agent or platform admin)."""
    stmt = select(Listing).where(Listing.id == listing_id)
    result = await db.execute(stmt)
    listing = result.scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")
    if (
        listing.seller_id != current_user.id
        and listing.agent_id != current_user.id
        and not getattr(current_user, "is_admin", False)
    ):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized")

    prop_id = listing.property_id
    await db.delete(listing)
    await db.commit()
    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="listing.delete",
        entity="listing",
        metadata_info={"listing_id": listing_id, "property_id": prop_id},
    )
    return None


@router.post("/{listing_id}/go-live", response_model=ListingResponse)
async def go_live_listing(
    listing_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Publish a draft once the home has verification evidence.

    409 when there is none: the listing stays a draft rather than appearing in
    public search as a checked home it is not."""
    listing = await _owned_listing(db, listing_id, current_user)
    if listing.status == ListingStatus.ACTIVE:
        return listing
    await _require_publishable(db, listing, current_user)

    listing.status = ListingStatus.ACTIVE
    await db.commit()
    await db.refresh(listing)
    await log_audit_event(
        db=db, user_id=current_user.id, action="listing.go_live", entity="listing",
        metadata_info={"listing_id": listing.id},
    )
    return listing


@router.post("/{listing_id}/inquire", status_code=status.HTTP_201_CREATED)
async def inquire_listing(
    listing_id: str,
    notes: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Submit buyer inquiry. Automatically creates a CRM Lead in the
    listing owner's workspace so the seller/agent sees it in their own CRM."""
    new_lead = await create_listing_inquiry(db, listing_id, current_user, notes)
    await db.commit()

    return {
        "message": "Inquiry recorded successfully. Agent will contact you shortly.",
        "lead_id": new_lead.id,
        "listing_id": new_lead.listing_id,
    }


@router.get("/{listing_id}/analytics")
async def get_listing_analytics(
    listing_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve listing performance analytics (views, inquiries, health score)."""
    stmt = select(Listing).where(Listing.id == listing_id)
    result = await db.execute(stmt)
    listing = result.scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")
    if listing.seller_id != current_user.id and listing.agent_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized")

    return {
        "listing_id": listing.id,
        "views": listing.view_count,
        "inquiries": listing.inquiry_count,
        "health_score": listing.listing_health_score,
        "price_history": [{"date": listing.created_at.isoformat(), "price": listing.asking_price}],
        "conversion_rate": round((listing.inquiry_count / max(1, listing.view_count)) * 100, 2),
    }


# ============================================================================
# Bid-to-promote (paid placement)
#
# A seller (or their agent) bids to rank their listing above organic results in
# public search — higher active bid = higher rank. Only the badge is_promoted is
# public; the bid amount itself is visible solely to the owner via the status
# endpoint. This is a placement signal, not a fabricated quality score.
# ============================================================================

async def _owned_listing(db: AsyncSession, listing_id: str, current_user: User) -> Listing:
    listing = (
        await db.execute(
            select(Listing)
            .options(selectinload(Listing.property), selectinload(Listing.seller))
            .where(Listing.id == listing_id)
        )
    ).scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")
    if (
        listing.seller_id != current_user.id
        and listing.agent_id != current_user.id
        and not getattr(current_user, "is_admin", False)
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the listing owner, their agent, or platform admin can manage promotion",
        )
    return listing


@router.post("/{listing_id}/promote", response_model=ListingResponse)
async def promote_listing(
    listing_id: str,
    payload: ListingPromoteRequest,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(require_ws_editor),
    db: AsyncSession = Depends(get_db),
):
    """Place or raise a paid promotion for the chosen active window.

    This now *charges* the caller's workspace wallet (1 credit per day). The
    debit and the placement commit together — if the wallet is short the request
    is a 402 and no placement is written, so a boost can never be granted for
    free."""
    listing = await _owned_listing(db, listing_id, current_user)
    cost = wallet_service.promotion_cost(payload.days)

    # Approximate USD value of the (ranking) bid for the receipt — live feed if
    # reachable, else the static reference. Never blocks the charge on a miss.
    mult, fx_source = await usd_multiplier_live(listing.currency)
    try:
        txn = await wallet_service.debit(
            db,
            workspace_id=membership.workspace_id,
            amount=cost,
            reason=f"promotion:{listing.id}",
            user_id=current_user.id,
            reference_type="listing",
            reference_id=listing.id,
            meta={
                "bid": payload.bid_amount, "bid_currency": listing.currency,
                "bid_usd_approx": round(payload.bid_amount * mult, 2),
                "fx_source": fx_source, "days": payload.days,
            },
        )
    except InsufficientCredits as exc:
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail=str(exc))

    balance_after = txn.balance_after  # capture before commit expires the instance

    listing.promotion_bid = payload.bid_amount
    listing.promotion_currency = listing.currency
    listing.promotion_expires_at = datetime.now(timezone.utc) + timedelta(days=payload.days)
    await db.commit()
    await db.refresh(listing)

    # Check for competitors in the same city that were outbid by this new bid
    now = datetime.now(timezone.utc)
    new_bid_usd = round(to_usd(listing.promotion_bid, listing.promotion_currency), 2)
    city = listing.property.city if listing.property else None
    if city:
        comp_stmt = (
            select(Listing)
            .join(Property, Listing.property_id == Property.id)
            .options(selectinload(Listing.seller), selectinload(Listing.property))
            .where(
                Listing.id != listing.id,
                Listing.status == ListingStatus.ACTIVE,
                Listing.promotion_bid > 0,
                Listing.promotion_expires_at > now,
                func.lower(Property.city) == city.strip().lower(),
            )
        )
        competitors = (await db.execute(comp_stmt)).scalars().all()
        for comp in competitors:
            comp_bid_usd = round(to_usd(comp.promotion_bid, comp.promotion_currency), 2)
            if new_bid_usd > comp_bid_usd:
                await log_audit_event(
                    db=db,
                    user_id=current_user.id,
                    action="listing.outbid",
                    entity="listing",
                    metadata_info={
                        "listing_id": comp.id,
                        "outbid_by_listing_id": listing.id,
                        "city": city,
                        "previous_bid": comp.promotion_bid,
                        "previous_bid_currency": comp.promotion_currency,
                        "previous_bid_usd": comp_bid_usd,
                        "new_leader_bid": listing.promotion_bid,
                        "new_leader_currency": listing.promotion_currency,
                        "new_leader_bid_usd": new_bid_usd,
                    },
                )
                recipient_email = comp.seller.email if comp.seller else None
                if recipient_email:
                    send_email(
                        to_email=recipient_email,
                        subject=f"Your listing in {city} was outbid on Teyrano",
                        text_content=(
                            f"Hello,\n\n"
                            f"Another listing in {city} has placed a higher sponsorship bid "
                            f"({listing.promotion_bid} {listing.promotion_currency}) and claimed the top spot.\n\n"
                            f"Your current bid is {comp.promotion_bid} {comp.promotion_currency}.\n"
                            f"To reclaim rank #1, visit your Teyrano dashboard and raise your promotion bid.\n\n"
                            f"— Teyrano Team"
                        ),
                        html_content=(
                            f"<p>Hello,</p>"
                            f"<p>Another listing in <strong>{city}</strong> has placed a higher sponsorship bid "
                            f"(<strong>{listing.promotion_bid} {listing.promotion_currency}</strong>) and claimed the top spot.</p>"
                            f"<p>Your current bid is {comp.promotion_bid} {comp.promotion_currency}.</p>"
                            f"<p><a href='https://teyrano.com/console'>Reclaim Rank #1 on Teyrano</a></p>"
                        ),
                    )

    await log_audit_event(
        db=db, user_id=current_user.id, action="listing.promoted", entity="listing",
        metadata_info={
            "listing_id": listing.id, "bid": listing.promotion_bid, "days": payload.days,
            "credits_charged": cost, "balance_after": balance_after,
        },
    )
    await db.commit()
    return listing


@router.delete("/{listing_id}/promote", response_model=ListingResponse)
async def cancel_listing_promotion(
    listing_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Withdraw a promotion: clears the bid so organic ranking resumes."""
    listing = await _owned_listing(db, listing_id, current_user)
    listing.promotion_bid = 0
    listing.promotion_expires_at = None
    await db.commit()
    await db.refresh(listing)

    await log_audit_event(
        db=db, user_id=current_user.id, action="listing.promotion_cancelled", entity="listing",
        metadata_info={"listing_id": listing.id},
    )
    return listing


@router.get("/{listing_id}/promote", response_model=ListingPromotionStatusResponse)
async def get_listing_promotion(
    listing_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Owner/agent view of the current promotion, including competitive outbid rank."""
    listing = await _owned_listing(db, listing_id, current_user)
    city = listing.property.city if listing.property else None
    now = datetime.now(timezone.utc)

    promotions_in_city = []
    if city:
        city_stmt = (
            select(Listing)
            .join(Property, Listing.property_id == Property.id)
            .where(
                Listing.status == ListingStatus.ACTIVE,
                Listing.promotion_bid > 0,
                Listing.promotion_expires_at > now,
                func.lower(Property.city) == city.strip().lower(),
            )
        )
        active_promotions = (await db.execute(city_stmt)).scalars().all()
        promotions_in_city = sorted(
            active_promotions,
            key=lambda item: (
                to_usd(item.promotion_bid, item.promotion_currency),
                -item.created_at.timestamp() if item.created_at else 0,
            ),
            reverse=True,
        )

    total_promoted = len(promotions_in_city)
    leader = promotions_in_city[0] if promotions_in_city else None
    leader_bid = leader.promotion_bid if leader else None
    leader_curr = leader.promotion_currency if leader else None
    leader_usd = to_usd(leader.promotion_bid, leader.promotion_currency) if leader else 0.0

    market_rank = None
    is_outbid = False
    if listing.is_promoted:
        for idx, item in enumerate(promotions_in_city):
            if item.id == listing.id:
                market_rank = idx + 1
                break
        if market_rank is None:
            market_rank = total_promoted + 1
        is_outbid = (market_rank > 1)

    if not leader or (listing.is_promoted and market_rank == 1):
        min_to_lead = listing.promotion_bid if listing.promotion_bid > 0 else 10.0
    else:
        mult = usd_multiplier(listing.currency or "USD")
        if mult > 0:
            target_amount = (leader_usd / mult) + 1.0
        else:
            target_amount = leader_usd + 1.0
        min_to_lead = round(target_amount, 2)

    return {
        "listing_id": listing.id,
        "bid": listing.promotion_bid,
        "currency": listing.promotion_currency,
        "expires_at": listing.promotion_expires_at.isoformat() if listing.promotion_expires_at else None,
        "is_promoted": listing.is_promoted,
        "is_outbid": is_outbid,
        "market_rank": market_rank,
        "total_promoted_in_market": total_promoted,
        "leading_bid_in_market": leader_bid,
        "leading_bid_currency": leader_curr,
        "minimum_bid_to_lead": min_to_lead,
    }
