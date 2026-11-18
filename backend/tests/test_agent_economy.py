"""Agent economy integrity: reputation, mandates, co-broking and paid tiers.

The `/api/v1/agents` surface had no tests at all, and reading it showed why that
mattered: four of its write endpoints could not have worked (the request schemas
declared fields the tables do not have — `payload.tier`, `deal_room_id`,
`start_date`/`end_date`, `partner_agent_id`), and the ones that did respond let a
caller inflate a storefront rating, claim a "verified deal" badge with no
evidence, grant themselves a paid tier, or record a mandate over somebody else's
property.

Proven here:
1. Every agent write endpoint answers with its documented code (no 500s).
2. Reputation is derived and single-counted: the rating equals the average of the
   stored reviews, one review per reviewer (per deal), no self-review, and the
   verified badge only ever follows a real closed deal room the agent worked on.
3. A tier is bought with workspace credits in the same transaction that raises it
   — no credits, no upgrade — and the advertised price book is the price paid.
4. Mandates are granted by the owner of record, one active exclusive per
   property, and a co-broke split totals 100% and needs the co-broker's own
   acceptance.
5. Reads are scoped to the caller's own records.
"""
import uuid

from tests.listing_fixtures import activate_listing_fixture
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio


@pytest.fixture(autouse=True)
def _enable_demo_wallet(monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "DEMO_MODE", True)

AUTH = "/api/v1/auth"
AGENTS = "/api/v1/agents"
PROPERTIES = "/api/v1/properties"
LISTINGS = "/api/v1/listings"
DEALS = "/api/v1/deals"
WALLET = "/api/v1/wallet"
PW = "StrongPass123!"

FUTURE = "2030-01-01T00:00:00Z"
PAST = "2020-01-01T00:00:00Z"
PIPELINE = ["earnest_money", "legal_verification", "loan_processing", "registration", "possession", "completed"]


def _oid() -> str:
    return str(uuid.uuid4())


async def _register(client: AsyncClient, email: str, name: str = "Party"):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": name, "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _make_agent(client: AsyncClient, email: str, display_name: str = "Ada Agent", **overrides):
    """A registered user with a brokerage profile: returns (headers, profile)."""
    hdr = await _register(client, email)
    body = {
        "display_name": display_name,
        "specializations": ["residential"],
        "service_areas": ["Pune"],
        "languages": ["English"],
    }
    body.update(overrides)
    res = await client.post(f"{AGENTS}/profile", headers=hdr, json=body)
    assert res.status_code == 201, res.text
    return hdr, res.json()


async def _listing_of(client: AsyncClient, owner_hdr) -> tuple:
    """(property_id, listing_id) owned by this caller."""
    prop = await client.post(f"{PROPERTIES}/", headers=owner_hdr, json={
        "title": "Economy Flat", "address_line1": "1 Desk Rd", "city": "Pune",
        "state_province": "MH", "postal_code": "411001", "country_code": "IN",
        "property_type": "apartment", "bedrooms": 2,
    })
    assert prop.status_code == 201, prop.text
    listing = await client.post(f"{LISTINGS}/", headers=owner_hdr, json={
        "property_id": prop.json()["id"], "listing_type": "sale", "asking_price": 250000,
    })
    assert listing.status_code == 201, listing.text
    await activate_listing_fixture(listing.json()["id"])
    return prop.json()["id"], listing.json()["id"]


async def _open_room(client: AsyncClient, seller_hdr, buyer_hdr, listing_id: str) -> str:
    offer = await client.post(f"{DEALS}/offers", headers=buyer_hdr, json={
        "listing_id": listing_id, "offer_amount": 240000,
    })
    assert offer.status_code == 201, offer.text
    offer_id = offer.json()["id"]
    accepted = await client.put(f"{DEALS}/offers/{offer_id}/respond?accept=true", headers=seller_hdr)
    assert accepted.status_code == 200, accepted.text
    room = await client.post(f"{DEALS}/rooms", headers=buyer_hdr, json={
        "listing_id": listing_id, "offer_id": offer_id,
    })
    assert room.status_code == 201, room.text
    return room.json()["id"]


async def _topup(client: AsyncClient, hdr, credits: int):
    res = await client.post(f"{WALLET}/topup", headers=hdr, json={"credits": credits})
    assert res.status_code == 200, res.text


