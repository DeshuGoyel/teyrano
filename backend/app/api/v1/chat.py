from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.core.rbac import (
    ensure_workspace_member,
    get_current_user,
    require_viewer,
    log_audit_event,
)
from app.models.models import (
    User,
    ChatSession,
    Message,
    Citation,
    Membership,
)
from app.schemas.schemas import (
    ChatSessionCreate,
    ChatSessionResponse,
    MessageCreate,
    MessageResponse,
    FeedbackCreate,
)
from app.services.rag import generate_rag_answer

router = APIRouter(tags=["Chat"])


@router.post("/workspaces/{id}/chat/sessions", response_model=ChatSessionResponse, status_code=status.HTTP_201_CREATED)
async def create_chat_session(
    id: str,
    payload: ChatSessionCreate,
    membership: Membership = Depends(require_viewer),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new chat session in workspace."""
    session = ChatSession(
        workspace_id=id,
        user_id=current_user.id,
        title=payload.title or "New Chat",
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session


@router.get("/workspaces/{id}/chat/sessions", response_model=List[ChatSessionResponse])
async def list_chat_sessions(
    id: str,
    membership: Membership = Depends(require_viewer),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List chat sessions for user in workspace."""
    stmt = (
        select(ChatSession)
        .where(ChatSession.workspace_id == id, ChatSession.user_id == current_user.id)
        .order_by(ChatSession.created_at.desc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("/chat/sessions/{id}/messages", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
async def send_message(
    id: str,
    payload: MessageCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Post a user message, run RAG retrieval over indexed workspace documents & transcripts,
    generate an answer with strict citations, and return the assistant message with its
    citation metadata and provenance. If no answer could be generated, the message says
    so and carries no citations.
    """
    stmt = select(ChatSession).where(ChatSession.id == id)
    result = await db.execute(stmt)
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")
    # Answering from another workspace's RAG context (and its citations)
    # leaks tenant data; membership in the session's workspace is mandatory.
    await ensure_workspace_member(db, current_user, session.workspace_id)

    # 1. Save user message
    user_msg = Message(
        session_id=id,
        role="user",
        content=payload.content,
        ai_generated=False,
    )
    db.add(user_msg)
    await db.flush()

    # 2. Execute RAG retrieval & answer generation. generate_rag_answer never invents
    # an answer: if the provider is down it says so and returns no citations.
    rag = await generate_rag_answer(
        db=db,
        workspace_id=session.workspace_id,
        query=payload.content,
        user_id=current_user.id,
    )

    # 3. Save assistant message with its provenance, so a degraded reply stays
    # labelled after a reload instead of silently becoming a normal answer.
    asst_msg = Message(
        session_id=id,
        role="assistant",
        content=rag.text,
        ai_generated=rag.ai_generated,
        model_provider=rag.model_provider,
    )
    db.add(asst_msg)
    await db.flush()

    # 4. Attach citations to assistant message
    for c in rag.citations:
        citation_obj = Citation(
            message_id=asst_msg.id,
            document_id=c.get("document_id"),
            chunk_id=c.get("chunk_id"),
            quote=c.get("quote", ""),
            page=c.get("page"),
            timestamp=c.get("timestamp"),
            document_title=c.get("document_title"),
        )
        db.add(citation_obj)

    await db.commit()

    # Re-fetch with citations relationship populated
    fetch_stmt = (
        select(Message)
        .options(selectinload(Message.citations))
        .where(Message.id == asst_msg.id)
    )
    final_res = await db.execute(fetch_stmt)
    saved_asst_msg = final_res.scalar_one()

    return saved_asst_msg


@router.get("/chat/sessions/{id}/messages", response_model=List[MessageResponse])
async def get_session_messages(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all messages and citations for a chat session; requires
    membership in the session's workspace."""
    session = (await db.execute(select(ChatSession).where(ChatSession.id == id))).scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")
    await ensure_workspace_member(db, current_user, session.workspace_id)

    stmt = (
        select(Message)
        .options(selectinload(Message.citations))
        .where(Message.session_id == id)
        .order_by(Message.created_at.asc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("/chat/messages/{id}/feedback")
async def submit_message_feedback(
    id: str,
    payload: FeedbackCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Provide thumbs_up or thumbs_down feedback for model output quality tracking."""
    stmt = (
        select(Message, ChatSession)
        .join(ChatSession, Message.session_id == ChatSession.id)
        .where(Message.id == id)
    )
    result = await db.execute(stmt)
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Message not found")
    message, session = row
    await ensure_workspace_member(db, current_user, session.workspace_id)

    message.feedback = payload.feedback
    await log_audit_event(
        db, current_user.id, "chat.feedback", "message", {"message_id": id, "feedback": payload.feedback}
    )
    await db.commit()
    return {"message": "Feedback recorded", "feedback": message.feedback}
