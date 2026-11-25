import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_s86_s87_s88_complete_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-s86",
            email="buyer-s86@example.com",
            name="Buyer ProbateDelayFO",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-s86",
            email="seller-s86@example.com",
            name="Seller ProbateDelayFO",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-s86",
            email="stranger-s86@example.com",
            name="Stranger S86",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-s86-1", name="Probate FO WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-s86-1",
            owner_id=seller.id,
            title="Emirates Hills Ultra-Luxury Villa",
            property_type=PropertyType.VILLA,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-s86-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=850000.0,
            currency="USD",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-s86-1",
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
    # 1. S86: Dual-Citizen Estate Stamp Duty & Cross-Border Succession Probate Desk
    # =========================================================================
    # Stranger forbidden
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/dual-citizen-probate",
        headers=stranger_headers,
    )
    assert res.status_code == 403

    # Buyer get / init
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/dual-citizen-probate",
        headers=buyer_headers,
    )
    assert res.status_code == 200
    probate_data = res.json()
    assert probate_data["primary_citizenship"] == "in_india"
    assert probate_data["secondary_citizenship"] == "ae_uae"
    assert probate_data["probate_jurisdiction"] == "difc_wills_court"
    assert probate_data["estate_gross_value_usd"] == 850000.0
    assert probate_data["estimated_stamp_duty_usd"] == 17000.0
    assert "never holds customer funds" in probate_data["statutory_disclaimer"].lower()

    # Update probate status
    patch_res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/dual-citizen-probate/status",
        headers=buyer_headers,
        json={
            "probate_grant_reference": "DIFC-PROB-2026-904",
            "letters_of_administration_issued": True,
            "statutory_stamp_duty_cleared": True,
            "status": "probate_granted",
            "notes": "Letters of administration stamped by DIFC Registrar and verified with High Court of Delhi.",
        },
    )
    assert patch_res.status_code == 200
    updated_probate = patch_res.json()
    assert updated_probate["probate_grant_reference"] == "DIFC-PROB-2026-904"
    assert updated_probate["letters_of_administration_issued"] is True
    assert updated_probate["statutory_stamp_duty_cleared"] is True
    assert updated_probate["status"] == "probate_granted"

    # =========================================================================
    # 2. S87: Off-Plan Developer Delayed Handover Statutory Compensation Desk
    # =========================================================================
    # Stranger forbidden
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/delayed-handover-compensation",
        headers=stranger_headers,
    )
    assert res.status_code == 403

    # Buyer get / init
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/delayed-handover-compensation",
        headers=buyer_headers,
    )
    assert res.status_code == 200
    delay_data = res.json()
    assert delay_data["delay_months"] == 11
    assert delay_data["statutory_penal_rate_annual_pct"] == 9.0
    assert delay_data["purchase_price_base_usd"] == 500000.0
    assert delay_data["accumulated_compensation_usd"] == 41250.0
    assert "never holds customer funds" in delay_data["statutory_disclaimer"].lower()

    # Update delayed handover compensation status & recalculate
    patch_res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/delayed-handover-compensation/status",
        headers=buyer_headers,
        json={
            "delay_months": 12,
            "purchase_price_base_usd": 600000.0,
            "statutory_penal_rate_annual_pct": 10.0,
            "developer_settlement_acknowledged": True,
            "compensation_disbursed_to_buyer": True,
            "status": "settlement_credited",
            "notes": "Escrow offset of 60,000 USD executed directly between Mashreq Escrow and Buyer bank account.",
        },
    )
    assert patch_res.status_code == 200
    updated_delay = patch_res.json()
    assert updated_delay["delay_months"] == 12
    # Recalculated: 600000 * 0.10 * (12/12) = 60000.0
    assert updated_delay["accumulated_compensation_usd"] == 60000.0
    assert updated_delay["developer_settlement_acknowledged"] is True
    assert updated_delay["compensation_disbursed_to_buyer"] is True
    assert updated_delay["status"] == "settlement_credited"

    # =========================================================================
    # 3. S88: High-Net-Worth Cross-Border Family Office Governance Desk
    # =========================================================================
    # Stranger forbidden
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/family-office-governance",
        headers=stranger_headers,
    )
    assert res.status_code == 403

    # Buyer get / init
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/family-office-governance",
        headers=buyer_headers,
    )
    assert res.status_code == 200
    fo_data = res.json()
    assert fo_data["holding_jurisdiction"] == "difc_family_office"
    assert fo_data["portfolio_properties_count"] == 6
    assert fo_data["aggregate_holding_equity_usd"] == 12500000.0
    assert fo_data["supervisory_council_chair"] == "Karan Singhania"
    assert fo_data["statutory_audit_firm"] == "PricewaterhouseCoopers ME"
    assert "never holds customer funds" in fo_data["statutory_disclaimer"].lower()

    # Update family office governance charter status
    patch_res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/family-office-governance/status",
        headers=buyer_headers,
        json={
            "charter_document_ref": "DIFC-SFO-CHARTER-2026-08",
            "governance_charter_ratified": True,
            "status": "regulatory_stamped",
            "notes": "Charter ratified by Supervisory Council and filed with DIFC Registrar of Companies.",
        },
    )
    assert patch_res.status_code == 200
    updated_fo = patch_res.json()
    assert updated_fo["charter_document_ref"] == "DIFC-SFO-CHARTER-2026-08"
    assert updated_fo["governance_charter_ratified"] is True
    assert updated_fo["status"] == "regulatory_stamped"
