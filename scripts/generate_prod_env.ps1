# PowerShell cross-platform generator for production environment secrets
$RootEnv = ".env"
$EnvFile = "backend/.env.production"

function Get-RandomHex([int]$bytes) {
    $buffer = New-Object byte[] $bytes
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($buffer)
    return -join ($buffer | ForEach-Object { "{0:x2}" -f $_ })
}

$DbPass = Get-RandomHex 24
$RedisPass = Get-RandomHex 24
$JwtSecret = Get-RandomHex 32
$N8nSecret = Get-RandomHex 32

$RootContent = @"
POSTGRES_USER=teyrano
POSTGRES_PASSWORD=$DbPass
POSTGRES_DB=teyrano
REDIS_PASSWORD=$RedisPass
HTTP_PORT=80
"@

$ProdContent = @"
ENVIRONMENT="production"
DEBUG=False
PROJECT_NAME="Teyrano"
API_V1_STR="/api/v1"

# Security & Passwords
SECRET_KEY="$JwtSecret"
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=30
ALGORITHM="HS256"

# Database & Redis
DATABASE_URL="postgresql+asyncpg://teyrano:$DbPass@postgres:5432/teyrano?sslmode=disable"
REDIS_URL="redis://:$RedisPass@redis:6379/0"

# Storage
STORAGE_BACKEND="local"
LOCAL_STORAGE_DIR="/app/storage_data"

# CORS & Origins
CORS_ORIGINS=["http://localhost","https://teyrano.com","https://www.teyrano.com"]
RATE_LIMIT_PER_MINUTE=120
AUTH_RATE_LIMIT_PER_MINUTE=10
MAX_UPLOAD_SIZE_BYTES=26214400
N8N_WEBHOOK_SECRET="$N8nSecret"

# Privacy lifecycle (S21)
ACCOUNT_DELETION_GRACE_DAYS=30
EXPORT_RETENTION_DAYS=7

# Bootstrap Ops Admin
BOOTSTRAP_ADMIN_EMAILS=["admin@teyrano.com"]
"@

Set-Content -Path $RootEnv -Value $RootContent -Encoding utf8
Set-Content -Path $EnvFile -Value $ProdContent -Encoding utf8
Write-Host "Generated secure $RootEnv and $EnvFile."

