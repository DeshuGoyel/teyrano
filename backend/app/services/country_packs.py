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

# Generic (non-India) reference pack — keeps prior behaviour for other markets
# without pretending state-level precision we do not model.
_GENERIC_RULE = (0.04, 0.01, 50_000.0)
_GENERIC_LEGAL_FEE = 1_500.0
_GENERIC_SOCIETY_FEE = 1_000.0

# Financing / soft-cost fractions applied on top of consideration (not statutory,
# kept identical to the previous calculator so totals stay comparable).
_BROKER_RATE = 0.01
_LOAN_PROCESSING_RATE = 0.005
_INTERIORS_RATE = 0.04

_CURRENCY_BY_COUNTRY = {"IN": INR, "AE": "AED", "UK": "GBP", "SG": "SGD", "US": "USD"}


def _normalize_state(state_code: Optional[str]) -> Optional[str]:
    if not state_code:
        return None
    s = state_code.strip().upper()
    return _IN_STATE_ALIASES.get(s, s)


def resolve_pack(country_code: Optional[str], state_code: Optional[str] = None) -> ChargePack:
    """Return the reference charge pack for a country (and Indian state)."""
    country = (country_code or "").strip().upper()
    state = _normalize_state(state_code)
    currency = _CURRENCY_BY_COUNTRY.get(country, "USD")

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

    stamp, reg, cap = _GENERIC_RULE
    return ChargePack(
        country_code=country or "INT", state_code=None, currency=currency,
        stamp_duty_rate=stamp, registration_rate=reg, registration_cap=cap,
        gst_rate=0.0, tds_rate=0.0, tds_threshold=None,
        legal_fee=_GENERIC_LEGAL_FEE, society_transfer_fee=_GENERIC_SOCIETY_FEE,
        provenance=["Generic reference charge pack (no jurisdiction-specific model)."],
    )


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

    stamp = round(price * pack.stamp_duty_rate, 2)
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
        f"Stamp duty @ {pack.stamp_duty_rate * 100:g}% of consideration "
        f"({pack.country_code}{(' / ' + pack.state_code) if pack.state_code else ''}).",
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
VERIFIED_PILOT_PACKS: Dict[str, CountryRulePack] = {
    "IN": CountryRulePack(
        country_code="IN",
        country_name="India",
        status="verified_pilot",
        currency="INR",
        effective_date="2026-04-01",
        last_reviewed_date="2026-11-15",
        source_citation="State Stamp Duty & Registration Schedules + FEMA Non-Agricultural Residential Rules",
        local_counsel_reviewed=True,
        stamp_duty_rate=0.06,
        registration_fee_rate=0.01,
        disclaimer=(
            "Indicative state-level reference estimate (varies by state, gender, and municipal zone). "
            "Agricultural/plantation land excluded for NRI/OCI buyers. Not legal or tax advice."
        ),
    ),
    "AE": CountryRulePack(
        country_code="AE",
        country_name="United Arab Emirates",
        status="verified_pilot",
        currency="AED",
        effective_date="2026-01-01",
        last_reviewed_date="2026-11-15",
        source_citation="UAE Designated Freehold Zones & Emirate Land Department Registration Fee Schedules",
        local_counsel_reviewed=True,
        stamp_duty_rate=0.04,
        registration_fee_rate=0.0025,
        disclaimer=(
            "Indicative designated-freehold transfer estimate (varies by Emirate, e.g., DLD 4% vs ADREC 2%). "
            "Verify freehold zone eligibility before commitment. Not legal or tax advice."
        ),
    ),
}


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

