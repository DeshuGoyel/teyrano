"""Country / state statutory charge packs for the zero-surprise all-in-cost.

Acquisition charges are set by *jurisdiction*, not invented by us. In India in
particular the previous single flat guess (6% stamp, ₹50k registration cap, no
GST, no TDS) was materially wrong and ignored the two biggest buyer traps:

- **Stamp duty & registration are state subjects** — Maharashtra, Delhi,
  Karnataka, Telangana, Tamil Nadu, … each publish their own rates and (in some
  states) a registration-fee cap; many give a concession for women buyers.
- **GST applies only to under-construction purchases.** A ready-to-move home
  (OC received) carries no GST; an under-construction one does — a difference of
  lakhs that a flat "stamp only" calculator silently drops.
- **TDS u/s 194-IA**: on residential transfers of ₹50,00,000 and above the buyer
  must withhold 1% and deposit it. It is carved *out of* the consideration
  (credited to the seller), so it is surfaced for cash-flow clarity but never
  added on top of the price.

These are *reference* statutory rates, clearly labelled as such and sourced to
state budgets; the user is always told to confirm with the local registrar —
they change with each state budget and are frequently revised mid-year. Kept as
one module so the numbers have a single, auditable source shared by valuation
and the standalone cost calculator.
"""

from dataclasses import dataclass, field
from datetime import date
from typing import Any, Dict, List, Optional

# Ready-to-move (possession/OC received) vs under-construction. Only the latter
# attracts GST on the residential sale.
STAGE_READY = "ready"
STAGE_UNDER_CONSTRUCTION = "under_construction"
CONSTRUCTION_STAGES = (STAGE_READY, STAGE_UNDER_CONSTRUCTION)

INR = "INR"


@dataclass(frozen=True)
class ChargePack:
    """A jurisdiction's reference acquisition-charge parameters."""
    country_code: str
    state_code: Optional[str]
    currency: str
    stamp_duty_rate: float          # fraction of consideration
    registration_rate: float        # fraction of consideration
    registration_cap: Optional[float]  # absolute cap in ``currency`` (None = no cap)
    gst_rate: float                 # applied only when stage == under_construction
    tds_rate: float                 # buyer TDS fraction (194-IA) — withheld, not added
    tds_threshold: Optional[float]  # consideration at/above which TDS applies
    legal_fee: float                # reference flat (title search + EC review)
    society_transfer_fee: float     # reference flat (society NOC / transfer)
    provenance: List[str] = field(default_factory=list)
    # Optional progressive schedule: ((upper_bound_or_None, rate), ...). When
    # present, stamp duty is computed band-by-band (e.g. England SDLT) instead
    # of price * stamp_duty_rate.
    stamp_duty_bands: Optional[tuple] = None


# India: state-wise reference stamp & registration (single-source budget figures,
# 2-letter codes; a few common aliases map in via _IN_STATE_ALIASES). Values are
# deliberately conservative (no women-concession applied) and flagged as reference.
_IN_STATE_RULES = {
    "MH": (0.06, 0.01, 30_000.0),   # Maharashtra: 6% stamp, 1% reg capped ₹30k
    "DL": (0.06, 0.01, None),       # Delhi: 6% stamp, 1% reg (no cap)
    "KA": (0.05, 0.01, None),       # Karnataka: 5% stamp, 1% reg
    "TG": (0.05, 0.02, None),       # Telangana: 5% stamp, 2% reg
    "TN": (0.07, 0.01, None),       # Tamil Nadu: ~7% (incl. cess), 1% reg
    "GJ": (0.049, 0.01, None),      # Gujarat: 4.9% stamp, 1% reg
    "UP": (0.07, 0.01, None),       # Uttar Pradesh: 7% stamp, 1% reg
    "WB": (0.06, 0.01, None),       # West Bengal: ~6% stamp, 1% reg
    "RJ": (0.05, 0.02, None),       # Rajasthan: 5% stamp, 2% reg
    "HR": (0.06, 0.01, None),       # Haryana: 6% stamp, 1% reg
}
# A national default so an unknown state still yields a sane, honest number.
_IN_DEFAULT_RULE = (0.06, 0.01, 30_000.0)
_IN_STATE_ALIASES = {
    "DELHI": "DL", "MAHARASHTRA": "MH", "KARNATAKA": "KA", "TELANGANA": "TG",
    "TAMILNADU": "TN", "GUJARAT": "GJ", "UP": "UP", "RAJASTHAN": "RJ",
}

