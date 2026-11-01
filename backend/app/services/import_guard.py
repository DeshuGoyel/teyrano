"""Server-side guardrails for consent-only listing intake (S25).

The bundle's import CLI carries its own blocklist and its own ``--i-own-this-site``
flag. A client-side guard is a *courtesy*: anything that reaches this API has already
bypassed it, so every rule here is enforced again, on the server, from this module as
the single authority. Nothing in here trusts the file.

Three separate refusals, kept apart on purpose:

* **the source is a portal** → the whole batch is refused. A portal's terms forbid the
  scraping that produced the file, so accepting one listing from it would make the
  platform a fence for somebody else's database.
* **consent is missing or unknown** → the whole batch is refused. There is no
  default basis, because a default would be an assertion nobody made.
* **one item is unusable** → that item alone is dropped and *why* is written into the
  report, naming the field. A home with no stated price is not a home with price zero.

This module never fetches a URL. ``source_url`` is stored and displayed; there is no
outbound request anywhere in the intake path, which is what keeps this slice free of
an SSRF surface. If a fetch mode is ever added, it starts here.

What the file cannot tell us. The CLI fills three of its fields from its own flags when
the extractor returned nothing: ``bedrooms or 0``, ``property_type or "Apartment"`` and
``currency or args.currency``. A 0 is undone here (read back as *not stated*). The
type and the currency code arrive as if the site had said them, and nothing in the file
distinguishes a stated value from a defaulted one, so those two are only as trustworthy
as the export - which is another reason every imported home is a DRAFT a reviewer signs
off before it can go live.
"""

from __future__ import annotations

import hashlib
import json
import re
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

from app.models.property import ListingType, PropertyType

# ---------------------------------------------------------------------------
# Caps. An intake endpoint is a bulk-write surface, so the limits are explicit
# rather than "however much the database can take".
# ---------------------------------------------------------------------------
MAX_IMPORT_ITEMS = 200
MAX_TITLE_LENGTH = 500          # matches properties.title
MAX_ADDRESS_LENGTH = 500        # matches properties.address_line1
MAX_PERMIT_LENGTH = 100         # matches properties.rera_id
MAX_DESCRIPTION_LENGTH = 20_000
MAX_FEATURES = 30
MAX_FEATURE_LENGTH = 120
MAX_PHOTOS_KEPT = 40
MAX_URL_LENGTH = 2_048
MAX_PRICE = 10**13              # 10 trillion: covers AED/INR listings, not typos
MAX_AREA_SQFT = 10**6
MAX_ROOM_COUNT = 99

# Portals whose terms prohibit scraping. Teyrano buys listings from owners and
# licensed feeds, never from these, so a file sourced from one is refused rather
# than quietly laundered. This is a superset of the CLI's list and is the authority;
# a test in test_imports_consent.py pins that every CLI domain appears here.
PORTAL_BLOCKLIST = frozenset({
    "zillow.com", "redfin.com", "realtor.com", "trulia.com",
    "rightmove.co.uk", "zoopla.co.uk", "onthemarket.com", "primefx.com",
    "bayut.com", "propertyfinder.ae", "dubizzle.com", "allsopp.com",
    "99acres.com", "magicbricks.com", "housing.com", "nobroker.in",
    "propertyguru.com.sg", "sgproperty.com", "realestate.com.au", "domain.com.au",
    "idealista.com", "immobilienscout24.de", "airbnb.com", "vrbo.com",
    "compass.com", "sothebysrealty.com", "remax.com", "century21.com",
    "quickmove.in", "squareyards.com", "nozu.com", "localiti.com",
})

# The bases this platform accepts as an *asserted* right to import. ``site_owner``
# and ``written_permission`` are what the CLI records with --i-own-this-site;
# ``public_record`` / ``licensed`` / ``owner_consent`` are its --permission values.
# Anything else, including a plausible typo, is refused: an unknown basis is not a
# weaker basis.
ALLOWED_CONSENT_BASES = frozenset({
    "site_owner",
    "written_permission",
    "public_record",
    "licensed",
    "owner_consent",
})

# The CLI's spellings, normalized to the keys above. Dashes are their convention.
_CONSENT_ALIASES = {
    "site-owner-confirmed": "site_owner",
    "site_owner_confirmed": "site_owner",
    "i-own-this-site": "site_owner",
    "owner-consent": "owner_consent",
    "public-record": "public_record",
}

