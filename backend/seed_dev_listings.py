"""Seed a few ACTIVE listings into the LOCAL dev database, so the read path has data.

Why this exists: the ledger in `teyrano_dev.db` has users and workspaces but zero
properties, so the public market map (S04), the prerendered city pages (S23) and the
search endpoints all correctly show nothing. This script puts real rows in the dev
database so those paths can be exercised in a browser.

What it is NOT:

- Not a demo/fixture generator for a public build. It writes rows with no
  VerificationRecord, which is deliberate: a verification badge is an auditor's claim
  about a real home, and nothing here verifies anything. The map therefore shows the
  market with 0 checks filed, not an invented pass rate.
- Not production-safe. It refuses to run when ENVIRONMENT is production, the same way
  `app/seeds/seed_data.py` does.
- Not committed data. `backend/teyrano_dev.db` is git-ignored, so these rows never reach
  a build, a snapshot or a sitemap.

It is idempotent: reruns update the same rows instead of duplicating homes.

Usage (from `backend/`):
    .\\venv\\Scripts\\python.exe seed_dev_listings.py
"""

import asyncio
import logging
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy import select

from app.core.config import settings
from app.core.database import AsyncSessionLocal, detect_schema_drift, describe_schema_drift, engine
from app.models.property import (
    Listing,
    ListingStatus,
    ListingType,
    Property,
    PropertyType,
)
from app.models.models import User, Workspace
from app.services.inventory import collect_inventory

# The seeded dev owner - the same account `app/seeds/seed_data.py` creates.
OWNER_EMAIL = "owner@teyrano.example"

# Marker so a rerun can find its own rows again. Kept in a column the public map does
# not expose (description), so it can never show up as buyer-facing copy.
DEMO_TAG = "[dev-fixture]"

# city, country_code, type, beds, baths, area, price, currency
HOMES = [
    {
        "key": "dev-dubai-1",
        "title": "Marina apartment with marina-facing balcony",
        "city": "Dubai", "country_code": "AE",
        "property_type": PropertyType.APARTMENT,
        "bedrooms": 2, "bathrooms": 2, "carpet_area_sqft": 950,
        "price": 2400000, "currency": "AED",
        "note": "Two-bedroom apartment in Dubai Marina. Building name and exact "
                "location are withheld from the public map on purpose.",
    },
    {
        "key": "dev-dubai-2",
        "title": "JVC studio, unfurnished, long lease",
        "city": "Dubai", "country_code": "AE",
        "property_type": PropertyType.STUDIO,
        "bedrooms": 0, "bathrooms": 1, "carpet_area_sqft": 420,
        "price": 980000, "currency": "AED",
        "note": "Studio in Jumeirah Village Circle, listed by the dev owner account.",
    },
    {
        "key": "dev-mumbai-1",
        "title": "Powai apartment, lake side, 3BHK",
        "city": "Mumbai", "country_code": "IN",
        "property_type": PropertyType.APARTMENT,
        "bedrooms": 3, "bathrooms": 2, "carpet_area_sqft": 1080,
        "price": 31000000, "currency": "INR",
        "note": "Three-bedroom apartment in Powai. RERA id is not asserted by this "
                "fixture, so it is left NULL rather than made up.",
    },
    {
        "key": "dev-mumbai-2",
        "title": "Bandra West sea-facing 2BHK with balcony",
        "city": "Mumbai", "country_code": "IN",
        "property_type": PropertyType.APARTMENT,
        "bedrooms": 2, "bathrooms": 2, "carpet_area_sqft": 920,
        "price": 48000000, "currency": "INR",
        "note": "Two-bedroom apartment in Bandra West residential corridor.",
    },
    {
        "key": "dev-dubai-3",
        "title": "Downtown Dubai luxury 3BHK overlooking Burj Khalifa",
        "city": "Dubai", "country_code": "AE",
        "property_type": PropertyType.APARTMENT,
        "bedrooms": 3, "bathrooms": 3, "carpet_area_sqft": 1850,
        "price": 5400000, "currency": "AED",
        "note": "Luxury high-rise residence in Downtown Dubai corridor.",
    },
    {
        "key": "dev-bengaluru-1",
        "title": "Indiranagar quiet residential 3BHK with terrace",
        "city": "Bengaluru", "country_code": "IN",
        "property_type": PropertyType.APARTMENT,
        "bedrooms": 3, "bathrooms": 3, "carpet_area_sqft": 1650,
        "price": 24000000, "currency": "INR",
        "note": "Three-bedroom apartment in Indiranagar tech and residential hub.",
    },
    {
        # Deliberately a market with no curated centroid, to show the honest
        # "listed but not mapped" branch instead of a guessed pin.
        "key": "dev-austin-1",
        "title": "East Austin two-bedroom, near the park",
        "city": "Austin", "country_code": "US",
        "property_type": PropertyType.APARTMENT,
        "bedrooms": 2, "bathrooms": 1, "carpet_area_sqft": 860,
        "price": 520000, "currency": "USD",
        "note": "Two-bedroom in Austin, TX. Austin has no curated market center yet, "
                "so the map reports this market as unmapped rather than placing it.",
    },
]


