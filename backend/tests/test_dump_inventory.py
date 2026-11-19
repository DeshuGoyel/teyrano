"""The S23 inventory snapshot is a read of the ledger, so it is tested against one.

These tests pin what a prerendered public page is allowed to say: only what the
``verification_records`` row actually holds. An empty catalogue must produce zero city
pages (a placeholder page would have a search engine index a market with nothing in
it), a badge nobody ran must appear as not filed rather than vanish, a badge that was
run and failed must keep the source it was run against, prices must
never be merged across currencies, and the private columns the public DTO whitelist
excludes (address, geo, society name, owner/seller id) must not reach the snapshot.
"""
from datetime import datetime, timezone

import pytest
import pytest_asyncio
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.models import User, Workspace
from app.models.property import Listing, ListingStatus, ListingType, Property, PropertyType
from app.models.verification import BADGE_KEYS, VerificationRecord
from app.services.inventory import BADGE_LABELS
from dump_inventory import collect_inventory, slugify

pytestmark = pytest.mark.asyncio

OWNER_EMAIL = "ledger.owner@secmail.io"


async def _owner_and_workspace(session: AsyncSession) -> tuple[str, str]:
    owner = User(email=OWNER_EMAIL, name="Ledger Owner", password_hash="not-a-real-hash")
    session.add(owner)
    await session.flush()
    workspace = Workspace(name="Ledger Workspace", owner_id=owner.id, plan="pro")
    session.add(workspace)
    await session.commit()
    return owner.id, workspace.id


async def _home(
    session: AsyncSession, *, owner_id: str, workspace_id: str, city="Dubai", country_code="AE",
    price=2_400_000.0, currency="AED", bedrooms=2, status=ListingStatus.ACTIVE, title="Apt",
    checks=None,
) -> str:
    prop = Property(
        owner_id=owner_id, title=title, city=city, country_code=country_code,
        property_type=PropertyType.APARTMENT, bedrooms=bedrooms, carpet_area_sqft=1_100.0,
        address_line1="Private Road 12", postal_code="000000", geo_lat=25.1, geo_lng=55.2,
        society_name="Palm Hidden Towers", rera_id="ORN-7788",
    )
    session.add(prop)
    await session.flush()
    listing = Listing(
        property_id=prop.id, seller_id=owner_id, listing_type=ListingType.SALE,
        asking_price=price, currency=currency, price_per_sqft=1_600.0, status=status,
        created_at=datetime(2026, 9, 12, tzinfo=timezone.utc),
    )
    session.add(listing)
    if checks is not None:
        session.add(
            VerificationRecord(
                property_id=prop.id, workspace_id=workspace_id, property_title=title, city=city,
                checks=checks, status="in_review", created_by=owner_id,
            )
        )
    await session.commit()
    return listing.id


@pytest_asyncio.fixture
async def session():
    from tests.conftest import TestSessionLocal

    async with TestSessionLocal() as db:
        yield db


async def test_empty_catalogue_yields_no_city(session):
    """No ACTIVE listing must not become a page. This is the whole safety property."""
    snapshot = await collect_inventory(session)
    assert snapshot["cities"] == []
    assert snapshot["totals"] == {"active_listings": 0, "cities": 0, "uncitied_listings": 0}
    assert snapshot["schema_version"] == 1


async def test_demo_flag_is_read_from_the_environment(session, monkeypatch):
    monkeypatch.delenv("INVENTORY_IS_DEMO", raising=False)
    assert (await collect_inventory(session))["demo"] is False
    monkeypatch.setenv("INVENTORY_IS_DEMO", "1")
    assert (await collect_inventory(session))["demo"] is True


async def test_counts_and_badge_state_come_from_the_ledger(session):
    owner_id, workspace_id = await _owner_and_workspace(session)
    await _home(
        session, owner_id=owner_id, workspace_id=workspace_id,
        checks={
            # Written exactly the way `api/v1/verifications.py` writes it: the badge JSON
            # carries an isoformat string, not a datetime object.
            "check_1": {"passed": True, "source": "Dubai Land Department", "ref": "DLD-44",
                        "auditor": "A. Rao",
                        "verified_at": datetime(2026, 10, 4, tzinfo=timezone.utc).isoformat()},
            "check_2": {"passed": False},
        },
    )
    await _home(session, owner_id=owner_id, workspace_id=workspace_id, title="Second Apt")

    snapshot = await collect_inventory(session)
    assert len(snapshot["cities"]) == 1
    dubai = snapshot["cities"][0]
    assert (dubai["city"], dubai["slug"], dubai["country_code"]) == ("Dubai", "dubai", "AE")
    assert dubai["homes"] == 2
    assert dubai["with_result"] == 1
    assert dubai["with_evidence"] == 1
    assert dubai["fully_verified"] == 0
    assert dubai["checks_filed"] == 2          # check_1 passed, check_2 filed as not passed
    assert dubai["checks_passed"] == 1
    assert dubai["checks_possible"] == 14      # seven badges per home, filed or not
    assert dubai["sources"] == ["Dubai Land Department"]
    assert dubai["latest_verified_on"] == "2026-10-04"
    assert dubai["passed_per_badge"]["check_1"] == 1
    assert dubai["passed_per_badge"]["check_2"] == 0
    assert dubai["filed_per_badge"]["check_2"] == 1

    # Every home carries all seven badges in order, labelled neutrally: the schema does
    # not pin a meaning to check_1..7, so a public page may not invent one.
    for home in dubai["listings"]:
        assert [row["key"] for row in home["checks"]] == list(BADGE_KEYS)
        assert [row["label"] for row in home["checks"]] == [BADGE_LABELS[k] for k in BADGE_KEYS]
    assert all(row["passed"] is False for row in dubai["listings"][1]["checks"])
    assert all(row["filed"] is False for row in dubai["listings"][1]["checks"])
    assert dubai["listings"][1]["checks_filed"] == 0
    assert dubai["listings"][1]["checks_passed"] == 0

    # "filed" and "passed" are different facts: a check that was run and came back
    # negative must not be rendered as a badge nobody touched.
    filed_state = {row["key"]: row["filed"] for row in dubai["listings"][0]["checks"]}
    assert filed_state["check_1"] is True and filed_state["check_2"] is True
    assert filed_state["check_3"] is False


