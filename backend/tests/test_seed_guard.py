"""Guard: the demo seed must never run against a production database.

``run_seed`` provisions known weak-password accounts (Password123!) and a fully
pre-paid enterprise workspace. Running it in prod would hand out working logins
and a free top tier, so it must refuse loudly instead of trusting the operator.
"""
import pytest

from app.seeds import seed_data


@pytest.mark.asyncio
@pytest.mark.parametrize("env", ["production", "prod", "PRODUCTION"])
async def test_seed_refuses_in_production(monkeypatch, env):
    monkeypatch.setattr(seed_data.settings, "ENVIRONMENT", env)
    with pytest.raises(RuntimeError, match="production"):
        await seed_data.run_seed()