def _description(home: dict) -> str:
    return f"{DEMO_TAG} Local development fixture - not a verified, marketed home. {home['note']}"


async def run() -> None:
    # `DEBUG=true` in `.env` turns on SQLAlchemy engine echo, which would bury this
    # script's own summary under the SQL. The script prints what it wrote instead.
    logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)

    env = (settings.ENVIRONMENT or "").lower()
    if env in ("production", "prod"):
        raise RuntimeError(
            "Refusing to seed dev listings into production: these rows are unverified "
            "local fixtures and would appear on the public map as live inventory."
        )

    # Same guard the demo seed uses: a stale schema cannot record provenance honestly.
    drift = await detect_schema_drift(engine)
    if drift:
        raise RuntimeError(
            "Refusing to seed a database whose schema is behind the code - missing "
            f"columns [{describe_schema_drift(drift)}]. Run `alembic upgrade head` first."
        )

    async with AsyncSessionLocal() as session:
        owner = (
            await session.execute(select(User).where(User.email == OWNER_EMAIL))
        ).scalar_one_or_none()
        if owner is None:
            raise RuntimeError(
                f"No {OWNER_EMAIL} account in this database. Run the demo seed first "
                "(`python -m app.seeds.seed_data`), which creates it, then rerun this."
            )
        workspace = (
            await session.execute(select(Workspace).where(Workspace.owner_id == owner.id))
        ).scalars().first()

        for home in HOMES:
            existing = (
                await session.execute(
                    select(Property).where(Property.description.like(f"%{home['key']}%"))
                )
            ).scalars().first()

            if existing is not None:
                prop = existing
                prop.title = home["title"]
                prop.city = home["city"]
                prop.country_code = home["country_code"]
                prop.property_type = home["property_type"]
                prop.bedrooms = home["bedrooms"]
                prop.bathrooms = home["bathrooms"]
                prop.carpet_area_sqft = home["carpet_area_sqft"]
                listing = (
                    await session.execute(
                        select(Listing).where(Listing.property_id == prop.id)
                    )
                ).scalars().first()
            else:
                prop = Property(
                    owner_id=owner.id,
                    title=home["title"],
                    city=home["city"],
                    country_code=home["country_code"],
                    property_type=home["property_type"],
                    bedrooms=home["bedrooms"],
                    bathrooms=home["bathrooms"],
                    carpet_area_sqft=home["carpet_area_sqft"],
                    description=f"{_description(home)} (ref {home['key']})",
                    # Not set on purpose: address, geo, society name, rera_id. A fixture
                    # knows what it was told, and it was told nothing about these.
                )
                session.add(prop)
                await session.flush()
                listing = None

            if listing is None:
                listing = Listing(
                    property_id=prop.id,
                    seller_id=owner.id,
                    listing_type=ListingType.SALE,
                    asking_price=home["price"],
                    currency=home["currency"],
                    status=ListingStatus.ACTIVE,
                )
                session.add(listing)
            else:
                listing.asking_price = home["price"]
                listing.currency = home["currency"]
                listing.status = ListingStatus.ACTIVE

        await session.commit()

        snapshot = await collect_inventory(session)

    print(f"workspace: {workspace.name if workspace else '(none)'}")
    print(f"ACTIVE listings: {snapshot['totals']['active_listings']}  "
          f"cities: {snapshot['totals']['cities']}  "
          f"uncitied: {snapshot['totals']['uncitied_listings']}")
    for city in snapshot["cities"]:
        print(
            f"  {city['city']}, {city['country_code']}: {city['homes']} home(s), "
            f"checks filed {city['checks_filed']}/{city['checks_possible']}, "
            f"price " + ", ".join(
                f"{b['currency']} {b['min']:,.0f}-{b['max']:,.0f}" for b in city["price_range"]
            )
        )


if __name__ == "__main__":
    asyncio.run(run())