async def test_a_failed_check_keeps_its_source_visible(session):
    """A negative finding is still evidence, and the page has to name where it came from."""
    owner_id, workspace_id = await _owner_and_workspace(session)
    await _home(
        session, owner_id=owner_id, workspace_id=workspace_id,
        checks={
            "check_4": {"passed": False, "source": "Maharashtra IGR register", "ref": "IGR-1452",
                        "auditor": "S. Iyer",
                        "verified_at": datetime(2026, 10, 6, tzinfo=timezone.utc).isoformat()},
        },
    )

    dubai = (await collect_inventory(session))["cities"][0]
    assert dubai["checks_filed"] == 1
    assert dubai["checks_passed"] == 0
    assert dubai["with_result"] == 1
    assert dubai["with_evidence"] == 0
    assert dubai["sources"] == ["Maharashtra IGR register"]
    assert dubai["latest_verified_on"] == "2026-10-06"
    row = next(badge for badge in dubai["listings"][0]["checks"] if badge["key"] == "check_4")
    assert (row["filed"], row["passed"], row["reference"]) == (True, False, "IGR-1452")


async def test_prices_are_never_merged_across_currencies(session):
    owner_id, workspace_id = await _owner_and_workspace(session)
    await _home(session, owner_id=owner_id, workspace_id=workspace_id, price=2_400_000.0, currency="AED")
    await _home(session, owner_id=owner_id, workspace_id=workspace_id, price=8_000_000.0,
                currency="INR", title="Third Apt")

    dubai = (await collect_inventory(session))["cities"][0]
    bands = {band["currency"]: band for band in dubai["price_range"]}
    assert set(bands) == {"AED", "INR"}
    assert bands["AED"] == {"currency": "AED", "min": 2_400_000.0, "max": 2_400_000.0}
    assert bands["INR"]["min"] == 8_000_000.0


async def test_draft_listings_are_not_published(session):
    owner_id, workspace_id = await _owner_and_workspace(session)
    await _home(session, owner_id=owner_id, workspace_id=workspace_id, status=ListingStatus.DRAFT)

    snapshot = await collect_inventory(session)
    assert snapshot["totals"]["active_listings"] == 0
    assert snapshot["cities"] == []


async def test_a_home_without_a_city_is_counted_not_dropped_silently(session):
    owner_id, workspace_id = await _owner_and_workspace(session)
    await _home(session, owner_id=owner_id, workspace_id=workspace_id, city="   ")

    snapshot = await collect_inventory(session)
    assert snapshot["cities"] == []
    assert snapshot["totals"]["active_listings"] == 1
    assert snapshot["totals"]["uncitied_listings"] == 1


async def test_the_snapshot_carries_no_private_field(session):
    owner_id, workspace_id = await _owner_and_workspace(session)
    await _home(session, owner_id=owner_id, workspace_id=workspace_id)
    another = (await session.execute(select(User))).scalars().first()

    dumped = repr(await collect_inventory(session))
    assert another.id not in dumped
    for leaked in ("Private Road", "Palm Hidden Towers", "000000", "postal_code", "geo_lat",
                   "geo_lng", "address_line1", "owner_id", "seller_id", "25.1", "55.2"):
        assert leaked not in dumped, f"{leaked} reached the public snapshot"


async def test_slugify_is_url_safe():
    assert slugify("Bengaluru North") == "bengaluru-north"
    assert slugify("  Dubai -- Marina, 3 ") == "dubai-marina-3"
    # Diacritics are not [a-z0-9], so they collapse to separators rather than percent
    # noise in a URL a crawler has to read.
    assert slugify("São Paulo") == "s-o-paulo"


async def test_market_routes_are_unique_for_same_city_and_normalized_name_collisions(session):
    owner_id, workspace_id = await _owner_and_workspace(session)
    await _home(session, owner_id=owner_id, workspace_id=workspace_id, city="Springfield", country_code="US")
    await _home(session, owner_id=owner_id, workspace_id=workspace_id, city="Springfield", country_code="CA")
    await _home(session, owner_id=owner_id, workspace_id=workspace_id, city="Oak-Ridge", country_code="US")
    await _home(session, owner_id=owner_id, workspace_id=workspace_id, city="Oak Ridge", country_code="US")
    # This unique city slug collides with the country-qualified slug generated for
    # the two Oak Ridge spellings; all three routes still need distinct canonicals.
    await _home(session, owner_id=owner_id, workspace_id=workspace_id, city="Oak Ridge US", country_code="US")

    markets = await collect_inventory(session)
    by_identity = {(market["city"], market["country_code"]): market["slug"] for market in markets["cities"]}

    assert by_identity[("Springfield", "US")] == "springfield-us"
    assert by_identity[("Springfield", "CA")] == "springfield-ca"
    assert len(by_identity.values()) == len(set(by_identity.values()))
    oak_ridge_routes = [by_identity[(name, "US")] for name in ("Oak-Ridge", "Oak Ridge", "Oak Ridge US")]
    assert len(set(oak_ridge_routes)) == 3
