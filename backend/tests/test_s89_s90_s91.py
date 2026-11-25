import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_s89_s90_s91_complete_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-s89",
            email="buyer-s89@example.com",
            name="Buyer TitleAuctionFX",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-s89",
            email="seller-s89@example.com",
            name="Seller TitleAuctionFX",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-s89",
            email="stranger-s89@example.com",
            name="Stranger S89",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-s89-1", name="Title Auction FX WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-s89-1",
            owner_id=seller.id,
            title="Palm Jumeirah Signature Penthouse",
            property_type=PropertyType.VILLA,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-s89-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=850000.0,
            currency="USD",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-s89-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            current_stage=DealStage.REGISTRATION,
            agreed_price=850000.0,
            currency="USD",
            is_active=True,
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    buyer_headers = {"Authorization": f"Bearer {buyer_token}"}
    stranger_token = create_access_token(stranger.id)
    stranger_headers = {"Authorization": f"Bearer {stranger_token}"}

    # =========================================================================
    # 1. S89: Cross-Border Real Estate Title Insurance Defect Indemnity Desk
    # =========================================================================
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/title-insurance-indemnity",
        headers=stranger_headers,
    )
    assert res.status_code == 403

    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/title-insurance-indemnity",
        headers=buyer_headers,
    )
    assert res.status_code == 200
    ti_data = res.json()
    assert ti_data["underwriter_name"] == "First American Title Insurance Co."
    assert ti_data["insured_property_value_usd"] == 850000.0
    assert ti_data["one_time_premium_usd"] == 3400.0
    assert ti_data["survey_defect_rider_included"] is True
    assert "never holds customer funds" in ti_data["statutory_disclaimer"].lower()

    patch_res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/title-insurance-indemnity/status",
        headers=buyer_headers,
        json={
            "policy_binder_reference": "FA-BINDER-DXB-2026-441",
            "commitment_schedule_b_cleared": True,
            "indemnity_policy_issued": True,
            "status": "policy_bound",
            "notes": "Schedule B exceptions cleared; owner indemnity policy bound.",
        },
    )
    assert patch_res.status_code == 200
    updated_ti = patch_res.json()
    assert updated_ti["policy_binder_reference"] == "FA-BINDER-DXB-2026-441"
    assert updated_ti["commitment_schedule_b_cleared"] is True
    assert updated_ti["indemnity_policy_issued"] is True
    assert updated_ti["status"] == "policy_bound"

    # =========================================================================
    # 2. S90: Expat Distressed Property Fire-Sale Auction & Sub-Registrar NOC Desk
    # =========================================================================
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/distressed-liquidation-auction",
        headers=stranger_headers,
    )
    assert res.status_code == 403

    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/distressed-liquidation-auction",
        headers=buyer_headers,
    )
    assert res.status_code == 200
    auc_data = res.json()
    assert auc_data["market_valuation_usd"] == 900000.0
    assert auc_data["distressed_reserve_price_usd"] == 720000.0
    assert auc_data["auction_window_days"] == 14
    assert "never holds customer funds" in auc_data["statutory_disclaimer"].lower()

    patch_res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/distressed-liquidation-auction/status",
        headers=buyer_headers,
        json={
            "bank_liability_noc_reference": "ENBD-NOC-LIQ-2026-773",
            "sub_registrar_expedite_slot": "DLD-FAST-SLOT-2026-19",
            "bank_debt_noc_cleared": True,
            "auction_reserve_met": True,
            "status": "noc_cleared_settled",
            "notes": "Reserve met; Emirates NBD liability NOC issued and DLD fast-track slot booked.",
        },
    )
    assert patch_res.status_code == 200
    updated_auc = patch_res.json()
    assert updated_auc["bank_liability_noc_reference"] == "ENBD-NOC-LIQ-2026-773"
    assert updated_auc["sub_registrar_expedite_slot"] == "DLD-FAST-SLOT-2026-19"
    assert updated_auc["bank_debt_noc_cleared"] is True
    assert updated_auc["auction_reserve_met"] is True
    assert updated_auc["status"] == "noc_cleared_settled"

    # =========================================================================
    # 3. S91: High-Value International Escrow FX Multi-Currency Spot Fixing Desk
    # =========================================================================
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/escrow-fx-spot-fixing",
        headers=stranger_headers,
    )
    assert res.status_code == 403

    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/escrow-fx-spot-fixing",
        headers=buyer_headers,
    )
    assert res.status_code == 200
    fx_data = res.json()
    assert fx_data["source_currency"] == "INR"
    assert fx_data["settlement_currency"] == "AED"
    assert fx_data["spot_fixing_rate"] == 22.95
    assert "never holds customer funds" in fx_data["statutory_disclaimer"].lower()

    patch_res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/escrow-fx-spot-fixing/status",
        headers=buyer_headers,
        json={
            "escrow_notional_source_amount": 80000000.0,
            "spot_fixing_rate": 22.80,
            "fx_deal_ticket_reference": "SCB-FX-SPOT-2026-508",
            "lrs_swift_mt103_ref": "MT103-IN-AE-99104",
            "spot_rate_locked": True,
            "swift_settlement_dispatched": True,
            "status": "settlement_confirmed",
            "notes": "Spot rate locked at 22.80 INR/AED; SWIFT MT103 wired to licensed escrow trustee.",
        },
    )
    assert patch_res.status_code == 200
    updated_fx = patch_res.json()
    assert updated_fx["locked_settlement_amount"] == round(80000000.0 / 22.80, 2)
    assert updated_fx["fx_deal_ticket_reference"] == "SCB-FX-SPOT-2026-508"
    assert updated_fx["spot_rate_locked"] is True
    assert updated_fx["swift_settlement_dispatched"] is True
    assert updated_fx["status"] == "settlement_confirmed"
