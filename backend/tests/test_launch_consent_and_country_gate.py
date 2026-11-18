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


@pytest.mark.parametrize('country', ['IN', 'AE'])
def test_country_gate_does_not_invent_local_counsel_review(country):
    result = evaluate_country_cost_and_eligibility(country_code=country, property_price=10000000)
    assert result['supported_for_calculation'] is False
    assert result['estimated_total'] is None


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



@pytest.mark.asyncio
async def test_register_omitted_consent_is_rejected_without_account(async_client):
    response = await async_client.post('/api/v1/auth/register', json={
        'email': 'omitted@example.com', 'name': 'No consent', 'password': 'StrongPass123!'})
    assert response.status_code == 400
    login = await async_client.post('/api/v1/auth/login', json={
        'email': 'omitted@example.com', 'password': 'StrongPass123!'})
    assert login.status_code == 401
