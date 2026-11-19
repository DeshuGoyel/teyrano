"""The single aggregation of ACTIVE inventory by market (S23, shared by S04).

`collect_inventory()` used to live inside `dump_inventory.py`, the prerender CLI. The
public map now needs the exact same numbers, so the aggregation moves here and both
readers import it from one place: a prerendered city page and a map pin can then never
disagree, because there is only one thing that counts homes per market.

The honesty contract that shaped the original still governs it: the ledger is the only
source. Zero ACTIVE listings yields zero markets - nothing is invented, no placeholder
market is emitted, and the private columns the public DTO whitelist excludes (address,
lat/lng, society name, owner/seller id) never reach the output. Prices are reported per
stored currency and never averaged or compared across currencies, because 4,000,000 AED
is not 4,000,000 INR.
"""

import hashlib
import os
import re
from collections import Counter
from datetime import datetime, timezone
from typing import Any, Dict, Iterable, List, Optional

from sqlalchemy import select

from app.core.database import describe_database_target, engine
from app.models.property import Listing, ListingStatus, Property
from app.models.verification import BADGE_KEYS, TOTAL_BADGES, VerificationRecord
from app.services import country_packs

# The seven badges carry no fixed meaning in the schema (check_1 is whatever the
# auditor recorded), so public copy labels them neutrally - the same convention
# the console's trust desk uses in SafetyPrivacyDeskView.tsx.
BADGE_LABELS = {
    "check_1": "Title Deed & Ownership Search",
    "check_2": "Owner Identity & Right to Sell",
    "check_3": "No Encumbrance & Dues Clearance",
    "check_4": "Municipal Approvals & Building Permit",
    "check_5": "Agent / Broker RERA Licence",
    "check_6": "Price vs Registry Benchmark",
    "check_7": "Physical Site & Visual Inspection",
}


def slugify(value: str) -> str:
    """URL path segment for a city. Lowercase, non-alphanumerics collapsed to '-'."""
    return re.sub(r"-{2,}", "-", re.sub(r"[^a-z0-9]+", "-", value.lower())).strip("-")


def assign_market_slugs(cities: Iterable[Dict[str, Any]]) -> None:
    """Assign stable unique route slugs without changing already-unique city URLs.

    Same-name cities get their country code appended. If normalization still creates
    a collision (or a market has no country code), a stable digest of its public city
    identity disambiguates the path. A final guard keeps a malformed identity from
    silently publishing one market over another.
    """
    markets = list(cities)
    bases = []
    for market in markets:
        base = slugify(market["city"])
        if not base:
            identity = f"{market['city'].strip()}|{(market['country_code'] or '').strip().upper()}"
            base = f"market-{hashlib.sha256(identity.encode('utf-8')).hexdigest()[:8]}"
        bases.append(base)

    base_counts = Counter(bases)
    for market, base in zip(markets, bases):
        if base_counts[base] == 1:
            market["slug"] = base
            continue
        country = slugify(market["country_code"] or "")
        market["slug"] = f"{base}-{country}" if country else f"{base}-market"

    candidate_counts = Counter(market["slug"] for market in markets)
    for market in markets:
        if candidate_counts[market["slug"]] <= 1:
            continue
        identity = f"{market['city'].strip()}|{(market['country_code'] or '').strip().upper()}"
        suffix = hashlib.sha256(identity.encode("utf-8")).hexdigest()[:8]
        market["slug"] = f"{market['slug']}-{suffix}"

    slugs = [market["slug"] for market in markets]
    if len(slugs) != len(set(slugs)):
        raise ValueError("Could not assign unique market slugs from city and country identities")


def _date(value: Any) -> Optional[str]:
    """ISO date for a stored timestamp, or None.

    The badge JSON is written by `api/v1/verifications.py` as an ``isoformat()`` string,
    while other tables hold real datetimes - both arrive here, and a value that cannot
    be read is reported as absent rather than guessed.
    """
    if isinstance(value, datetime):
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return value.date().isoformat()
    if isinstance(value, str) and len(value) >= 10 and value[4] == "-":
        return value[:10]
    return None


