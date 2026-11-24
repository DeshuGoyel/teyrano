import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_s83_s84_s85_complete_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-s83",
            email="buyer-s83@example.com",
            name="Buyer FractionalTrust",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-s83",
            email="seller-s83@example.com",
            name="Seller FractionalTrust",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-s83",
            email="stranger-s83@example.com",
            name="Stranger S83",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-s83-1", name="Fractional Trust WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-s83-1",
            owner_id=seller.id,
            title="DIFC High-Yield Commercial Floor",
            property_type=PropertyType.APARTMENT,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-s83-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=600000.0,
            currency="USD",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-s83-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            current_stage=DealStage.REGISTRATION,
            agreed_price=600000.0,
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
    # 1. S83: Cross-Border Fractional Ownership & Co-Investment Trust Desk
    # =========================================================================
    # Stranger forbidden
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/fractional-trust",
        headers=stranger_headers,
    )
    assert res.status_code == 403

    # Buyer get / init
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/fractional-trust",
        headers=buyer_headers,
    )
    assert res.status_code == 200
    ft_data = res.json()
    assert ft_data["total_fractions"] == 100
    assert ft_data["status"] == "structuring"
    assert "apex fund" in ft_data["trustee_name"].lower()
    assert "never holds customer funds" in ft_data["statutory_disclaimer"].lower()

    # Update fractional syndicate deed
    patch_res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/fractional-trust/status",
        json={
            "investor_fraction_count": 25,
            "investor_equity_share_pct": 25.0,
            "status": "deed_executed",
            "spv_registration_number": "DIFC-PRESPI-2026-0042",
            "notes": "25% equity syndicate co-investment registered",
        },
        headers=buyer_headers,
    )
    assert patch_res.status_code == 200
    updated_ft = patch_res.json()
    assert updated_ft["investor_fraction_count"] == 25
    assert updated_ft["status"] == "deed_executed"
    assert updated_ft["spv_registration_number"] == "DIFC-PRESPI-2026-0042"

    # =========================================================================
    # 2. S84: Construction Defect Latent Warranty & Contractor Retention Escrow Desk
    # =========================================================================
    # Buyer get / init
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/defect-warranty",
        headers=buyer_headers,
    )
    assert res.status_code == 200
    dw_data = res.json()
    assert dw_data["status"] == "active_liability"
    assert dw_data["decennial_liability_years"] == 10
    assert dw_data["retention_escrow_amount_usd"] == 30000.0
    assert "never holds customer funds" in dw_data["statutory_disclaimer"].lower()

    # Update defect warranty status and snagging release
    patch_res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/defect-warranty/status",
        json={
            "snagging_audit_cleared": True,
            "retention_released": True,
            "warranty_certificate_number": "DEC-2026-DXB-CERT-01",
            "status": "retention_released",
            "notes": "Snagging audit 100% rectified and certified by RERA engineer.",
        },
        headers=buyer_headers,
    )
    assert patch_res.status_code == 200
    updated_dw = patch_res.json()
    assert updated_dw["snagging_audit_cleared"] is True
    assert updated_dw["retention_released"] is True
    assert updated_dw["status"] == "retention_released"
    assert updated_dw["warranty_certificate_number"] == "DEC-2026-DXB-CERT-01"

    # =========================================================================
    # 3. S85: Non-Resident Direct Rental Income Remittance & Withholding Tax Clearance Desk
    # =========================================================================
    # Buyer get / init
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/rental-tax-remittance",
        headers=buyer_headers,
    )
    assert res.status_code == 200
    rt_data = res.json()
    assert rt_data["gross_annual_rent_usd"] == 36000.0
    assert rt_data["withholding_tax_rate_pct"] == 31.2
    assert rt_data["status"] == "assessment_pending"
    assert "never holds customer funds" in rt_data["statutory_disclaimer"].lower()

    # Update with CA 15CB certification and 15CA acknowledgment
    patch_res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/rental-tax-remittance/status",
        json={
            "form_15cb_cert_number": "CB-2026-MUM-889",
            "form_15ca_ack_number": "ACK-15CA-77621",
            "remittance_cleared": True,
            "status": "remittance_dispatched",
            "notes": "Form 15CB filed by qualified CA under Section 195",
        },
        headers=buyer_headers,
    )
    assert patch_res.status_code == 200
    updated_rt = patch_res.json()
    assert updated_rt["form_15cb_cert_number"] == "CB-2026-MUM-889"
    assert updated_rt["form_15ca_ack_number"] == "ACK-15CA-77621"
    assert updated_rt["remittance_cleared"] is True
    assert updated_rt["status"] == "remittance_dispatched"
