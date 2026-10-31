"""Guard: a database older than the code must be named at boot, not hit at runtime.

``Base.metadata.create_all()`` - which the app and the seed both run - only creates
missing *tables*. It never ALTERs an existing one, so a database that predates a
migration keeps starting up and then fails on the first affected write with a raw
"no such column" database error. That reads like an application bug, and the AI
honesty columns (``messages.ai_generated`` / ``messages.model_provider``) are exactly
the kind of addition that gets silently missed, because a chat message stored without
provenance is the failure this project has already fixed once.
"""
import os
import tempfile

import pytest
import pytest_asyncio
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.database import (
    describe_schema_drift,
    detect_schema_drift,
    enforce_schema_currency,
)

# The pre-012 shape: same table, no provenance columns.
LEGACY_MESSAGES_DDL = """
CREATE TABLE messages (
    id VARCHAR NOT NULL,
    session_id VARCHAR NOT NULL,
    role VARCHAR NOT NULL,
    content VARCHAR NOT NULL,
    feedback VARCHAR,
    created_at DATETIME
)
"""


@pytest_asyncio.fixture
async def legacy_db_engine():
    """A database whose messages table predates revision 012."""
    fd, path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_async_engine(f"sqlite+aiosqlite:///{path}")
    async with engine.begin() as conn:
        await conn.execute(text(LEGACY_MESSAGES_DDL))
    try:
        yield engine
    finally:
        await engine.dispose()
        os.remove(path)


@pytest.mark.asyncio
async def test_drift_names_the_columns_a_migration_added(legacy_db_engine):
    drift = await detect_schema_drift(legacy_db_engine)
    assert drift["messages"] == ["ai_generated", "model_provider"]
    assert "ai_generated" in describe_schema_drift(drift)
    await legacy_db_engine.dispose()


@pytest.mark.asyncio
async def test_an_absent_table_is_not_reported_as_column_drift(legacy_db_engine):
    """create_all adds a whole missing table, so an absent table is not a stale one."""
    drift = await detect_schema_drift(legacy_db_engine)
    assert "users" not in drift  # never created in this fixture


@pytest.mark.asyncio
async def test_it_refuses_to_report_a_healthy_schema_with_no_models_registered(monkeypatch, legacy_db_engine):
    """An empty model registry compares nothing and would claim there is no drift."""
    from sqlalchemy.orm import declarative_base

    import app.core.database as database_module

    monkeypatch.setattr(database_module, "Base", declarative_base())
    with pytest.raises(RuntimeError, match="no models are registered"):
        await database_module.detect_schema_drift(legacy_db_engine)
    await legacy_db_engine.dispose()


@pytest.mark.asyncio
async def test_current_schema_reports_no_drift():
    """The schema create_all builds from the models must satisfy the models.

    If a model grows a column that create_all cannot emit, this fails - which is
    how a developer learns the migration is missing before a user does.
    """
    from app.core.database import engine as app_engine

    drift = await detect_schema_drift(app_engine)
    assert drift == {}, f"unexpected schema drift: {describe_schema_drift(drift)}"


@pytest.mark.asyncio
async def test_development_boots_with_an_error_that_names_the_fix(legacy_db_engine, caplog):
    with caplog.at_level("ERROR", logger="teyrano"):
        drift = await enforce_schema_currency(legacy_db_engine, "development")
    assert drift["messages"] == ["ai_generated", "model_provider"]  # reported, not swallowed
    assert "alembic upgrade head" in caplog.text
    await legacy_db_engine.dispose()


@pytest.mark.asyncio
@pytest.mark.parametrize("env", ["production", "prod", "PRODUCTION"])
async def test_production_refuses_to_boot_on_a_stale_schema(legacy_db_engine, env):
    """Better a deploy that stops than one that 500s on every chat message."""
    with pytest.raises(RuntimeError, match="alembic upgrade head"):
        await enforce_schema_currency(legacy_db_engine, env)
    await legacy_db_engine.dispose()


@pytest.mark.asyncio
async def test_lifespan_boots_clean_and_production_failure_is_not_swallowed(monkeypatch):
    """The boot guard is actually wired into startup, and its RuntimeError survives."""
    import app.main as main_module

    calls = []

    async def fake_enforce(bind_engine, environment):
        calls.append(environment)
        if environment == "production":
            raise RuntimeError("Database schema is behind the code - run `alembic upgrade head`.")
        return {}

    monkeypatch.setattr(main_module, "enforce_schema_currency", fake_enforce)
    monkeypatch.setattr(main_module.settings, "ENVIRONMENT", "development")
    async with main_module.lifespan(main_module.app):
        pass
    assert calls == ["development"]

    calls.clear()
    monkeypatch.setattr(main_module.settings, "ENVIRONMENT", "production")
    with pytest.raises(RuntimeError, match="alembic upgrade head"):
        async with main_module.lifespan(main_module.app):
            pass
