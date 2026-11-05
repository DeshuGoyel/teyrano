"""Production boot guards.

A deployment must not be able to start in production on a template secret or on the
development mock providers. Both used to fail silently *later*, as fake output; now
they fail at import time, which is the only honest place to fail.
"""
import pytest
from pydantic import ValidationError

from app.core.config import Settings

_STRONG_SECRET = "a" * 48


def _prod(**overrides):
    base = {
        "ENVIRONMENT": "production",
        "SECRET_KEY": _STRONG_SECRET,
        "LLM_PROVIDER": "openai",
        "EMBEDDING_PROVIDER": "openai",
        "OPENAI_API_KEY": "sk-real-looking-value",
    }
    base.update(overrides)
    return Settings(**base)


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


def test_production_refuses_mock_providers():
    for field in ("LLM_PROVIDER", "EMBEDDING_PROVIDER"):
        with pytest.raises(ValidationError, match=f"{field}=mock"):
            _prod(**{field: "mock"})


def test_development_may_run_on_mock_providers():
    s = Settings(
        ENVIRONMENT="development",
        LLM_PROVIDER="mock",
        EMBEDDING_PROVIDER="mock",
        SECRET_KEY="teyrano-development-secret-key-change-in-production-min-32-chars-long",
    )
    assert s.LLM_PROVIDER == "mock"