_PURPOSE_MAP = {
    "sale": ListingType.SALE,
    "sales": ListingType.SALE,
    "buy": ListingType.SALE,
    "for-sale": ListingType.SALE,
    "rent": ListingType.RENT,
    "rental": ListingType.RENT,
    "for-rent": ListingType.RENT,
    "lease": ListingType.LEASE,
    "co-living": ListingType.CO_LIVING,
    "coliving": ListingType.CO_LIVING,
    "short-term": ListingType.SHORT_TERM,
    "short_term": ListingType.SHORT_TERM,
    "holiday": ListingType.SHORT_TERM,
}

# Deliberately narrow. ``commercial`` and ``land`` are absent on purpose: the CLI
# conflates what a place *is* with what is being offered, and those two are uses, not
# transaction types. Guessing SALE for them would put a term on a contract nobody
# stated. ``house`` is absent too - PropertyType has no HOUSE, and choosing VILLA or
# FARMHOUSE for an unstated building type is invention.
_TYPE_MAP = {
    "apartment": PropertyType.APARTMENT,
    "flat": PropertyType.APARTMENT,
    "condo": PropertyType.APARTMENT,
    "condominium": PropertyType.APARTMENT,
    "villa": PropertyType.VILLA,
    "independent villa": PropertyType.VILLA,
    "plot": PropertyType.PLOT,
    "land": PropertyType.PLOT,
    "site": PropertyType.PLOT,
    "office": PropertyType.COMMERCIAL_OFFICE,
    "retail": PropertyType.COMMERCIAL_RETAIL,
    "shop": PropertyType.COMMERCIAL_RETAIL,
    "showroom": PropertyType.COMMERCIAL_RETAIL,
    "industrial": PropertyType.INDUSTRIAL,
    "factory": PropertyType.INDUSTRIAL,
    "farmhouse": PropertyType.FARMHOUSE,
    "penthouse": PropertyType.PENTHOUSE,
    "studio": PropertyType.STUDIO,
    "warehouse": PropertyType.WAREHOUSE,
    "godown": PropertyType.WAREHOUSE,
    "co-working": PropertyType.CO_WORKING,
    "coworking": PropertyType.CO_WORKING,
}

_STATE_IMPORTED = "imported"
_STATE_NEEDS_FIELDS = "needs_fields"
_STATE_REFUSED = "refused"

_CURRENCY_RE = re.compile(r"^[A-Z]{3}$")
_NON_PUBLIC_HOSTS = frozenset({"localhost", "0.0.0.0", "::1"})


class ImportRefused(Exception):
    """The whole file is unusable. Carries a machine code and a human reason."""

    def __init__(self, code: str, reason: str):
        super().__init__(reason)
        self.code = code
        self.reason = reason


@dataclass
class ItemOutcome:
    """What happened to one listing in the file, and what was written."""

    index: int
    title: Optional[str]
    state: str
    reason: Optional[str] = None
    missing: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)
    # Column values for the property/listing rows, only when state is "imported".
    property_fields: Dict[str, Any] = field(default_factory=dict)
    listing_fields: Dict[str, Any] = field(default_factory=dict)
    source_page: Optional[str] = None
    photos_kept: List[str] = field(default_factory=list)

    @property
    def imported(self) -> bool:
        return self.state == _STATE_IMPORTED

    def as_report_entry(self) -> Dict[str, Any]:
        entry: Dict[str, Any] = {"index": self.index, "title": self.title}
        if self.source_page:
            entry["source_page"] = self.source_page
        if self.state == _STATE_IMPORTED:
            entry["status"] = "draft_created"
        elif self.missing:
            entry["status"] = "needs_fields"
            entry["fields"] = list(self.missing)
        else:
            entry["status"] = "refused"
        if self.reason:
            entry["reason"] = self.reason
        if self.warnings:
            entry["warnings"] = list(self.warnings)
        if self.photos_kept:
            # Held for the owner alone, and never published: the URLs are where the
            # images sit on somebody else's server, and dropping them would throw away
            # the only pointer back to the source while claiming nothing was lost.
            entry["photos_held_not_published"] = len(self.photos_kept)
            entry["photo_urls"] = list(self.photos_kept)
        return entry