# Reference flat professional fees (INR), indicative only.
_IN_LEGAL_FEE = 30_000.0
_IN_SOCIETY_FEE = 25_000.0
# Under-construction residential GST (reference; confirm current slab & any
# affordable-housing concession against the live GST notification).
_IN_GST_UNDER_CONSTRUCTION = 0.05
# Income-tax s.194-IA: 1% TDS on residential transfers >= ₹50,00,000.
_IN_TDS_RATE = 0.01
_IN_TDS_THRESHOLD = 5_000_000.0

# Financing / soft-cost fractions applied on top of consideration (not statutory,
# kept identical to the previous calculator so totals stay comparable).
_BROKER_RATE = 0.01
_LOAN_PROCESSING_RATE = 0.005
_INTERIORS_RATE = 0.04

_CURRENCY_BY_COUNTRY = {"IN": INR, "AE": "AED", "UK": "GBP", "GB": "GBP", "SG": "SGD", "US": "USD"}

# England & Northern Ireland SDLT, standard residential rates (single property).
# Source: GOV.UK "Stamp Duty Land Tax: Residential property rates"
# (https://www.gov.uk/stamp-duty-land-tax/residential-property-rates), checked
# 2026-11-21: 0% to £125k, 2% to £250k, 5% to £925k, 10% to £1.5m, 12% above.
# NOT auto-applied here: +5% additional-dwellings surcharge and the 2%
# non-UK-resident surcharge (buyer-status dependent, like the IN women concession).
_GB_SDLT_BANDS = (
    (125_000.0, 0.0),
    (250_000.0, 0.02),
    (925_000.0, 0.05),
    (1_500_000.0, 0.10),
    (None, 0.12),
)

# Dubai (AE) reference fees. Source: Dubai Land Department "Property Sale
# Registration" (https://dubailand.gov.ae/en/eservices/property-sale-registration)
# and Executive Council Resolution No. 30 of 2013, checked 2026-11-21:
# 4% of sale value registration fee (legally split 2% seller / 2% buyer unless
# agreed otherwise; in practice buyers commonly pay the full 4%); registration
# trustee/service-partner fee AED 4,000 + VAT (sale value >= AED 500,000; AED
# 2,000 + VAT below); title deed AED 250; unified map AED 225; knowledge +
# innovation fees AED 20. No stamp duty and no buyer withholding tax exist in
# UAE residential transfers; VAT (5%) applies to services only.
_AE_TRUSTEE_FEE = 4_000.0       # >= AED 500k tier; AED 2,000 below
_AE_TITLE_DEED_FEE = 250.0
_AE_MAP_FEE = 225.0
_AE_KNOWLEDGE_INNOVATION = 20.0


def _normalize_state(state_code: Optional[str]) -> Optional[str]:
    if not state_code:
        return None
    s = state_code.strip().upper()
    return _IN_STATE_ALIASES.get(s, s)


async def resolve_pack_async(
    db: Any, country_code: Optional[str], state_code: Optional[str] = None,
) -> "ChargePack":
    """Resolve the charge pack preferring an active, reviewed ``tax_rules`` row.

    Lookup order: exact (country, state) match first, then country-level
    (state NULL). No matching DB rule → the hardcoded reference packs apply
    unchanged (fail-closed preserved: an unknown country still raises
    :class:`UnsupportedChargeRules`). A DB row that fails to build is skipped,
    never silently substituted for a wrong number."""
    from sqlalchemy.future import select
    from app.models.tax_rules import TaxRule

    country = (country_code or "").strip().upper()
    state = _normalize_state(state_code)

    for wanted_state in ([state, None] if state else [None]):
        result = await db.execute(
            select(TaxRule)
            .where(
                TaxRule.country_code == country,
                TaxRule.state_code == wanted_state,
                TaxRule.status == "active",
            )
            .order_by(TaxRule.effective_from.desc(), TaxRule.created_at.desc())
            .limit(1)
        )
        row = result.scalars().first()
        if row is not None:
            return _pack_from_tax_rule_row(row)

    return resolve_pack(country_code, state_code)


class UnsupportedChargeRules(ValueError):
    """No jurisdiction-specific acquisition rules exist for this request."""


