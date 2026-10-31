"""The Alembic chain must produce the schema the models describe, on SQLite too.

Two failure modes this locks out, both of which have bitten this project:

1. A revision with PostgreSQL-only SQL, which made `alembic upgrade head` die on any
   SQLite database (the dialect CI and local development actually use) while a
   PostgreSQL deployment never noticed.
2. A model column added without a revision - the exact shape of the provenance bug,
   where the code expects `messages.ai_generated` and only `create_all()`-built
   databases ever had it, because create_all never ALTERs an existing table.
"""
import os
import pathlib
import subprocess
import sys
import tempfile

import pytest
from sqlalchemy import inspect
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.database import describe_schema_drift, detect_schema_drift

BACKEND_DIR = pathlib.Path(__file__).resolve().parents[1]

# Running the chain spawns an interpreter and 12 revisions, so do it once per module.
_MIGRATED_DB = None


def _run_migrations(db_path: str) -> subprocess.CompletedProcess:
    env = dict(os.environ)
    env.pop("TEST_DATABASE_URL", None)  # conftest sets it; migrations must use ours
    env["DATABASE_URL"] = f"sqlite+aiosqlite:///{db_path}"
    return subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=str(BACKEND_DIR),
        env=env,
        capture_output=True,
        text=True,
        timeout=600,
    )


def _migrated_db() -> str:
    global _MIGRATED_DB
    if _MIGRATED_DB is None:
        _MIGRATED_DB = os.path.join(tempfile.mkdtemp(prefix="teyrano_migrations_"), "migrated.db")
        result = _run_migrations(_MIGRATED_DB)
        assert result.returncode == 0, (
            f"alembic upgrade head failed on SQLite:\n{result.stdout}\n{result.stderr}"
        )
    return _MIGRATED_DB


@pytest.mark.asyncio
async def test_alembic_upgrade_head_builds_the_model_schema():
    engine = create_async_engine(f"sqlite+aiosqlite:///{_migrated_db()}")
    try:
        drift = await detect_schema_drift(engine)
        assert drift == {}, (
            "the models expect columns the migrations do not create - a revision is "
            f"missing: {describe_schema_drift(drift)}"
        )
    finally:
        await engine.dispose()


@pytest.mark.asyncio
async def test_migrations_leave_the_provenance_columns_present():
    """The columns that make an honest answer survive a reload must exist post-migration."""
    engine = create_async_engine(f"sqlite+aiosqlite:///{_migrated_db()}")

    def columns(sync_conn):
        return {c["name"] for c in inspect(sync_conn).get_columns("messages")}

    try:
        async with engine.connect() as conn:
            present = await conn.run_sync(columns)
    finally:
        await engine.dispose()

    assert {"ai_generated", "model_provider"} <= present