def _badge_rows(checks: Dict[str, Any]) -> List[Dict[str, Any]]:
    """The seven badges of one property, filed or not, with whatever was recorded.

    A badge nobody ran is listed as not filed rather than omitted: "3 of 7 checked"
    is only honest if the other four are visible as unchecked. A badge that was run
    and came back negative is a different fact from one that was never run, and the
    API accepts both (``passed`` is a required boolean next to a required source), so
    ``filed`` distinguishes them instead of collapsing a failed check into "unchecked".
    """
    rows = []
    for key in BADGE_KEYS:
        entry = checks.get(key) or {}
        rows.append(
            {
                "key": key,
                "label": BADGE_LABELS[key],
                "filed": bool(entry),
                "passed": bool(entry.get("passed")),
                "source": entry.get("source") or None,
                "reference": entry.get("ref") or None,
                "auditor": entry.get("auditor") or None,
                "verified_on": _date(entry.get("verified_at")),
            }
        )
    return rows


def _all_in(listing: Listing, prop: Property) -> Dict[str, Any]:
    """The all-in cost card for one listing, from the jurisdiction pack it belongs to.

    India resolves a state-wise reference pack; unsupported jurisdictions have no
    numeric estimate. A listing stored in a currency
    the pack does not use is reported in the pack's currency with the mismatch named, never
    silently converted - a wrong number is worse than a partial one. The figure is an
    estimate off reference rates, not a quote; the caller is responsible for labelling it.
    """
    try:
        pack = country_packs.resolve_pack(prop.country_code, prop.state_province)
    except country_packs.UnsupportedChargeRules as exc:
        return {"list_price": round(listing.asking_price, 2), "total": None,
                "currency": listing.currency, "listing_currency": listing.currency,
                "currency_mismatch": False, "tds_withheld": None, "state_code": None,
                "construction_stage": None, "lines": [], "provenance": [str(exc)]}
    cost = country_packs.build_all_in_cost(listing.asking_price, pack, country_packs.STAGE_READY)
    currency_mismatch = (listing.currency or "").upper() != pack.currency.upper()
    lines = [
        {"key": "stamp_duty", "label": "Stamp duty", "amount": cost["stamp_duty"]},
        {"key": "registration_fee", "label": "Registration", "amount": cost["registration_fee"]},
        {"key": "gst", "label": "GST (under-construction)", "amount": cost["gst"]},
        {"key": "legal_fees", "label": "Legal & title search", "amount": cost["legal_fees"]},
        {"key": "agent_commission", "label": "Agent commission", "amount": cost["agent_commission"]},
        {"key": "other_charges", "label": "Society, loan & interiors", "amount": cost["other_charges"]},
    ]
    return {
        "list_price": round(listing.asking_price, 2),
        "total": cost["total_cost"],
        "currency": pack.currency,
        "listing_currency": listing.currency,
        "currency_mismatch": currency_mismatch,
        "tds_withheld": cost["tds"],
        "state_code": cost["state_code"],
        "construction_stage": cost["construction_stage"],
        "lines": [line for line in lines if line["amount"]],
        "provenance": cost["breakdown_notes"],
    }


