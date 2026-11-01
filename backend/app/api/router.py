from fastapi import APIRouter
from app.api.v1 import (
    auth,
    workspaces,
    documents,
    youtube,
    chat,
    memory,
    tasks,
    reports,
    webhooks,
    admin,
    privacy,
    # Property OS Routers
    properties,
    listings,
    crm,
    deals,
    agent_profiles,
    ai_agent,
    search_engine,
    payments,
    verifications,
    wallet,
    fx_rates,
    imports,
    markets,
)

api_router = APIRouter()

# Register core Teyrano sub-routers
api_router.include_router(auth.router)
api_router.include_router(workspaces.router)
api_router.include_router(documents.router)
api_router.include_router(youtube.router)
api_router.include_router(chat.router)
api_router.include_router(memory.router)
api_router.include_router(tasks.router)
api_router.include_router(reports.router)
api_router.include_router(webhooks.router)
api_router.include_router(admin.router)
# Privacy self-service: data export + account deletion (S21)
api_router.include_router(privacy.router)

# Register Property OS Real Estate Operating System sub-routers
api_router.include_router(properties.router)
api_router.include_router(listings.router)
api_router.include_router(crm.router)
api_router.include_router(deals.router)
api_router.include_router(agent_profiles.router)
api_router.include_router(ai_agent.router)
api_router.include_router(search_engine.router)
api_router.include_router(payments.router)
api_router.include_router(verifications.router)
api_router.include_router(wallet.router)
api_router.include_router(fx_rates.router)
# Consent-only listing intake: the owner pushes a file, we record where it came from (S25)
api_router.include_router(imports.router)
# Public market map: aggregate ACTIVE inventory per market at a curated city center (S04)
api_router.include_router(markets.router)
