"""Production boot guards.

A deployment must not be able to start in production on a template secret, on the
development mock providers, or on any baked dev default / un-edited template value
for the database, webhooks, storage, AI keys, payments or comms. All of these used
to fail silently *later*, as fake output or a confusing 401; now they fail at import
time, which is the only honest place to fail.
"""
import pytest
from pydantic import ValidationError

from app.core.config import Settings

_STRONG_SECRET = "a" * 48


def _settings(**kwargs) -> Settings:
    """A Settings built only from the kwargs under test.

    Without `_env_file=None` the developer's local backend/.env leaks into every
    construction (dotenv beats defaults, loses only to kwargs), so a field the test
    never names - e.g. STRIPE_WEBHOOK_SECRET="" in .env - is judged as if the
    deployment set it. The guard tests must see exactly the config they describe.
    """
    return Settings(_env_file=None, **kwargs)


def _prod(**overrides):
    base = {
        "ENVIRONMENT": "production",
        "DEBUG": False,
        "DEMO_MODE": False,
        "SECRET_KEY": _STRONG_SECRET,
        "LLM_PROVIDER": "openai",
        "EMBEDDING_PROVIDER": "openai",
        "OPENAI_API_KEY": "sk-real-looking-value",
        # A deploy that boots these days must also carry a real DB URL and webhook
        # key; the guard tests override one field at a time from this valid base.
        "DATABASE_URL": "postgresql+asyncpg://teyrano:real-pw@ep-x-pooler.neon.tech:5432/teyrano?sslmode=require",
        "POSTGRES_PASSWORD": "real-pw",
        "N8N_WEBHOOK_SECRET": "random-webhook-key-value",
        "CORS_ORIGINS": ["https://app.example.com"],
        # The OSM raster default is development-only (its usage policy forbids
        # production traffic), so a valid production base names a provider.
        "MAP_TILES_URL": "https://tiles.example-provider.com/{z}/{x}/{y}.png",
    }
    base.update(overrides)
    return _settings(**base)


def test_production_refuses_the_development_default_secret():
    with pytest.raises(ValidationError, match="SECRET_KEY"):
        _prod(SECRET_KEY="teyrano-development-secret-key-change-in-production-min-32-chars-long")


def test_production_refuses_an_un_edited_template_placeholder():
    # Long enough to pass a naive length check, and shipped in .env.example - which is
    # precisely why a copy-paste deploy must not boot on it.
    for placeholder in (
        "generate-a-strong-32-character-secret-key-for-jwt",
        "REPLACE_WITH_A_RANDOM_SECRET_KEY_32_CHARS",
    ):
        with pytest.raises(ValidationError, match="SECRET_KEY"):
            _prod(SECRET_KEY=placeholder)


def test_production_refuses_a_short_secret():
    with pytest.raises(ValidationError, match="at least 32"):
        _prod(SECRET_KEY="too-short-secret")


def test_production_accepts_a_real_secret():
    assert _prod().SECRET_KEY == _STRONG_SECRET


def test_prod_alias_enforces_the_same_secret_and_provider_guards():
    with pytest.raises(ValidationError, match="SECRET_KEY"):
        _prod(ENVIRONMENT="prod", SECRET_KEY="teyrano-development-secret-key-change-in-production-min-32-chars-long")
    with pytest.raises(ValidationError, match="LLM_PROVIDER=mock"):
        _prod(ENVIRONMENT="prod", LLM_PROVIDER="mock")


def test_production_refuses_debug_demo_and_registration_admin_bootstrap():
    with pytest.raises(ValidationError, match="DEBUG must be false"):
        _prod(DEBUG=True)
    with pytest.raises(ValidationError, match="DEMO_MODE"):
        _prod(DEMO_MODE=True)
    with pytest.raises(ValidationError, match="BOOTSTRAP_ADMIN_EMAILS"):
        _prod(BOOTSTRAP_ADMIN_EMAILS=["ops@example.com"])


def test_production_rejects_wildcard_and_local_cors_origins():
    for origins in (["*"], ["http://localhost:5173"], ["http://127.0.0.1:8000"]):
        with pytest.raises(ValidationError, match="CORS_ORIGINS"):
            _prod(CORS_ORIGINS=origins)


def test_production_refuses_mock_providers():
    for field in ("LLM_PROVIDER", "EMBEDDING_PROVIDER"):
        with pytest.raises(ValidationError, match=f"{field}=mock"):
            _prod(**{field: "mock"})


def test_development_may_run_on_mock_providers():
    s = _settings(
        ENVIRONMENT="development",
        LLM_PROVIDER="mock",
        EMBEDDING_PROVIDER="mock",
        SECRET_KEY="teyrano-development-secret-key-change-in-production-min-32-chars-long",
    )
    assert s.LLM_PROVIDER == "mock"


# ── External integrations: the rest of the fail-fast boot (docs/LAUNCH_READINESS.md) ──
# Each guard mirrors the shape of a real copy-paste deploy: the field left at the
# dev default or the template placeholder, everything else a valid production base.


def test_production_refuses_sqlite_database_url():
    with pytest.raises(ValidationError, match="SQLite"):
        _prod(DATABASE_URL="sqlite+aiosqlite:///./teyrano_dev.db")


def test_production_refuses_the_baked_development_db_password():
    with pytest.raises(ValidationError, match="development"):
        _prod(DATABASE_URL="postgresql+asyncpg://teyrano:teyrano_secure_dev_password@db.internal:5432/teyrano")
    with pytest.raises(ValidationError, match="POSTGRES_PASSWORD"):
        _prod(POSTGRES_PASSWORD="teyrano_secure_dev_password")