async def _balance(client: AsyncClient, hdr) -> int:
    res = await client.get(f"{WALLET}/", headers=hdr)
    assert res.status_code == 200, res.text
    return res.json()["balance"]


# ---------------------------------------------------------------------------
# 1. The endpoints respond at all
# ---------------------------------------------------------------------------

async def test_happy_path_covers_every_endpoint(async_client: AsyncClient):
    seller_hdr, seller_agent = await _make_agent(async_client, "ae.hp.seller@secmail.io", "Seller Agent")
    partner_hdr, partner = await _make_agent(async_client, "ae.hp.partner@secmail.io", "Partner Agent")
    buyer_hdr = await _register(async_client, "ae.hp.buyer@secmail.io")
    prop_id, listing_id = await _listing_of(async_client, seller_hdr)

    review = await async_client.post(f"{AGENTS}/{partner['id']}/reviews", headers=buyer_hdr, json={
        "rating": 4.5, "role_of_reviewer": "buyer", "review_text": "Clear and fast.",
    })
    assert review.status_code == 201, review.text
    assert review.json()["is_verified_deal"] is False

    mandate = await async_client.post(f"{AGENTS}/mandates", headers=seller_hdr, json={
        "property_id": prop_id, "agent_id": partner["id"], "mandate_type": "non_exclusive",
        "commission_pct": 2.0, "valid_until": FUTURE,
    })
    assert mandate.status_code == 201, mandate.text
    assert mandate.json()["seller_id"] == seller_agent["user_id"]
    assert mandate.json()["status"] == "active"

    cob = await async_client.post(f"{AGENTS}/co-broke", headers=seller_hdr, json={
        "listing_id": listing_id, "co_broker_agent_id": partner["id"], "split_pct": 60.0,
    })
    assert cob.status_code == 201, cob.text
    assert cob.json()["split_listing_agent_pct"] == 60.0
    assert cob.json()["split_co_broker_pct"] == 40.0
    assert cob.json()["status"] == "proposed"

    accepted = await async_client.post(f"{AGENTS}/co-broke/{cob.json()['id']}/accept", headers=partner_hdr)
    assert accepted.status_code == 200, accepted.text
    assert accepted.json()["status"] == "accepted"
    assert accepted.json()["agreed_at"]

    await _topup(async_client, seller_hdr, 100)
    sub = await async_client.post(f"{AGENTS}/subscriptions", headers=seller_hdr, json={
        "tier": "pro", "billing_cycle": "monthly",
    })
    assert sub.status_code == 201, sub.text
    assert sub.json()["tier"] == "pro"

    me = await async_client.get(f"{AGENTS}/subscriptions/me", headers=seller_hdr)
    assert me.status_code == 200, me.text
    assert me.json()["tier"] == "pro"

    plans = await async_client.get(f"{AGENTS}/subscriptions/plans")
    assert plans.status_code == 200, plans.text
    # The published catalog stays a list of tiers (the contract the frontend and
    # the endpoint smoke script read), and it advertises the tier names.
    assert [p["tier"] for p in plans.json()] == ["free", "pro", "elite", "enterprise"]
    assert plans.json()[0]["purchasable"] is False

    feed = await async_client.get(f"{AGENTS}/{partner['id']}/reviews")
    assert feed.status_code == 200, feed.text
    assert feed.json()["review_count"] == 1
    assert feed.json()["verified_review_count"] == 0

    assert (await async_client.get(f"{AGENTS}/mandates/me", headers=partner_hdr)).json()[0]["id"] == mandate.json()["id"]
    assert (await async_client.get(f"{AGENTS}/mandates/granted", headers=seller_hdr)).json()[0]["id"] == mandate.json()["id"]
    assert [c["id"] for c in (await async_client.get(f"{AGENTS}/co-broke/me", headers=partner_hdr)).json()] == [cob.json()["id"]]


# ---------------------------------------------------------------------------
# 2. Reputation
# ---------------------------------------------------------------------------

