"""Consent-only listing intake (S25) — one row per imported owner file.

The bundle's own CLI (``teyrano_firecrawl_import.py``) writes a JSON file of
listings scraped from a website the operator says they own, and prints that those
homes "import into Teyrano Pro as drafts with 0/7 checks". Until this table existed
there was nowhere for that claim to be recorded, which meant the platform had no way
to answer the only question that matters about an imported listing: **who said they
were allowed to put it here, and when.**

One ``ListingImport`` row is one accepted file. It stores provenance, not property
data — the homes themselves go into ``properties``/``listings`` as DRAFT rows.

What this table deliberately does *not* claim:

- ``consent_basis`` is an **assertion**. ``consent_asserted_by`` is the authenticated
  account that made it, which is not the same as the file's own ``agent_id`` string
  (``source_agent_ref``) and is not proof of ownership. No check has been run here;
  domain verification is a separate slice.
- There is no ``status`` column. The batch is written in one transaction, so a row
  means it completed; a refused file creates no row and its reason is in the audit
  chain instead. A "pending"/"processing" state would describe a worker that does
  not exist in this build.
- ``report`` holds per-item outcomes and the fields a reviewer still has to settle
  (an area whose basis was never stated, photo URLs whose rights are unconfirmed).
  Those are why the homes are DRAFT, and the report is only readable by its owner.

No secrets, ID numbers or document contents are stored here.
"""

from datetime import datetime, timezone
import enum
import uuid

from sqlalchemy import (
    JSON,
    Column,
    DateTime,
    Enum as SQLEnum,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.core.database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class ImportSourceType(str, enum.Enum):
    """Whose content this is, as asserted by the account that uploaded it.

    ``AGENT_WEBSITE`` is the owner's own site (or a site they hold written
    permission for). ``PORTAL`` is intentionally absent: portal listings are not an
    import basis, and the domain guard refuses them before a row is ever written.
    """

    AGENT_WEBSITE = "agent_website"
    PUBLIC_RECORD = "public_record"


class ListingImport(Base):
    __tablename__ = "listing_imports"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    # The account that pushed the file. Rows cascade with it because an imported
    # draft is that account's content: erasure must not leave their listings behind.
    owner_id = Column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )

    source_url = Column(Text, nullable=False)
    # Normalized registrable domain, so the reviewer queue can group by it and the
    # blocklist decision is auditable after the fact.
    source_domain = Column(String(255), nullable=False, index=True)
    source_type = Column(SQLEnum(ImportSourceType), nullable=False)
    # What produced the file ("firecrawl-v2", "manual spreadsheet", ...). Free text:
    # it identifies the tool, and nothing in the product depends on a specific value.
    tool = Column(String(100), nullable=True)

    # --- provenance of the consent assertion -------------------------------
    consent_basis = Column(String(50), nullable=False)
    # The authenticated account. Always equal to ``owner_id`` today, kept separate so
    # a future delegated import (an assistant acting for an owner) cannot silently
    # rewrite who asserted the right.
    consent_asserted_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    # When the assertion was made *to us*, server-side. The file's own timestamp is
    # not trusted and is not stored here.
    consent_asserted_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    # ``agent_id`` / ``consent.confirmed_by`` exactly as the file stated it. Kept for
    # traceability against the source system; never used to attribute a row.
    source_agent_ref = Column(String(255), nullable=True)

    # Content hash of the file, so re-posting the same one cannot duplicate homes.
    payload_sha256 = Column(String(64), nullable=False)

    items_received = Column(Integer, nullable=False, default=0)
    items_imported = Column(Integer, nullable=False, default=0)
    items_needs_fields = Column(Integer, nullable=False, default=0)
    items_refused = Column(Integer, nullable=False, default=0)
    # Per-item outcomes in file order: {"items": [{"index", "title", "status",
    # "source_page", and either "fields"/"reason" or the draft's "property_id" /
    # "listing_id", plus "warnings" and the photo URLs it declined to publish}]}
    # Owner-readable only.
    report = Column(JSON, nullable=False, default=dict)

    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    owner = relationship("User", foreign_keys=[owner_id])

    __table_args__ = (
        # Idempotency is per account: the same file pushed by two owners is two
        # assertions, and neither may quietly inherit the other's drafts.
        UniqueConstraint("owner_id", "payload_sha256", name="uq_listing_imports_owner_payload"),
    )