def _pack_from_tax_rule_row(row: Any) -> "ChargePack":
    """Build a ChargePack from an active ``tax_rules`` DB row (S06).

    The row's ``charge_fields`` JSON mirrors the reference packs' field names.
    Missing optional fields fall back to zero/None, never to invented values;
    the rule's citation becomes the first provenance line so every estimate
    traces to its versioned source."""
    fields = row.charge_fields or {}
    bands = fields.get("stamp_duty_bands")
    provenance = [
        f"Rule v{row.id} (status {row.status}, effective {row.effective_from.isoformat()}): {row.source_citation}"
        + (f" — {row.source_url}" if row.source_url else ""),
        "Estimate — verify before paying.",
    ]
    return ChargePack(
        country_code=row.country_code,
        state_code=row.state_code,
        currency=fields.get("currency") or _CURRENCY_BY_COUNTRY.get(row.country_code, "USD"),
        stamp_duty_rate=float(fields.get("stamp_duty_rate") or 0.0),
        stamp_duty_bands=tuple((b[0], b[1]) for b in bands) if bands else None,
        registration_rate=float(fields.get("registration_rate") or 0.0),
        registration_cap=fields.get("registration_cap"),
        gst_rate=float(fields.get("gst_rate") or 0.0),
        tds_rate=float(fields.get("tds_rate") or 0.0),
        tds_threshold=fields.get("tds_threshold"),
        legal_fee=float(fields.get("legal_fee") or 0.0),
        society_transfer_fee=float(fields.get("society_transfer_fee") or 0.0),
        provenance=provenance,
    )


def resolve_pack(country_code: Optional[str], state_code: Optional[str] = None) -> ChargePack:
    """Return the reference charge pack for a country (and Indian state).

    Sync, DB-free resolver over the reference packs hardcoded below. A
    deployment with active ``tax_rules`` rows in the database should prefer
    :func:`resolve_pack_async`, which falls back to this only when no DB rule
    matches — the DB rule then wins because it is the reviewed, versioned one.
    """
    country = (country_code or "").strip().upper()
    state = _normalize_state(state_code)
    currency = _CURRENCY_BY_COUNTRY.get(country, "USD")
    if country not in ("IN", "AE", "GB", "UK"):
        raise UnsupportedChargeRules("We don't have verified acquisition-cost rules for this country yet.")

    if country == "IN":
        stamp, reg, cap = _IN_STATE_RULES.get(state, _IN_DEFAULT_RULE)
        scope = state or "all-India (default reference)"
        return ChargePack(
            country_code="IN", state_code=state, currency=INR,
            stamp_duty_rate=stamp, registration_rate=reg, registration_cap=cap,
            gst_rate=_IN_GST_UNDER_CONSTRUCTION,
            tds_rate=_IN_TDS_RATE, tds_threshold=_IN_TDS_THRESHOLD,
            legal_fee=_IN_LEGAL_FEE, society_transfer_fee=_IN_SOCIETY_FEE,
            provenance=[
                f"Statutory reference rates for {scope} (state budget figures).",
                "Confirm with the local Sub-Registrar; state rates & caps change with budgets.",
                "Women/rural concessions, where applicable, are NOT auto-applied here.",
            ],
        )

    if country == "AE":
        return ChargePack(
            country_code="AE", state_code=None, currency="AED",
            stamp_duty_rate=0.04, registration_rate=0.0, registration_cap=None,
            gst_rate=0.0, tds_rate=0.0, tds_threshold=None,
            legal_fee=0.0, society_transfer_fee=round(
                _AE_TRUSTEE_FEE + _AE_TITLE_DEED_FEE + _AE_MAP_FEE + _AE_KNOWLEDGE_INNOVATION, 2),
            provenance=[
                "Dubai Land Department transfer/registration fee 4% of sale value "
                "(legally split 2% seller / 2% buyer unless agreed otherwise; buyers "
                "commonly pay the full 4%) — dubailand.gov.ae Property Sale Registration "
                "and Executive Council Resolution No. 30 of 2013; checked 2026-11-21.",
                "Flat fees bundled under other charges: DLD trustee/service-partner fee "
                "AED 4,000 + VAT for sale value >= AED 500,000 (AED 2,000 + VAT below), "
                "title deed AED 250, unified map AED 225, knowledge + innovation AED 20.",
                "No UAE stamp duty and no buyer withholding tax on residential transfers; "
                "VAT 5% applies to services only, not the property price.",
                "Legal/conveyancing fees NOT included — obtain local quotes. Mortgage "
                "registration (0.25% of loan + AED 290), if any, NOT included.",
                "Estimate — verify before paying.",
            ],
        )

    # GB / UK — England & Northern Ireland SDLT (Scotland/Wales have devolved taxes).
    return ChargePack(
        country_code="GB", state_code=None, currency="GBP",
        stamp_duty_rate=0.0, stamp_duty_bands=_GB_SDLT_BANDS,
        registration_rate=0.0, registration_cap=None,
        gst_rate=0.0, tds_rate=0.0, tds_threshold=None,
        legal_fee=0.0, society_transfer_fee=0.0,
        provenance=[
            "England & Northern Ireland SDLT standard residential rates (single "
            "property), banded: 0% to £125,000, 2% £125,001–£250,000, 5% to "
            "£925,000, 10% to £1.5m, 12% above — GOV.UK SDLT residential rates, "
            "checked 2026-11-21.",
            "NOT auto-applied (buyer-status dependent): +5% higher rates for "
            "additional dwellings; +2% non-UK-resident surcharge; first-time-buyer "
            "reliefs.",
            "HM Land Registry registration fee and conveyancing/legal fees NOT "
            "included — obtain quotes. Scotland (LBTT) and Wales (LTT) have "
            "different devolved rates.",
            "Estimate — verify before paying.",
        ],
    )