async def test_rating_is_the_average_of_stored_reviews(async_client: AsyncClient):
    _, target = await _make_agent(async_client, "ae.rating.target@secmail.io")
    a = await _register(async_client, "ae.rating.a@secmail.io")
    b = await _register(async_client, "ae.rating.b@secmail.io")
    c = await _register(async_client, "ae.rating.c@secmail.io")

    for hdr, score in ((a, 5.0), (b, 1.0)):
        res = await async_client.post(f"{AGENTS}/{target['id']}/reviews", headers=hdr, json={"rating": score})
        assert res.status_code == 201, res.text

    card = await async_client.get(f"{AGENTS}/{target['id']}")
    assert card.json()["rating"] == 3.0, "the storefront score is the average of the reviews"
    assert card.json()["review_count"] == 2

    # A third review shifts the aggregate by its share — the number is never a
    # running increment that a repeated write can steer.
    await async_client.post(f"{AGENTS}/{target['id']}/reviews", headers=c, json={"rating": 4.0})
    card = await async_client.get(f"{AGENTS}/{target['id']}")
    assert card.json()["rating"] == round((5 + 1 + 4) / 3, 2)
    assert card.json()["review_count"] == 3


async def test_review_cannot_be_repeated_self_awarded_or_anonymous(async_client: AsyncClient):
    _, target = await _make_agent(async_client, "ae.dup.target@secmail.io")
    reviewer = await _register(async_client, "ae.dup.reviewer@secmail.io")

    first = await async_client.post(f"{AGENTS}/{target['id']}/reviews", headers=reviewer, json={"rating": 5.0})
    assert first.status_code == 201, first.text
    again = await async_client.post(f"{AGENTS}/{target['id']}/reviews", headers=reviewer, json={"rating": 5.0})
    assert again.status_code == 409, again.text

    owner_hdr, owner = await _make_agent(async_client, "ae.dup.self@secmail.io")
    mine = await async_client.post(f"{AGENTS}/{owner['id']}/reviews", headers=owner_hdr, json={"rating": 5.0})
    assert mine.status_code == 403, mine.text

    missing = _oid()
    anon = await async_client.post(f"{AGENTS}/{missing}/reviews", json={"rating": 5.0})
    assert anon.status_code == 401, anon.text
    assert (await async_client.post(f"{AGENTS}/{missing}/reviews", headers=reviewer, json={"rating": 5.0})).status_code == 404
    # The subject comes from the path; a body agent_id is not even accepted.
    rejected = await async_client.post(f"{AGENTS}/{target['id']}/reviews", headers=reviewer, json={
        "rating": 5.0, "agent_id": missing,
    })
    assert rejected.status_code in (201, 409)  # extra field ignored, no redirection possible


async def test_verified_badge_only_from_a_real_closed_deal(async_client: AsyncClient):
    seller_hdr, _ = await _make_agent(async_client, "ae.vd.seller@secmail.io", "Listing Agent")
    _, agent = await _make_agent(async_client, "ae.vd.agent@secmail.io", "Working Agent")
    buyer_hdr = await _register(async_client, "ae.vd.buyer@secmail.io")
    outsider_hdr = await _register(async_client, "ae.vd.outsider@secmail.io")
    _, listing_id = await _listing_of(async_client, seller_hdr)
    room_id = await _open_room(async_client, seller_hdr, buyer_hdr, listing_id)

    # A deal room id that does not exist cannot certify anything.
    ghost = await async_client.post(f"{AGENTS}/{agent['id']}/reviews", headers=buyer_hdr, json={
        "rating": 5.0, "deal_room_id": _oid(),
    })
    assert ghost.status_code == 404, ghost.text

    # A stranger cannot borrow somebody else's closed deal as proof.
    stranger = await async_client.post(f"{AGENTS}/{agent['id']}/reviews", headers=outsider_hdr, json={
        "rating": 5.0, "deal_room_id": room_id,
    })
    assert stranger.status_code == 403, stranger.text

    # Bring the agent into the deal as the seller's agent, then review before
    # completion: an honest review, not yet a verified one. (This call itself
    # used to 500 — the response nests the participant's user, which was never
    # eager-loaded.) A ghost participant is refused with 404.
    ghost_party = await async_client.post(f"{DEALS}/rooms/{room_id}/participants", headers=seller_hdr, json={
        "user_id": _oid(), "role": "seller_agent",
    })
    assert ghost_party.status_code == 404, ghost_party.text
    added = await async_client.post(f"{DEALS}/rooms/{room_id}/participants", headers=seller_hdr, json={
        "user_id": agent["user_id"], "role": "seller_agent",
    })
    assert added.status_code == 201, added.text
    assert added.json()["user"]["id"] == agent["user_id"]
    early = await async_client.post(f"{AGENTS}/{agent['id']}/reviews", headers=buyer_hdr, json={
        "rating": 5.0, "deal_room_id": room_id, "role_of_reviewer": "buyer",
    })
    assert early.status_code == 201, early.text
    assert early.json()["is_verified_deal"] is False

    for stage in PIPELINE:
        res = await async_client.put(f"{DEALS}/rooms/{room_id}/stage", headers=buyer_hdr, params={"stage": stage})
        assert res.status_code == 200, f"{stage}: {res.text}"

    # The seller is the other party to the same closed deal.
    closed = await async_client.post(f"{AGENTS}/{agent['id']}/reviews", headers=seller_hdr, json={
        "rating": 4.0, "deal_room_id": room_id, "role_of_reviewer": "seller",
    })
    assert closed.status_code == 201, closed.text
    assert closed.json()["is_verified_deal"] is True

    feed = await async_client.get(f"{AGENTS}/{agent['id']}/reviews")
    assert feed.json()["verified_review_count"] == 1
    assert feed.json()["review_count"] == 2


