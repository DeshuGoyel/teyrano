import json
from typing import Annotated, List, Union
from pydantic import AnyHttpUrl, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

_DEV_SECRET_MARKER = "change-in-production"
# Values shipped in the .env templates. They are long enough to pass a naive
# length check, so a copy-paste deploy would otherwise boot on a public secret.
_PLACEHOLDER_SECRET_PREFIXES = ("REPLACE_", "generate-a-strong", "your-", "changeme")

# R1 (docs/slices/R1.md) gated these; R1b (docs/slices/R1b.md) ships them ON by
# default. They are the knowledge-workspace modules that were never part of the buyer
# MVP. They register their routers when named in LABS_MODULES, whose default is now the
# full set; an operator may still set LABS_MODULES empty to ship the buyer-only surface.
# "invest" and "capital" exist as frontend-only view switches and are deliberately NOT
# valid backend values.
LABS_MODULE_VALUES = ("youtube", "knowledge", "memory", "tasks", "reports", "automations")


class Settings(BaseSettings):
    PROJECT_NAME: str = "Teyrano"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_V1_STR: str = "/api/v1"

    # Security
    SECRET_KEY: str = "teyrano-development-secret-key-change-in-production-min-32-chars-long"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30  # short-lived JWT; sessions live on via refresh tokens
    PASSWORD_RESET_EXPIRE_MINUTES: int = 30  # single-use reset token lifetime
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    ALGORITHM: str = "HS256"

    # Brute-force protection
    LOGIN_MAX_FAILED_ATTEMPTS: int = 5
    LOGIN_LOCKOUT_MINUTES: int = 15

    # Privacy lifecycle (S21). Erasure is only *scheduled* until the grace period
    # ends, so a hijacked session cannot wipe an account on the spot. Export
    # files hold raw PII - including other people's contact details the member
    # collected - so they expire instead of piling up on the object store.
    ACCOUNT_DELETION_GRACE_DAYS: int = 30
    EXPORT_RETENTION_DAYS: int = 7

    # Database
    POSTGRES_SERVER: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_USER: str = "teyrano"
    POSTGRES_PASSWORD: str = "teyrano_secure_dev_password"
    POSTGRES_DB: str = "teyrano_brain"
    DATABASE_URL: str = "postgresql+asyncpg://teyrano:teyrano_secure_dev_password@localhost:5432/teyrano_brain"

    # Redis
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_URL: str = "redis://localhost:6379/0"

    # Storage Backend
    STORAGE_BACKEND: str = "local"  # "local" or "s3"
    LOCAL_STORAGE_DIR: str = "./storage_data"
    S3_ENDPOINT_URL: str = "http://localhost:9000"
    S3_ACCESS_KEY: str = "minioadmin"
    S3_SECRET_KEY: str = "minioadmin"
    S3_BUCKET_NAME: str = "teyrano-documents"
    S3_REGION: str = "us-east-1"

    # AI & Embeddings
    LLM_PROVIDER: str = "mock"  # "mock", "ollama", "openai", "anthropic", "novita"
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OPENAI_API_KEY: str = ""
    ANTHROPIC_API_KEY: str = ""
    # Novita AI is an OpenAI-compatible CHAT endpoint. It is generation-only - Novita
    # exposes no /embeddings, so this key can never back EMBEDDING_PROVIDER. It is a
    # distinct provider (not an "openai" alias) so model_provider records "novita" and
    # a Novita answer is never mislabelled as an OpenAI one (ai-honesty invariant 3).
    NOVITA_API_KEY: str = ""
    NOVITA_BASE_URL: str = "https://api.novita.ai/openai/v1"
    EMBEDDING_PROVIDER: str = "mock"  # "mock", "ollama", "openai"
    EMBEDDING_MODEL: str = "text-embedding-3-small"
    EMBEDDING_DIMENSION: int = 1536

    # Provider model overrides (fall back to per-provider defaults when blank)
    OPENAI_CHAT_MODEL: str = "gpt-4o-mini"
    ANTHROPIC_MODEL: str = "claude-3-5-sonnet-latest"
    NOVITA_CHAT_MODEL: str = "deepseek/deepseek-v4-flash-0731"
    OLLAMA_LLM_MODEL: str = "llama3"
    OLLAMA_EMBED_MODEL: str = "nomic-embed-text"

    # Resilience for live provider calls
    LLM_TIMEOUT_SECONDS: float = 30.0
    EMBEDDING_TIMEOUT_SECONDS: float = 30.0
    PROVIDER_MAX_RETRIES: int = 2  # extra attempts after the first; final failure raises, never fakes

    # Security & CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
        "http://localhost:3002",
        "http://127.0.0.1:3002",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "https://lovable.dev",
    ]
    RATE_LIMIT_PER_MINUTE: int = 100
    AUTH_RATE_LIMIT_PER_MINUTE: int = 10  # stricter window for login/register/refresh
    MAX_UPLOAD_SIZE_BYTES: int = 25 * 1024 * 1024  # 25 MB

    # Webhook Shared Key
    # Env var name keeps the historical N8N_ prefix on purpose: running n8n flows
    # read it, and renaming would break deploys that R1 promised not to break.
    N8N_WEBHOOK_SECRET: str = "teyrano_n8n_secure_webhook_shared_key"

    # Labs modules. Comma or JSON list. R1b ships the full set by default
    # (docs/slices/R1b.md); set it empty to opt out and ship the buyer-only surface.
    # Router registration in app/api/router.py is gated on this; models, services and
    # tests all stay, so disabling a module here hides its routes unchanged.
    # NoDecode: pydantic-settings pre-parses List fields as strict JSON and raises
    # before field validators can run - the comma form ("tasks,reports") must reach
    # assemble_labs_modules as the raw string it documents as valid.
    LABS_MODULES: Annotated[List[str], NoDecode] = list(LABS_MODULE_VALUES)

    # Platform operators. Emails listed here are granted the cross-tenant
    # is_admin flag at registration; empty by default so no one is privileged
    # unless an operator explicitly opts in via environment config.
    BOOTSTRAP_ADMIN_EMAILS: List[str] = []

    # Payment Gateways (Stripe & Razorpay)
    STRIPE_API_KEY: str = ""
    STRIPE_WEBHOOK_SECRET: str = ""
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    RAZORPAY_WEBHOOK_SECRET: str = ""  # separate from KEY_SECRET if configured; falls back to it

    # Communications (WhatsApp & SMS via Twilio & Gupshup)
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_WHATSAPP_NUMBER: str = "+14155238886"
    GUPSHUP_API_KEY: str = ""
    GUPSHUP_APP_NAME: str = "TeyranoAlerts"

    # Public map basemap (S04). The map draws one marker per market from curated
    # centroids; the tiles underneath are supplied by an operator-chosen source so no
    # API key has to live in the repo. Default is OpenStreetMap raster tiles - free, no
    # key, attribution required. Repoint at Google/Mapbox tiles with a keyed provider by
    # setting MAP_TILES_URL (and MAP_ATTRIBUTION) to that provider's template.
    MAP_TILES_URL: str = "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
    MAP_ATTRIBUTION: str = "\u00a9 OpenStreetMap contributors"

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",")]
        elif isinstance(v, str):
            return json.loads(v)
        return v

    @field_validator("BOOTSTRAP_ADMIN_EMAILS", mode="before")
    @classmethod
    def assemble_admin_emails(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            if not v.strip():
                return []
            if v.strip().startswith("["):
                return json.loads(v)
            return [i.strip().lower() for i in v.split(",") if i.strip()]
        return [str(e).strip().lower() for e in (v or [])]

    @field_validator("LABS_MODULES", mode="before")
    @classmethod
    def assemble_labs_modules(cls, v: Union[str, List[str]]) -> List[str]:
        # Same comma-or-JSON tolerance as BOOTSTRAP_ADMIN_EMAILS, plus a hard
        # refusal of unknown names: a typo ("tube") must abort the boot, not
        # silently leave a module the operator believes is enabled switched off.
        if isinstance(v, str):
            raw = v.strip()
            if not raw:
                return []
            items = json.loads(raw) if raw.startswith("[") else [i.strip() for i in raw.split(",") if i.strip()]
        else:
            items = list(v or [])
        cleaned = [str(i).strip().lower() for i in items if str(i).strip()]
        unknown = sorted({i for i in cleaned if i not in LABS_MODULE_VALUES})
        if unknown:
            raise ValueError(
                f"LABS_MODULES contains unknown module(s) {unknown}. Valid values: "
                f"{', '.join(LABS_MODULE_VALUES)}."
            )
        return cleaned

    @field_validator("SECRET_KEY")
    @classmethod
    def guard_production_secret(cls, v: str, info) -> str:
        # Refuse to boot a production instance with the baked-in dev key, an
        # un-edited template placeholder or a weak key; this is the classic JWT
        # forgery footgun.
        env = (info.data.get("ENVIRONMENT") or "development").lower()
        if env == "production":
            placeholder = v.startswith(_PLACEHOLDER_SECRET_PREFIXES)
            if _DEV_SECRET_MARKER in v or placeholder or len(v) < 32:
                raise ValueError(
                    "SECRET_KEY must be a unique, random value of at least 32 "
                    "characters in production - not the development default and "
                    "not an un-edited .env template placeholder."
                )
        return v

    @field_validator("ACCOUNT_DELETION_GRACE_DAYS", "EXPORT_RETENTION_DAYS")
    @classmethod
    def guard_retention_windows(cls, v: int, info) -> int:
        # A negative window is a time machine (eligible in the past, expires
        # before it exists). Zero grace is allowed in development so the erasure
        # path can be exercised without faking clocks; production keeps a real
        # waiting period, because that window is the only defence against a
        # delete triggered by a stolen session.
        if v < 0:
            raise ValueError(f"{info.field_name} cannot be negative.")
        env = (info.data.get("ENVIRONMENT") or "development").lower()
        if env in ("production", "prod") and v < 1:
            raise ValueError(
                f"{info.field_name} must be at least 1 day in production - a zero "
                "window removes the grace period that protects an account from a "
                "hijacked delete request, and expires an export before it can be downloaded."
            )
        return v

    @field_validator("LLM_PROVIDER", "EMBEDDING_PROVIDER")
    @classmethod
    def guard_production_providers(cls, v: str, info) -> str:
        # "mock" is a development provider. For the LLM it returns no answer at all;
        # for embeddings it returns a pseudo-random vector with no semantics, which
        # silently corrupts retrieval while documents still report INDEXED. Refuse to
        # boot a production instance on it rather than ship fake output to customers.
        env = (info.data.get("ENVIRONMENT") or "development").lower()
        if env == "production" and v == "mock":
            raise ValueError(
                f"{info.field_name}=mock is not allowed in production. Configure a real "
                "provider (openai, anthropic or ollama) with its key."
            )
        return v

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="allow",
    )


settings = Settings()
