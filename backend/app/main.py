import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.core.config import settings
from app.core.database import engine, Base, describe_database_target, enforce_schema_currency
from app.core.middleware import SecurityAndRateLimitMiddleware
# Importing registers the append-only ORM listener for audit_logs.
from app.core import audit  # noqa: F401
from app.api.router import api_router
from app.api.v1.public_listings import router as public_listings_router
from app.services.country_packs import UnsupportedChargeRules

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("teyrano")


def _init_sentry() -> str:
    """Start error tracking when - and only when - a real DSN is configured.

    Returns the state the /health endpoint reports, so readiness never claims
    monitoring this boot does not have. The SDK is an optional dependency: a
    configured DSN without the package installed is reported as an explicit
    misconfiguration rather than silently doing nothing."""
    if not settings.SENTRY_DSN or settings.SENTRY_DSN.strip().startswith("REPLACE"):
        return "off"  # not configured - honest default, no error tracking
    try:
        import sentry_sdk
    except ImportError:
        logger.error(
            "SENTRY_DSN is configured but sentry-sdk is not installed; error "
            "tracking is OFF. Add sentry-sdk to the deployment image or clear the DSN."
        )
        return "dsn_set_but_sdk_missing"
    # traces_sample_rate 0.0: we are configuring error capture, not paid
    # performance tracing, and inventing a sample rate would spend the
    # operator's Sentry quota on spans nobody asked for.
    sentry_sdk.init(dsn=settings.SENTRY_DSN, environment=settings.ENVIRONMENT, traces_sample_rate=0.0)
    return "on"


@asynccontextmanager
async def lifespan(app: FastAPI):
    sentry_state = _init_sentry()
    logger.info("Error tracking (Sentry): %s", sentry_state)
    app.state.sentry_state = sentry_state
    # Startup: ensure tables created if running direct local
    logger.info("Initializing Teyrano database schemas...")
    from app.core.database import engine as current_engine
    # Name the database this process actually opened. Without it, a mis-set
    # DATABASE_URL shows up as "invalid email or password" for every user, because a
    # relative path resolved somewhere else and the empty file was created silently.
    target = describe_database_target(current_engine)
    logger.info(f"Database target: {target}")
    schema_ready = False
    schema_error = None
    try:
        async with current_engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        schema_ready = True
    except Exception as e:
        schema_error = e
        logger.warning(f"Database schema initialization deferred: {e}")

    if (settings.ENVIRONMENT or "").lower() in ("production", "prod"):
        if settings.SECRET_KEY in (
            "teyrano-development-secret-key-change-in-production-min-32-chars-long",
            "your-secret-key-here-must-be-at-least-32-characters-long",
        ) or len(settings.SECRET_KEY) < 32:
            raise RuntimeError(
                "Refusing to start in production: SECRET_KEY is set to default development key or is under 32 characters. "
                "Set a secure SECRET_KEY in the environment before deploying."
            )
        if getattr(settings, "STORAGE_BACKEND", "local") == "s3" and (
            settings.S3_ACCESS_KEY == "minioadmin" or settings.S3_SECRET_KEY == "minioadmin"
        ):
            raise RuntimeError(
                "Refusing to start in production: S3 credentials are set to default 'minioadmin'. "
                "Set production S3/R2 credentials in the environment."
            )

    if not schema_ready and (settings.ENVIRONMENT or "").lower() in ("production", "prod"):
        # There is nothing to serve from: every sign-in would be rejected and every
        # write would fail. A deploy that stops is honest; one that answers 401s from an
        # empty database sends the operator chasing credentials.
        raise RuntimeError(
            f"Refusing to start: no usable database schema at {target} ({schema_error}). "
            "Check DATABASE_URL resolves to the intended file or server, then run "
            "`alembic upgrade head`."
        )

    if schema_ready:
        # create_all adds missing tables but never ALTERs an existing one, so a
        # database that predates a migration stays up and then fails on the first
        # write with an opaque "no such column" error. Say it out loud at boot, and
        # in production refuse to serve traffic at all.
        try:
            await enforce_schema_currency(current_engine, settings.ENVIRONMENT)
        except RuntimeError:
            raise
        except Exception as e:  # an unreadable schema must not mask itself
            logger.warning(f"Could not verify database schema against the models: {e}")

    # Production Release & Security Guards:
    is_prod = (settings.ENVIRONMENT or "").lower() in ("production", "prod")
    if is_prod:
        # Guard 1: Localhost CORS refusal in production
        for origin in settings.CORS_ORIGINS:
            if "localhost" in origin.lower() or "127.0.0.1" in origin:
                raise RuntimeError(
                    f"Production security violation: CORS origin '{origin}' permits localhost. "
                    "Remove localhost/127.0.0.1 from CORS_ORIGINS before deploying to production."
                )

        # Guard 2: Vercel / ephemeral container local disk warning
        if os.getenv("VERCEL") == "1" and settings.STORAGE_BACKEND == "local":
            logger.warning(
                "CRITICAL: Running on Vercel with STORAGE_BACKEND=local. "
                "Uploaded files will be discarded when ephemeral serverless containers spin down. "
                "Switch STORAGE_BACKEND to 'supabase' or configure S3 object storage."
            )

        # Guard 3: Docker secrets / dev key audit
        if settings.SECRET_KEY.startswith("REPLACE_") or "dev_secret" in settings.SECRET_KEY or settings.SECRET_KEY == "insecure_dev_secret_key_change_in_production":
            raise RuntimeError(
                "Production security violation: Default or placeholder SECRET_KEY detected. "
                "Configure a secure random SECRET_KEY in your production environment secrets."
            )

    logger.info("Teyrano API ready (labs modules: %s).", ", ".join(sorted(set(settings.LABS_MODULES))) or "none")
    yield
    # Shutdown
    logger.info("Shutting down Teyrano API engine.")
    try:
        from app.core.database import engine as current_engine
        await current_engine.dispose()
    except Exception:
        pass
    try:
        from app.core.redis import close_redis_client
        await close_redis_client()
    except Exception:
        pass


