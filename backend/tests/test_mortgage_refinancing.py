from decimal import Decimal

import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from app.models.mortgage_refinancing import MortgageRefinancingRecord
from app.services.mortgage_refinancing import compute_equity_release
from tests.conftest import TestSessionLocal


def _record(**kw) -> MortgageRefinancingRecord:
    base = dict(
        id="mrr-1",
        deal_room_id="room-x",
        currency="AED",
        existing_loan_balance=Decimal("1200000"),
        current_property_valuation=Decimal("2000000"),
        maximum_ltv_pct=Decimal("70"),
    )
    base.update(kw)
    return MortgageRefinancingRecord(**base)


def test_compute_equity_release_edges():
    # Full case: 2,000,000 x 70% = 1,400,000 max loan - 1,200,000 = 200,000
    assert compute_equity_release(_record()) == Decimal("200000")
    # Loan exceeds max loan -> floored at 0, never negative
    assert compute_equity_release(_record(existing_loan_balance=Decimal("1500000"))) == Decimal("0")
    # Missing any input -> None (not a guess)
    assert compute_equity_release(_record(maximum_ltv_pct=None)) is None
    assert compute_equity_release(_record(current_property_valuation=None)) is None
    assert compute_equity_release(_record(existing_loan_balance=None)) is None
    # Zero LTV -> 0
    assert compute_equity_release(_record(maximum_ltv_pct=Decimal("0"))) == Decimal("0")


@pytest.mark.asyncio
async def test_mortgage_refinancing_desk(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-refi",
            email="buyer-refi@example.com",
            name="Buyer Refi",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-refi",
            email="seller-refi@example.com",
            name="Seller Refi",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-refi",
            email="stranger-refi@example.com",
            name="Stranger Refi",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-refi-1", name="Refi WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-refi-1",
            owner_id=seller.id,
            title="Marina Heights Apt 11A",
            property_type=PropertyType.APARTMENT,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-refi-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=2000000,
            currency="AED",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-refi-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            agreed_price=2000000,
            currency="AED",
            current_stage=DealStage.REGISTRATION,
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    seller_token = create_access_token(seller.id)
    stranger_token = create_access_token(stranger.id)
    url = f"/api/v1/deals/rooms/{room.id}/mortgage-refinancing"

    # 1. Stranger rejected
    res = await async_client.get(url, headers={"Authorization": f"Bearer {stranger_token}"})
    assert res.status_code == 403

    # 2. Buyer initializes — no equity figure invented
    res = await async_client.get(url, headers={"Authorization": f"Bearer {buyer_token}"})
    assert res.status_code == 200
    data = res.json()
    assert data["deal_room_id"] == room.id
    assert data["refinance_status"] == "not_started"
    assert data["eligible_equity_release"] is None
    assert "Estimate" in data["disclaimer"]

    # 3. LTV without citation rejected
    res = await async_client.patch(
        url,
        headers={"Authorization": f"Bearer {seller_token}"},
        json={"maximum_ltv_pct": "70"},
    )
    assert res.status_code == 422

    # 4. Interest rate without citation rejected
    res = await async_client.patch(
        url,
        headers={"Authorization": f"Bearer {seller_token}"},
        json={"interest_rate_pct": "4.25"},
    )
    assert res.status_code == 422

    # 5. Cited figures accepted; equity release computed server-side
    res = await async_client.patch(
        url,
        headers={"Authorization": f"Bearer {seller_token}"},
        json={
            "currency": "AED",
            "existing_loan_balance": "1200000",
            "current_property_valuation": "2000000",
            "maximum_ltv_pct": "70",
            "ltv_source_citation": "Emirates NBD mortgage product sheet, retrieved 2026-11-23",
            "refinance_offer_bank": "Emirates NBD",
            "refinance_status": "exploring",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert Decimal(data["eligible_equity_release"]) == Decimal("200000")
    assert data["refinance_status"] == "exploring"

    # 6. Invalid status rejected
    res = await async_client.patch(
        url,
        headers={"Authorization": f"Bearer {seller_token}"},
        json={"refinance_status": "approved"},
    )
    assert res.status_code == 422