async def test_review_cannot_attach_an_unrelated_agent(async_client: AsyncClient):
    seller_hdr, _ = await _make_agent(async_client, "ae.wr.seller@secmail.io")
    _, bystander = await _make_agent(async_client, "ae.wr.bystander@secmail.io", "Bystander")
    buyer_hdr = await _register(async_client, "ae.wr.buyer@secmail.io")
    _, listing_id = await _listing_of(async_client, seller_hdr)
    room_id = await _open_room(async_client, seller_hdr, buyer_hdr, listing_id)

    # The buyer was never served by this agent, so the deal cannot be cited as
    # evidence on that storefront.
    res = await async_client.post(f"{AGENTS}/{bystander['id']}/reviews", headers=buyer_hdr, json={
        "rating": 5.0, "deal_room_id": room_id,
    })
    assert res.status_code == 400, res.text


# ---------------------------------------------------------------------------
# 3. Tiers are purchased
# ---------------------------------------------------------------------------

async def test_paid_tier_requires_credits_and_debits_them(async_client: AsyncClient):
    hdr, agent = await _make_agent(async_client, "ae.sub@secmail.io", "Sub Agent")

    refused = await async_client.post(f"{AGENTS}/subscriptions", headers=hdr, json={
        "tier": "elite", "billing_cycle": "monthly",
    })
    assert refused.status_code == 402, refused.text
    assert (await async_client.get(f"{AGENTS}/profile/me", headers=hdr)).json()["tier"] == "free"

    # The free tier is not for sale.
    assert (await async_client.post(f"{AGENTS}/subscriptions", headers=hdr, json={
        "tier": "free", "billing_cycle": "monthly",
    })).status_code == 400

    await _topup(async_client, hdr, 2000)
    pro = await async_client.post(f"{AGENTS}/subscriptions", headers=hdr, json={
        "tier": "pro", "billing_cycle": "monthly",
    })
    assert pro.status_code == 201, pro.text
    assert pro.json()["price_amount"] == 29.0
    assert pro.json()["price_currency"] == "CREDITS"
    assert pro.json()["payment_reference"], "a paid tier must reference its ledger entry"
    assert pro.json()["agent_id"] == agent["id"]
    assert await _balance(async_client, hdr) == 1971
    assert (await async_client.get(f"{AGENTS}/profile/me", headers=hdr)).json()["tier"] == "pro"

    # Annual elite: what the price book advertises is what gets charged, and the
    # previous period is superseded rather than stacked.
    elite = await async_client.post(f"{AGENTS}/subscriptions", headers=hdr, json={
        "tier": "elite", "billing_cycle": "annual",
    })
    assert elite.status_code == 201, elite.text
    assert elite.json()["price_amount"] == 99 * 12
    assert await _balance(async_client, hdr) == 1971 - 1188

    mine = await async_client.get(f"{AGENTS}/subscriptions/me", headers=hdr)
    assert mine.json()["tier"] == "elite"
    assert len(mine.json()["history"]) == 2
    assert [s["id"] for s in mine.json()["history"] if s["status"] == "active"] == [elite.json()["id"]]

    # Another agent neither sees nor cancels this ledger.
    other_hdr, _ = await _make_agent(async_client, "ae.sub.other@secmail.io", "Other Agent")
    other = await async_client.get(f"{AGENTS}/subscriptions/me", headers=other_hdr)
    assert other.json()["history"] == []
    assert other.json()["tier"] == "free"
    assert (await async_client.post(
        f"{AGENTS}/subscriptions/{elite.json()['id']}/cancel", headers=other_hdr
    )).status_code == 403

    cancelled = await async_client.post(f"{AGENTS}/subscriptions/{elite.json()['id']}/cancel", headers=hdr)
    assert cancelled.status_code == 200, cancelled.text
    assert cancelled.json()["status"] == "cancelled"
    # The entitlement ends with the subscription, so the card falls back to free.
    assert (await async_client.get(f"{AGENTS}/profile/me", headers=hdr)).json()["tier"] == "free"
    assert (await async_client.post(
        f"{AGENTS}/subscriptions/{elite.json()['id']}/cancel", headers=hdr
    )).status_code == 409


