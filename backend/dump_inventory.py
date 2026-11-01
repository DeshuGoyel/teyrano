"""Dump the inventory the prerendered city and listing pages are built from (S23).

The pages this feeds are the only genuinely indexable content the site does not
already have, so they can only be generated from what the database actually holds.
Zero ACTIVE listings must produce zero pages - the build then ships the three
static pages it shipped before, and the sitemap stays three URLs long. A page
written from a fixture or a seed would have a crawler index a home nobody listed,
which is the fabrication the honesty contract forbids rather than a shortcut.

Reads the same database the API serves (``DATABASE_URL``), so a deployment builds
its own inventory and a local build sees local data. ``INVENTORY_IS_DEMO=1``
labels the output as sample data: the generator then stamps every page ``noindex``
and says so on the page, so the pipeline can be driven in a browser without a
search engine ever indexing a sample home as a real one.

Usage (from backend/, with the venv):
    python dump_inventory.py                     # -> ../frontend/prerender/inventory.json
    INVENTORY_SNAPSHOT=... INVENTORY_IS_DEMO=1 python dump_inventory.py
"""

import asyncio
import json
import os
import re
import sys
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy import select

from app.core.database import AsyncSessionLocal, describe_database_target, engine
from app.models.property import Listing, ListingStatus, Property
from app.models.verification import BADGE_KEYS, TOTAL_BADGES, VerificationRecord

# The seven badges carry no fixed meaning in the schema (check_1 is whatever the
# auditor recorded), so public copy labels them neutrally - the same convention
# the console's trust desk uses in SafetyPrivacyDeskView.tsx.
BADGE_LABELS = {key: f"Registry check {key.split('_')[1]}" for key in BADGE_KEYS}


def slugify(value: str) -> str:
    """URL path segment for a city. Lowercase, non-alphanumerics collapsed to '-'."""
    return re.sub(r"-{2,}", "-", re.sub(r"[^a-z0-9]+", "-", value.lower())).strip("-")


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
            }
        )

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


DEFAULT_SNAPSHOT = os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "..", "frontend", "prerender", "inventory.json"
)


def write_snapshot(snapshot: Dict[str, Any], path: str) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(snapshot, handle, indent=2, sort_keys=False)
        handle.write("\n")


async def run(path: str) -> Dict[str, Any]:
    # A one-shot read must not dump every statement into the build log: DEBUG turns
    # engine echo on in development, and this runs as a build step.
    engine.echo = False
    async with AsyncSessionLocal() as session:
        snapshot = await collect_inventory(session)
    write_snapshot(snapshot, path)
    return snapshot


if __name__ == "__main__":
    target = os.environ.get("INVENTORY_SNAPSHOT", DEFAULT_SNAPSHOT)
    result = asyncio.run(run(target))
    totals = result["totals"]
    print(f"Inventory snapshot -> {target}")
    print(
        f"  {totals['active_listings']} ACTIVE listings, {totals['cities']} city page(s), "
        f"{totals['uncitied_listings']} without a city"
        + ("  [DEMO - pages will be noindex]" if result["demo"] else "")
    )
    if not result["cities"]:
        print("  No city has ACTIVE inventory, so the build generates no indexable pages.")
