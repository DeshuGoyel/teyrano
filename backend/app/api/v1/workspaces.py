from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.core.database import get_db
from app.core.rbac import (
    get_current_user,
    require_owner,
    require_editor,
    require_viewer,
    log_audit_event,
)
from app.models.models import (
    User,
    Workspace,
    Membership,
    RoleEnum,
    Document,
    Chunk,
    Transcript,
    ChatSession,
    Message,
    Task,
    Report,
    Memory,
    Integration,
    DocumentStatus,
    TaskStatus,
)
from app.schemas.schemas import (
    WorkspaceCreate,
    WorkspaceUpdate,
    WorkspaceResponse,
    WorkspaceStatsResponse,
    MemberAdd,
    MemberUpdate,
    MemberResponse,
)

from app.services.crm_setup import create_initial_pipeline

router = APIRouter(prefix="/workspaces", tags=["Workspaces"])


@router.get("", response_model=List[WorkspaceResponse])
async def list_workspaces(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all workspaces the authenticated user belongs to."""
    stmt = (
        select(Workspace, Membership.role)
        .join(Membership, Workspace.id == Membership.workspace_id)
        .where(Membership.user_id == current_user.id)
    )
    result = await db.execute(stmt)
    records = result.all()

    workspaces = []
    for ws, role in records:
        resp = WorkspaceResponse.model_validate(ws)
        resp.role = role
        workspaces.append(resp)
    return workspaces


@router.post("", response_model=WorkspaceResponse, status_code=status.HTTP_201_CREATED)
async def create_workspace(
    payload: WorkspaceCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new workspace and assign caller as OWNER."""
    workspace = Workspace(name=payload.name, owner_id=current_user.id, plan="free")
    db.add(workspace)
    await db.flush()

    membership = Membership(
        user_id=current_user.id,
        workspace_id=workspace.id,
        role=RoleEnum.OWNER,
    )
    db.add(membership)
    pipeline = await create_initial_pipeline(db, workspace.id)
    await log_audit_event(
        db, current_user.id, "workspace.create", "workspace", {"workspace_id": workspace.id, "initial_pipeline_id": pipeline.id}
    )
    await db.commit()

    resp = WorkspaceResponse.model_validate(workspace)
    resp.role = RoleEnum.OWNER
    return resp


@router.get("/{id}", response_model=WorkspaceResponse)
async def get_workspace(
    id: str,
    membership: Membership = Depends(require_viewer),
    db: AsyncSession = Depends(get_db),
):
    """Get single workspace details."""
    stmt = select(Workspace).where(Workspace.id == id)
    result = await db.execute(stmt)
    ws = result.scalar_one_or_none()
    if not ws:
        raise HTTPException(status_code=404, detail="Workspace not found")
    resp = WorkspaceResponse.model_validate(ws)
    resp.role = membership.role
    return resp


@router.get("/{id}/stats", response_model=WorkspaceStatsResponse)
async def get_workspace_stats(
    id: str,
    membership: Membership = Depends(require_viewer),
    db: AsyncSession = Depends(get_db),
):
    """Usage counters for *this* workspace only.

    The platform-wide ``/admin/usage`` numbers are cross-tenant and reserved for
    platform administrators; a workspace owner asking for their own telemetry
    used to hit that endpoint and get a 403. Every counter here is computed from
    rows filtered by ``workspace_id``, so a zero is a real zero and any member
    (including a Viewer) may read it.
    """
    ws = (await db.execute(select(Workspace).where(Workspace.id == id))).scalar_one_or_none()
    if not ws:
        raise HTTPException(status_code=404, detail="Workspace not found")

    async def count(stmt) -> int:
        return int((await db.scalar(stmt)) or 0)

    member_count = await count(
        select(func.count(Membership.id)).where(Membership.workspace_id == id)
    )
    document_count = await count(
        select(func.count(Document.id)).where(Document.workspace_id == id)
    )
    indexed_document_count = await count(
        select(func.count(Document.id)).where(
            Document.workspace_id == id, Document.status == DocumentStatus.INDEXED
        )
    )
    chunk_count = await count(
        select(func.count(Chunk.id)).join(Document, Chunk.document_id == Document.id).where(
            Document.workspace_id == id
        )
    )
    transcript_count = await count(
        select(func.count(Transcript.id))
        .join(Document, Transcript.document_id == Document.id)
        .where(Document.workspace_id == id)
    )
    chat_session_count = await count(
        select(func.count(ChatSession.id)).where(ChatSession.workspace_id == id)
    )
    message_count = await count(
        select(func.count(Message.id))
        .join(ChatSession, Message.session_id == ChatSession.id)
        .where(ChatSession.workspace_id == id)
    )
    task_count = await count(
        select(func.count(Task.id)).where(Task.workspace_id == id)
    )
    open_task_count = await count(
        select(func.count(Task.id)).where(
            Task.workspace_id == id, Task.status != TaskStatus.DONE
        )
    )
    report_count = await count(
        select(func.count(Report.id)).where(Report.workspace_id == id)
    )
    memory_count = await count(
        select(func.count(Memory.id)).where(Memory.workspace_id == id)
    )
    consented_memory_count = await count(
        select(func.count(Memory.id)).where(
            Memory.workspace_id == id, Memory.consent == True  # noqa: E712 - SQL truthiness
        )
    )
    integration_count = await count(
        select(func.count(Integration.id)).where(Integration.workspace_id == id)
    )

    return WorkspaceStatsResponse(
        workspace_id=id,
        plan=ws.plan,
        member_count=member_count,
        document_count=document_count,
        indexed_document_count=indexed_document_count,
        chunk_count=chunk_count,
        transcript_count=transcript_count,
        chat_session_count=chat_session_count,
        message_count=message_count,
        task_count=task_count,
        open_task_count=open_task_count,
        report_count=report_count,
        memory_count=memory_count,
        consented_memory_count=consented_memory_count,
        integration_count=integration_count,
    )


@router.patch("/{id}", response_model=WorkspaceResponse)
async def update_workspace(
    id: str,
    payload: WorkspaceUpdate,
    membership: Membership = Depends(require_owner),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update workspace name or plan (Owner only)."""
    stmt = select(Workspace).where(Workspace.id == id)
    result = await db.execute(stmt)
    ws = result.scalar_one_or_none()
    if not ws:
        raise HTTPException(status_code=404, detail="Workspace not found")

    if payload.name is not None:
        ws.name = payload.name
    if payload.plan is not None and payload.plan != ws.plan:
        # Plan is a billing entitlement, not a free-form label: an owner cannot
        # self-upgrade to enterprise by editing the record. Only a platform
        # admin (billing authority) may change it, and only to a known plan.
        if not getattr(current_user, "is_admin", False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Plan changes are managed by billing. Contact support to upgrade.",
            )
        if payload.plan not in ("free", "pro", "enterprise"):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unknown plan")
        ws.plan = payload.plan

    await log_audit_event(
        db, current_user.id, "workspace.update", "workspace", {"workspace_id": id}
    )
    await db.commit()
    await db.refresh(ws)

    resp = WorkspaceResponse.model_validate(ws)
    resp.role = membership.role
    return resp


@router.get("/{id}/members", response_model=List[MemberResponse])
async def list_workspace_members(
    id: str,
    membership: Membership = Depends(require_viewer),
    db: AsyncSession = Depends(get_db),
):
    """List members and their roles in workspace."""
    stmt = (
        select(Membership, User)
        .join(User, Membership.user_id == User.id)
        .where(Membership.workspace_id == id)
    )
    result = await db.execute(stmt)
    items = []
    for member_rec, user_rec in result.all():
        resp = MemberResponse.model_validate(member_rec)
        resp.user = user_rec
        items.append(resp)
    return items


@router.post("/{id}/members", response_model=MemberResponse, status_code=status.HTTP_201_CREATED)
async def add_workspace_member(
    id: str,
    payload: MemberAdd,
    membership: Membership = Depends(require_owner),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Invite/add a user to workspace with specific role (Owner only)."""
    user_stmt = select(User).where(User.email == payload.email)
    user_res = await db.execute(user_stmt)
    target_user = user_res.scalar_one_or_none()
    if not target_user:
        raise HTTPException(status_code=404, detail="User with this email not found")

    # Check if existing member
    mem_stmt = select(Membership).where(
        Membership.workspace_id == id,
        Membership.user_id == target_user.id,
    )
    existing_mem = await db.execute(mem_stmt)
    if existing_mem.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="User is already a member of this workspace")

    new_member = Membership(
        workspace_id=id,
        user_id=target_user.id,
        role=payload.role,
    )
    db.add(new_member)
    await log_audit_event(
        db, current_user.id, "workspace.member_add", "membership", {"target_user_id": target_user.id, "role": payload.role}
    )
    await db.commit()
    await db.refresh(new_member)

    resp = MemberResponse.model_validate(new_member)
    resp.user = target_user
    return resp


@router.patch("/{id}/members/{user_id}", response_model=MemberResponse)
async def update_member_role(
    id: str,
    user_id: str,
    payload: MemberUpdate,
    membership: Membership = Depends(require_owner),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update role of an existing member (Owner only)."""
    mem_stmt = select(Membership).where(
        Membership.workspace_id == id,
        Membership.user_id == user_id,
    )
    res = await db.execute(mem_stmt)
    target_mem = res.scalar_one_or_none()
    if not target_mem:
        raise HTTPException(status_code=404, detail="Member not found in workspace")

    target_mem.role = payload.role
    await log_audit_event(
        db, current_user.id, "workspace.member_update", "membership", {"target_user_id": user_id, "new_role": payload.role}
    )
    await db.commit()
    await db.refresh(target_mem)

    u_res = await db.execute(select(User).where(User.id == user_id))
    resp = MemberResponse.model_validate(target_mem)
    resp.user = u_res.scalar_one_or_none()
    return resp


@router.delete("/{id}/members/{user_id}")
async def remove_member(
    id: str,
    user_id: str,
    membership: Membership = Depends(require_owner),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove member from workspace (Owner only)."""
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Owner cannot remove themselves from workspace")

    mem_stmt = select(Membership).where(
        Membership.workspace_id == id,
        Membership.user_id == user_id,
    )
    res = await db.execute(mem_stmt)
    target_mem = res.scalar_one_or_none()
    if not target_mem:
        raise HTTPException(status_code=404, detail="Member not found")

    await db.delete(target_mem)
    await log_audit_event(
        db, current_user.id, "workspace.member_remove", "membership", {"target_user_id": user_id}
    )
    await db.commit()
    return {"message": "Member removed successfully"}