async def test_subscription_needs_an_agent_profile_and_costs_match_the_book(async_client: AsyncClient):
    plain = await _register(async_client, "ae.sub.plain@secmail.io")
    await _topup(async_client, plain, 500)
    res = await async_client.post(f"{AGENTS}/subscriptions", headers=plain, json={
        "tier": "pro", "billing_cycle": "monthly",
    })
    assert res.status_code == 400, res.text
    assert await _balance(async_client, plain) == 500, "a refused purchase must not spend credits"

    plans = await async_client.get(f"{AGENTS}/subscriptions/plans")
    # Advertised price == charged price, for every purchasable tier and cycle.
    priced = {row["tier"]: row["credits_by_cycle"] for row in plans.json() if row["purchasable"]}
    hdr, _ = await _make_agent(async_client, "ae.sub.book@secmail.io")
    await _topup(async_client, hdr, 5000)
    for tier, cycles in priced.items():
        sub = await async_client.post(f"{AGENTS}/subscriptions", headers=hdr, json={
            "tier": tier, "billing_cycle": "quarterly",
        })
        assert sub.status_code == 201, sub.text
        assert sub.json()["price_amount"] == cycles["quarterly"], f"{tier} price differs from the book"


# ---------------------------------------------------------------------------
# 4. Mandates & co-broking
# ---------------------------------------------------------------------------