def normalize_domain(url: str) -> str:
    """Registrable host of an http(s) URL, lowercased, ``www.`` dropped.

    Refuses anything that is not a plain public-looking web address, so an internal
    host or a ``file:`` path cannot be stored as a listing's provenance even though
    nothing here ever fetches it.
    """
    if not url or len(url) > MAX_URL_LENGTH:
        raise ImportRefused("source_url_invalid", "A source URL is missing or longer than the limit.")
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise ImportRefused(
            "source_url_invalid",
            f"Source scheme '{parsed.scheme or 'none'}' is not http(s); a listing's source must be a web page.",
        )
    if not parsed.netloc or not parsed.hostname:
        raise ImportRefused("source_url_invalid", "Source URL has no host.")
    host = parsed.hostname.lower().rstrip(".")
    if host in _NON_PUBLIC_HOSTS or re.fullmatch(r"\d{1,3}(\.\d{1,3}){3}", host):
        # An IP literal or a loopback name is not a site somebody owns. Refusing it
        # here is also the seed of the SSRF guard a future fetch mode will need.
        raise ImportRefused("source_url_invalid", "Source URL must be a domain, not an IP address or localhost.")
    return host[4:] if host.startswith("www.") else host


def is_blocked_domain(domain: str) -> Optional[str]:
    """The blocklisted entry this domain *is*, or None.

    Matches the registrable domain and any subdomain of it, so
    ``maps.bayut.com`` cannot slip through a naive equality check.
    """
    candidate = domain.lower().strip(".")
    if candidate in PORTAL_BLOCKLIST:
        return candidate
    for blocked in PORTAL_BLOCKLIST:
        if candidate.endswith("." + blocked):
            return blocked
    return None


def check_source_urls(site_url: Optional[str], items: List[Dict[str, Any]]) -> str:
    """Return the batch's source domain, or refuse if any URL is a portal.

    Every item's own page URL is checked, not just the site the file claims to come
    from - a batch that says "my site" while half its rows point at Bayut is exactly
    the file this guard exists for.
    """
    urls = [site_url] if site_url else []
    urls.extend(
        (item.get("source") or {}).get("url") for item in items if isinstance(item.get("source"), dict)
    )
    checked = [u for u in urls if u]
    if not checked:
        raise ImportRefused(
            "consent_source_missing",
            "No source URL. An import has to say which site the homes came from, or there is nothing to record.",
        )
    domains = set()
    for url in checked:
        domain = normalize_domain(url)
        blocked = is_blocked_domain(domain)
        if blocked:
            raise ImportRefused(
                "portal_source_blocked",
                (
                    f"'{domain}' is a listing portal whose terms prohibit the scraping that would have "
                    "produced this file. Teyrano imports from the owner's own site or a licensed feed, "
                    "so nothing from it is accepted. Ask the site owner for a consented export instead."
                ),
            )
        domains.add(domain)
    # The batch's own domain is the site it declared; fall back to the items' pages.
    return normalize_domain(site_url) if site_url else sorted(domains)[0]


def normalize_consent(basis: Optional[str]) -> str:
    """Map a declared basis onto one of the accepted ones, or refuse.

    Never returns a default. An absent or unrecognized basis is a refusal, because
    silently picking the most permissive reading of "who is allowed to import this"
    is the exact claim this table exists to make honest.
    """
    raw = (basis or "").strip().lower().replace(" ", "_")
    if not raw:
        raise ImportRefused(
            "consent_basis_missing",
            "The file states no consent basis. Nothing is imported without a recorded assertion "
            "of who owns or may publish the source site.",
        )
    resolved = _CONSENT_ALIASES.get(raw, raw)
    if resolved not in ALLOWED_CONSENT_BASES:
        raise ImportRefused(
            "consent_basis_unknown",
            f"'{basis}' is not a consent basis Teyrano records. Accepted: "
            f"{', '.join(sorted(ALLOWED_CONSENT_BASES))}.",
        )
    return resolved


