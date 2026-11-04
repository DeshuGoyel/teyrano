"""Guard: the n8n webhook answers for the events it actually handles.

``handle_n8n_webhook`` builds ``{"status": "success"}`` *before* dispatching, so
an event it does not implement - the schema comment itself advertises
"document.indexed", which has no branch - fell through the if/elif and was
acknowledged as a success although nothing was done with it. The caller
(n8n, or a human reading the automation log) then records a completed
integration step that never happened: the same "a capability that does not
exist reports success" defect as the WhatsApp sandbox, one layer up (ai-honesty
invariant: an absent integration is a refusal with a reason, not a passing
status).

Refusing with 400 is also the right operational answer: n8n surfaces the failed
node instead of silently retrying a payload that will never be handled.
"""

# R1 refocus: these tests exercise routes that register only when the module
# is in LABS_MODULES (automations). Off = skipped, never silently green.
from labs_marks import need

import pytest

from app.core.config import settings

# R1: merged list - a plain reassignment would clobber the labs-module skipif.
pytestmark = [need('automations'), pytest.mark.asyncio]

HEADERS = {"X-Teyrano-Secret": settings.N8N_WEBHOOK_SECRET}


async def test_unhandled_event_is_refused_not_acknowledged_as_success(async_client, seed_test_users):
    ws_id = seed_test_users["workspace_id"]

    res = await async_client.post(
        f"/api/v1/webhooks/n8n/{ws_id}",
        headers=HEADERS,
        json={"event": "document.indexed", "data": {"document_id": "x"}},
    )

    assert res.status_code == 400, res.text
    detail = res.json()["detail"].lower()
    assert "not supported" in detail or "unsupported" in detail, detail
    # The refusal names what the endpoint can actually do, so the caller can fix
    # their workflow instead of guessing.
    assert "task.create" in res.json()["detail"], res.text


async def test_handled_events_still_succeed(async_client, seed_test_users):
    """The fix must not break the real automations: the two implemented events
    keep their 200 + success answers."""
    ws_id = seed_test_users["workspace_id"]

    task = await async_client.post(
        f"/api/v1/webhooks/n8n/{ws_id}",
        headers=HEADERS,
        json={"event": "task.create", "data": {"title": "Follow up with buyer"}},
    )
    assert task.status_code == 200, task.text
    assert task.json()["status"] == "success"
    assert "task_id" in task.json()

    chat = await async_client.post(
        f"/api/v1/webhooks/n8n/{ws_id}",
        headers=HEADERS,
        json={"event": "chat.query", "data": {"query": "2bhk under 85 lakh bangalore"}},
    )
    assert chat.status_code == 200, chat.text
    assert chat.json()["status"] == "success"
    assert "session_id" in chat.json()