async def collect_inventory(session) -> Dict[str, Any]:
    """Aggregate every ACTIVE listing by city, straight from the ledger."""
    listings = (
        await session.execute(
            select(Listing, Property)
            .join(Property, Listing.property_id == Property.id)
            .where(Listing.status == ListingStatus.ACTIVE)
            .order_by(Property.city, Listing.created_at.desc())
        )
    ).all()

    property_ids = [prop.id for _listing, prop in listings]
    records: Dict[str, VerificationRecord] = {}
    if property_ids:
        rows = (
            await session.execute(
                select(VerificationRecord).where(VerificationRecord.property_id.in_(property_ids))
            )
        ).scalars().all()
        records = {rec.property_id: rec for rec in rows}

    cities: Dict[str, Dict[str, Any]] = {}
    uncitied = 0

    for listing, prop in listings:
        # A home with no city cannot get a city page; counted, not dropped silently.
        if not (prop.city or "").strip():
            uncitied += 1
            continue

        record = records.get(prop.id)
        checks = _badge_rows((record.checks if record else None) or {})
        passed = [badge for badge in checks if badge["passed"]]
        filed = [badge for badge in checks if badge["filed"]]

        city_key = f"{prop.city.strip().lower()}|{(prop.country_code or '').upper()}"
        city = cities.setdefault(
            city_key,
            {
                "city": prop.city.strip(),
                "country_code": (prop.country_code or "").upper() or None,
                "slug": slugify(prop.city.strip()),
                "homes": 0,
                "with_evidence": 0,
                "with_result": 0,
                "fully_verified": 0,
                "checks_possible": 0,
                "checks_filed": 0,
                "checks_passed": 0,
                "passed_per_badge": {key: 0 for key in BADGE_KEYS},
                "filed_per_badge": {key: 0 for key in BADGE_KEYS},
                "sources": [],
                "earliest_verified_on": None,
                "latest_verified_on": None,
                "price_range": {},
                "bedrooms": {},
                "listings": [],
            },
        )

        city["homes"] += 1
        city["checks_possible"] += TOTAL_BADGES
        city["checks_filed"] += len(filed)
        city["checks_passed"] += len(passed)
        if filed:
            city["with_result"] += 1
            for badge in filed:
                city["filed_per_badge"][badge["key"]] += 1
                # A source named on the page is a source a reviewer wrote down, whether
                # or not the check it documents came out in the buyer's favour.
                if badge["source"] and badge["source"] not in city["sources"]:
                    city["sources"].append(badge["source"])
                if badge["verified_on"]:
                    if not city["earliest_verified_on"] or badge["verified_on"] < city["earliest_verified_on"]:
                        city["earliest_verified_on"] = badge["verified_on"]
                    if not city["latest_verified_on"] or badge["verified_on"] > city["latest_verified_on"]:
                        city["latest_verified_on"] = badge["verified_on"]
        if passed:
            city["with_evidence"] += 1
            for badge in passed:
                city["passed_per_badge"][badge["key"]] += 1
        if record is not None and record.is_fully_verified():
            city["fully_verified"] += 1

        # Prices are never averaged or compared across currencies: the range is
        # reported per stored currency, because 4,000,000 AED is not 4,000,000 INR.
        band = city["price_range"].setdefault(
            listing.currency, {"currency": listing.currency, "min": None, "max": None}
        )
        if band["min"] is None or listing.asking_price < band["min"]:
            band["min"] = listing.asking_price
        if band["max"] is None or listing.asking_price > band["max"]:
            band["max"] = listing.asking_price

        beds = str(prop.bedrooms) if prop.bedrooms is not None else "not stated"
        city["bedrooms"][beds] = city["bedrooms"].get(beds, 0) + 1

        city["listings"].append(
            {
                "id": listing.id,
                "path": f"/homes/{listing.id}.html",
                "title": prop.title,
                "listing_type": listing.listing_type.value if listing.listing_type else None,
                # No rent period is inferred from the price or other monthly fields.
                "rent_frequency": getattr(listing, "rent_frequency", None),
                "price": listing.asking_price,
                "currency": listing.currency,
                "price_per_sqft": listing.price_per_sqft,
                "is_negotiable": listing.is_negotiable,
                "property_type": prop.property_type.value if prop.property_type else None,
                "bedrooms": prop.bedrooms,
                "bathrooms": prop.bathrooms,
                "carpet_area_sqft": prop.carpet_area_sqft,
                "rera_id": prop.rera_id,
                "oc_cc_status": prop.oc_cc_status,
                "listed_on": _date(listing.created_at),
                # Deliberately absent: address, lat/lng, society_name, owner/seller id.
                # The public DTO whitelist (ListingPropertyBrief) excludes them for the
                # same reason - city plus building name locates the exact home.
                "checks": checks,
                "checks_filed": len(filed),
                "checks_passed": len(passed),
                "checks_total": TOTAL_BADGES,
                # The zero-surprise all-in figure, computed from the same jurisdiction
                # pack the calculator uses, so the card, the home page and the compare
                # table can never show three different totals for one home (P1 AC3). It
                # is an estimate off reference rates, never a quote, and carries the
                # pack's own provenance lines so the reader sees what backs it.
                "all_in": _all_in(listing, prop),
            }
        )

    assign_market_slugs(cities.values())
    ordered = sorted(cities.values(), key=lambda c: (-c["homes"], c["city"].lower()))
    for city in ordered:
        city["price_range"] = [city["price_range"][key] for key in sorted(city["price_range"])]

    return {
        "schema_version": 1,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "database": describe_database_target(engine),
        "demo": os.environ.get("INVENTORY_IS_DEMO", "").lower() in ("1", "true", "yes"),
        "totals": {
            "active_listings": len(listings),
            "cities": len(ordered),
            "uncitied_listings": uncitied,
        },
        "cities": ordered,
    }