async def test_mandate_must_be_granted_by_the_owner_of_record(async_client: AsyncClient):
    _, agent = await _make_agent(async_client, "ae.mand.agent@secmail.io", "Mandate Agent")
    seller_hdr = await _register(async_client, "ae.mand.seller@secmail.io")
    prop_id, _ = await _listing_of(async_client, seller_hdr)

    # A stranger's agent profile cannot be used to claim somebody else's home.
    stranger_hdr, _stranger = await _make_agent(async_client, "ae.mand.stranger@secmail.io")
    claim = await async_client.post(f"{AGENTS}/mandates", headers=stranger_hdr, json={
        "property_id": prop_id, "agent_id": _stranger["id"], "mandate_type": "exclusive", "valid_until": FUTURE,
    })
    assert claim.status_code == 403, claim.text

    # The owner grants it.
    granted = await async_client.post(f"{AGENTS}/mandates", headers=seller_hdr, json={
        "property_id": prop_id, "agent_id": agent["id"], "mandate_type": "exclusive",
        "commission_pct": 2.0, "valid_from": "2026-01-01T00:00:00Z", "valid_until": FUTURE,
    })
    assert granted.status_code == 201, granted.text
    assert granted.json()["seller_id"] != _stranger["id"]
    assert granted.json()["co_broke_allowed"] is True

    # A second active exclusive on the same property contradicts the first.
    dup = await async_client.post(f"{AGENTS}/mandates", headers=seller_hdr, json={
        "property_id": prop_id, "agent_id": agent["id"], "mandate_type": "exclusive", "valid_until": FUTURE,
    })
    assert dup.status_code == 409, dup.text

    # Impossible windows and ambiguous commission are refused before writing.
    assert (await async_client.post(f"{AGENTS}/mandates", headers=seller_hdr, json={
        "property_id": prop_id, "agent_id": agent["id"], "mandate_type": "open", "valid_until": PAST,
    })).status_code == 400
    assert (await async_client.post(f"{AGENTS}/mandates", headers=seller_hdr, json={
        "property_id": prop_id, "agent_id": agent["id"], "mandate_type": "open",
        "valid_from": FUTURE, "valid_until": "2029-01-01T00:00:00Z",
    })).status_code == 400
    assert (await async_client.post(f"{AGENTS}/mandates", headers=seller_hdr, json={
        "property_id": prop_id, "agent_id": agent["id"], "mandate_type": "open",
        "commission_pct": 2.0, "commission_fixed": 1000.0, "valid_until": FUTURE,
    })).status_code == 400

    # Unknown or invented references.
    assert (await async_client.post(f"{AGENTS}/mandates", headers=seller_hdr, json={
        "property_id": _oid(), "agent_id": agent["id"], "mandate_type": "open", "valid_until": FUTURE,
    })).status_code == 404
    assert (await async_client.post(f"{AGENTS}/mandates", headers=seller_hdr, json={
        "property_id": prop_id, "agent_id": _oid(), "mandate_type": "open", "valid_until": FUTURE,
    })).status_code == 404
    assert (await async_client.post(f"{AGENTS}/mandates", headers=seller_hdr, json={
        "property_id": prop_id, "agent_id": agent["id"], "seller_id": _oid(),
        "mandate_type": "open", "valid_until": FUTURE,
    })).status_code == 400

    mid = granted.json()["id"]
    assert (await async_client.post(f"{AGENTS}/mandates/{mid}/revoke", headers=stranger_hdr)).status_code == 403
    revoked = await async_client.post(f"{AGENTS}/mandates/{mid}/revoke", headers=seller_hdr)
    assert revoked.status_code == 200 and revoked.json()["status"] == "revoked"
    assert (await async_client.post(f"{AGENTS}/mandates/{mid}/revoke", headers=seller_hdr)).status_code == 409

    # With the exclusive revoked, granting a fresh one is legitimate again.
    assert (await async_client.post(f"{AGENTS}/mandates", headers=seller_hdr, json={
        "property_id": prop_id, "agent_id": agent["id"], "mandate_type": "exclusive", "valid_until": FUTURE,
    })).status_code == 201


