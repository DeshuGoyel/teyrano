
# R1 refocus: these tests exercise routes that register only when the module
# is in LABS_MODULES (knowledge). Off = skipped, never silently green.
from labs_marks import need

pytestmark = need('knowledge')
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_chat_session_and_message_with_citations(
    async_client: AsyncClient, seed_test_users: dict
):
    ws_id = seed_test_users["workspace_id"]
    owner_token = seed_test_users["owner"]["token"]

    # 1. Create chat session
    res_session = await async_client.post(
        f"/api/v1/workspaces/{ws_id}/chat/sessions",
        json={"title": "Test RAG Session"},
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert res_session.status_code == 201
    session_data = res_session.json()
    session_id = session_data["id"]

    # 2. Send message
    res_msg = await async_client.post(
        f"/api/v1/chat/sessions/{session_id}/messages",
        json={"content": "Explain how TEYRANO handles workspace citations and privacy."},
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert res_msg.status_code == 201
    msg_data = res_msg.json()
    assert msg_data["role"] == "assistant"
    assert "citations" in msg_data
    asst_msg_id = msg_data["id"]

    # 3. Submit feedback
    res_fb = await async_client.post(
        f"/api/v1/chat/messages/{asst_msg_id}/feedback",
        json={"feedback": "thumbs_up"},
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert res_fb.status_code == 200
    assert res_fb.json()["feedback"] == "thumbs_up"
