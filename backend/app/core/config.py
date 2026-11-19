import json
from typing import Annotated, List, Optional, Union, Literal
from urllib.parse import urlsplit
from pydantic import AnyHttpUrl, Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

_DEV_SECRET_MARKER = "change-in-production"
# Values shipped in the .env templates. They are long enough to pass a naive
# length check, so a copy-paste deploy would otherwise boot on a public secret.
_PLACEHOLDER_SECRET_PREFIXES = ("REPLACE", "generate-a-strong", "your-", "your_", "changeme")
# Key-shaped template values from the env templates ("sk-proj-...") and the literal
# dev defaults baked into the Settings class below. Same rule: a shipped or baked
# value is public, so production must refuse it at boot, not discover it at first use.
_UNCONFIGURED_VALUES = _PLACEHOLDER_SECRET_PREFIXES + (
    "CHANGE_ME", "sk-proj-...", "sk-ant-...", "whsec_...", "rzp_live_...", "sk_live_...", "AC...",
)
# The defaults this module ships for local development. They are in any readable
# copy of the repo, which makes them not secrets.
_DEV_DB_PASSWORD = "teyrano_secure_dev_password"
_DEV_WEBHOOK_SECRET = "teyrano_n8n_secure_webhook_shared_key"
_DEV_S3_CREDENTIAL = "minioadmin"
# Twilio's documented test credentials: an "AC" SID without "__TEST___" is a real
# account, and +14155238886 is the sandbox number that cannot reach a real lead.
_TWILIO_TEST_SID_PREFIX = "AC__TEST___"
_TWILIO_SANDBOX_NUMBER = "+14155238886"


def _is_placeholder(value: str) -> bool:
    """True for a template placeholder or dev-default value (blank excluded).

    Mirrors llm_adapter._key_configured: an un-edited template key counts as
    unconfigured, so production refuses it at boot instead of burning a request
    on a guaranteed 401 (honesty contract rule 8). Any value ending in "..." is
    the env templates' shape for "fill me in" and never a real credential.
    Blank means "not configured", which is its own honest mode - callers decide
    whether it is allowed (payments/comms may be blank; webhook auth may not)."""
    v = (value or "").strip()
    return (
        bool(v)
        and (v.endswith("...") or v.startswith(_UNCONFIGURED_VALUES) or v in _UNCONFIGURED_VALUES)
    )


