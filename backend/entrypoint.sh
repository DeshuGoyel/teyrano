#!/usr/bin/env bash
set -euo pipefail

echo "=== [Teyrano Boot] Checking database connectivity ==="
python - <<'PY'
import os, sys, time
from sqlalchemy import create_engine, text

db_url = os.environ.get("DATABASE_URL", "")
if not db_url:
    print("ERROR: DATABASE_URL is not set.", file=sys.stderr)
    sys.exit(1)

# Ensure standard postgresql:// for sync pre-ping
sync_url = db_url.replace("postgresql+asyncpg://", "postgresql://")
engine = create_engine(sync_url, pool_pre_ping=True)

for attempt in range(1, 31):
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        print("Database connection established.")
        break
    except Exception as exc:
        print(f"Waiting for database (attempt {attempt}/30): {exc}")
        time.sleep(2)
else:
    print("ERROR: Could not connect to database after 30 attempts.", file=sys.stderr)
    sys.exit(1)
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