def payload_sha256(payload: Dict[str, Any]) -> str:
    """Hash of the file *as it parsed*, with key order removed.

    Canonical so that the same export re-saved by a text editor still matches. It is
    taken over the fields the platform reads rather than the raw bytes, on purpose: a
    key this endpoint ignores is not different content, and treating it as such would
    let a re-typed second file create a second copy of a portfolio.
    """
    canonical = json.dumps(payload, sort_keys=True, ensure_ascii=False, default=str)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _clean_text(value: Any, limit: int, name: str, missing: List[str]) -> Optional[str]:
    text = str(value).strip() if value is not None else ""
    if len(text) > limit:
        # Truncating would change the claim, and keeping it would be rejected by the
        # column anyway. Say which field, and how long it may be.
        missing.append(f"{name} (longer than {limit} characters)")
        return None
    return text or None


def _positive_number(value: Any, maximum: float) -> Optional[float]:
    if value is None:
        return None
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    if number <= 0 or number > maximum:
        return None
    return number


def _stated_room_count(value: Any, name: str, warnings: List[str]) -> Optional[int]:
    """A room count the source actually stated, or None.

    ``None`` is not zero, and zero is a claim: the import CLI writes ``bedrooms or
    0``, so an unknown count arrives as 0 and storing it would advertise a villa as a
    studio. A 0 therefore reads as *not stated* here, and a reviewer who confirms a
    studio sets it. Out-of-range and non-numeric values read the same way.
    """
    if value is None or value == "":
        return None
    try:
        number = int(value)
    except (TypeError, ValueError):
        warnings.append(f"{name} read '{value}', which is not a count; left empty")
        return None
    if number == 0:
        warnings.append(
            f"{name} read as 0. The import tool writes 0 for an unstated count, so it is stored "
            "as not stated rather than as a studio"
        )
        return None
    if number < 0 or number > MAX_ROOM_COUNT:
        warnings.append(f"{name} of {number} is not a plausible count; left empty")
        return None
    return number


