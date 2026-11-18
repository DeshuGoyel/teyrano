"""Outbid and sponsored visibility auction slice.

Covers:
1. When Listing A bids higher than Listing B in the same city, Listing B becomes
   outbid (is_outbid=True, market_rank=2) and an audit event 'listing.outbid' is logged.
2. When Listing B raises its bid to exceed Listing A, Listing B reclaims rank 1,
   and Listing A becomes outbid.
3. City isolation: promotions in Mumbai do not compete with or outbid listings in Dubai.
4. Benchmark endpoint GET /api/v1/listings/promotion-benchmark returns the active
   market leader and the minimum bid required to take the #1 spot.
"""

import pytest
from httpx import AsyncClient
from sqlalchemy import select

from tests.conftest import TestSessionLocal
from app.models.property import Property
from app.models.models import AuditLog

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
PROPERTIES = "/api/v1/properties"
LISTINGS = "/api/v1/listings"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str, name: str = "Test Seller"):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": name, "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _topup(client: AsyncClient, hdr, credits=1000):
    """Fund only the synthetic local fixture; production topup guard remains on."""
    from app.services.wallet import credit
    workspaces = (await client.get('/api/v1/workspaces', headers=hdr)).json()
    async with TestSessionLocal() as db:
        await credit(db, workspace_id=workspaces[0]['id'], amount=credits, reason='synthetic outbid fixture')
        await db.commit()


async def _mk_listing(client: AsyncClient, seller_hdr, city="Pune", price=500000):
    prop = await client.post(f"{PROPERTIES}/", headers=seller_hdr, json={
        "title": f"Promotable Property in {city}", "address_line1": "1 Market Rd", "city": city,
        "state_province": "MH", "postal_code": "411001", "country_code": "IN",
        "property_type": "apartment", "bedrooms": 2,
    })
    assert prop.status_code == 201, prop.text
    res = await client.post(f"{LISTINGS}/", headers=seller_hdr, json={
        "property_id": prop.json()["id"], "listing_type": "sale", "asking_price": price,
    })
    assert res.status_code == 201, res.text
    listing_id = res.json()["id"]

    # Mark verified and go live
    async with TestSessionLocal() as session:
        row = (
            await session.execute(select(Property).where(Property.id == prop.json()["id"]))
        ).scalar_one()
        row.is_verified = True
        await session.commit()
    published = await client.post(f"{LISTINGS}/{listing_id}/go-live", headers=seller_hdr)
    assert published.status_code == 200, published.text
    return listing_id


async def test_outbid_detection_and_market_rank(async_client: AsyncClient):
    seller1 = await _register(async_client, "outbid.seller1@test.io", "Seller One")
    seller2 = await _register(async_client, "outbid.seller2@test.io", "Seller Two")
    await _topup(async_client, seller1, 500)
    await _topup(async_client, seller2, 500)

    l1 = await _mk_listing(async_client, seller1, city="Pune")
    l2 = await _mk_listing(async_client, seller2, city="Pune")

    # Seller 1 promotes with bid 100
    p1 = await async_client.post(f"{LISTINGS}/{l1}/promote", headers=seller1, json={"bid_amount": 100, "days": 3})
    assert p1.status_code == 200, p1.text

    # Check status of L1: should be rank 1, not outbid
    s1 = await async_client.get(f"{LISTINGS}/{l1}/promote", headers=seller1)
    assert s1.status_code == 200, s1.text
    d1 = s1.json()
    assert d1["is_promoted"] is True
    assert d1["is_outbid"] is False
    assert d1["market_rank"] == 1
    assert d1["total_promoted_in_market"] == 1
    assert d1["leading_bid_in_market"] == 100.0

    # Seller 2 promotes with higher bid 250 -> outbids L1
    p2 = await async_client.post(f"{LISTINGS}/{l2}/promote", headers=seller2, json={"bid_amount": 250, "days": 3})
    assert p2.status_code == 200, p2.text

    # Seller 2 should be rank 1
    s2 = await async_client.get(f"{LISTINGS}/{l2}/promote", headers=seller2)
    assert s2.status_code == 200
    d2 = s2.json()
    assert d2["is_promoted"] is True
    assert d2["is_outbid"] is False
    assert d2["market_rank"] == 1
    assert d2["total_promoted_in_market"] == 2
    assert d2["leading_bid_in_market"] == 250.0

    # Seller 1 should now be OUTBID (rank 2, leading bid 250, min to lead 251)
    s1_after = await async_client.get(f"{LISTINGS}/{l1}/promote", headers=seller1)
    assert s1_after.status_code == 200
    d1_after = s1_after.json()
    assert d1_after["is_promoted"] is True
    assert d1_after["is_outbid"] is True
    assert d1_after["market_rank"] == 2
    assert d1_after["leading_bid_in_market"] == 250.0
    assert d1_after["minimum_bid_to_lead"] == 251.0

    # Check that audit log recorded 'listing.outbid'
    async with TestSessionLocal() as session:
        logs = (
            await session.execute(
                select(AuditLog).where(AuditLog.action == "listing.outbid")
            )
        ).scalars().all()
        outbid_logs = [log for log in logs if log.metadata_info.get("listing_id") == l1]
        assert len(outbid_logs) >= 1
        assert outbid_logs[0].metadata_info["outbid_by_listing_id"] == l2
        assert outbid_logs[0].metadata_info["city"] == "Pune"


