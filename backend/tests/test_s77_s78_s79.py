import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_s77_s78_s79_complete_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-s77",
            email="buyer-s77@example.com",
            name="Buyer RepatLiqVat",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-s77",
            email="seller-s77@example.com",
            name="Seller RepatLiqVat",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-s77",
            email="stranger-s77@example.com",
            name="Stranger S77",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-s77-1", name="Repat & VAT WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-s77-1",
            owner_id=seller.id,
            title="Commercial Tower Executive Suite",
            property_type=PropertyType.COMMERCIAL_OFFICE,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-s77-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=600000.0,
            currency="USD",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-s77-1",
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
    stranger_token = create_access_token(stranger.id)

    buyer_headers = {"Authorization": f"Bearer {buyer_token}"}
    stranger_headers = {"Authorization": f"Bearer {stranger_token}"}

    # =========================================================================
    # S77: NRI Refinance Repatriation Clearance Desk
    # =========================================================================
    # Stranger forbidden
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/refinance-repatriation",
        headers=stranger_headers,
    )
    assert res.status_code == 403

    # Buyer get
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/refinance-repatriation",
        headers=buyer_headers,
    )
    assert res.status_code == 200
    data = res.json()
    assert data["deal_room_id"] == room.id
    assert data["remittance_type"] == "outward_repatriation"
    assert data["source_country"] == "AE"
    assert data["destination_country"] == "IN"
    assert "Teyrano NEVER holds customer funds" in data["statutory_disclaimer"]

    # Buyer patch status
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/refinance-repatriation/status",
        headers=buyer_headers,
        json={
            "remittance_type": "refinance_equity_release",
            "repatriation_amount_usd": 300000.0,
            "authorized_dealer_bank": "Standard Chartered AD Cat-1",
            "rbi_lrs_clearance_ref": "RBI-LRS-2026-DEL-9912",
            "fema_15cb_cert_number": "CA-15CB-2026-5544",
            "central_bank_approval_number": "CBUAE-APP-2026-00441",
            "tax_withholding_usd": 15000.0,
            "funds_credited": True,
            "status": "funds_transferred",
            "notes": "Refinance equity release repatriated with Form 15CA/CB and CBUAE clearance.",
        },
    )
    assert res.status_code == 200
    updated = res.json()
    assert updated["remittance_type"] == "refinance_equity_release"
    assert updated["status"] == "funds_transferred"
    assert updated["rbi_lrs_clearance_ref"] == "RBI-LRS-2026-DEL-9912"
    assert updated["fema_15cb_cert_number"] == "CA-15CB-2026-5544"
    assert updated["central_bank_approval_number"] == "CBUAE-APP-2026-00441"
    assert updated["funds_credited"] is True

    # =========================================================================
    # S78: Developer Delay & Off-Plan Project Cancellation Liquidation Desk
    # =========================================================================
    # Stranger forbidden
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/project-liquidation",
        headers=stranger_headers,
    )
    assert res.status_code == 403

    # Buyer get
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/project-liquidation",
        headers=buyer_headers,
    )
    assert res.status_code == 200
    data = res.json()
    assert data["deal_room_id"] == room.id
    assert data["payout_status"] == "dividend_approved"
    assert "Teyrano NEVER holds customer funds" in data["statutory_disclaimer"]

    # Buyer patch status
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/project-liquidation/status",
        headers=buyer_headers,
        json={
            "cancellation_order_ref": "COURT-DEC-2026-8899",
            "court_appointed_liquidator": "Deloitte Middle East Insolvency Practice",
            "total_invested_amount_usd": 150000.0,
            "approved_claim_amount_usd": 135000.0,
            "liquidation_dividend_pct": 90.0,
            "claim_registration_number": "LIQ-DXB-COURT-2026-4401",
            "payout_status": "dividend_paid",
            "notes": "Judicial liquidation dividend disbursed to claimant investor.",
        },
    )
    assert res.status_code == 200
    updated = res.json()
    assert updated["payout_status"] == "dividend_paid"
    assert updated["claim_registration_number"] == "LIQ-DXB-COURT-2026-4401"
    assert updated["approved_claim_amount_usd"] == 135000.0
    assert updated["liquidation_dividend_pct"] == 90.0

    # =========================================================================
    # S79: Commercial Property VAT Apportionment & Reverse Charge Desk
    # =========================================================================
    # Stranger forbidden
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/commercial-vat",
        headers=stranger_headers,
    )
    assert res.status_code == 403

    # Buyer get
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/commercial-vat",
        headers=buyer_headers,
    )
    assert res.status_code == 200
    data = res.json()
    assert data["deal_room_id"] == room.id
    assert data["vat_rate_pct"] == 5.0
    assert data["statutory_vat_amount_usd"] == 30000.0  # 5% of 600,000
    assert "Teyrano NEVER holds customer funds" in data["statutory_disclaimer"]

    # Buyer patch status
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/commercial-vat/status",
        headers=buyer_headers,
        json={
            "property_classification": "retail_shop",
            "buyer_fta_trn": "100889977665544",
            "taxable_consideration_usd": 700000.0,
            "vat_rate_pct": 5.0,
            "reverse_charge_applicable": True,
            "input_tax_recoverable": True,
            "fta_tax_invoice_number": "FTA-TAX-INV-2026-9900",
            "status": "rcm_declared",
            "notes": "VAT Reverse Charge Mechanism (RCM) declared for business-to-business commercial transaction.",
        },
    )
    assert res.status_code == 200
    updated = res.json()
    assert updated["status"] == "rcm_declared"
    assert updated["property_classification"] == "retail_shop"
    assert updated["reverse_charge_applicable"] is True
    assert updated["statutory_vat_amount_usd"] == 35000.0  # 5% of 700,000
    assert updated["fta_tax_invoice_number"] == "FTA-TAX-INV-2026-9900"
