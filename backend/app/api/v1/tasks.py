from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.core.database import get_db
from app.core.rbac import (
    ensure_workspace_member,
    get_current_user,
    require_editor,
    require_viewer,
    log_audit_event,
)
from app.models.models import (
    User,
    Task,
    Message,
    ChatSession,
    Membership,
    RoleEnum,
    TaskStatus,
)
from app.schemas.schemas import TaskCreate, TaskUpdate, TaskResponse
from app.services.llm_adapter import LLMUnavailableError, llm_adapter

router = APIRouter(tags=["Tasks"])


@router.get("/workspaces/{id}/tasks", response_model=List[TaskResponse])
async def list_workspace_tasks(
    id: str,
    status_filter: Optional[TaskStatus] = None,
    membership: Membership = Depends(require_viewer),
    db: AsyncSession = Depends(get_db),
):
    """List tasks in workspace with optional status filter."""
    query = select(Task).where(Task.workspace_id == id)
    if status_filter:
        query = query.where(Task.status == status_filter)
    query = query.order_by(Task.created_at.desc())
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/workspaces/{id}/tasks", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_task(
    id: str,
    payload: TaskCreate,
    membership: Membership = Depends(require_editor),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new manual task in workspace."""
    task = Task(
        workspace_id=id,
        title=payload.title,
        description=payload.description,
        assignee=payload.assignee or current_user.name,
        due_date=payload.due_date,
        status=payload.status,
    )
    db.add(task)
    await log_audit_event(
        db, current_user.id, "task.create", "task", {"title": payload.title}
    )
    await db.commit()
    await db.refresh(task)
    return task


@router.patch("/tasks/{id}", response_model=TaskResponse)
async def update_task(
    id: str,
    payload: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update task details or change status (todo, in_progress, done).

    The task's own workspace is the authorization scope: the caller must be
    at least an editor there, even though the id is not workspace-pathed.
    """
    stmt = select(Task).where(Task.id == id)
    result = await db.execute(stmt)
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    await ensure_workspace_member(
        db, current_user, task.workspace_id, [RoleEnum.OWNER, RoleEnum.EDITOR]
    )

    if payload.title is not None:
        task.title = payload.title
    if payload.description is not None:
        task.description = payload.description
    if payload.assignee is not None:
        task.assignee = payload.assignee
    if payload.due_date is not None:
        task.due_date = payload.due_date
    if payload.status is not None:
        task.status = payload.status

    await log_audit_event(
        db, current_user.id, "task.update", "task", {"task_id": id, "status": task.status}
    )
    await db.commit()
    await db.refresh(task)
    return task


@router.delete("/tasks/{id}")
async def delete_task(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a task. Requires editor rights in the task's workspace."""
    stmt = select(Task).where(Task.id == id)
    result = await db.execute(stmt)
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    await ensure_workspace_member(
        db, current_user, task.workspace_id, [RoleEnum.OWNER, RoleEnum.EDITOR]
    )

    await log_audit_event(
        db, current_user.id, "task.delete", "task", {"task_id": id}
    )
    await db.delete(task)
    await db.commit()
    return {"message": "Task deleted successfully"}


@router.post("/tasks/generate-from-message/{message_id}", response_model=TaskResponse)
async def generate_task_from_message(
    message_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Extract action item from chat message content using AI and create a task.

    Returns 503 when no AI provider is reachable. The fallback title below is built
    from the message itself, but it is not an extraction, so we do not pretend a task
    was summarised when nothing summarised it.
    """
    stmt = (
        select(Message, ChatSession)
        .join(ChatSession, Message.session_id == ChatSession.id)
        .where(Message.id == message_id)
    )
    res = await db.execute(stmt)
    row = res.first()
    if not row:
        raise HTTPException(status_code=404, detail="Message not found")

    message, session = row
    # Reading a foreign workspace's chat content via task generation is a data
    # leak; require membership before touching the message.
    await ensure_workspace_member(db, current_user, session.workspace_id)

    # AI Extraction prompt
    system_prompt = "Extract an actionable task title and brief description from the following message. Respond in format: Title | Description"
    user_prompt = f"Message: {message.content}"
    try:
        extraction = await llm_adapter.generate_response(system_prompt, user_prompt)
    except LLMUnavailableError as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Task could not be extracted: AI provider '{e.provider}' is unavailable ({e.reason}).",
        )

    if "|" in extraction:
        parts = extraction.split("|", 1)
        title = parts[0].strip()
        description = parts[1].strip()
    else:
        title = f"Action Item from Chat: {message.content[:40]}..."
        description = message.content[:200]

    task = Task(
        workspace_id=session.workspace_id,
        title=title[:250],
        description=description,
        assignee=current_user.name,
        status=TaskStatus.TODO,
        source_message_id=message.id,
    )
    db.add(task)
    await log_audit_event(
        db, current_user.id, "task.generate", "task", {"source_message_id": message_id}
    )
    await db.commit()
    await db.refresh(task)
    return task