app = FastAPI(
    title=settings.PROJECT_NAME,
    description=(
        "Teyrano: cross-border home buying (India \u2194 UAE, launch corridor). "
        "Listing records with stored checks (title, owner identity, dues, approvals, "
        "agent licence, price-vs-registry, photos-on-site) where evidence is recorded, all-in "
        "cost estimates labelled \"Estimate \u2014 verify before paying\", and a "
        "deal room with locally recorded milestones; no escrow provider is connected. Teyrano is a "
        "technology platform, not a broker: it never holds customer funds. A CRM "
        "surface for licensed agents with tenant isolation and audit trails.\n\n"
        "Optional labs modules (YouTube research, document RAG knowledge base, "
        "assistant memory, tasks, report generation, n8n automations) are disabled "
        "by default; an operator enables them via LABS_MODULES.\n\n"
        "Answer provenance: every assistant message reports `ai_generated` and "
        "`model_provider`. When no model could answer, the message says so and carries "
        "no citations - retrieved sources are never attached to text that was not "
        "generated from them. Report and task generation return 503 instead of storing "
        "fabricated output, and a document whose embeddings failed is marked `failed`.\n\n"
        "Privacy: this application never trains on your content. Prompts and documents "
        "are still transmitted to whichever AI provider you configure, so that "
        "provider's retention terms apply to your data."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

@app.exception_handler(UnsupportedChargeRules)
async def unsupported_charge_rules_handler(request: Request, exc: UnsupportedChargeRules):
    return JSONResponse(status_code=422, content={"detail": str(exc), "code": "unsupported_charge_rules"})


# Security and Rate Limiting Middleware
app.add_middleware(SecurityAndRateLimitMiddleware)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    """CSP and hardening headers on every response. The API serves JSON and
    serves as the auth origin for the HttpOnly refresh cookie; 'unsafe-inline'
    styles stay because Tailwind injects style tags in the console bundle."""
    response = await call_next(request)
    response.headers.setdefault(
        "Content-Security-Policy",
        "default-src 'self'; img-src 'self' data: https://*.tile.openstreetmap.org; "
        "style-src 'self' 'unsafe-inline'; script-src 'self'; "
        "connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
    )
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("X-Frame-Options", "DENY")
    return response


# Cross-Origin Resource Sharing (CORS)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Retry-After"],
)

# API Routers
app.include_router(api_router, prefix=settings.API_V1_STR)
app.include_router(public_listings_router)


from app.services.storage import StorageUnavailable


@app.exception_handler(StorageUnavailable)
async def private_storage_unavailable(request: Request, exc: StorageUnavailable):
    return JSONResponse(status_code=503, content={"detail": "Private file storage unavailable. Please retry."})


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    """Log the failure and return a clean shape, never a stack trace."""
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"error": {"code": "internal_error", "message": "Something went wrong on our side."}},
    )


@app.get("/", tags=["Root"])
def root():
    return {
        "service": settings.PROJECT_NAME,
        "status": "online",
        "version": "1.0.0",
        "docs": "/docs",
        "openapi": "/openapi.json",
        # R1 exposed, and R1b ships on by default, the labs modules an operator sees.
        # The default is the full set; an empty list here means the operator opted out
        # to the buyer/CRM-only surface (docs/slices/R1b.md).
        "labs_modules": sorted(set(settings.LABS_MODULES)),
    }


# Registered LAST so it only catches routes nothing else matched.
@app.api_route("/{full_path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"], include_in_schema=False)
async def not_found(full_path: str):
    """Any unmatched route answers a structured 404 instead of a bare detail."""
    return JSONResponse(
        status_code=404,
        content={"error": {"code": "not_found", "message": "No such route. See /docs for the API surface."}},
    )
