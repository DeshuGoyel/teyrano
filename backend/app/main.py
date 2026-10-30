import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base
from app.core.middleware import SecurityAndRateLimitMiddleware
from app.api.router import api_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("nexus")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: ensure tables created if running direct local
    logger.info("Initializing NEXUS database schemas...")
    try:
        from app.core.database import engine as current_engine
        async with current_engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    except Exception as e:
        logger.warning(f"Database schema initialization deferred: {e}")
    logger.info("NEXUS Brain ready.")
    yield
    # Shutdown
    logger.info("Shutting down NEXUS API engine.")
    try:
        from app.core.database import engine as current_engine
        await current_engine.dispose()
    except Exception:
        pass


app = FastAPI(
    title=settings.PROJECT_NAME,
    description=(
        "Personal AI Brain + Market-Ready Knowledge Automation Platform.\n\n"
        "Features:\n"
        "- PDF, DOCX, TXT, MD & YouTube Ingestion\n"
        "- Semantic Vector Search + RAG Chat with Strict Citations\n"
        "- Editable Fact Memory with Consent\n"
        "- Action Item Extraction & Task Management\n"
        "- Dynamic Report Synthesis & Export\n"
        "- Role-Based Access Control (Owner, Editor, Viewer)\n"
        "- Secure n8n Webhook Automations & Audit Trails\n"
        "- Privacy First: Zero training on user data"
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
