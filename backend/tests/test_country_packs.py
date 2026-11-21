"""India country-pack / zero-surprise all-in-cost slice.

Proves the charges are jurisdiction-driven and honest, not a flat guess:
- state-wise stamp duty & registration (Maharashtra 6% + ₹30k reg cap,
  Delhi 6% with no cap);
- GST appears ONLY for under-construction and is added to the total;
- buyer TDS (194-IA) is surfaced at >= ₹50L but NOT added to the total;
- an unknown/absent state falls back to a labelled all-India default;
- the valuation endpoint flows the chosen state into the same pack.
"""
import pytest
from httpx import AsyncClient

# Service tests below are sync; API tests are individually marked async, so the
# module does not apply a blanket asyncio mark (keeps the suite warning-clean).

from app.services import country_packs as cp

AI = "/api/v1/ai"
AUTH = "/api/v1/auth"
PW = "StrongPass123!"


# ---------------------------------------------------------------------------
# Service level (single source of truth)
# ---------------------------------------------------------------------------

def test_maharashtra_state_pack_rates_and_cap():
    pack = cp.resolve_pack("IN", "MH")
    assert pack.stamp_duty_rate == 0.06
    assert pack.registration_rate == 0.01
    assert pack.registration_cap == 30_000.0  # MH caps registration at ₹30k
    assert pack.currency == "INR"


def test_state_alias_and_default_fallback():
    assert cp.resolve_pack("IN", "MAHARASHTRA").state_code == "MH"
    # Unknown state -> all-India default, but still India (not generic).
    fallback = cp.resolve_pack("IN", "ZZ")
    assert fallback.country_code == "IN"
    assert fallback.state_code == "ZZ"
    assert fallback.stamp_duty_rate == 0.06  # default rule


def test_ready_versus_under_construction_gst_and_total():
    pack = cp.resolve_pack("IN", "MH")
    ready = cp.build_all_in_cost(8_000_000, pack, cp.STAGE_READY)
    uc = cp.build_all_in_cost(8_000_000, pack, cp.STAGE_UNDER_CONSTRUCTION)
    # Ready-to-move: no GST. Under-construction: 5% of consideration.
    assert ready["gst"] == 0.0
    assert uc["gst"] == 400_000.0
    # The only difference in total is the GST (both include the same stamp/reg).
    assert uc["total_cost"] - ready["total_cost"] == 400_000.0


def test_registration_cap_is_applied():
    pack = cp.resolve_pack("IN", "MH")  # 1% but capped at ₹30k
    charges = cp.build_all_in_cost(8_000_000, pack, cp.STAGE_READY)
    # 1% of 80L would be 80,000, but the cap holds it to 30,000.
    assert charges["registration_fee"] == 30_000.0
    # Delhi has no cap -> the full 1% applies.
    delhi = cp.build_all_in_cost(8_000_000, cp.resolve_pack("IN", "DL"), cp.STAGE_READY)
    assert delhi["registration_fee"] == 80_000.0


def test_tds_surfaced_above_threshold_but_not_added():
    pack = cp.resolve_pack("IN", "MH")
    big = cp.build_all_in_cost(8_000_000, pack, cp.STAGE_READY)   # >= ₹50L
    small = cp.build_all_in_cost(4_000_000, pack, cp.STAGE_READY)  # < ₹50L
    assert big["tds"] == 80_000.0
    assert small["tds"] == 0.0
    # TDS is withheld from the consideration, so it must NOT inflate the total.
    price, s = 8_000_000, big
    recomputed = (price + s["stamp_duty"] + s["registration_fee"] + s["gst"]
                  + s["legal_fees"] + s["agent_commission"] + s["other_charges"])
    assert s["total_cost"] == round(recomputed, 2)


# ---------------------------------------------------------------------------
# API level
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_all_in_cost_endpoint_state_and_stage(async_client: AsyncClient):
    res = await async_client.post(f"{AI}/all-in-cost", params={
        "price": 8_000_000, "country_code": "IN", "state_code": "MH",
        "construction": "under_construction",
    })
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["currency"] == "INR"
    assert body["state_code"] == "MH"
    assert body["construction_stage"] == "under_construction"
    assert body["stamp_duty"] == 480_000.0
    assert body["registration_fee"] == 30_000.0
    assert body["gst"] == 400_000.0
    assert body["tds"] == 80_000.0


@pytest.mark.asyncio
async def test_all_in_cost_rejects_bad_stage(async_client: AsyncClient):
    res = await async_client.post(f"{AI}/all-in-cost", params={
        "price": 5_000_000, "country_code": "IN", "construction": "renovating",
    })
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_valuation_flows_state_into_pack(async_client: AsyncClient):
    email = "pack.val@secmail.io"
    reg = await async_client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Val", "password": PW})
    hdr = {"Authorization": f"Bearer {reg.json()['access_token']}"}
    res = await async_client.post(f"{AI}/valuation", headers=hdr, json={
        "city": "Pune", "country_code": "IN", "state_code": "MH", "area_sqft": 1000.0,
    })
    assert res.status_code == 200, res.text
    aic = res.json()["all_in_cost"]
    assert aic["state_code"] == "MH"
    assert aic["currency"] == "INR"


# ---------------------------------------------------------------------------
# AE (Dubai) and GB (England SDLT) sourced reference packs
# ---------------------------------------------------------------------------

def test_dubai_pack_uses_dld_transfer_fee_and_flat_fees():
    pack = cp.resolve_pack("AE")
    assert pack.currency == "AED"
    assert pack.stamp_duty_rate == 0.04          # DLD transfer fee 4%
    assert pack.gst_rate == 0.0                  # no VAT on residential sale
    assert pack.tds_rate == 0.0
    assert pack.legal_fee == 0.0                 # legal fees not included, noted
    # trustee AED 4,000 + title deed 250 + map 225 + knowledge/innovation 20
    out = cp.build_all_in_cost(500_000.0, pack, cp.STAGE_READY)
    assert out["stamp_duty"] == 20_000.0
    assert out["registration_fee"] == 0.0
    assert out["gst"] == 0.0 and out["tds"] == 0.0
    assert any("trustee" in note.lower() for note in out["breakdown_notes"])


def test_england_sdlt_is_banded_not_flat():
    pack = cp.resolve_pack("GB")
    assert pack.currency == "GBP"
    assert pack.stamp_duty_bands is not None
    build = cp.build_all_in_cost
    # gov.uk worked example: £295,000 → £4,750 (0/2/5% bands).
    assert build(295_000.0, pack)["stamp_duty"] == 4_750.0
    # Band edges: £125,000 → 0; £125,001 → 2 paise-slice; £250,000 → £2,500;
    # £925,000 → £21,250; £1.5m → £63,750; £1,500,001 → £63,750.12 (12% slice).
    assert build(125_000.0, pack)["stamp_duty"] == 0.0
    assert build(250_000.0, pack)["stamp_duty"] == 2_500.0
    assert build(925_000.0, pack)["stamp_duty"] == 36_250.0
    assert build(1_500_000.0, pack)["stamp_duty"] == 93_750.0
    assert build(1_500_001.0, pack)["stamp_duty"] == 93_750.12


def test_uk_alias_resolves_same_pack_as_gb():
    assert cp.resolve_pack("UK").stamp_duty_bands == cp.resolve_pack("GB").stamp_duty_bands


def test_surcharge_and_relief_concessions_not_auto_applied():
    for code in ("GB", "AE"):
        out = cp.build_all_in_cost(1_000_000.0, cp.resolve_pack(code))
        assert any("not auto-applied" in note or "NOT included" in note
                   for note in out["breakdown_notes"])
