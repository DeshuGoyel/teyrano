from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.core.database import get_db
from app.core.rbac import (
    get_current_user,
    require_editor,
    require_viewer,
    log_audit_event,
)
from app.models.models import User, Memory, Membership
from app.schemas.schemas import MemoryCreate, MemoryUpdate, MemoryResponse

router = APIRouter(tags=["Memory"])


@router.get("/workspaces/{id}/memory", response_model=List[MemoryResponse])
async def list_workspace_memories(
    id: str,
    membership: Membership = Depends(require_viewer),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve long-term memory facts for the user in this workspace."""
    stmt = (
        select(Memory)
        .where(Memory.workspace_id == id, Memory.user_id == current_user.id)
        .order_by(Memory.updated_at.desc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("/workspaces/{id}/memory", response_model=MemoryResponse, status_code=status.HTTP_201_CREATED)
async def create_memory_item(
    id: str,
    payload: MemoryCreate,
    membership: Membership = Depends(require_editor),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Store an explicit fact or user preference with user consent."""
    memory_item = Memory(
        workspace_id=id,
        user_id=current_user.id,
        key=payload.key,
        value=payload.value,
        editable=payload.editable,
        consent=payload.consent,
    )
    db.add(memory_item)
    await log_audit_event(
        db, current_user.id, "memory.create", "memory", {"key": payload.key}
    )
    await db.commit()
    await db.refresh(memory_item)
    return memory_item


@router.patch("/memory/{id}", response_model=MemoryResponse)
async def update_memory_item(
    id: str,
    payload: MemoryUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Edit a stored memory item, or revoke consent on it.

    ``editable`` only locks the stored content (key/value). It must never block
    consent revocation or deletion: a user has to be able to withdraw a fact
    from use even after the record was locked.
    """
    stmt = select(Memory).where(Memory.id == id, Memory.user_id == current_user.id)
    result = await db.execute(stmt)
    memory_item = result.scalar_one_or_none()
    if not memory_item:
        raise HTTPException(status_code=404, detail="Memory item not found")

    content_update = (
        payload.key is not None or payload.value is not None or payload.editable is not None
    )
    if content_update and not memory_item.editable:
        raise HTTPException(
            status_code=403,
            detail="This memory record is locked (non-editable); consent can still be revoked",
        )

    if payload.key is not None:
        memory_item.key = payload.key
    if payload.value is not None:
        memory_item.value = payload.value
    if payload.editable is not None:
        memory_item.editable = payload.editable
    if payload.consent is not None:
        memory_item.consent = payload.consent

    await log_audit_event(
        db, current_user.id, "memory.update", "memory", {"memory_id": id}
    )
    await db.commit()
    await db.refresh(memory_item)
    return memory_item


@router.delete("/memory/{id}")
async def delete_memory_item(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Permanently delete a memory record."""
    stmt = select(Memory).where(Memory.id == id, Memory.user_id == current_user.id)
    result = await db.execute(stmt)
    memory_item = result.scalar_one_or_none()
    if not memory_item:
        raise HTTPException(status_code=404, detail="Memory item not found")

    await log_audit_event(
        db, current_user.id, "memory.delete", "memory", {"memory_id": id, "key": memory_item.key}
    )
    await db.delete(memory_item)
    await db.commit()
    return {"message": "Memory item removed"}