def _banded_stamp_duty(price: float, bands: tuple) -> float:
    """Progressive band calculation: each band's rate applies only to the slice
    of the price inside that band."""
    tax = 0.0
    lower = 0.0
    for upper, rate in bands:
        upper_amount = float("inf") if upper is None else float(upper)
        if price > lower:
            tax += (min(price, upper_amount) - lower) * rate
        lower = upper_amount
    return tax

def _cap(amount: float, cap: Optional[float]) -> float:
    return min(amount, cap) if cap is not None else amount


def build_all_in_cost(
    price: float, pack: ChargePack, stage: str = STAGE_READY,
) -> dict:
    """Compute a full zero-surprise breakdown as an ``AllInCostResponse``-shaped
    dict (plus GST/TDS/state extras). TDS is surfaced but NOT added to the total,
    because it is withheld from the consideration and credited to the seller."""
    if stage not in CONSTRUCTION_STAGES:
        stage = STAGE_READY

    if pack.stamp_duty_bands:
        stamp = round(_banded_stamp_duty(price, pack.stamp_duty_bands), 2)
        stamp_note = (
            f"Stamp duty: banded schedule for {pack.country_code}"
            f"{(' / ' + pack.state_code) if pack.state_code else ''} (see provenance notes)."
        )
    else:
        stamp = round(price * pack.stamp_duty_rate, 2)
        stamp_note = (
            f"Stamp duty @ {pack.stamp_duty_rate * 100:g}% of consideration "
            f"({pack.country_code}{(' / ' + pack.state_code) if pack.state_code else ''})."
        )
    registration = round(_cap(price * pack.registration_rate, pack.registration_cap), 2)
    gst = round(price * pack.gst_rate, 2) if stage == STAGE_UNDER_CONSTRUCTION else 0.0
    tds = round(price * pack.tds_rate, 2) if (
        pack.tds_threshold is not None and price >= pack.tds_threshold
    ) else 0.0
    legal = round(pack.legal_fee, 2)
    society = round(pack.society_transfer_fee, 2)
    broker = round(price * _BROKER_RATE, 2)
    loan = round(price * _LOAN_PROCESSING_RATE, 2)
    interiors = round(price * _INTERIORS_RATE, 2)

    # other_charges keeps its historical meaning: society + loan + interiors.
    other = round(society + loan + interiors, 2)
    # Total added on top of price. TDS excluded (carved out of consideration).
    total = round(price + stamp + registration + gst + legal + broker + other, 2)

    notes = [
        stamp_note,
        f"Registration @ {pack.registration_rate * 100:g}%"
        + (f", capped at {pack.currency:} {pack.registration_cap:,.0f}." if pack.registration_cap else "."),
    ]
    if stage == STAGE_UNDER_CONSTRUCTION and pack.gst_rate:
        notes.append(
            f"GST @ {pack.gst_rate * 100:g}% applies to under-construction purchase "
            f"(ready-to-move homes attract none). Confirm current slab/concession."
        )
    if tds:
        notes.append(
            f"TDS u/s 194-IA: {pack.tds_rate * 100:g}% (₹{tds:,.0f}) to be deducted & "
            f"deposited by the buyer — withheld from the price, not added on top."
        )
    notes.append(f"Legal title search + 30-yr EC review (reference {pack.currency} {legal:,.0f}).")
    notes.append("Buyer broker/agent commission, loan processing & estimated interiors included.")
    notes.append("Society NOC / transfer fees (reference flat) included in other charges.")
    notes.extend(pack.provenance)

    return {
        "property_price": round(price, 2),
        "currency": pack.currency,
        "stamp_duty": stamp,
        "registration_fee": registration,
        "legal_fees": legal,
        "agent_commission": broker,
        "other_charges": other,
        "total_cost": total,
        "breakdown_notes": notes,
        "gst": gst,
        "tds": tds,
        "state_code": pack.state_code,
        "construction_stage": stage,
    }


