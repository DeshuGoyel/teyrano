import logging
import os
from typing import AsyncGenerator, Dict, List
from sqlalchemy import inspect
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from app.core.config import settings

# Engine setup
DATABASE_URL = os.getenv("TEST_DATABASE_URL", settings.DATABASE_URL)

engine_kwargs = {
    "echo": settings.DEBUG and settings.ENVIRONMENT == "development",
    "future": True,
}
if "sqlite" in DATABASE_URL:
    engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    engine_kwargs["pool_pre_ping"] = True

engine = create_async_engine(DATABASE_URL, **engine_kwargs)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

Base = declarative_base()


def _missing_columns(sync_conn, metadata) -> Dict[str, List[str]]:
    """Columns the models declare but the database does not have, per table."""
    inspector = inspect(sync_conn)
    existing = set(inspector.get_table_names())
    drift: Dict[str, List[str]] = {}
    for table_name, table in metadata.tables.items():
        if table_name not in existing:
            continue  # absent table: create_all adds it whole, so nothing is stale
        present = {column["name"] for column in inspector.get_columns(table_name)}
        absent = sorted(c.name for c in table.columns if c.name not in present)
        if absent:
            drift[table_name] = absent
    return drift


async def detect_schema_drift(bind_engine) -> Dict[str, List[str]]:
    """Report tables whose columns are behind the models.

    create_all() only creates missing tables - it never ALTERs an existing one. So a
    database that predates a migration keeps running and then fails on the first write
    with an opaque "no such column" error, which looks like an application bug.
    """
    if not Base.metadata.tables:
        # An empty model registry would compare nothing and report a healthy schema.
        # Import the package so every mapper registers, and refuse rather than guess.
        import app.models  # noqa: F401
    if not Base.metadata.tables:
        raise RuntimeError(
            "cannot verify schema currency: no models are registered on Base.metadata"
        )
    async with bind_engine.connect() as conn:
        return await conn.run_sync(_missing_columns, Base.metadata)


def describe_schema_drift(drift: Dict[str, List[str]]) -> str:
    return "; ".join(f"{table}: {', '.join(columns)}" for table, columns in sorted(drift.items()))


def describe_database_target(bind_engine) -> str:
    """Where this process actually talks, with any password masked.

    Logged at boot because a mis-set DATABASE_URL is invisible otherwise: a relative
    SQLite path resolves against whatever directory started the server, and SQLAlchemy
    escapes a Windows drive letter in the URL, so the process silently opens a
    *different* - usually empty - database. Every user in that state reads as "invalid
    email or password", which points the investigation at the wrong system entirely.
    """
    return bind_engine.url.render_as_string(hide_password=True)


async def enforce_schema_currency(bind_engine, environment: str) -> Dict[str, List[str]]:
    """Fail loudly when the database is behind the code instead of failing later.

    Returns the drift it found. In development it logs the remediation; in
    production it raises, because serving traffic from a schema the models do not
    understand turns every affected write into a 500 that looks like an app bug.
    """
    drift = await detect_schema_drift(bind_engine)
    if drift:
        message = (
            "Database schema is behind the code - missing columns "
            f"[{describe_schema_drift(drift)}]. create_all() does not ALTER existing "
            "tables; run `alembic upgrade head`."
        )
        if (environment or "").lower() in ("production", "prod"):
            raise RuntimeError(message)
        logging.getLogger("teyrano").error(message)
    return drift


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Dependency that yields an async database session."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