def validate_item(index: int, item: Dict[str, Any]) -> ItemOutcome:
    """One listing → either the column values for a DRAFT pair, or a reason.

    Only NOT NULL columns can block an import (title, a mappable type, a stated price
    and currency, plus a property type that is a real one). Everything a seller left
    unstated is stored as NULL and reported as a gap, because a default value is a
    claim: ``bedrooms: 0`` for an unknown count would advertise a studio, and a price
    copied from the batch would be a number nobody set.
    """
    raw_title = (str(item.get("title")).strip() if item.get("title") is not None else "")
    missing: List[str] = []
    warnings: List[str] = []

    title = _clean_text(item.get("title"), MAX_TITLE_LENGTH, "title", missing)
    if not title and raw_title:
        title = raw_title[:60]  # report label only; the row is not created either way
    if not title and not missing:
        missing.append("title")

    # --- property type ------------------------------------------------------
    declared_type = str(item.get("type") or "").strip().lower()
    property_type = _TYPE_MAP.get(declared_type)
    if property_type is None:
        if declared_type:
            missing.append(f"property_type ('{item.get('type')}' is not a type Teyrano records)")
        else:
            missing.append("property_type (not stated)")

    # --- transaction type ---------------------------------------------------
    declared_purpose = str(item.get("purpose") or "").strip().lower()
    listing_type = _PURPOSE_MAP.get(declared_purpose)
    if listing_type is None:
        if declared_purpose in ("commercial", "land"):
            missing.append(
                f"purpose ('{item.get('purpose')}' says what the place is, not what is offered; "
                "state sale or rent)"
            )
        elif declared_purpose:
            missing.append(f"purpose ('{item.get('purpose')}' is not a listing type Teyrano records)")
        else:
            missing.append("purpose (not stated: sale or rent?)")

    # --- price --------------------------------------------------------------
    price = _positive_number(item.get("price"), MAX_PRICE)
    if price is None:
        missing.append("price" if item.get("price") is not None else "price (not stated)")

    currency = str(item.get("currency") or "").strip().upper()
    if not _CURRENCY_RE.match(currency):
        missing.append("currency (a 3-letter code is required; never assumed from the batch)")

    if missing:
        return ItemOutcome(
            index=index, title=raw_title[:80] or None, state=_STATE_NEEDS_FIELDS,
            missing=missing, source_page=(item.get("source") or {}).get("url")
            if isinstance(item.get("source"), dict) else None,
        )

    # --- optional fields, kept NULL when unstated ----------------------------
    address = _clean_text(item.get("address"), MAX_ADDRESS_LENGTH, "address", missing)
    permit = _clean_text(item.get("permit"), MAX_PERMIT_LENGTH, "permit", missing)
    description = _clean_text(item.get("description"), MAX_DESCRIPTION_LENGTH, "description", missing)
    if missing:
        return ItemOutcome(index=index, title=title, state=_STATE_NEEDS_FIELDS, missing=missing)

    city = str(item.get("city") or "").strip() or None
    if not city:
        warnings.append(
            "city not stated: the home is stored, but no market page will list it until a "
            "reviewer sets the city (it is never inferred from the address text)"
        )

    country_code = str(item.get("country") or "").strip().upper()
    if not re.fullmatch(r"[A-Z]{2}", country_code):
        country_code = None
        warnings.append("country not stated as a 2-letter code")

    bedrooms = _stated_room_count(item.get("beds"), "bedroom count", warnings)
    bathrooms = _stated_room_count(item.get("baths"), "bathroom count", warnings)

    area = _positive_number(item.get("sqft"), MAX_AREA_SQFT)
    if area is not None:
        warnings.append(
            f"area of {area:g} sq ft kept aside, not stored: the file does not say whether it is "
            "carpet or built-up, and choosing a column would invent that"
        )

    # price_per_sqft is *derived*, so it needs both a price and an area whose basis
    # is known. Neither holds here, so it is left NULL rather than computed from a
    # denominator of unknown meaning.

    features = item.get("features") or item.get("tags") or []
    amenities: List[str] = []
    if isinstance(features, list):
        for raw in features[:MAX_FEATURES]:
            text = str(raw).strip()
            if text:
                amenities.append(text[:MAX_FEATURE_LENGTH])

    photos = [str(u).strip() for u in (item.get("photos") or []) if str(u).strip()][:MAX_PHOTOS_KEPT]

    # Claims the file makes that this endpoint has no authority to record. They are
    # ignored out loud, which is the difference between a refusal and a silent one.
    if item.get("checks_done"):
        warnings.append(
            f"the file claimed {item.get('checks_done')} checks done; a check is only ever recorded "
            "through the verification API, so nothing was filed"
        )
    if str(item.get("status") or "").strip() == "ready_for_agent_review":
        warnings.append("the file marked this home review-ready; it is stored as DRAFT all the same")

    # ``listings.is_negotiable`` is NOT NULL and defaults to True, so an imported home
    # arrives marked negotiable even though no source ever said so. The column has no
    # "not stated" value, so the honest move is to name the gap rather than let the
    # default read as a term the seller set.
    if item.get("negotiable") is None:
        warnings.append(
            "negotiability was never stated; the listing column defaults to negotiable, so a reviewer "
            "has to confirm the term before the home goes live"
        )
    # A file that does state it is written through, so the column stops being a default.
    stated_negotiable = item.get("negotiable")
    extra_listing_fields = (
        {"is_negotiable": bool(stated_negotiable)} if stated_negotiable is not None else {}
    )

    # Photo URLs are *references* held in the batch report for the owner. They are
    # images on somebody else's server; no property_media row is created and no
    # public serializer reads them, so nothing hot-linked is displayed.
    return ItemOutcome(
        index=index,
        title=title,
        state=_STATE_IMPORTED,
        warnings=warnings,
        property_fields={
            "title": title,
            "address_line1": address,
            "city": city,
            "country_code": country_code,
            "property_type": property_type,
            "bedrooms": bedrooms,
            "bathrooms": bathrooms,
            "amenities": amenities or None,
            "description": description,
            "rera_id": permit,
        },
        listing_fields={
            "listing_type": listing_type,
            "asking_price": price,
            "currency": currency,
            "price_per_sqft": None,
            **extra_listing_fields,
        },
        source_page=(item.get("source") or {}).get("url") if isinstance(item.get("source"), dict) else None,
        photos_kept=photos,
    )


def check_batch_size(items: List[Dict[str, Any]]) -> None:
    if len(items) > MAX_IMPORT_ITEMS:
        raise ImportRefused(
            "batch_too_large",
            f"{len(items)} listings exceeds the {MAX_IMPORT_ITEMS}-item limit. Split the file.",
        )
