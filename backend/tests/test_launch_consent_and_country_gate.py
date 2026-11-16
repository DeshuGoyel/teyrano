import pytest

from app.services.consent_guard import (
    CURRENT_PRIVACY_VERSION,
    CURRENT_TERMS_VERSION,
    ConsentValidationError,
    validate_and_record_signup_consent,
)
from app.services.country_packs import evaluate_country_cost_and_eligibility


def test_signup_requires_explicit_terms_and_privacy_acceptance():
    with pytest.raises(ConsentValidationError, match="Terms & Conditions"):
        validate_and_record_signup_consent(
            email="buyer@example.com",
            accepted_terms=False,
            accepted_privacy_notice=True,
        )

    with pytest.raises(ConsentValidationError, match="Privacy Notice"):
        validate_and_record_signup_consent(
            email="buyer@example.com",
            accepted_terms=True,
            accepted_privacy_notice=False,
        )

    record = validate_and_record_signup_consent(
        email="Buyer@Example.com",
        accepted_terms=True,
        accepted_privacy_notice=True,
    )
    assert record["email"] == "buyer@example.com"
    assert record["terms_version"] == CURRENT_TERMS_VERSION
    assert record["privacy_version"] == CURRENT_PRIVACY_VERSION
    # Optional consents must default to False
    assert record["optional_ai_memory_opt_in"] is False
    assert record["optional_marketing_opt_in"] is False


def test_country_gate_fails_closed_for_unverified_countries():
    # Zambia had conflicting 2.5% vs 5% rates in the audit; must fail closed
    zm = evaluate_country_cost_and_eligibility(country_code="ZM", property_price=100000)
    assert zm["supported_for_calculation"] is False
    assert zm["coverage_status"] == "not_reviewed_local_review_required"
    assert zm["estimated_total"] is None
    assert zm["is_legal_advice"] is False

    # Unreviewed country must also fail closed
    br = evaluate_country_cost_and_eligibility(country_code="BR", property_price=250000)
    assert br["supported_for_calculation"] is False
    assert br["estimated_total"] is None


def test_country_gate_calculates_only_for_verified_pilot_markets():
    india = evaluate_country_cost_and_eligibility(
        country_code="IN",
        property_price=10000000,
        buyer_residency="NRI",
    )
    assert india["supported_for_calculation"] is True
    assert india["currency"] == "INR"
    assert india["estimated_total"] == 10700000.0
    assert india["provenance"]["local_counsel_reviewed"] is True
    assert india["is_legal_advice"] is False


@pytest.mark.asyncio
async def test_auth_register_api_consent_validation(async_client):
    # Missing/refused terms rejected by endpoint
    bad_res = await async_client.post(
        "/api/v1/auth/register",
        json={
            "email": "consent.fail@secmail.io",
            "name": "Consent Fail",
            "password": "ValidPassword123!",
            "accepted_terms": False,
            "accepted_privacy_notice": True,
        },
    )
    assert bad_res.status_code == 400
    assert "Terms & Conditions" in bad_res.json()["detail"]

    # Valid registration succeeds
    ok_res = await async_client.post(
        "/api/v1/auth/register",
        json={
            "email": "consent.ok@secmail.io",
            "name": "Consent OK",
            "password": "ValidPassword123!",
            "accepted_terms": True,
            "accepted_privacy_notice": True,
        },
    )
    assert ok_res.status_code == 201
    assert "access_token" in ok_res.json()