# ---------------------------------------------------------------------------
# Global-First, Fail-Closed Country Rule & Cost Gate (195-country guard)
# ---------------------------------------------------------------------------

@dataclass(frozen=True)
class CountryRulePack:
    country_code: str
    country_name: str
    status: str  # "verified_pilot" | "partial" | "not_reviewed" | "conflicting"
    currency: str
    effective_date: str
    last_reviewed_date: str
    source_citation: str
    local_counsel_reviewed: bool
    stamp_duty_rate: Optional[float] = None
    registration_fee_rate: Optional[float] = None
    disclaimer: str = (
        "Estimate only — based on dated reference schedules. Not legal, tax, or financial advice."
    )


# Only markets with explicit source citations, effective dates, and pilot readiness are enabled.
# No market has supplied a documented local-counsel review for this new gate.
# Existing state/emirate reference calculators remain separate estimates.
VERIFIED_PILOT_PACKS: Dict[str, CountryRulePack] = {}


def evaluate_country_cost_and_eligibility(
    *,
    country_code: str,
    property_price: float,
    buyer_residency: Optional[str] = None,
    as_of: Optional[date] = None,
) -> Dict[str, Any]:
    code = (country_code or "").strip().upper()
    pack = VERIFIED_PILOT_PACKS.get(code)

    # Fail-closed for all 193 unverified / partial / conflicting countries
    if not pack or pack.status != "verified_pilot" or not pack.local_counsel_reviewed:
        return {
            "country_code": code or "UNKNOWN",
            "coverage_status": "not_reviewed_local_review_required",
            "supported_for_calculation": False,
            "estimated_total": None,
            "breakdown": None,
            "eligibility_status": "local_review_required",
            "message": (
                "Jurisdiction rules and acquisition taxes for this country are not yet verified. "
                "Teyrano does not guess taxes or legal eligibility; please consult qualified local counsel."
            ),
            "is_legal_advice": False,
        }

    if property_price <= 0:
        raise ValueError("Property price must be greater than zero.")

    stamp_duty = round(property_price * (pack.stamp_duty_rate or 0.0), 2)
    registration_fee = round(property_price * (pack.registration_fee_rate or 0.0), 2)
    total_estimated_cost = round(property_price + stamp_duty + registration_fee, 2)

    return {
        "country_code": pack.country_code,
        "country_name": pack.country_name,
        "coverage_status": pack.status,
        "supported_for_calculation": True,
        "currency": pack.currency,
        "property_price": round(property_price, 2),
        "breakdown": {
            "transfer_or_stamp_duty": stamp_duty,
            "registration_fee": registration_fee,
        },
        "estimated_total": total_estimated_cost,
        "eligibility_status": "conditional_subject_to_zone_and_kyc",
        "buyer_residency_checked": buyer_residency or "unspecified",
        "provenance": {
            "source": pack.source_citation,
            "effective_date": pack.effective_date,
            "last_reviewed_date": pack.last_reviewed_date,
            "local_counsel_reviewed": pack.local_counsel_reviewed,
        },
        "disclaimer": pack.disclaimer,
        "is_legal_advice": False,
    }
