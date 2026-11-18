"""Workspace-scoped milestone record test suite (Slice S09).

The tracker stores user-entered milestone statements only; no payment or escrow
provider is connected, and Teyrano never holds customer funds.
- Strict authorization and sequential prerequisite checks protect milestone progression.
- Full audit event logging on every attestation.
"""

from tests.listing_fixtures import activate_listing_fixture
import pytest
from httpx import AsyncClient
from sqlalchemy.future import select

from app.models.models import User, AuditLog
from tests.conftest import TestSessionLocal

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
LISTINGS = "/api/v1/listings"
PROPERTIES = "/api/v1/properties"
DEALS = "/api/v1/deals"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str, name: str = "Party") -> tuple[str, dict]:
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": name, "password": PW})
    assert res.status_code == 201, res.text
    token = res.json()["access_token"]
    hdr = {"Authorization": f"Bearer {token}"}
    me = await client.get(f"{AUTH}/me", headers=hdr)
    assert me.status_code == 200, me.text
    return me.json()["id"], hdr


async def _open_deal_room(
    client: AsyncClient,
    seller_hdr: dict,
    buyer_hdr: dict,
    city: str = "Dubai",
    country_code: str = "AE",
    price: float = 1500000.0,
) -> str:
    prop = await client.post(
        f"{PROPERTIES}/",
        headers=seller_hdr,
        json={
            "title": f"Escrow Test Villa {city}",
            "address_line1": "100 Marina Promenade",
            "city": city,
            "state_province": "Dubai",
            "postal_code": "00000",
            "country_code": country_code,
            "property_type": "villa",
            "bedrooms": 3,
        },
    )
    assert prop.status_code == 201, prop.text
    listing = await client.post(
        f"{LISTINGS}/",
        headers=seller_hdr,
        json={
            "property_id": prop.json()["id"],
            "listing_type": "sale",
            "asking_price": price,
        },
    )
    assert listing.status_code == 201, listing.text
    listing_id = listing.json()["id"]
    await activate_listing_fixture(listing_id)

    offer = await client.post(
        f"{DEALS}/offers",
        headers=buyer_hdr,
        json={"listing_id": listing_id, "offer_amount": price, "currency": "AED" if country_code == "AE" else "INR"},
    )
    assert offer.status_code == 201, offer.text
    offer_id = offer.json()["id"]

    # Seller accepts offer
    res_accept = await client.put(f"{DEALS}/offers/{offer_id}/respond?accept=true", headers=seller_hdr)
    assert res_accept.status_code == 200, res_accept.text

    # Open deal room
    room = await client.post(
        f"{DEALS}/rooms",
        headers=buyer_hdr,
        json={"listing_id": listing_id, "offer_id": offer_id},
    )
    assert room.status_code == 201, room.text
    return room.json()["id"]


async def test_escrow_tracker_requires_authentication(async_client: AsyncClient):
    """Anonymous callers cannot view or attest escrow milestones."""
    res_get = await async_client.get(f"{DEALS}/rooms/some-room-id/escrow-tracker")
    assert res_get.status_code == 401

    res_post = await async_client.post(
        f"{DEALS}/rooms/some-room-id/escrow-tracker/attest",
        json={"milestone_key": "deposit_initiated", "status": "completed"},
    )
    assert res_post.status_code == 401


async def test_escrow_tracker_isolation_and_unauthorized_party(async_client: AsyncClient):
    """A user who is not a party to the deal room cannot inspect or modify its escrow milestones."""
    _, seller_hdr = await _register(async_client, "seller.escrow1@secmail.io")
    _, buyer_hdr = await _register(async_client, "buyer.escrow1@secmail.io")
    _, bystander_hdr = await _register(async_client, "bystander.escrow1@secmail.io")

    room_id = await _open_deal_room(async_client, seller_hdr, buyer_hdr)

    # Bystander gets 403 Forbidden
    res_bystander = await async_client.get(f"{DEALS}/rooms/{room_id}/escrow-tracker", headers=bystander_hdr)
    assert res_bystander.status_code == 403

    # Bystander cannot attest
    res_attest = await async_client.post(
        f"{DEALS}/rooms/{room_id}/escrow-tracker/attest",
        headers=bystander_hdr,
        json={"milestone_key": "deposit_initiated", "status": "completed"},
    )
    assert res_attest.status_code == 403


async def test_escrow_tracker_defaults_and_disclaimer(async_client: AsyncClient):
    """Both parties see a provider-free local milestone log and its explicit limitations."""
    _, seller_hdr = await _register(async_client, "seller.escrow2@secmail.io")
    _, buyer_hdr = await _register(async_client, "buyer.escrow2@secmail.io")

    room_id = await _open_deal_room(async_client, seller_hdr, buyer_hdr, city="Dubai", country_code="AE")

    res = await async_client.get(f"{DEALS}/rooms/{room_id}/escrow-tracker", headers=buyer_hdr)
    assert res.status_code == 200, res.text
    data = res.json()

    assert data["deal_room_id"] == room_id
    assert data["total_count"] == 5
    assert data["completed_count"] == 0
    assert data["current_milestone_key"] == "deposit_initiated"
    assert "does not hold or move customer funds" in data["custody_disclaimer"].lower()
    assert "no payment gateway or escrow provider is connected" in data["custody_disclaimer"].lower()
    assert data["escrow_partner"] is None
    assert data["escrow_license"] is None
    assert data["escrow_reference"] is None

    # Verify all 5 canonical milestones are present in order
    milestones = data["milestones"]
    assert len(milestones) == 5
    expected_keys = [
        "deposit_initiated",
        "partner_kyc_approved",
        "funds_in_partner_vault",
        "title_transfer_executed",
        "disbursed",
    ]
    for i, expected_key in enumerate(expected_keys):
        assert milestones[i]["milestone_key"] == expected_key
        assert milestones[i]["order_index"] == i + 1
        assert milestones[i]["status"] == "pending"
        assert milestones[i]["partner_name"] is None
        assert milestones[i]["partner_license"] is None
        assert milestones[i]["attested_by_role"] is None


