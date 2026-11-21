"""Tests for construction-linked payment schedules & price benchmarks (Slice S39)."""
import pytest
from httpx import AsyncClient

from app.schemas.financial_schedules import (
    PaymentScheduleRequest,
    PriceBenchmarkRequest,
)
from app.services.financial_schedules import (
    calculate_payment_schedule,
    compute_price_benchmark,
)


def test_standard_clp_schedule_calculation():
    req = PaymentScheduleRequest(
        total_price=10_000_000.0,
        currency="INR",
        plan_type="standard_clp",
        country_code="IN",
        state_code="MH",
        construction_stage="under_construction",
        possession_months=36,
    )
    res = calculate_payment_schedule(req)

    assert res.plan_type == "standard_clp"
    assert len(res.milestones) == 10
    total_pct = sum(m.percentage for m in res.milestones)
    assert pytest.approx(total_pct, 0.01) == 100.0

    # For under construction in India, 5% GST is applied to base
    assert res.total_base_price == 10_000_000.0
    assert pytest.approx(res.total_statutory_gst, 1.0) == 500_000.0
    assert pytest.approx(res.total_milestone_payable, 1.0) == 10_500_000.0

    last_milestone = res.milestones[-1]
    assert last_milestone.cumulative_percentage == 100.0
    assert pytest.approx(last_milestone.cumulative_total, 1.0) == 10_500_000.0
    assert last_milestone.estimated_timeline_month == 36


def test_possession_linked_schedule():
    req = PaymentScheduleRequest(
        total_price=2_000_000.0,
        currency="AED",
        plan_type="possession_linked_20_80",
        country_code="AE",
        construction_stage="under_construction",
        possession_months=24,
    )
    res = calculate_payment_schedule(req)

    assert len(res.milestones) == 3
    assert res.milestones[0].percentage == 20.0
    assert res.milestones[1].percentage == 40.0
    assert res.milestones[2].percentage == 40.0
    assert sum(m.percentage for m in res.milestones) == 100.0
    # In UAE, statutory residential purchase GST is 0%
    assert res.total_statutory_gst == 0.0
    assert res.total_milestone_payable == 2_000_000.0


def test_ready_property_lump_sum():
    req = PaymentScheduleRequest(
        total_price=8_000_000.0,
        currency="INR",
        plan_type="ready_lump_sum",
        country_code="IN",
        construction_stage="ready",
    )
    res = calculate_payment_schedule(req)

    assert len(res.milestones) == 3
    assert res.milestones[0].percentage == 10.0
    assert res.milestones[1].percentage == 10.0
    assert res.milestones[2].percentage == 80.0
    # Ready-to-move in India has 0% GST
    assert res.total_statutory_gst == 0.0


def test_price_benchmark_dubai_downtown():
    req = PriceBenchmarkRequest(
        asking_price=2_915_000.0,
        built_up_sqft=1100.0,
        city="Dubai",
        submarket="Downtown Dubai",
        currency="AED",
    )
    res = compute_price_benchmark(req)

    # 2,915,000 / 1100 = 2650.0 AED/sqft, exactly equal to Downtown median
    assert res.city == "Dubai"
    assert res.submarket == "Downtown Dubai"
    assert res.asking_price_per_sqft == 2650.0
    assert res.submarket_registry_median_sqft == 2650.0
    assert res.premium_vs_registry_pct == 0.0
    assert res.valuation_status == "at_market"
    assert len(res.historical_trend_3yr) >= 3


def test_price_benchmark_below_market():
    req = PriceBenchmarkRequest(
        asking_price=10_000_000.0,
        built_up_sqft=200.0,  # 50,000 / sqft in Bandra West (median 58,000)
        city="Mumbai",
        submarket="Bandra West",
        currency="INR",
    )
    res = compute_price_benchmark(req)

    assert res.asking_price_per_sqft == 50000.0
    assert res.submarket_registry_median_sqft == 58000.0
    assert res.premium_vs_registry_pct < 0.0
    assert res.valuation_status == "below_market"


@pytest.mark.asyncio
async def test_calculator_api_payment_schedule_endpoint(async_client: AsyncClient):
    payload = {
        "total_price": 5000000,
        "currency": "INR",
        "plan_type": "standard_clp",
        "country_code": "IN",
        "construction_stage": "under_construction",
    }
    resp = await async_client.post("/api/v1/calculator/payment-schedule", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["plan_type"] == "standard_clp"
    assert len(data["milestones"]) == 10
    assert data["total_base_price"] == 5000000.0


@pytest.mark.asyncio
async def test_calculator_api_price_benchmark_endpoint(async_client: AsyncClient):
    payload = {
        "asking_price": 2000000,
        "built_up_sqft": 1000,
        "city": "Dubai",
        "submarket": "Business Bay",
        "currency": "AED",
    }
    resp = await async_client.post("/api/v1/calculator/price-benchmark", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["city"] == "Dubai"
    assert data["asking_price_per_sqft"] == 2000.0
    assert "historical_trend_3yr" in data
