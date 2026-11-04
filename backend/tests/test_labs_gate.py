"""R1 refocus: the labs-module registration gate, asserted against real routes.

This file runs in BOTH modes (no module skip on it). For each labs router a
representative route is probed:

- module enabled   -> the route exists (never the structured 404 the
  not-registered catch-all returns); an unauthenticated probe answers 401/422;
- module disabled  -> 404 with the structured ``not_found`` body, and the URL
  is absent from the served OpenAPI schema.

The mode is read from the SAME ``settings.LABS_MODULES`` the router gating and
labs_marks use, so this test cannot disagree with what the app actually mounted.
If a route were registered while its module was off (or vice versa), the
matching branch fails here instead of drifting silently.
"""
import pytest
from httpx import AsyncClient

from app.core.config import settings

pytestmark = pytest.mark.asyncio

_ENABLED = frozenset(settings.LABS_MODULES)

# (module, http method, path) - one real route per gated router. The workspace
# id is a dummy: the gate is about route registration, not authorization.
LABS_ROUTES = [
    ("youtube", "GET", "/api/v1/workspaces/gate-ws/youtube"),
    ("knowledge", "GET", "/api/v1/workspaces/gate-ws/documents"),
    ("knowledge", "GET", "/api/v1/workspaces/gate-ws/chat/sessions"),
    ("memory", "GET", "/api/v1/workspaces/gate-ws/memory"),
    ("tasks", "GET", "/api/v1/workspaces/gate-ws/tasks"),
    ("reports", "GET", "/api/v1/workspaces/gate-ws/reports"),
    ("automations", "POST", "/api/v1/webhooks/n8n/gate-ws"),
]

# Exact templated paths each labs router registers. Substring matching is NOT
# an option here: core owns /api/v1/properties/{property_id}/documents and
# /api/v1/deals/rooms/{id}/documents, which any "/documents" marker would hit.
_OPENAPI_PATHS = {
    "youtube": "/api/v1/workspaces/{id}/youtube",
    "knowledge": "/api/v1/documents/{id}",
    "memory": "/api/v1/workspaces/{id}/memory",
    "tasks": "/api/v1/workspaces/{id}/tasks",
    "reports": "/api/v1/workspaces/{id}/reports",
    "automations": "/api/v1/webhooks/n8n/{workspace_id}",
}


@pytest.mark.parametrize("module,method,path", LABS_ROUTES)
async def test_labs_route_gate(async_client: AsyncClient, module: str, method: str, path: str):
    response = await async_client.request(method, path)
    if module in _ENABLED:
        # Registered: must NOT be the catch-all's structured 404. Unauthenticated,
        # the real handler answers 401 (or 422 from request validation).
        assert response.status_code != 404, (
            f"labs module '{module}' is enabled but {method} {path} returns 404 - "
            "router gating and settings.LABS_MODULES disagree"
        )
    else:
        assert response.status_code == 404, (
            f"labs module '{module}' is disabled but {method} {path} still resolves"
        )
        body = response.json()
        assert body.get("error", {}).get("code") == "not_found", (
            f"disabled labs route must answer the structured 404, got: {body}"
        )


async def test_openapi_schema_tracks_labs_state(async_client: AsyncClient):
    schema = (await async_client.get("/openapi.json")).json()
    paths = schema.get("paths", {})
    for module, path in _OPENAPI_PATHS.items():
        if module in _ENABLED:
            assert path in paths, f"module '{module}' enabled but {path} absent from openapi.json"
        else:
            assert path not in paths, f"module '{module}' disabled but {path} leaked into openapi.json"


async def test_root_reports_labs_modules(async_client: AsyncClient):
    """GET / is the operator's one glance at which labs are live (AC1)."""
    body = (await async_client.get("/")).json()
    assert body["service"] == "Teyrano"
    assert body["labs_modules"] == sorted(_ENABLED)


async def test_core_surface_ignores_labs_flag(async_client: AsyncClient):
    """A core route resolves identically in both modes - gating labs must never
    touch the buyer/CRM surface (auth here answers 401 unauthenticated, not 404)."""
    response = await async_client.get("/api/v1/workspaces/gate-ws")
    assert response.status_code != 404
