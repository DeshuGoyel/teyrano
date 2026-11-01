"""Schemas for consent-only listing intake (S25).

The request shape is the one the bundle's own import CLI already writes
(``to_foyer()`` in ``teyrano_firecrawl_import.py``): a file of listings with a
``source`` block carrying the URL, the tool and the consent assertion. Field names
match that output rather than Teyrano's column names, because the whole point of this
endpoint is to receive a file someone already has.

Nothing here has a default that could be mistaken for a statement. ``price``,
``currency``, ``beds`` and ``type`` are all optional on the model and are settled by
``app/services/import_guard.py``, which decides whether an absent value is a gap to
report or a reason the row cannot exist. ``extra`` fields in the file are ignored, not
stored: an unknown key is not evidence of anything.
"""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.schemas import ORMModel


class ImportConsent(BaseModel):
    """The file's claim about who may publish this content.

    ``basis`` is *validated* against the accepted list server-side and recorded as an
    assertion. ``at`` is the timestamp the file asserts; it is accepted so the file
    parses, and never stored — the moment the platform learned of the claim is the
    moment it can vouch for.
    """

    model_config = ConfigDict(extra="ignore")

    basis: Optional[str] = None
    confirmed_by: Optional[str] = Field(None, max_length=255)
    at: Optional[datetime] = None


class ImportSource(BaseModel):
    model_config = ConfigDict(extra="ignore")

    url: Optional[str] = Field(None, max_length=2048)
    type: Optional[str] = Field(None, max_length=50)
    tool: Optional[str] = Field(None, max_length=100)
    imported_at: Optional[datetime] = None
    consent: Optional[ImportConsent] = None


class ImportListingItem(BaseModel):
    """One listing as the CLI emits it."""

    model_config = ConfigDict(extra="ignore")

    title: Optional[str] = None
    purpose: Optional[str] = Field(None, max_length=50)
    type: Optional[str] = Field(None, max_length=80)
    price: Optional[float] = None
    currency: Optional[str] = Field(None, max_length=10)
    beds: Optional[int] = None
    baths: Optional[int] = None
    sqft: Optional[float] = None
    address: Optional[str] = None
    city: Optional[str] = Field(None, max_length=255)
    country: Optional[str] = Field(None, max_length=10)
    permit: Optional[str] = Field(None, max_length=255)
    # Left nullable rather than defaulting: ``listings.is_negotiable`` is NOT NULL with a
    # True default, so a file that never mentions the term must not silently set it.
    negotiable: Optional[bool] = None
    # The CLI's own key for amenity phrases is ``tags``; ``features`` is accepted for
    # callers that use the extraction schema's name. Both mean "as the site wrote it".
    features: List[str] = Field(default_factory=list)
    tags: List[str] = Field(default_factory=list)
    photos: List[str] = Field(default_factory=list)
    description: Optional[str] = None
    # The file's own idea of who listed this. Never used to attribute a row: identity
    # comes from the bearer token. Kept verbatim in the batch as source_agent_ref.
    agent_id: Optional[str] = Field(None, max_length=255)
    mode: Optional[str] = Field(None, max_length=20)
    # A count the file claims has been verified. This endpoint has no authority to
    # file a check, so a non-zero value is refused out loud in the report.
    checks_done: Optional[int] = None
    status: Optional[str] = Field(None, max_length=60)
    source: Optional[ImportSource] = None


class ListingImportBatch(BaseModel):
    """The file: which site it came from, and the listings it holds."""

    model_config = ConfigDict(extra="ignore")

    # ``site`` is the CLI's key; ``source_url`` is accepted for callers that use the
    # more obvious name. At least one must be present, checked by the guard.
    site: Optional[str] = Field(None, max_length=2048)
    source_url: Optional[str] = Field(None, max_length=2048)
    generated_at: Optional[datetime] = None
    count: Optional[int] = None
    # A batch-level assertion is allowed, since one file is one act of consent. If
    # items also declare one, the two must agree.
    consent: Optional[ImportConsent] = None
    listings: List[ImportListingItem] = Field(..., min_length=1)


class ImportBatchResponse(ORMModel):
    """What the platform recorded about the file, and what it did with each row.

    ``report`` is the per-item outcome — draft created, the fields a home is missing,
    or the reason it was refused. It is readable only by the account that pushed the
    file, and it holds the photo URLs that are deliberately not published.
    """

    id: str
    source_url: str
    source_domain: str
    source_type: str
    tool: Optional[str] = None
    consent_basis: str
    consent_asserted_by: Optional[str] = None
    consent_asserted_at: datetime
    source_agent_ref: Optional[str] = None
    payload_sha256: str
    items_received: int
    items_imported: int
    items_needs_fields: int
    items_refused: int
    report: dict
    created_at: datetime
    # Set when this exact file had already been pushed by this account, so a retry
    # cannot be mistaken for a second import.
    duplicate: bool = False
    # Plain-language summary of what happened, including that consent is an assertion
    # the platform has not checked.
    message: str


class ImportProvenance(BaseModel):
    """What a home's arrival file asserted, exactly as it was recorded.

    This is the reviewer's side of S12: the question "who said they were allowed to put
    this here, and when" has to be answerable from the row, not from a JSON blob.

    ``assertion_note`` is part of the payload on purpose. A bare ``consent_basis`` of
    ``agent_website`` reads like a status, and a reviewer skimming a queue would supply
    the rest of the sentence from habit: that somebody checked. Nobody has. The domain
    was never queried, no DNS or TXT ownership proof exists in this build, and the word
    *verified* is kept away from consent by test.
    """

    listing_import_id: str
    source_url: str
    source_domain: str
    source_type: str
    tool: Optional[str] = None
    consent_basis: str
    # The authenticated account that made the claim - not the file's own ``agent_id``,
    # which sits in ``source_agent_ref`` as a string with no authority attached.
    consent_asserted_by: Optional[str] = None
    consent_asserted_at: datetime
    source_agent_ref: Optional[str] = None
    assertion_note: str


class ImportReviewItem(BaseModel):
    """One imported home a reviewer has not published yet, plus what is still open on it.

    The fields the file never stated are listed rather than filled in - a bedroom count
    the source omitted is an absence, not a studio - and the photo URLs the intake
    declined to publish are here because deciding whether they may be published *is*
    this reviewer's job. Nothing on this item makes a home more verified than it was a
    second ago: it is still ``SELF_DECLARED`` with zero badges until a check is filed.
    """

    property_id: str
    listing_id: Optional[str] = None
    title: str
    city: Optional[str] = None
    property_type: Optional[str] = None
    # The file's ``purpose`` lands as the listing's ``listing_type``, and the price lands
    # on the listing too - naming the columns the way the schema does keeps a reviewer
    # from reading "purpose: sale" as a fact about the home rather than about this row.
    listing_type: Optional[str] = None
    asking_price: Optional[float] = None
    currency: Optional[str] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    verification_level: str
    source_page: Optional[str] = None
    fields_not_stated: List[str] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)
    photo_urls_held_not_published: List[str] = Field(default_factory=list)
    provenance: ImportProvenance


class ImportReviewQueue(BaseModel):
    """The pile, and an honest count of it.

    ``queue_length`` counts what is returned here, not what exists: the read is bounded
    by ``limit``, so ``truncated`` says when there is more to page through. A number
    that quietly meant "the first page" would be the kind of claim this project has
    already had to retract once.
    """

    queue_length: int
    truncated: bool
    items: List[ImportReviewItem]
