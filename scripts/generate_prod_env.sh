#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="backend/.env.production"
ROOT_ENV=".env"

DB_PASS=$(openssl rand -hex 24)
REDIS_PASS=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -hex 32)
N8N_SECRET=$(openssl rand -hex 32)

cat > "${ROOT_ENV}" <<EOF
POSTGRES_USER=teyrano
POSTGRES_PASSWORD=${DB_PASS}
POSTGRES_DB=teyrano
REDIS_PASSWORD=${REDIS_PASS}
HTTP_PORT=80
EOF

cat > "${ENV_FILE}" <<EOF
ENVIRONMENT="production"
DEBUG=False
PROJECT_NAME="Teyrano"
API_V1_STR="/api/v1"

# Security & Passwords
SECRET_KEY="${JWT_SECRET}"
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=30
ALGORITHM="HS256"

# Database & Redis
DATABASE_URL="postgresql+asyncpg://teyrano:${DB_PASS}@postgres:5432/teyrano?sslmode=disable"
REDIS_URL="redis://:${REDIS_PASS}@redis:6379/0"

# Storage
STORAGE_BACKEND="local"
LOCAL_STORAGE_DIR="/app/storage_data"

# CORS & Origins
CORS_ORIGINS=["http://localhost","https://teyrano.com","https://www.teyrano.com"]
RATE_LIMIT_PER_MINUTE=120
AUTH_RATE_LIMIT_PER_MINUTE=10
MAX_UPLOAD_SIZE_BYTES=26214400
N8N_WEBHOOK_SECRET="${N8N_SECRET}"

# Privacy lifecycle (S21)
ACCOUNT_DELETION_GRACE_DAYS=30
EXPORT_RETENTION_DAYS=7

# Bootstrap Ops Admin
BOOTSTRAP_ADMIN_EMAILS=["admin@teyrano.com"]
EOF

chmod 600 "${ENV_FILE}" "${ROOT_ENV}" 2>/dev/null || true
echo "Generated secure ${ROOT_ENV} and ${ENV_FILE}."

