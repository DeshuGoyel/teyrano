#!/usr/bin/env bash
set -euo pipefail

echo "=== [Teyrano Boot] Checking database connectivity ==="
python - <<'PY'
import asyncio, os, sys
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

db_url = os.environ.get("DATABASE_URL", "")
if not db_url:
    print("ERROR: DATABASE_URL is not set.", file=sys.stderr)
    sys.exit(1)
# Use the async drivers installed by requirements.txt; no undeclared psycopg2.
if db_url.startswith("postgresql://"):
    db_url = db_url.replace("postgresql://", "postgresql+asyncpg://", 1)
engine = create_async_engine(db_url, pool_pre_ping=True)

async def ping():
    async with engine.connect() as connection:
        await connection.execute(text("SELECT 1"))

async def wait_for_database():
    try:
        for attempt in range(1, 16):
            try:
                await asyncio.wait_for(ping(), timeout=5)
                print("Database connection established.")
                return True
            except Exception as exc:
                # Do not print connection strings, passwords or driver error bodies.
                print(f"Database not ready (attempt {attempt}/15): {type(exc).__name__}")
                if attempt < 15:
                    await asyncio.sleep(2)
        print("ERROR: Database readiness timed out.", file=sys.stderr)
        return False
    finally:
        await engine.dispose()

sys.exit(0 if asyncio.run(wait_for_database()) else 1)
PY

if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
    echo "=== [Teyrano Boot] Upgrading database schema to latest Alembic head ==="
    python -m alembic upgrade head
fi

echo "=== [Teyrano Boot] Starting Gunicorn/Uvicorn Server ==="
exec gunicorn app.main:app \
    --workers "${WEB_CONCURRENCY:-2}" \
    --worker-class uvicorn.workers.UvicornWorker \
    --bind "0.0.0.0:${PORT:-8000}" \
    --access-logfile - \
    --error-logfile - \
    --timeout 120

