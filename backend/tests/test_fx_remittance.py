"""Tests for Cross-Border FX Remittance & Escrow Margin Planner (Slice S41)."""
import pytest
from httpx import AsyncClient
from app.schemas.fx_remittance import FxRemittanceRequest
from app.services.fx_remittance import calculate_fx_remittance_plan


def test_aed_to_inr_remittance_calculation():
    req = FxRemittanceRequest(
        source_currency="AED",
        target_currency="INR",
        target_amount=15_000_000.0,  # 1.5 Crore INR
        buyer_residency_country="AE",
        property_country="IN",
    )
    res = calculate_fx_remittance_plan(req)

    assert res.source_currency == "AED"
    assert res.target_currency == "INR"
    assert res.mid_market_rate > 20.0  # Approx 22.68 INR per AED
    assert res.traditional_bank_scenario.total_source_currency_required > res.institutional_desk_scenario.total_source_currency_required
    assert res.estimated_savings_source_curr > 0.0
    assert res.savings_percentage > 2.0  # At least 2% savings over retail bank
    assert len(res.compliance_checklist) >= 3
    assert any("FEMA" in c.title or "FIRC" in c.title for c in res.compliance_checklist)
    assert any("Section 195" in c.title for c in res.compliance_checklist)


def test_usd_to_aed_remittance_dubai_escrow():
    req = FxRemittanceRequest(
        source_currency="USD",
        target_currency="AED",
        target_amount=2_000_000.0,  # 2 Million AED
        buyer_residency_country="US",
        property_country="AE",
    )
    res = calculate_fx_remittance_plan(req)

    assert res.source_currency == "USD"
    assert res.target_currency == "AED"
    assert pytest.approx(res.mid_market_rate, 0.1) == 3.67
    assert res.estimated_savings_source_curr > 0.0
    assert any("DLD Escrow" in c.title for c in res.compliance_checklist)
    assert any("0% Capital Gains" in c.title for c in res.compliance_checklist)


@pytest.mark.asyncio
async def test_fx_remittance_endpoint(async_client: AsyncClient):
    payload = {
        "source_currency": "GBP",
        "target_currency": "INR",
        "target_amount": 10000000.0,
        "buyer_residency_country": "GB",
        "property_country": "IN",
    }
    resp = await async_client.post("/api/v1/calculator/fx-remittance-plan", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["source_currency"] == "GBP"
    assert data["target_currency"] == "INR"
    assert data["estimated_savings_source_curr"] > 0
    assert "traditional_bank_scenario" in data
    assert "institutional_desk_scenario" in data
    assert "non_custodial_escrow_notice" in data
