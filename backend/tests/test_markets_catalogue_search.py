"""Public buyer search is filtered and paginated from the active inventory ledger."""
import pytest
import pytest_asyncio

from app.models.property import ListingType
from tests.test_markets_catalogue import _home, _owner_and_workspace

pytestmark = pytest.mark.asyncio


@pytest_asyncio.fixture
async def session():
    from tests.conftest import TestSessionLocal
    async with TestSessionLocal() as db:
        yield db


async def test_search_filters_by_city_country_and_minimum_bedrooms(session, async_client):
    owner_id, workspace_id = await _owner_and_workspace(session)
    await _home(session, owner_id=owner_id, workspace_id=workspace_id,
                city="Dubai", country_code="AE", bedrooms=2, passed=1)
    await _home(session, owner_id=owner_id, workspace_id=workspace_id,
                city="Mumbai", country_code="IN", bedrooms=3, passed=2)

    response = await async_client.get(
        "/api/v1/markets/catalogue/search",
        params={"city": "dub", "country_code": "AE", "bedrooms": 2},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert body["results"][0]["city"] == "Dubai"
    assert body["results"][0]["checks_passed"] == 1


async def test_search_paginates_without_duplicate_rows_and_keeps_private_fields_out(session, async_client):
    owner_id, workspace_id = await _owner_and_workspace(session)
    await _home(session, owner_id=owner_id, workspace_id=workspace_id,
                city="Dubai", country_code="AE", bedrooms=2)
    await _home(session, owner_id=owner_id, workspace_id=workspace_id,
                city="Mumbai", country_code="IN", bedrooms=3)
    await _home(session, owner_id=owner_id, workspace_id=workspace_id,
                city="Bengaluru", country_code="IN", bedrooms=4)

    first = await async_client.get(
        "/api/v1/markets/catalogue/search", params={"page": 1, "page_size": 2}
    )
    second = await async_client.get(
        "/api/v1/markets/catalogue/search", params={"page": 2, "page_size": 2}
    )

    assert first.status_code == second.status_code == 200
    first_body, second_body = first.json(), second.json()
    assert first_body["total"] == second_body["total"] == 3
    assert first_body["page"] == 1 and first_body["has_more"] is True
    assert second_body["page"] == 2 and second_body["has_more"] is False
    first_ids = {row["id"] for row in first_body["results"]}
    second_ids = {row["id"] for row in second_body["results"]}
    assert len(first_ids) == 2
    assert len(second_ids) == 1
    assert first_ids.isdisjoint(second_ids)

    response_text = first.text + second.text
    for private_value in ("Private Road 12", "Hidden Towers", "address_line1",
                          "geo_lat", "geo_lng", "seller_id", "owner_id"):
        assert private_value not in response_text


async def test_search_by_listing_id_returns_one_public_card(session, async_client):
    owner_id, workspace_id = await _owner_and_workspace(session)
    listing_id = await _home(session, owner_id=owner_id, workspace_id=workspace_id,
                             city="Mumbai", country_code="IN", bedrooms=3)

    response = await async_client.get(
        "/api/v1/markets/catalogue/search", params={"listing_id": listing_id}
    )

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert body["results"][0]["id"] == listing_id
    assert body["results"][0]["listing_type"] == "sale"
    assert body["results"][0]["all_in"]["provenance"]


async def test_search_exposes_rent_type_without_inventing_a_period(session, async_client):
    owner_id, workspace_id = await _owner_and_workspace(session)
    listing_id = await _home(
        session,
        owner_id=owner_id,
        workspace_id=workspace_id,
        price=13_000,
        currency="INR",
        listing_type=ListingType.RENT,
    )

    response = await async_client.get(
        "/api/v1/markets/catalogue/search", params={"listing_id": listing_id}
    )

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert body["results"][0]["listing_type"] == "rent"
    assert body["results"][0]["price"] == 13_000
    assert body["results"][0]["currency"] == "INR"
    assert body["results"][0]["rent_frequency"] is None
    assert "sale listings only" in body["note"]
    assert "rental listings do not get a purchase-cost estimate" in body["note"]


async def test_search_empty_market_is_an_empty_page_not_an_error(session, async_client):
    response = await async_client.get(
        "/api/v1/markets/catalogue/search", params={"city": "Atlantis"}
    )

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 0
    assert body["results"] == []
    assert body["has_more"] is False
