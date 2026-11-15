"""`GET /api/v1/markets/catalogue` is the public buyer feed (P1).

It must say only what the ledger holds. These tests pin the load-bearing properties
the acceptance criteria name: the ProofBar count is the number of passed badges in the
verification record (tested at 0, 5 and 7), a home with no record reads as unchecked
rather than verified, the all-in total on the card is exactly what the jurisdiction
pack computes for the same price, the private columns never reach the response, zero
ACTIVE listings is zero markets, and the demo label comes from the environment flag.
"""
from datetime import datetime, timezone

import pytest
import pytest_asyncio

from app.models.models import User, Workspace
from app.models.property import Listing, ListingStatus, ListingType, Property, PropertyType
from app.models.verification import BADGE_KEYS, VerificationRecord
from app.services import country_packs

pytestmark = pytest.mark.asyncio

OWNER_EMAIL = "catalogue.owner@secmail.io"


async def _owner_and_workspace(session):
    owner = User(email=OWNER_EMAIL, name="Catalogue Owner", password_hash="not-a-real-hash")
    session.add(owner)
    await session.flush()
    workspace = Workspace(name="Catalogue Workspace", owner_id=owner.id, plan="pro")
    session.add(workspace)
    await session.commit()
    return owner.id, workspace.id


def _passed_checks(n):
    """A checks JSON with exactly ``n`` of the seven badges filed and passed."""
    out = {}
    for i, key in enumerate(BADGE_KEYS):
        if i < n:
            out[key] = {
                "passed": True,
                "source": "Registry Office",
                "ref": f"REF-{i}",
                "auditor": "A. Rao",
                "verified_at": datetime(2026, 10, 1, tzinfo=timezone.utc).isoformat(),
            }
    return out


async def _home(
    session, *, owner_id, workspace_id, city="Mumbai", country_code="IN", state="MH",
    price=31_000_000.0, currency="INR", listing_type=ListingType.SALE,
    bedrooms=3, passed=0, with_record=True,
):
    prop = Property(
        owner_id=owner_id, title=f"{city} Home", city=city, country_code=country_code,
        state_province=state, property_type=PropertyType.APARTMENT, bedrooms=bedrooms,
        carpet_area_sqft=1_200.0, address_line1="Private Road 12", postal_code="400001",
        geo_lat=19.0, geo_lng=72.8, society_name="Hidden Towers", rera_id="ORN-1",
    )
    session.add(prop)
    await session.flush()
    listing = Listing(
        property_id=prop.id, seller_id=owner_id, listing_type=listing_type,
        asking_price=price, currency=currency, price_per_sqft=1_600.0, status=ListingStatus.ACTIVE,
        created_at=datetime(2026, 9, 12, tzinfo=timezone.utc),
    )
    session.add(listing)
    if with_record:
        session.add(
            VerificationRecord(
                property_id=prop.id, workspace_id=workspace_id, property_title=prop.title,
                city=city, checks=_passed_checks(passed), status="in_review", created_by=owner_id,
            )
        )
    await session.commit()
    return listing.id


@pytest_asyncio.fixture
async def session():
    from tests.conftest import TestSessionLocal

    async with TestSessionLocal() as db:
        yield db


async def test_empty_ledger_yields_zero_markets(session, async_client):
    res = await async_client.get("/api/v1/markets/catalogue")
    assert res.status_code == 200
    body = res.json()
    assert body["markets"] == []
    assert body["totals"]["active_listings"] == 0


async def test_proofbar_count_is_the_ledger_passed_count(session, async_client):
    """AC2: 0, 5 and 7 passed badges must read back as 0, 5 and 7 - never a default."""
    owner_id, workspace_id = await _owner_and_workspace(session)
    for passed in (0, 5, 7):
        await _home(session, owner_id=owner_id, workspace_id=workspace_id, passed=passed,
                    city=f"City{passed}", country_code="IN")

    res = await async_client.get("/api/v1/markets/catalogue")
    assert res.status_code == 200
    cards = {m["city"]: m["listings"][0] for m in res.json()["markets"]}
    for passed in (0, 5, 7):
        card = cards[f"City{passed}"]
        assert card["checks_passed"] == passed
        assert card["checks_total"] == 7
        assert len([c for c in card["checks"] if c["passed"]]) == passed


async def test_home_without_a_record_is_unchecked_not_verified(session, async_client):
    owner_id, workspace_id = await _owner_and_workspace(session)
    await _home(session, owner_id=owner_id, workspace_id=workspace_id, with_record=False)

    res = await async_client.get("/api/v1/markets/catalogue")
    card = res.json()["markets"][0]["listings"][0]
    assert card["checks_passed"] == 0
    assert card["checks_filed"] == 0
    # All seven are visible as not-checked, not dropped from the payload.
    assert len(card["checks"]) == 7
    assert all(check["filed"] is False for check in card["checks"])


async def test_all_in_total_matches_the_jurisdiction_pack(session, async_client):
    """AC3's backend half: the card's total is exactly build_all_in_cost for the same price."""
    owner_id, workspace_id = await _owner_and_workspace(session)
    price = 31_000_000.0
    await _home(session, owner_id=owner_id, workspace_id=workspace_id, price=price,
                country_code="IN", state="MH", currency="INR")

    res = await async_client.get("/api/v1/markets/catalogue")
    all_in = res.json()["markets"][0]["listings"][0]["all_in"]

    pack = country_packs.resolve_pack("IN", "MH")
    expected = country_packs.build_all_in_cost(price, pack, country_packs.STAGE_READY)
    assert all_in["total"] == expected["total_cost"]
    assert all_in["currency"] == pack.currency
    assert all_in["currency_mismatch"] is False
    # Provenance rides along so the front end can say what the estimate stands on.
    assert all_in["provenance"]


async def test_currency_mismatch_is_named_not_converted(session, async_client):
    """A home priced in a currency the pack does not use is flagged, never silently converted."""
    owner_id, workspace_id = await _owner_and_workspace(session)
    # A listing stored in AED but filed under an IN country code: pack resolves INR.
    await _home(session, owner_id=owner_id, workspace_id=workspace_id, country_code="IN",
                currency="AED")

    res = await async_client.get("/api/v1/markets/catalogue")
    all_in = res.json()["markets"][0]["listings"][0]["all_in"]
    assert all_in["currency_mismatch"] is True
    assert all_in["currency"] == "INR"
    assert all_in["listing_currency"] == "AED"


async def test_private_columns_never_reach_the_response(session, async_client):
    owner_id, workspace_id = await _owner_and_workspace(session)
    await _home(session, owner_id=owner_id, workspace_id=workspace_id)

    res = await async_client.get("/api/v1/markets/catalogue")
    text = res.text
    for forbidden in ("address_line1", "geo_lat", "geo_lng", "society_name", "Hidden Towers",
                      "Private Road 12", "seller_id", "owner_id"):
        assert forbidden not in text, f"{forbidden} leaked onto the public catalogue"


async def test_demo_flag_is_read_from_the_environment(session, async_client, monkeypatch):
    monkeypatch.delenv("INVENTORY_IS_DEMO", raising=False)
    assert (await async_client.get("/api/v1/markets/catalogue")).json()["demo"] is False
    monkeypatch.setenv("INVENTORY_IS_DEMO", "1")
    assert (await async_client.get("/api/v1/markets/catalogue")).json()["demo"] is True
