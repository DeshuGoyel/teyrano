"""An inquiry must not put unstated numbers in the buyer's mouth.

`create_listing_inquiry` (shared by the public /inquire route and the approved
AI-agent action) set the new lead's `budget_max` to the listing's *asking price*.
The CRM renders that column as the lead's Budget, so every inbound inquiry showed
the seller's own number labelled as the buyer's ceiling - the doctrine's "a value
assumed, echoed back under a confident name" trap: the buyer never stated a
budget, and the asking price is a fact about the listing, not about them.

Budget columns stay NULL unless the buyer actually stated a budget (a manually
created lead via /crm/leads can still carry one); the UI already renders NULL as
an em dash, which is the honest answer to "what is their budget?".
"""
from tests.listing_fixtures import activate_listing_fixture
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
PROPERTIES = "/api/v1/properties"
LISTINGS = "/api/v1/listings"
CRM = "/api/v1/crm"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True,
        "email": email, "name": "Budget Party", "password": PW,
    })
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _mk_listing(client, seller_hdr, asking_price=250000):
    prop = await client.post(f"{PROPERTIES}/", headers=seller_hdr, json={
        "title": "Budget Probe 2BHK", "address_line1": "1 Ledger St", "city": "Pune",
        "state_province": "MH", "postal_code": "411001", "country_code": "IN",
        "property_type": "apartment", "bedrooms": 2,
    })
    assert prop.status_code == 201, prop.text
    res = await client.post(f"{LISTINGS}/", headers=seller_hdr, json={
        "property_id": prop.json()["id"], "listing_type": "sale",
        "asking_price": asking_price,
    })
    assert res.status_code == 201, res.text
    await activate_listing_fixture(res.json()["id"])
    return res.json()["id"]


async def test_inquiry_lead_does_not_claim_the_asking_price_as_buyer_budget(
    async_client: AsyncClient
):
    seller = await _register(async_client, "budget.seller@secmail.io")
    buyer = await _register(async_client, "budget.buyer@secmail.io")
    listing_id = await _mk_listing(async_client, seller, asking_price=250000)

    res = await async_client.post(
        f"{LISTINGS}/{listing_id}/inquire?notes=Interested+in+a+site+visit", headers=buyer
    )
    assert res.status_code == 201, res.text
    lead_id = res.json()["lead_id"]

    lead = (await async_client.get(f"{CRM}/leads/{lead_id}", headers=seller)).json()
    # The bug wrote the seller's asking price into the buyer's budget column.
    assert lead["budget_max"] is None, lead
    assert lead["budget_min"] is None, lead
    # Nothing else about the routing was weakened by the fix.
    assert lead["listing_id"] == listing_id
    assert lead["ai_score"] == 0.0


async def test_manually_created_lead_can_still_carry_a_stated_budget(
    async_client: AsyncClient
):
    """The fix must not make budgets unrecordable: an agent who was *told* a
    number can still store it."""
    owner = await _register(async_client, "budget.agent@secmail.io")
    listing_id = await _mk_listing(async_client, owner, asking_price=999999)

    contact = await async_client.post(f"{CRM}/contacts", headers=owner, json={
        "first_name": "Riya", "last_name": "Buyer", "email": "riya@secmail.io",
        "contact_type": "buyer",
    })
    assert contact.status_code == 201, contact.text

    pipelines = (await async_client.get(f"{CRM}/pipelines", headers=owner)).json()
    created = None
    if not pipelines:
        # Fresh workspaces have none until someone (or an inquiry) creates one.
        created = await async_client.post(f"{CRM}/pipelines", headers=owner, json={
            "name": "Manual Book",
            "pipeline_type": "buying",
            "is_default": True,
            "stages": [{"name": "New", "sort_order": 0}],
        })
        assert created.status_code == 201, created.text
        pipelines = (await async_client.get(f"{CRM}/pipelines", headers=owner)).json()
    assert pipelines or created is not None
    stage_id = pipelines[0]["stages"][0]["id"]

    lead = await async_client.post(f"{CRM}/leads", headers=owner, json={
        "contact_id": contact.json()["id"],
        "pipeline_id": pipelines[0]["id"],
        "stage_id": stage_id,
        "source": "website",
        "budget_max": 1200000,
        "budget_currency": "INR",
    })
    assert lead.status_code == 201, lead.text
    assert lead.json()["budget_max"] == 1200000