async def test_escrow_tracker_cannot_skip_prerequisite_milestones(async_client: AsyncClient):
    """Cannot complete a subsequent milestone when preceding milestones are pending."""
    admin_id, admin_hdr = await _register(async_client, "admin.escrow@secmail.io", name="Escrow Admin")
    _, seller_hdr = await _register(async_client, "seller.escrow3@secmail.io")
    _, buyer_hdr = await _register(async_client, "buyer.escrow3@secmail.io")

    # Grant admin privileges to admin user
    async with TestSessionLocal() as session:
        admin_user = (await session.execute(select(User).where(User.id == admin_id))).scalar_one()
        admin_user.is_admin = True
        await session.commit()

    room_id = await _open_deal_room(async_client, seller_hdr, buyer_hdr)

    # Attempt to skip directly to funds_in_partner_vault without completing deposit_initiated and partner_kyc_approved
    res_skip = await async_client.post(
        f"{DEALS}/rooms/{room_id}/escrow-tracker/attest",
        headers=admin_hdr,
        json={"milestone_key": "funds_in_partner_vault", "status": "completed"},
    )
    assert res_skip.status_code == 409
    assert "prerequisite" in res_skip.json()["detail"].lower()


async def test_escrow_tracker_full_progression_and_audit(async_client: AsyncClient):
    """Walk through the full 5-milestone progression and verify audit logging and deal room state synchronization."""
    admin_id, admin_hdr = await _register(async_client, "superadmin.escrow@secmail.io", name="Chief Trustee")
    _, seller_hdr = await _register(async_client, "seller.escrow4@secmail.io")
    _, buyer_hdr = await _register(async_client, "buyer.escrow4@secmail.io")

    # Grant admin privileges
    async with TestSessionLocal() as session:
        admin_user = (await session.execute(select(User).where(User.id == admin_id))).scalar_one()
        admin_user.is_admin = True
        await session.commit()

    room_id = await _open_deal_room(async_client, seller_hdr, buyer_hdr)

    # Step 1: Buyer records a report; no payment is initiated by this endpoint.
    res1 = await async_client.post(
        f"{DEALS}/rooms/{room_id}/escrow-tracker/attest",
        headers=buyer_hdr,
        json={
            "milestone_key": "deposit_initiated",
            "status": "completed",
            "partner_reference": "TXN-DEP-9901",
            "notes": "Bank transfer initiated from HDFC UAE NRE account",
        },
    )
    assert res1.status_code == 200, res1.text
    data1 = res1.json()
    assert data1["completed_count"] == 1
    assert data1["current_milestone_key"] == "partner_kyc_approved"
    assert data1["earnest_money_status"] == "reported"
    assert data1["milestones"][0]["attested_by_role"] == "Buyer"

    # Step 2: Escrow Officer attests partner KYC approval
    res2 = await async_client.post(
        f"{DEALS}/rooms/{room_id}/escrow-tracker/attest",
        headers=admin_hdr,
        json={
            "milestone_key": "partner_kyc_approved",
            "status": "completed",
            "partner_reference": "KYC-CLEAR-2024-001",
            "notes": "Cross-border AML clearance verified against sanction lists",
        },
    )
    assert res2.status_code == 200, res2.text
    assert res2.json()["completed_count"] == 2

    # Step 3: An administrator records a claimed custody status; this is not a provider confirmation.
    res3 = await async_client.post(
        f"{DEALS}/rooms/{room_id}/escrow-tracker/attest",
        headers=admin_hdr,
        json={
            "milestone_key": "funds_in_partner_vault",
            "status": "completed",
            "partner_reference": "VAULT-ENBD-7712",
            "notes": "Deposit cleared and credited to Emirates NBD Escrow Trust A/C",
        },
    )
    assert res3.status_code == 200, res3.text
    data3 = res3.json()
    assert data3["completed_count"] == 3
    assert data3["earnest_money_status"] == "funding_reported"

    # Step 4: Record a title-transfer statement.
    res4 = await async_client.post(
        f"{DEALS}/rooms/{room_id}/escrow-tracker/attest",
        headers=admin_hdr,
        json={
            "milestone_key": "title_transfer_executed",
            "status": "completed",
            "partner_reference": "DLD-DEED-2024-5541",
            "notes": "Electronic title deed issued by Dubai Land Department",
        },
    )
    assert res4.status_code == 200, res4.text
    assert res4.json()["completed_count"] == 4

    # Step 5: Record a disbursement statement.
    res5 = await async_client.post(
        f"{DEALS}/rooms/{room_id}/escrow-tracker/attest",
        headers=admin_hdr,
        json={
            "milestone_key": "disbursed",
            "status": "completed",
            "partner_reference": "DISB-WIRE-8899",
            "notes": "Net proceeds wired to seller bank account",
        },
    )
    assert res5.status_code == 200, res5.text
    data5 = res5.json()
    assert data5["completed_count"] == 5
    assert data5["earnest_money_status"] == "release_reported"
    assert data5["milestones"][4]["status"] == "completed"

    # Verify audit logs in database
    async with TestSessionLocal() as session:
        audit_logs = (await session.execute(
            select(AuditLog).where(
                AuditLog.action == "escrow.milestone_attested",
                AuditLog.entity == "deal_escrow_milestone",
            )
        )).scalars().all()
        assert len(audit_logs) >= 5
