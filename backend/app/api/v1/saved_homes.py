"""Saved homes / buyer wishlist router (S07).

Provides endpoints to bookmark listings, view saved homes with enriched check and
price details, update private notes, and remove saved listings. All operations are
scoped to the caller's active workspace and authenticated identity.
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func as sa_func, update as sa_update

from app.core.database import get_db
from app.core.rbac import get_current_user, get_active_workspace, log_audit_event
from app.models.models import User, Membership
from app.models.property import Listing, ListingStatus, Property, SavedListing, BuyerCollection
from app.models.verification import VerificationRecord
from app.services.country_packs import resolve_pack, build_all_in_cost
from app.schemas.financial_schedules import PriceBenchmarkRequest
from app.services.financial_schedules import compute_price_benchmark
from app.services.title_chain import evaluate_title_chain
from app.schemas.saved_listing import (
    SavedListingCreate,
    SavedListingUpdateNotes,
    SavedListingStatus,
    SavedListingItem,
    BuyerCollectionCreate,
    BuyerCollectionUpdate,
    BuyerCollectionOut,
    AssignCollectionRequest,
    SavedHomesComparisonRequest,
    SavedHomesComparisonResponse,
    ComparisonPropertyItem,
    ComparisonCheckDetail,
    ComparisonCheckRow,
    ComparisonAllInCostRow,
    ComparisonMetricsDelta,
)

router = APIRouter(prefix="/saved-homes", tags=["Saved Homes"])


COMPARISON_CHECK_DEFINITIONS = [
    ("check_1", "Title Deed Search"),
    ("check_2", "Owner Identity & e-KYC"),
    ("check_3", "No Dues & Encumbrance Certificate"),
    ("check_4", "Municipal Approvals & Building Permit"),
    ("check_5", "Agent / Broker Licence"),
    ("check_6", "Price vs Government Registry"),
    ("check_7", "Physical Site Verification Photos"),
]


def _to_saved_item(
    saved: SavedListing,
    listing: Listing,
    prop: Property,
    record: Optional[VerificationRecord],
    col: Optional[BuyerCollection] = None,
) -> SavedListingItem:
    checks = record.checks if record and record.checks else {}
    passed = sum(1 for c in checks.values() if isinstance(c, dict) and c.get("passed"))
    filed = sum(1 for c in checks.values() if isinstance(c, dict) and c.get("filed", True))
    return SavedListingItem(
        id=saved.id,
        listing_id=listing.id,
        property_id=prop.id,
        title=prop.title,
        city=prop.city,
        country_code=prop.country_code,
        asking_price=listing.asking_price,
        currency=listing.currency,
        property_type=prop.property_type.value if hasattr(prop.property_type, "value") else str(prop.property_type),
        bedrooms=prop.bedrooms,
        bathrooms=prop.bathrooms,
        carpet_area_sqft=prop.carpet_area_sqft,
        status=listing.status.value if hasattr(listing.status, "value") else str(listing.status),
        notes=saved.notes,
        collection_id=saved.collection_id,
        collection_name=col.name if col else None,
        checks_passed=passed,
        checks_filed=filed,
        checks_total=7,
        listed_on=listing.created_at.strftime("%Y-%m-%d") if listing.created_at else None,
        saved_at=saved.created_at,
    )


@router.get("/collections", response_model=List[BuyerCollectionOut])
async def list_buyer_collections(
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> List[BuyerCollectionOut]:
    """List private folders/collections created by the buyer."""
    stmt = (
        select(BuyerCollection)
        .where(
            BuyerCollection.workspace_id == membership.workspace_id,
            BuyerCollection.user_id == current_user.id,
        )
        .order_by(BuyerCollection.created_at.asc())
    )
    cols = (await db.execute(stmt)).scalars().all()
    out = []
    for c in cols:
        count_stmt = select(sa_func.count(SavedListing.id)).where(SavedListing.collection_id == c.id)
        item_count = (await db.execute(count_stmt)).scalar() or 0
        out.append(BuyerCollectionOut(
            id=c.id,
            name=c.name,
            description=c.description,
            color=c.color,
            item_count=item_count,
            created_at=c.created_at,
        ))
    return out


@router.post("/collections", response_model=BuyerCollectionOut, status_code=status.HTTP_201_CREATED)
async def create_buyer_collection(
    payload: BuyerCollectionCreate,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> BuyerCollectionOut:
    """Create a new private collection folder for saved homes."""
    col = BuyerCollection(
        workspace_id=membership.workspace_id,
        user_id=current_user.id,
        name=payload.name.strip(),
        description=payload.description.strip() if payload.description else None,
        color=payload.color or "emerald",
    )
    db.add(col)
    await db.commit()
    await db.refresh(col)
    return BuyerCollectionOut(
        id=col.id,
        name=col.name,
        description=col.description,
        color=col.color,
        item_count=0,
        created_at=col.created_at,
    )


@router.put("/collections/{collection_id}", response_model=BuyerCollectionOut)
async def update_buyer_collection(
    collection_id: str,
    payload: BuyerCollectionUpdate,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> BuyerCollectionOut:
    """Update name, color, or description of a collection folder."""
    stmt = select(BuyerCollection).where(
        BuyerCollection.id == collection_id,
        BuyerCollection.workspace_id == membership.workspace_id,
        BuyerCollection.user_id == current_user.id,
    )
    col = (await db.execute(stmt)).scalar_one_or_none()
    if not col:
        raise HTTPException(status_code=404, detail="Collection not found")
    if payload.name is not None:
        col.name = payload.name.strip()
    if payload.description is not None:
        col.description = payload.description.strip() if payload.description else None
    if payload.color is not None:
        col.color = payload.color
    await db.commit()
    await db.refresh(col)
    count_stmt = select(sa_func.count(SavedListing.id)).where(SavedListing.collection_id == col.id)
    item_count = (await db.execute(count_stmt)).scalar() or 0
    return BuyerCollectionOut(
        id=col.id,
        name=col.name,
        description=col.description,
        color=col.color,
        item_count=item_count,
        created_at=col.created_at,
    )


@router.delete("/collections/{collection_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_buyer_collection(
    collection_id: str,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
):
    """Delete a collection folder without deleting the saved homes inside it."""
    stmt = select(BuyerCollection).where(
        BuyerCollection.id == collection_id,
        BuyerCollection.workspace_id == membership.workspace_id,
        BuyerCollection.user_id == current_user.id,
    )
    col = (await db.execute(stmt)).scalar_one_or_none()
    if not col:
        raise HTTPException(status_code=404, detail="Collection not found")
    await db.execute(
        sa_update(SavedListing)
        .where(SavedListing.collection_id == collection_id)
        .values(collection_id=None)
    )
    await db.delete(col)
    await db.commit()
    return None


@router.get("", response_model=List[SavedListingItem])
async def list_saved_homes(
    collection_id: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> List[SavedListingItem]:
    """List all saved listings for the authenticated user within their active workspace, optionally filtered by collection."""
    stmt = (
        select(SavedListing, Listing, Property, VerificationRecord, BuyerCollection)
        .join(Listing, SavedListing.listing_id == Listing.id)
        .join(Property, Listing.property_id == Property.id)
        .outerjoin(VerificationRecord, Property.id == VerificationRecord.property_id)
        .outerjoin(BuyerCollection, SavedListing.collection_id == BuyerCollection.id)
        .where(
            SavedListing.workspace_id == membership.workspace_id,
            SavedListing.user_id == current_user.id,
            Listing.status == ListingStatus.ACTIVE,
        )
    )
    if collection_id:
        stmt = stmt.where(SavedListing.collection_id == collection_id)
    stmt = stmt.order_by(SavedListing.created_at.desc())
    rows = (await db.execute(stmt)).all()
    return [_to_saved_item(s, l, p, r, c) for s, l, p, r, c in rows]


@router.get("/{listing_id}/status", response_model=SavedListingStatus)
async def get_saved_status(
    listing_id: str,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> SavedListingStatus:
    """Check if a specific listing is bookmarked by the user."""
    stmt = select(SavedListing).join(Listing, SavedListing.listing_id == Listing.id).where(
        Listing.status == ListingStatus.ACTIVE,
        SavedListing.workspace_id == membership.workspace_id,
        SavedListing.user_id == current_user.id,
        SavedListing.listing_id == listing_id,
    )
    saved = (await db.execute(stmt)).scalar_one_or_none()
    if not saved:
        return SavedListingStatus(is_saved=False)
    return SavedListingStatus(
        is_saved=True,
        saved_at=saved.created_at,
        notes=saved.notes,
        collection_id=saved.collection_id,
    )


@router.post("/compare", response_model=SavedHomesComparisonResponse)
async def compare_saved_homes(
    payload: SavedHomesComparisonRequest,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> SavedHomesComparisonResponse:
    """Compare 2 to 4 properties side-by-side across the 7 checks, specs, and all-in costs."""
    unique_ids = list(dict.fromkeys(payload.listing_ids))
    if len(unique_ids) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="At least 2 distinct listings are required to compare",
        )
    if len(unique_ids) > 4:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="At most 4 listings can be compared at once",
        )

    stmt = (
        select(Listing, Property, VerificationRecord, SavedListing)
        .join(Property, Listing.property_id == Property.id)
        .outerjoin(VerificationRecord, Property.id == VerificationRecord.property_id)
        .outerjoin(
            SavedListing,
            (Listing.id == SavedListing.listing_id)
            & (SavedListing.workspace_id == membership.workspace_id)
            & (SavedListing.user_id == current_user.id),
        )
        .where(Listing.id.in_(unique_ids), Listing.status == ListingStatus.ACTIVE)
    )
    rows = (await db.execute(stmt)).all()
    found_map = {row[0].id: row for row in rows}

    missing = [lid for lid in unique_ids if lid not in found_map]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Listing(s) not found: {', '.join(missing)}",
        )

    properties: list[ComparisonPropertyItem] = []
    all_in_costs: list[ComparisonAllInCostRow] = []
    checks_by_listing_map: dict[str, dict] = {}

    for lid in unique_ids:
        listing, prop, record, saved = found_map[lid]
        checks = record.checks if record and record.checks else {}
        checks_by_listing_map[lid] = checks

        passed = sum(1 for c in checks.values() if isinstance(c, dict) and c.get("passed"))
        filed = sum(1 for c in checks.values() if isinstance(c, dict) and c.get("filed", True))

        sqft_price = listing.price_per_sqft
        if sqft_price is None and prop.carpet_area_sqft and prop.carpet_area_sqft > 0:
            sqft_price = round(listing.asking_price / prop.carpet_area_sqft, 2)

        prop_type = prop.property_type.value if hasattr(prop.property_type, "value") else str(prop.property_type)
        listing_status = listing.status.value if hasattr(listing.status, "value") else str(listing.status)

        # Slice S42: Compute registry price benchmark & 15-year title chain for comparison
        area = prop.carpet_area_sqft or 1000.0
        bm = compute_price_benchmark(
            PriceBenchmarkRequest(
                asking_price=listing.asking_price,
                built_up_sqft=area,
                city=prop.city or "Mumbai",
                currency=listing.currency,
            )
        )
        tc = evaluate_title_chain(
            property_id=prop.id,
            property_title=prop.title,
            city=prop.city or "Mumbai",
            is_sample=getattr(prop, "is_demo", False),
        )

        down_payment = round(listing.asking_price * 0.10, 2)
        handover_payment = round(listing.asking_price * 0.05, 2)
        scheme_type = "standard_clp"

        properties.append(
            ComparisonPropertyItem(
                listing_id=listing.id,
                property_id=prop.id,
                title=prop.title,
                city=prop.city,
                country_code=prop.country_code,
                state_province=prop.state_province,
                asking_price=listing.asking_price,
                currency=listing.currency,
                price_per_sqft=sqft_price,
                property_type=prop_type,
                bedrooms=prop.bedrooms,
                bathrooms=prop.bathrooms,
                carpet_area_sqft=prop.carpet_area_sqft,
                status=listing_status,
                notes=saved.notes if saved else None,
                is_saved=saved is not None,
                checks_passed=passed,
                checks_filed=filed,
                checks_total=7,
                submarket_registry_median_sqft=bm.submarket_registry_median_sqft,
                premium_vs_registry_pct=bm.premium_vs_registry_pct,
                valuation_status=bm.valuation_status,
                payment_scheme_type=scheme_type,
                estimated_down_payment=down_payment,
                estimated_handover_payment=handover_payment,
                title_chain_verdict=tc.verdict,
                title_chain_headline=tc.verdict_headline,
            )
        )

        pack = resolve_pack(prop.country_code, prop.state_province)
        cost = build_all_in_cost(price=listing.asking_price, pack=pack, stage="ready")

        all_in_costs.append(
            ComparisonAllInCostRow(
                listing_id=listing.id,
                currency=listing.currency,
                property_price=listing.asking_price,
                stamp_duty=float(cost.get("stamp_duty", 0.0)),
                registration_fee=float(cost.get("registration_fee", 0.0)),
                gst=float(cost.get("gst", 0.0)),
                tds_withheld=float(cost.get("tds", 0.0)),
                total_cost=float(cost.get("total_cost", listing.asking_price)),
                provenance=pack.provenance or cost.get("breakdown_notes", []),
            )
        )

    verification_matrix: list[ComparisonCheckRow] = []
    for check_key, check_label in COMPARISON_CHECK_DEFINITIONS:
        row_checks: dict[str, ComparisonCheckDetail] = {}
        for lid in unique_ids:
            c_dict = checks_by_listing_map.get(lid, {})
            c_item = c_dict.get(check_key)
            if isinstance(c_item, dict):
                row_checks[lid] = ComparisonCheckDetail(
                    passed=c_item.get("passed"),
                    filed=c_item.get("filed", True),
                    source=c_item.get("source"),
                    verified_at=c_item.get("verified_at"),
                )
            else:
                row_checks[lid] = ComparisonCheckDetail(
                    passed=None,
                    filed=False,
                    source=None,
                    verified_at=None,
                )
        verification_matrix.append(
            ComparisonCheckRow(
                key=check_key,
                label=check_label,
                checks_by_listing=row_checks,
            )
        )

    # Compute metric deltas
    lowest_price_id = min(properties, key=lambda p: p.asking_price).listing_id if properties else None
    valid_sqft = [p for p in properties if p.price_per_sqft is not None]
    lowest_sqft_id = min(valid_sqft, key=lambda p: p.price_per_sqft).listing_id if valid_sqft else None
    valid_area = [p for p in properties if p.carpet_area_sqft is not None]
    largest_area_id = max(valid_area, key=lambda p: p.carpet_area_sqft).listing_id if valid_area else None
    highest_checks_id = max(properties, key=lambda p: p.checks_passed).listing_id if properties else None

    valid_benchmark = [p for p in properties if p.premium_vs_registry_pct is not None]
    best_benchmark_id = min(valid_benchmark, key=lambda p: p.premium_vs_registry_pct).listing_id if valid_benchmark else None

    deltas = ComparisonMetricsDelta(
        lowest_price_listing_id=lowest_price_id,
        lowest_price_per_sqft_listing_id=lowest_sqft_id,
        largest_area_listing_id=largest_area_id,
        highest_checks_passed_listing_id=highest_checks_id,
        best_value_benchmark_listing_id=best_benchmark_id,
    )

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="saved_home.compared",
        entity="saved_listing",
        metadata_info={"workspace_id": membership.workspace_id, "listing_ids": unique_ids},
    )

    return SavedHomesComparisonResponse(
        properties=properties,
        verification_matrix=verification_matrix,
        all_in_costs=all_in_costs,
        deltas=deltas,
    )


@router.post("/{listing_id}", response_model=SavedListingItem, status_code=status.HTTP_201_CREATED)
async def save_listing(
    listing_id: str,
    payload: Optional[SavedListingCreate] = None,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> SavedListingItem:
    """Bookmark a listing. Idempotent: returns existing row if already saved."""
    # Verify listing exists
    stmt_listing = (
        select(Listing, Property, VerificationRecord)
        .join(Property, Listing.property_id == Property.id)
        .outerjoin(VerificationRecord, Property.id == VerificationRecord.property_id)
        .where(Listing.id == listing_id, Listing.status == ListingStatus.ACTIVE)
    )
    listing_row = (await db.execute(stmt_listing)).first()
    if not listing_row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Listing {listing_id} not found",
        )
    listing, prop, record = listing_row

    # Check if already saved
    stmt_saved = select(SavedListing).where(
        SavedListing.workspace_id == membership.workspace_id,
        SavedListing.user_id == current_user.id,
        SavedListing.listing_id == listing_id,
    )
    existing = (await db.execute(stmt_saved)).scalar_one_or_none()

    notes = payload.notes if payload else None
    col_id = payload.collection_id if payload else None
    col = None
    if col_id:
        c_stmt = select(BuyerCollection).where(
            BuyerCollection.id == col_id,
            BuyerCollection.workspace_id == membership.workspace_id,
            BuyerCollection.user_id == current_user.id,
        )
        col = (await db.execute(c_stmt)).scalar_one_or_none()

    if existing:
        changed = False
        if notes is not None and notes != existing.notes:
            existing.notes = notes
            changed = True
        if col_id is not None and col_id != existing.collection_id:
            existing.collection_id = col_id
            changed = True
        if changed:
            await db.commit()
            await db.refresh(existing)
        return _to_saved_item(existing, listing, prop, record, col)

    saved = SavedListing(
        workspace_id=membership.workspace_id,
        user_id=current_user.id,
        listing_id=listing_id,
        collection_id=col.id if col else None,
        notes=notes,
    )
    db.add(saved)
    await db.commit()
    await db.refresh(saved)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="saved_home.created",
        entity=f"listing:{listing_id}",
        metadata_info={"workspace_id": membership.workspace_id, "listing_id": listing_id},
    )

    return _to_saved_item(saved, listing, prop, record, col)


@router.patch("/{listing_id}/notes", response_model=SavedListingItem)
async def update_saved_notes(
    listing_id: str,
    payload: SavedListingUpdateNotes,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> SavedListingItem:
    """Update private notes on a bookmarked listing."""
    stmt = (
        select(SavedListing, Listing, Property, VerificationRecord)
        .join(Listing, SavedListing.listing_id == Listing.id)
        .join(Property, Listing.property_id == Property.id)
        .outerjoin(VerificationRecord, Property.id == VerificationRecord.property_id)
        .where(
            SavedListing.workspace_id == membership.workspace_id,
            SavedListing.user_id == current_user.id,
            SavedListing.listing_id == listing_id,
            Listing.status == ListingStatus.ACTIVE,
        )
    )
    row = (await db.execute(stmt)).first()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Saved listing {listing_id} not found in this workspace",
        )
    saved, listing, prop, record = row
    saved.notes = payload.notes
    if payload.collection_id is not None:
        saved.collection_id = payload.collection_id
    await db.commit()
    await db.refresh(saved)

    col = None
    if saved.collection_id:
        c_stmt = select(BuyerCollection).where(BuyerCollection.id == saved.collection_id)
        col = (await db.execute(c_stmt)).scalar_one_or_none()

    return _to_saved_item(saved, listing, prop, record, col)


@router.patch("/{listing_id}/collection", response_model=SavedListingItem)
async def assign_saved_collection(
    listing_id: str,
    payload: AssignCollectionRequest,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> SavedListingItem:
    """Assign or move a saved listing to a collection."""
    stmt = (
        select(SavedListing, Listing, Property, VerificationRecord)
        .join(Listing, SavedListing.listing_id == Listing.id)
        .join(Property, Listing.property_id == Property.id)
        .outerjoin(VerificationRecord, Property.id == VerificationRecord.property_id)
        .where(
            SavedListing.workspace_id == membership.workspace_id,
            SavedListing.user_id == current_user.id,
            SavedListing.listing_id == listing_id,
        )
    )
    row = (await db.execute(stmt)).first()
    if not row:
        raise HTTPException(status_code=404, detail="Saved listing not found")
    saved, listing, prop, record = row
    col = None
    if payload.collection_id:
        c_stmt = select(BuyerCollection).where(
            BuyerCollection.id == payload.collection_id,
            BuyerCollection.workspace_id == membership.workspace_id,
            BuyerCollection.user_id == current_user.id,
        )
        col = (await db.execute(c_stmt)).scalar_one_or_none()
        if not col:
            raise HTTPException(status_code=404, detail="Collection not found")
        saved.collection_id = col.id
    else:
        saved.collection_id = None
    await db.commit()
    await db.refresh(saved)
    return _to_saved_item(saved, listing, prop, record, col)


@router.delete("/{listing_id}", status_code=status.HTTP_204_NO_CONTENT)
async def unsave_listing(
    listing_id: str,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> None:
    """Remove a listing from saved homes."""
    stmt = select(SavedListing).where(
        SavedListing.workspace_id == membership.workspace_id,
        SavedListing.user_id == current_user.id,
        SavedListing.listing_id == listing_id,
    )
    saved = (await db.execute(stmt)).scalar_one_or_none()
    if not saved:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Saved listing {listing_id} not found",
        )

    await db.delete(saved)
    await db.commit()

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="saved_home.deleted",
        entity=f"listing:{listing_id}",
        metadata_info={"workspace_id": membership.workspace_id, "listing_id": listing_id},
    )


