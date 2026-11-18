"""Synthetic ACTIVE inventory for transaction tests, separate from publish tests."""
from app.models.property import Listing, ListingStatus
from tests.conftest import TestSessionLocal


async def activate_listing_fixture(listing_id):
    # API creation remains DRAFT. These tests exercise existing public-inventory
    # transactions; publish eligibility is tested separately, never bypassed in app.
    async with TestSessionLocal() as db:
        listing = await db.get(Listing, listing_id)
        assert listing.status == ListingStatus.DRAFT
        listing.status = ListingStatus.ACTIVE
        await db.commit()
