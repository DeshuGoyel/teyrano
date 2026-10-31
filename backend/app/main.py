import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base
from app.core.middleware import SecurityAndRateLimitMiddleware
from app.api.router import api_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("teyrano")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: ensure tables created if running direct local
    logger.info("Initializing Teyrano database schemas...")
    try:
        from app.core.database import engine as current_engine
        async with current_engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    except Exception as e:
        logger.warning(f"Database schema initialization deferred: {e}")
    logger.info("Teyrano knowledge engine ready.")
    yield
    # Shutdown
    logger.info("Shutting down Teyrano API engine.")
    try:
        from app.core.database import engine as current_engine
        await current_engine.dispose()
    except Exception:
        pass


app = FastAPI(
    title=settings.PROJECT_NAME,
    description=(
        "Autonomous AI real-estate operating system: evidence-first knowledge work, "
        "listings, CRM and deal rooms.\n\n"
        "Features:\n"
        "- PDF, DOCX, TXT, MD & YouTube ingestion into a per-workspace knowledge base\n"
        "- Semantic search + RAG chat with strict citations\n"
        "- Editable fact memory with consent\n"
        "- Action-item extraction, tasks, reports, listings, deals and payments\n"
        "- Role-based access control (Owner, Editor, Viewer) with tenant isolation\n"
        "- Signed n8n webhook automations and immutable audit trails\n\n"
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

# Security and Rate Limiting Middleware
app.add_middleware(SecurityAndRateLimitMiddleware)

# Cross-Origin Resource Sharing (CORS)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Routers
app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/", tags=["Root"])
def root():
    return {
        "service": settings.PROJECT_NAME,
        "status": "online",
        "version": "1.0.0",
        "docs": "/docs",
        "openapi": "/openapi.json",
    }