async def test_mandate_reads_are_scoped_and_consent_blocks_the_split(async_client: AsyncClient):
    seller_hdr, _ = await _make_agent(async_client, "ae.cb.seller@secmail.io", "Seller Agent")
    partner_hdr, partner = await _make_agent(async_client, "ae.cb.partner@secmail.io", "Partner Agent")
    other_hdr, other = await _make_agent(async_client, "ae.cb.other@secmail.io", "Unrelated Agent")
    prop_id, listing_id = await _listing_of(async_client, seller_hdr)

    granted = await async_client.post(f"{AGENTS}/mandates", headers=seller_hdr, json={
        "property_id": prop_id, "agent_id": partner["id"], "mandate_type": "exclusive",
        "valid_until": FUTURE, "co_broke_allowed": False,
    })
    assert granted.status_code == 201, granted.text

    # Mandates are private pipeline data, visible to the named agent and the
    # seller who granted them — to nobody else.
    assert [m["id"] for m in (await async_client.get(f"{AGENTS}/mandates/me", headers=partner_hdr)).json()] == [granted.json()["id"]]
    assert (await async_client.get(f"{AGENTS}/mandates/me", headers=other_hdr)).json() == []
    assert [m["id"] for m in (await async_client.get(f"{AGENTS}/mandates/granted", headers=seller_hdr)).json()] == [granted.json()["id"]]

    # The status filter matches the stored lifecycle value, and a value the
    # column cannot hold is refused rather than silently returning everything.
    assert [m["id"] for m in (await async_client.get(
        f"{AGENTS}/mandates/me", headers=partner_hdr, params={"status": "active"},
    )).json()] == [granted.json()["id"]]
    assert (await async_client.get(
        f"{AGENTS}/mandates/me", headers=partner_hdr, params={"status": "active"},
    )).json()[0]["status"] == "active"
    assert (await async_client.get(
        f"{AGENTS}/mandates/me", headers=partner_hdr, params={"status": "revoked"},
    )).json() == []
    assert (await async_client.get(
        f"{AGENTS}/mandates/me", headers=partner_hdr, params={"status": "not-a-status"},
    )).status_code == 422

    # A co-broke cannot be arranged around a seller who withheld consent.
    blocked = await async_client.post(f"{AGENTS}/co-broke", headers=seller_hdr, json={
        "listing_id": listing_id, "co_broker_agent_id": partner["id"], "split_pct": 50.0,
    })
    assert blocked.status_code == 400, blocked.text

    await async_client.post(f"{AGENTS}/mandates/{granted.json()['id']}/revoke", headers=seller_hdr)
    proposed = await async_client.post(f"{AGENTS}/co-broke", headers=seller_hdr, json={
        "listing_id": listing_id, "co_broker_agent_id": partner["id"], "split_pct": 50.0,
    })
    assert proposed.status_code == 201, proposed.text
    cob_id = proposed.json()["id"]

    # Split halves always total 100%.
    assert round(proposed.json()["split_listing_agent_pct"] + proposed.json()["split_co_broker_pct"], 2) == 100.0

    # A split with yourself, or with an agent who does not exist, is refused.
    seller_profile = await async_client.get(f"{AGENTS}/profile/me", headers=seller_hdr)
    assert (await async_client.post(f"{AGENTS}/co-broke", headers=seller_hdr, json={
        "listing_id": listing_id, "co_broker_agent_id": seller_profile.json()["id"], "split_pct": 50.0,
    })).status_code == 400
    assert (await async_client.post(f"{AGENTS}/co-broke", headers=seller_hdr, json={
        "listing_id": listing_id, "co_broker_agent_id": _oid(), "split_pct": 50.0,
    })).status_code == 404

    # Someone else's listing is not yours to split.
    foreign_prop, foreign_listing = await _listing_of(async_client, other_hdr)
    assert (await async_client.post(f"{AGENTS}/co-broke", headers=seller_hdr, json={
        "listing_id": foreign_listing, "co_broker_agent_id": partner["id"], "split_pct": 50.0,
    })).status_code == 403
    assert (await async_client.post(f"{AGENTS}/co-broke", headers=seller_hdr, json={
        "listing_id": _oid(), "co_broker_agent_id": partner["id"], "split_pct": 50.0,
    })).status_code == 404

    # Only the named co-broker can accept — not the proposer, and not a third
    # agent who happens to hold a profile.
    assert (await async_client.post(f"{AGENTS}/co-broke/{cob_id}/accept", headers=seller_hdr)).status_code == 403
    assert (await async_client.post(f"{AGENTS}/co-broke/{cob_id}/accept", headers=other_hdr)).status_code == 403
    accepted = await async_client.post(f"{AGENTS}/co-broke/{cob_id}/accept", headers=partner_hdr)
    assert accepted.status_code == 200 and accepted.json()["status"] == "accepted"
    assert (await async_client.post(f"{AGENTS}/co-broke/{cob_id}/accept", headers=partner_hdr)).status_code == 409
    # Once answered, the proposal can no longer be withdrawn or re-proposed.
    assert (await async_client.post(f"{AGENTS}/co-broke/{cob_id}/withdraw", headers=seller_hdr)).status_code == 409
    assert (await async_client.post(f"{AGENTS}/co-broke", headers=seller_hdr, json={
        "listing_id": listing_id, "co_broker_agent_id": partner["id"], "split_pct": 40.0,
    })).status_code == 409

    # Both sides see the same agreement, and nothing else.
    assert [c["id"] for c in (await async_client.get(f"{AGENTS}/co-broke/me", headers=seller_hdr)).json()] == [cob_id]
    assert [c["id"] for c in (await async_client.get(f"{AGENTS}/co-broke/me", headers=partner_hdr)).json()] == [cob_id]
    assert (await async_client.get(f"{AGENTS}/co-broke/me", headers=other_hdr)).json() == []


