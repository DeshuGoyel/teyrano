import csv
import io
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.core.database import get_db
from app.core.rbac import (
    get_current_user,
    require_editor,
    require_viewer,
    log_audit_event,
)
from app.models.models import (
    User,
    Report,
    Document,
    Chunk,
    Task,
    Membership,
)
from app.schemas.schemas import ReportCreate, ReportResponse
from app.services.llm_adapter import llm_adapter

router = APIRouter(tags=["Reports"])


@router.get("/workspaces/{id}/reports", response_model=List[ReportResponse])
async def list_workspace_reports(
    id: str,
    membership: Membership = Depends(require_viewer),
    db: AsyncSession = Depends(get_db),
):
    """List all reports generated in workspace."""
    stmt = (
        select(Report)
        .where(Report.workspace_id == id)
        .order_by(Report.created_at.desc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("/workspaces/{id}/reports", response_model=ReportResponse, status_code=status.HTTP_201_CREATED)
async def generate_report(
    id: str,
    payload: ReportCreate,
    membership: Membership = Depends(require_editor),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Synthesize documents, transcripts, and tasks in workspace into an executive summary or analytics report.
    """
    # Fetch workspace documents
    docs_stmt = select(Document).where(Document.workspace_id == id)
    docs_res = await db.execute(docs_stmt)
    docs = docs_res.scalars().all()

    # Fetch workspace tasks
    tasks_stmt = select(Task).where(Task.workspace_id == id)
    tasks_res = await db.execute(tasks_stmt)
    tasks = tasks_res.scalars().all()

    summary_context = (
        f"Workspace Documents: {len(docs)} items ({', '.join([d.title for d in docs[:5]])}).\n"
        f"Workspace Tasks: {len(tasks)} items ({sum(1 for t in tasks if t.status == 'done')} completed).\n"
        f"Focus: {payload.prompt_focus or 'General overview and strategic insights'}"
    )

    system_prompt = "You are NEXUS AI's Report Synthesizer. Produce a clean, structured executive Markdown report with summary, key takeaways, and operational recommendations."
    content = await llm_adapter.generate_response(system_prompt, summary_context)

    report = Report(
        workspace_id=id,
        type=payload.type,
        content=content,
        format=payload.format,
    )
    db.add(report)
    await log_audit_event(
        db, current_user.id, "report.generate", "report", {"type": payload.type}
    )
    await db.commit()
    await db.refresh(report)
    return report


@router.get("/reports/{id}", response_model=ReportResponse)
async def get_report(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Fetch report details."""
    stmt = select(Report).where(Report.id == id)
    result = await db.execute(stmt)
    rep = result.scalar_one_or_none()
    if not rep:
        raise HTTPException(status_code=404, detail="Report not found")
    return rep


@router.get("/reports/{id}/export")
async def export_report(
    id: str,
    format: str = "pdf",
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export report content in requested format (csv or pdf/text)."""
    stmt = select(Report).where(Report.id == id)
    result = await db.execute(stmt)
    rep = result.scalar_one_or_none()
    if not rep:
        raise HTTPException(status_code=404, detail="Report not found")

    if format == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Report ID", "Type", "Created At", "Content"])
        writer.writerow([rep.id, rep.type, rep.created_at.isoformat(), rep.content])
        return Response(
            content=output.getvalue(),
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="report_{rep.id}.csv"'},
        )
    elif format == "pdf":
        # Formatted text document payload for PDF/document viewer
        return Response(
            content=rep.content.encode("utf-8"),
            media_type="text/plain",
            headers={"Content-Disposition": f'attachment; filename="report_{rep.id}.txt"'},
        )

    return Response(
        content=rep.content.encode("utf-8"),
        media_type="text/markdown",
        headers={"Content-Disposition": f'attachment; filename="report_{rep.id}.md"'},
    )