def test_production_refuses_the_baked_webhook_secret():
    with pytest.raises(ValidationError, match="N8N_WEBHOOK_SECRET"):
        _prod(N8N_WEBHOOK_SECRET="teyrano_n8n_secure_webhook_shared_key")
    with pytest.raises(ValidationError, match="N8N_WEBHOOK_SECRET"):
        _prod(N8N_WEBHOOK_SECRET="")


def test_production_refuses_placeholder_s3_credentials_when_storage_is_s3():
    for field, dev_value in (("S3_ACCESS_KEY", "minioadmin"), ("S3_SECRET_KEY", "your_r2_secret_key")):
        with pytest.raises(ValidationError, match="STORAGE_BACKEND=s3"):
            _prod(STORAGE_BACKEND="s3", **{field: dev_value})


def test_production_may_leave_local_storage_configured_off():
    # s3 credentials are only checked when the backend actually claims s3; "local"
    # needs no credentials at all, which the .env templates document.
    assert _prod(STORAGE_BACKEND="local").STORAGE_BACKEND == "local"


def test_production_refuses_a_placeholder_key_for_the_selected_ai_provider():
    for field, key_field, placeholder in (
        ("LLM_PROVIDER", "OPENAI_API_KEY", "sk-proj-..."),
        ("LLM_PROVIDER", "ANTHROPIC_API_KEY", "sk-ant-..."),
        ("LLM_PROVIDER", "NOVITA_API_KEY", "REPLACE"),
        ("EMBEDDING_PROVIDER", "OPENAI_API_KEY", ""),
    ):
        provider = {"OPENAI_API_KEY": "openai", "ANTHROPIC_API_KEY": "anthropic", "NOVITA_API_KEY": "novita"}[key_field]
        overrides = {field: provider, key_field: placeholder}
        if field == "EMBEDDING_PROVIDER":
            overrides["LLM_PROVIDER"] = "anthropic"
            overrides["ANTHROPIC_API_KEY"] = "an-real-looking-value"
        with pytest.raises(ValidationError, match=key_field):
            _prod(**overrides)


def test_production_refuses_template_payment_and_comms_values():
    # Copy-pasting the .env.production.example placeholders must abort the boot;
    # leaving the same field blank is the honest "integration not configured" mode.
    for field, placeholder in (
        ("STRIPE_API_KEY", "sk_live_..."),
        ("STRIPE_WEBHOOK_SECRET", "whsec_..."),
        ("RAZORPAY_KEY_ID", "rzp_live_..."),
        ("RAZORPAY_KEY_SECRET", "REPLACE"),
        ("TWILIO_ACCOUNT_SID", "AC..."),
        ("TWILIO_AUTH_TOKEN", "your_twilio_auth_token"),
        ("GUPSHUP_API_KEY", "your_gupshup_api_key"),
    ):
        with pytest.raises(ValidationError, match=field):
            _prod(**{field: placeholder})


def test_production_refuses_the_twilio_sandbox_pair():
    # These values are genuine Twilio test credentials - they pass a naive
    # "is it blank" check but deliver nothing to a real customer.
    with pytest.raises(ValidationError, match="TWILIO_ACCOUNT_SID"):
        _prod(TWILIO_ACCOUNT_SID="AC__TEST___sid_that_looks_real")
    with pytest.raises(ValidationError, match="TWILIO_WHATSAPP_NUMBER"):
        _prod(TWILIO_ACCOUNT_SID="AC0realaccountsid", TWILIO_WHATSAPP_NUMBER="+14155238886")


def test_production_refuses_the_public_osm_tile_default():
    # OSM's tile usage policy prohibits production traffic; booting on the dev
    # default would breach it silently instead of forcing the operator choice.
    with pytest.raises(ValidationError, match="MAP_TILES_URL"):
        _prod(MAP_TILES_URL="https://tile.openstreetmap.org/{z}/{x}/{y}.png")


def test_production_allows_blank_payments_and_comms():
    # "Not configured" is an honest operating mode; the code paths refuse rather
    # than report delivered (communications.py, payments.py simulated mode).
    s = _prod()
    assert s.STRIPE_API_KEY == "" and s.TWILIO_ACCOUNT_SID == ""


def test_production_accepts_a_fully_configured_stack():
    s = _prod(
        STRIPE_API_KEY="sk_live_realinstancekey",
        STRIPE_WEBHOOK_SECRET="whsec_realsecretvalue",
        TWILIO_ACCOUNT_SID="AC12realaccountsid",
        SENTRY_DSN="https://public@sentry.example.com/1",
    )
    assert s.ENVIRONMENT == "production"


def test_production_requires_gateway_credentials_to_be_configured_in_pairs():
    with pytest.raises(ValidationError, match="STRIPE_API_KEY and STRIPE_WEBHOOK_SECRET"):
        _prod(STRIPE_API_KEY="sk_live_realinstancekey")
    with pytest.raises(ValidationError, match="RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET"):
        _prod(RAZORPAY_KEY_ID="rzp_live_realkey")


def test_storage_backend_rejects_unknown_values():
    with pytest.raises(ValidationError, match="STORAGE_BACKEND must be either"):
        _settings(STORAGE_BACKEND="local_with_s3_fallback")


def test_sentry_dsn_defaults_off_without_breaking_the_boot():
    s = _settings(ENVIRONMENT="development")
    assert s.SENTRY_DSN == ""