def _provider_key_missing(value: str) -> bool:
    """True when a *selected* provider has no usable key: blank or a placeholder.

    Different from payments/comms, where blank is an honest "not configured" mode.
    If an operator explicitly names LLM_PROVIDER=openai, leaving its key blank is a
    misconfiguration, not a mode - the adapter would raise on the first request, so
    boot refuses it here (mirrors llm_adapter._key_configured, which also fails blank)."""
    return (not (value or "").strip()) or _is_placeholder(value)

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
    # Simulated payment-adjacent actions (including wallet credit grants) are
    # available only when an operator explicitly marks this instance as a demo.
    DEMO_MODE: bool = False
    API_V1_STR: str = "/api/v1"

    # Security
    SECRET_KEY: str = "teyrano-development-secret-key-change-in-production-min-32-chars-long"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30  # short-lived JWT; sessions live on via refresh tokens
    PASSWORD_RESET_EXPIRE_MINUTES: int = 30  # single-use reset token lifetime
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    # Optional real SMTP transport; blank means recovery email is unavailable.
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = ""
    SMTP_TLS_MODE: Literal["starttls", "ssl"] = "starttls"
    PASSWORD_RESET_URL: str = ""

    @property
    def smtp_configured(self) -> bool:
        return all((self.SMTP_HOST, self.SMTP_USERNAME, self.SMTP_PASSWORD, self.SMTP_FROM, self.PASSWORD_RESET_URL))

    @model_validator(mode="after")
    def validate_smtp_configuration(self):
        if not 1 <= self.SMTP_PORT <= 65535:
            raise ValueError("SMTP_PORT must be between 1 and 65535")
        if self.SMTP_HOST:
            if not self.smtp_configured:
                raise ValueError("SMTP_HOST requires SMTP_USERNAME, SMTP_PASSWORD, SMTP_FROM and PASSWORD_RESET_URL")
            from email_validator import validate_email
            validate_email(self.SMTP_FROM, check_deliverability=False)
            target = urlsplit(self.PASSWORD_RESET_URL)
            if target.scheme not in ("https", "http") or not target.netloc or target.username or target.password:
                raise ValueError("PASSWORD_RESET_URL must be a public HTTP(S) URL without credentials")
            if target.fragment != "/reset-password":
                raise ValueError("PASSWORD_RESET_URL must target the console #/reset-password fragment")
            if self.ENVIRONMENT.lower() in ("production", "prod"):
                if target.scheme != "https" or target.hostname in ("localhost", "127.0.0.1"):
                    raise ValueError("PASSWORD_RESET_URL must use public HTTPS in production")
                if _is_placeholder(self.SMTP_PASSWORD):
                    raise ValueError("SMTP_PASSWORD cannot be a template placeholder in production")
        return self
    ALGORITHM: str = "HS256"

    # Brute-force protection
    LOGIN_MAX_FAILED_ATTEMPTS: int = 5
    LOGIN_LOCKOUT_MINUTES: int = 15
    # Optional Google OpenID Connect. All four values are required before the
    # provider is advertised; secrets remain server-side and blank is disabled.
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""
    GOOGLE_REDIRECT_URI: str = ""
    GOOGLE_FRONTEND_URL: str = ""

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
    REDIS_HOST: Optional[str] = "localhost"
    REDIS_PORT: int = 6379
    REDIS_URL: Optional[str] = None

    # Private Supabase is opt-in; S3 remains an unsupported, fail-closed selection.
    STORAGE_BACKEND: str = "local"  # local | supabase | s3 (unsupported)
    SUPABASE_URL: str = ""
    SUPABASE_STORAGE_BUCKET: str = "teyrano-private"
    SUPABASE_SERVICE_ROLE_KEY: str = Field(default="", repr=False)

    @model_validator(mode="after")
    def validate_private_storage(self):
        if self.STORAGE_BACKEND != 'supabase':
            return self
        import re
        target = urlsplit(self.SUPABASE_URL)
        if (target.scheme != 'https' or not re.fullmatch(r'[a-z0-9-]{1,63}\.supabase\.co', target.hostname or '')
            or target.port or target.username or target.password or target.path not in ('', '/') or target.query or target.fragment):
            raise ValueError('SUPABASE_URL must be the hosted project HTTPS origin.')
        if not re.fullmatch(r'[a-z0-9][a-z0-9_-]{0,62}', self.SUPABASE_STORAGE_BUCKET):
            raise ValueError('SUPABASE_STORAGE_BUCKET must name a private bucket.')
        if len(self.SUPABASE_SERVICE_ROLE_KEY.strip()) < 32 or _is_placeholder(self.SUPABASE_SERVICE_ROLE_KEY):
            raise ValueError('SUPABASE_SERVICE_ROLE_KEY requires a real server-only credential.')
        return self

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

    # Development-only bootstrap allowlist. Production rejects it because public
    # registration does not verify mailbox ownership; operators use bootstrap_admin.py.
    BOOTSTRAP_ADMIN_EMAILS: List[str] = []

    # Payment Gateways (Stripe & Razorpay)
    STRIPE_API_KEY: str = ""
    STRIPE_WEBHOOK_SECRET: str = ""
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    RAZORPAY_WEBHOOK_SECRET: str = ""  # separate from KEY_SECRET if configured; falls back to it

    # Communications (WhatsApp & SMS via Twilio & Gupshup)
    # Blank means not configured: sends refuse with a reason, never report
    # delivered. TWILIO_WHATSAPP_NUMBER has no code default on purpose - the
    # documented sandbox number is only ever a runtime fallback for local dev
    # (communications.py) and production refuses it alongside a real SID.
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_WHATSAPP_NUMBER: str = ""
    GUPSHUP_API_KEY: str = ""
    GUPSHUP_APP_NAME: str = "TeyranoAlerts"

    # Error tracking (Sentry). Optional in every environment: blank means error
    # tracking is off, and the /health endpoint says so instead of guessing.
    SENTRY_DSN: str = ""

    # Public map basemap (S04). The map draws one marker per market from curated
    # centroids; tile URL and attribution are returned by the public /markets/map API
    # and therefore visible in browsers. If a provider needs a credential, use only a
    # browser-public, domain-restricted token; never put a server secret in this URL.
    # Default is the OpenStreetMap raster source for development only; production must
    # choose a permitted provider and matching attribution.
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

    @field_validator("STORAGE_BACKEND")
    @classmethod
    def normalize_storage_backend(cls, v: str) -> str:
        backend = (v or "").strip().lower()
        if backend not in {"local", "supabase", "s3"}:
            raise ValueError("STORAGE_BACKEND must be either local, supabase or s3.")
        return backend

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

    @field_validator("DATABASE_URL")
    @classmethod
    def normalize_database_url(cls, v: str) -> str:
        if v.startswith("postgres://"):
            return v.replace("postgres://", "postgresql+asyncpg://", 1)
        if v.startswith("postgresql://") and not v.startswith("postgresql+asyncpg://"):
            return v.replace("postgresql://", "postgresql+asyncpg://", 1)
        return v

    @field_validator("SECRET_KEY")
    @classmethod
    def guard_production_secret(cls, v: str, info) -> str:
        # Refuse to boot a production instance with the baked-in dev key, an
        # un-edited template placeholder or a weak key; this is the classic JWT
        # forgery footgun.
        env = (info.data.get("ENVIRONMENT") or "development").lower()
        if env in ("production", "prod"):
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
        if env in ("production", "prod") and v == "mock":
            raise ValueError(
                f"{info.field_name}=mock is not allowed in production. Configure a real "
                "provider (openai, anthropic or ollama) with its key."
            )
        return v

    @property
    def google_oauth_enabled(self) -> bool:
        """Google login is an honest disabled mode until every value is real."""
        return all((
            (self.GOOGLE_CLIENT_ID or "").strip(),
            (self.GOOGLE_CLIENT_SECRET or "").strip(),
            (self.GOOGLE_REDIRECT_URI or "").strip(),
            (self.GOOGLE_FRONTEND_URL or "").strip(),
        )) and not any(_is_placeholder(value) for value in (
            self.GOOGLE_CLIENT_ID,
            self.GOOGLE_CLIENT_SECRET,
            self.GOOGLE_REDIRECT_URI,
            self.GOOGLE_FRONTEND_URL,
        ))

    @model_validator(mode="after")
    def validate_google_oauth_urls(self) -> "Settings":
        env = (self.ENVIRONMENT or "development").lower()
        for field, value in (
            ("GOOGLE_REDIRECT_URI", self.GOOGLE_REDIRECT_URI),
            ("GOOGLE_FRONTEND_URL", self.GOOGLE_FRONTEND_URL),
        ):
            if not (value or "").strip():
                continue
            try:
                parsed = urlsplit(value.strip())
                host = parsed.hostname
                _ = parsed.port
            except ValueError as exc:
                raise ValueError(f"{field} must be an absolute HTTPS URL (HTTP is allowed only on localhost in development).") from exc
            local_hosts = {"localhost", "127.0.0.1", "::1"}
            if (
                parsed.scheme not in {"http", "https"}
                or not parsed.netloc
                or not host
                or parsed.username is not None
                or parsed.password is not None
                or parsed.query
                or parsed.fragment
                or (parsed.scheme != "https" and (env in {"production", "prod"} or host not in local_hosts))
            ):
                raise ValueError(
                    f"{field} must be HTTPS (or HTTP on localhost in development), without credentials, query, or fragment."
                )
        return self

    @model_validator(mode="after")
    def guard_production_external_config(self) -> "Settings":
        # Every external integration is read from env, and production refuses the
        # dev defaults and un-edited template values AT BOOT (honesty contract rule 8)
        # rather than at first request, where the failure reads like an app bug.
        # Blank stays legal wherever "not configured" is an honest operating mode
        # (payments, comms); a template value copied verbatim is not.
        env = (self.ENVIRONMENT or "development").lower()
        if env not in ("production", "prod"):
            return self

        if self.DEBUG:
            raise ValueError("DEBUG must be false in production.")
        if self.DEMO_MODE:
            raise ValueError("DEMO_MODE must be false in production; simulated actions are not permitted.")
        if self.BOOTSTRAP_ADMIN_EMAILS:
            raise ValueError(
                "BOOTSTRAP_ADMIN_EMAILS cannot be used in production because public signup does not verify email. "
                "Create the account normally, then run `python bootstrap_admin.py --email <account>` from backend/."
            )
        for origin in self.CORS_ORIGINS:
            value = str(origin).strip()
            try:
                hostname = urlsplit(value).hostname
            except ValueError:
                hostname = None
            if "*" in value or hostname in {"localhost", "127.0.0.1", "::1"}:
                raise ValueError(
                    "CORS_ORIGINS cannot contain wildcards or local development hosts in production."
                )

        if "sqlite" in self.DATABASE_URL.lower():
            raise ValueError(
                "DATABASE_URL points at SQLite in production. The launch target is "
                "managed Postgres (pgvector); a SQLite boot silently serves an empty "
                "catalogue that reads as a credentials problem."
            )
        if _DEV_DB_PASSWORD in self.DATABASE_URL or self.POSTGRES_PASSWORD == _DEV_DB_PASSWORD:
            raise ValueError(
                "POSTGRES_PASSWORD / DATABASE_URL still use the baked development "
                "password, which is public with the source. Set the real credential."
            )
        if self.N8N_WEBHOOK_SECRET in (_DEV_WEBHOOK_SECRET, "") or _is_placeholder(self.N8N_WEBHOOK_SECRET):
            raise ValueError(
                "N8N_WEBHOOK_SECRET must be a unique random value in production - "
                "webhook auth on the baked shared key is auth in name only."
            )
        if self.STORAGE_BACKEND == "s3" and (
            not self.S3_ACCESS_KEY or not self.S3_SECRET_KEY
            or self.S3_ACCESS_KEY == _DEV_S3_CREDENTIAL or self.S3_SECRET_KEY == _DEV_S3_CREDENTIAL
            or _is_placeholder(self.S3_ACCESS_KEY) or _is_placeholder(self.S3_SECRET_KEY)
        ):
            # Unlike payments, claiming STORAGE_BACKEND=s3 with no credentials is not
            # an honest "not configured" mode - it promises an evidence vault that
            # cannot be addressed, so blank is refused here too.
            raise ValueError(
                "STORAGE_BACKEND=s3 with the development MinIO admin credentials or "
                "an un-edited template key - the evidence vault cannot be addressed "
                "with a public credential."
            )

        if self.LLM_PROVIDER == "openai" and _provider_key_missing(self.OPENAI_API_KEY):
            raise ValueError("OPENAI_API_KEY must be a real key in production (LLM_PROVIDER=openai).")
        if self.LLM_PROVIDER == "anthropic" and _provider_key_missing(self.ANTHROPIC_API_KEY):
            raise ValueError("ANTHROPIC_API_KEY must be a real key in production (LLM_PROVIDER=anthropic).")
        if self.LLM_PROVIDER == "novita" and _provider_key_missing(self.NOVITA_API_KEY):
            raise ValueError("NOVITA_API_KEY must be a real key in production (LLM_PROVIDER=novita).")
        if self.EMBEDDING_PROVIDER == "openai" and _provider_key_missing(self.OPENAI_API_KEY):
            raise ValueError("OPENAI_API_KEY must be a real key in production (EMBEDDING_PROVIDER=openai).")

        for field, value in (
            ("STRIPE_API_KEY", self.STRIPE_API_KEY),
            ("STRIPE_WEBHOOK_SECRET", self.STRIPE_WEBHOOK_SECRET),
            ("RAZORPAY_KEY_ID", self.RAZORPAY_KEY_ID),
            ("RAZORPAY_KEY_SECRET", self.RAZORPAY_KEY_SECRET),
            ("RAZORPAY_WEBHOOK_SECRET", self.RAZORPAY_WEBHOOK_SECRET),
            ("TWILIO_ACCOUNT_SID", self.TWILIO_ACCOUNT_SID),
            ("TWILIO_AUTH_TOKEN", self.TWILIO_AUTH_TOKEN),
            ("GUPSHUP_API_KEY", self.GUPSHUP_API_KEY),
            ("SMTP_HOST", self.SMTP_HOST),
            ("SMTP_USERNAME", self.SMTP_USERNAME),
            ("SMTP_PASSWORD", self.SMTP_PASSWORD),
        ):
            if _is_placeholder(value):
                raise ValueError(
                    f"{field} is set to an un-edited template or development value. "
                    "Leave it blank to honestly run with the integration not configured, "
                    "or put the real key - production refuses a public placeholder."
                )
        if bool(self.STRIPE_API_KEY) != bool(self.STRIPE_WEBHOOK_SECRET):
            raise ValueError(
                "STRIPE_API_KEY and STRIPE_WEBHOOK_SECRET must both be configured, or both left blank. "
                "A live checkout without a signed reconciliation webhook cannot be verified."
            )
        if bool(self.RAZORPAY_KEY_ID) != bool(self.RAZORPAY_KEY_SECRET):
            raise ValueError(
                "RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must both be configured, or both left blank."
            )
        # Credentials that *look* real but are the documented sandbox pair would
        # send a live deploy's messages to Twilio's public test number.
        if self.TWILIO_ACCOUNT_SID.startswith(_TWILIO_TEST_SID_PREFIX):
            raise ValueError(
                "TWILIO_ACCOUNT_SID is Twilio's documented test SID - real customer "
                "messages cannot be delivered from it. Use the live account SID."
            )
        if self.TWILIO_ACCOUNT_SID and self.TWILIO_WHATSAPP_NUMBER == _TWILIO_SANDBOX_NUMBER:
            raise ValueError(
                "TWILIO_WHATSAPP_NUMBER is the public sandbox number that only replies "
                "inside Twilio's own debugger. Set the provisioned WhatsApp sender."
            )
        # OpenStreetMap's tile usage policy forbids production/app traffic on the
        # public raster tiles; booting on the development default would breach it
        # quietly, so the operator must name a permitted provider explicitly.
        if "tile.openstreetmap.org" in self.MAP_TILES_URL:
            raise ValueError(
                "MAP_TILES_URL still points at the public OpenStreetMap raster tiles, "
                "whose usage policy prohibits production traffic. Set MAP_TILES_URL to "
                "a permitted/self-hosted tile provider (and MAP_ATTRIBUTION to match)."
            )
        return self

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        hide_input_in_errors=True,
        extra="allow",
    )


settings = Settings()