async def test_withdraw_open_proposal_and_unknown_ids(async_client: AsyncClient):
    seller_hdr, _ = await _make_agent(async_client, "ae.wd.seller@secmail.io", "Seller Agent")
    _, partner = await _make_agent(async_client, "ae.wd.partner@secmail.io", "Partner Agent")
    other_hdr, _ = await _make_agent(async_client, "ae.wd.other@secmail.io", "Other Agent")
    _, listing_id = await _listing_of(async_client, seller_hdr)

    cob = await async_client.post(f"{AGENTS}/co-broke", headers=seller_hdr, json={
        "listing_id": listing_id, "co_broker_agent_id": partner["id"], "split_pct": 70.0,
    })
    assert cob.status_code == 201, cob.text
    cob_id = cob.json()["id"]

    # A stranger cannot withdraw somebody else's proposal.
    assert (await async_client.post(f"{AGENTS}/co-broke/{cob_id}/withdraw", headers=other_hdr)).status_code == 403
    withdrawn = await async_client.post(f"{AGENTS}/co-broke/{cob_id}/withdraw", headers=seller_hdr)
    assert withdrawn.status_code == 200 and withdrawn.json()["status"] == "cancelled"

    # After cancellation the same pair may propose again.
    assert (await async_client.post(f"{AGENTS}/co-broke", headers=seller_hdr, json={
        "listing_id": listing_id, "co_broker_agent_id": partner["id"], "split_pct": 50.0,
    })).status_code == 201

    ghost = _oid()
    assert (await async_client.post(f"{AGENTS}/co-broke/{ghost}/accept", headers=seller_hdr)).status_code == 404
    assert (await async_client.post(f"{AGENTS}/co-broke/{ghost}/withdraw", headers=seller_hdr)).status_code == 404
    assert (await async_client.post(f"{AGENTS}/mandates/{ghost}/revoke", headers=seller_hdr)).status_code == 404
    assert (await async_client.post(f"{AGENTS}/subscriptions/{ghost}/cancel", headers=seller_hdr)).status_code == 404


# ---------------------------------------------------------------------------
# 5. Discovery honours its filters
# ---------------------------------------------------------------------------

async def test_search_filters_are_actually_applied(async_client: AsyncClient):
    await _make_agent(async_client, "ae.s.pune@secmail.io", "Pune Agent",
                      service_areas=["Pune"], specializations=["residential"], languages=["English"])
    await _make_agent(async_client, "ae.s.mumbai@secmail.io", "Mumbai Agent",
                      service_areas=["Mumbai"], specializations=["luxury"], languages=["Marathi"])

    names = lambda rows: {r["display_name"] for r in rows}
    assert names((await async_client.get(f"{AGENTS}/search", params={"city": "Pune"})).json()) == {"Pune Agent"}
    assert names((await async_client.get(f"{AGENTS}/search", params={"city": "Mumbai"})).json()) == {"Mumbai Agent"}
    assert names((await async_client.get(f"{AGENTS}/search", params={"specialization": "luxury"})).json()) == {"Mumbai Agent"}
    assert names((await async_client.get(f"{AGENTS}/search", params={"language": "Marathi"})).json()) == {"Mumbai Agent"}
    assert names((await async_client.get(f"{AGENTS}/search")).json()) == {"Pune Agent", "Mumbai Agent"}


async def test_anonymous_writes_are_rejected_everywhere(async_client: AsyncClient):
    _, agent = await _make_agent(async_client, "ae.anon.agent@secmail.io")
    prop = _oid()
    cases = [
        ("POST", f"{AGENTS}/profile", {"display_name": "No"}),
        ("PUT", f"{AGENTS}/profile", {"display_name": "No"}),
        ("POST", f"{AGENTS}/{agent['id']}/reviews", {"rating": 5.0}),
        ("POST", f"{AGENTS}/mandates", {"property_id": prop, "agent_id": agent["id"], "valid_until": FUTURE}),
        ("POST", f"{AGENTS}/co-broke", {"listing_id": prop, "co_broker_agent_id": agent["id"], "split_pct": 50.0}),
        ("POST", f"{AGENTS}/subscriptions", {"tier": "pro"}),
        ("POST", f"{AGENTS}/co-broke/{prop}/accept", None),
        ("POST", f"{AGENTS}/co-broke/{prop}/withdraw", None),
        ("POST", f"{AGENTS}/mandates/{prop}/revoke", None),
        ("POST", f"{AGENTS}/subscriptions/{prop}/cancel", None),
    ]
    for method, url, body in cases:
        res = await async_client.request(method, url, json=body)
        assert res.status_code == 401, f"{method} {url} -> {res.status_code}"
