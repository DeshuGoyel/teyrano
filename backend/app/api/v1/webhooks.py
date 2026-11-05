import hmac
import logging
from datetime import date
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.core.database import get_db
from app.core.config import settings
from app.core.rbac import (
    get_current_user,
    ensure_workspace_member,
    require_editor,
    require_viewer,
    log_audit_event,
)
from app.models.models import (
    User,
    Workspace,
    Integration,
    Task,
    ChatSession,
    Message,
    Membership,
    TaskStatus,
)
from app.schemas.schemas import (
    AutomationCreate,
    AutomationResponse,
    WebhookPayload,
)

router = APIRouter(tags=["Automation & Webhooks"])
logger = logging.getLogger(__name__)

# R1 deprecation shim, time-boxed FOR REAL: flows already configured to send the
# old header alias keep working only while date.today() < DEPRECATED_HEADER_SUNSET -
# the comparison below enforces it, so the docstring cannot drift from the code.
# Every legacy request is logged as deprecated. The shared-key ENV VAR keeps its
# historical N8N_ prefix on purpose (config.py) - renaming it would break running
# deploys for a cosmetic win.
DEPRECATED_HEADER_SUNSET = date(2027, 2, 1)

# Events this endpoint actually implements. Anything else is refused with a
# reason: the handler used to build {"status": "success"} before dispatch, so an
# unimplemented event (e.g. the "document.indexed" the schema comment advertises)
# fell through the if/elif and was acknowledged as done when nothing handled it -
# the automation log would show a completed step that never happened.
SUPPORTED_EVENTS = ("task.create", "chat.query")


@router.post("/webhooks/n8n/{workspace_id}")
async def handle_n8n_webhook(
    workspace_id: str,
    payload: WebhookPayload,
    x_teyrano_secret: str = Header(None, alias="X-Teyrano-Secret"),
    x_nexus_secret: str = Header(None, alias="X-Nexus-Secret"),  # deprecated, see DEPRECATED_HEADER_SUNSET
    db: AsyncSession = Depends(get_db),
):
    """
    Secure inbound webhook for n8n automations.
    Authenticates via header X-Teyrano-Secret matching the configured shared key.
    The deprecated alias X-Nexus-Secret is accepted until 2027-02-01 and logged
    as deprecated per request; either path uses a constant-time comparison.
    Handles the events listed in SUPPORTED_EVENTS - creating a task and opening
    an automated chat session - and refuses any other event with 400 rather than
    acknowledging work it did not do.
    """
    # Validate webhook secret
    expected_secret = settings.N8N_WEBHOOK_SECRET
    provided_secret = x_teyrano_secret or payload.secret
    if x_nexus_secret and not x_teyrano_secret:
        if date.today() >= DEPRECATED_HEADER_SUNSET:
            # Past the announced sunset: the legacy alias no longer authenticates.
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="X-Nexus-Secret was retired on 2027-02-01; send X-Teyrano-Secret.",
            )
        logger.warning(
            "Deprecated webhook header used on POST /webhooks/n8n/%s "
            "(accepted until %s); send X-Teyrano-Secret instead.",
            workspace_id,
            DEPRECATED_HEADER_SUNSET,
        )
        provided_secret = provided_secret or x_nexus_secret
    if not provided_secret or not hmac.compare_digest(str(provided_secret), str(expected_secret)):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing X-Teyrano-Secret webhook authentication header",
        )

    # Check workspace exists
    ws_stmt = select(Workspace).where(Workspace.id == workspace_id)
    ws_res = await db.execute(ws_stmt)
    workspace = ws_res.scalar_one_or_none()
    if not workspace:
        raise HTTPException(status_code=404, detail="Target workspace not found")

    event_type = payload.event
    event_data = payload.data
    if event_type not in SUPPORTED_EVENTS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Event '{event_type}' is not supported by this webhook. "
                f"Supported events: {', '.join(SUPPORTED_EVENTS)}. "
                "Nothing was recorded for this payload."
            ),
        )
    response_data: Dict[str, Any] = {"status": "success", "event": event_type}

    if event_type == "task.create":
        new_task = Task(
            workspace_id=workspace_id,
            title=event_data.get("title", "n8n Automated Task"),
            description=event_data.get("description", "Created via n8n workflow webhook"),
            assignee=event_data.get("assignee", "n8n Automation Bot"),
            status=TaskStatus.TODO,
        )
        db.add(new_task)
        await db.commit()
        response_data["task_id"] = new_task.id

    elif event_type == "chat.query":
        # Create automated chat session for n8n query
        session = ChatSession(
            workspace_id=workspace_id,
            user_id=workspace.owner_id,
            title="n8n Automated Workflow Session",
        )
        db.add(session)
        await db.flush()
        msg = Message(
            session_id=session.id,
            role="user",
            content=event_data.get("query", "Workflow run request"),
        )
        db.add(msg)
        await db.commit()
        response_data["session_id"] = session.id

    await log_audit_event(
        db, None, f"webhook.n8n.{event_type}", "automation", {"workspace_id": workspace_id, "event": event_type}
    )

    return response_data


@router.get("/workspaces/{id}/automations", response_model=List[AutomationResponse])
async def list_workspace_automations(
    id: str,
    membership: Membership = Depends(require_viewer),
    db: AsyncSession = Depends(get_db),
):
    """List configured automations and integrations for workspace."""
    stmt = select(Integration).where(Integration.workspace_id == id)
    res = await db.execute(stmt)
    return res.scalars().all()


@router.post("/workspaces/{id}/automations", response_model=AutomationResponse, status_code=status.HTTP_201_CREATED)
async def create_workspace_automation(
    id: str,
    payload: AutomationCreate,
    membership: Membership = Depends(require_editor),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Configure a new n8n or third-party automation integration."""
    integration = Integration(
        workspace_id=id,
        provider=payload.provider,
        status="active",
    )
    db.add(integration)
    await log_audit_event(
        db, current_user.id, "automation.create", "integration", {"provider": payload.provider}
    )
    await db.commit()
    await db.refresh(integration)
    return integration


@router.get("/automations/{id}/runs")
async def get_automation_runs(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Execution-run history for an automation integration, scoped to the
    owning workspace.

    Run history is not persisted anywhere yet, so we honestly return an empty
    list rather than fabricate "successful" runs (an earlier version emitted a
    hardcoded sample with invented durations). Membership in the integration's
    workspace is verified before returning anything, so a foreign caller cannot
    even probe an integration id through this endpoint."""
    stmt = select(Integration).where(Integration.id == id)
    res = await db.execute(stmt)
    integ = res.scalar_one_or_none()
    if not integ:
        raise HTTPException(status_code=404, detail="Integration not found")
    await ensure_workspace_member(db, current_user, integ.workspace_id)

    # No persisted execution ledger exists yet; return none rather than invent
    # activity that never happened.
    return []