async def test_outbid_reclaim_lead(async_client: AsyncClient):
    seller1 = await _register(async_client, "reclaim.s1@test.io", "Reclaim S1")
    seller2 = await _register(async_client, "reclaim.s2@test.io", "Reclaim S2")
    await _topup(async_client, seller1, 500)
    await _topup(async_client, seller2, 500)

    l1 = await _mk_listing(async_client, seller1, city="Bengaluru")
    l2 = await _mk_listing(async_client, seller2, city="Bengaluru")

    # S1 bids 150, S2 bids 200
    await async_client.post(f"{LISTINGS}/{l1}/promote", headers=seller1, json={"bid_amount": 150, "days": 3})
    await async_client.post(f"{LISTINGS}/{l2}/promote", headers=seller2, json={"bid_amount": 200, "days": 3})

    # L1 raises bid to 350 -> Reclaims rank 1
    reclaim = await async_client.post(f"{LISTINGS}/{l1}/promote", headers=seller1, json={"bid_amount": 350, "days": 3})
    assert reclaim.status_code == 200

    s1 = await async_client.get(f"{LISTINGS}/{l1}/promote", headers=seller1)
    assert s1.json()["market_rank"] == 1
    assert s1.json()["is_outbid"] is False

    # L2 is now outbid
    s2 = await async_client.get(f"{LISTINGS}/{l2}/promote", headers=seller2)
    assert s2.json()["market_rank"] == 2
    assert s2.json()["is_outbid"] is True
    assert s2.json()["leading_bid_in_market"] == 350.0
    assert s2.json()["minimum_bid_to_lead"] == 351.0


async def test_outbid_city_isolation(async_client: AsyncClient):
    seller_mumbai = await _register(async_client, "mumbai.agent@test.io", "Mumbai Agent")
    seller_dubai = await _register(async_client, "dubai.agent@test.io", "Dubai Agent")
    await _topup(async_client, seller_mumbai, 500)
    await _topup(async_client, seller_dubai, 500)

    l_mum = await _mk_listing(async_client, seller_mumbai, city="Mumbai")
    l_dxb = await _mk_listing(async_client, seller_dubai, city="Dubai")

    # Mumbai bids 100, Dubai bids 1000
    await async_client.post(f"{LISTINGS}/{l_mum}/promote", headers=seller_mumbai, json={"bid_amount": 100, "days": 3})
    await async_client.post(f"{LISTINGS}/{l_dxb}/promote", headers=seller_dubai, json={"bid_amount": 1000, "days": 3})

    # Both must be rank 1 in their own respective cities
    s_mum = await async_client.get(f"{LISTINGS}/{l_mum}/promote", headers=seller_mumbai)
    s_dxb = await async_client.get(f"{LISTINGS}/{l_dxb}/promote", headers=seller_dubai)

    assert s_mum.json()["market_rank"] == 1
    assert s_mum.json()["is_outbid"] is False
    assert s_mum.json()["total_promoted_in_market"] == 1

    assert s_dxb.json()["market_rank"] == 1
    assert s_dxb.json()["is_outbid"] is False
    assert s_dxb.json()["total_promoted_in_market"] == 1


async def test_promotion_benchmark_endpoint(async_client: AsyncClient):
    # Empty city benchmark
    bench_empty = await async_client.get(f"{LISTINGS}/promotion-benchmark", params={"city": "Atlantis"})
    assert bench_empty.status_code == 200
    data_empty = bench_empty.json()
    assert data_empty["city"] == "Atlantis"
    assert data_empty["total_active_promotions"] == 0
    assert data_empty["top_bid_amount"] is None
    assert data_empty["minimum_bid_to_rank_first"] == 10.0

    # Populated city benchmark
    seller = await _register(async_client, "bench.seller@test.io", "Benchmark Seller")
    await _topup(async_client, seller, 500)
    listing = await _mk_listing(async_client, seller, city="London")
    await async_client.post(f"{LISTINGS}/{listing}/promote", headers=seller, json={"bid_amount": 420, "days": 5})

    bench_populated = await async_client.get(f"{LISTINGS}/promotion-benchmark", params={"city": "London"})
    assert bench_populated.status_code == 200
    data_pop = bench_populated.json()
    assert data_pop["city"] == "London"
    assert data_pop["total_active_promotions"] == 1
    assert data_pop["top_bid_amount"] == 420.0
    assert data_pop["minimum_bid_to_rank_first"] == 421.0
