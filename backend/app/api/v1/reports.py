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
    ensure_workspace_member,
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
from app.services.llm_adapter import LLMUnavailableError, llm_adapter

router = APIRouter(tags=["Reports"])


async def _report_or_404(db: AsyncSession, report_id: str) -> Report:
    report = (await db.execute(
        select(Report).where(Report.id == report_id)
    )).scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report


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
    if llm_adapter.provider == "mock":
        raise HTTPException(status_code=503, detail="Report could not be generated: no AI provider is configured.")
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

    system_prompt = "You are Teyrano AI's Report Synthesizer. Produce a clean, structured executive Markdown report with summary, key takeaways, and operational recommendations."
    try:
        content = await llm_adapter.generate_response(system_prompt, summary_context)
    except LLMUnavailableError as e:
        # No report is stored. Persisting a template as an "executive summary" would
        # put fabricated analysis into a document people act on.
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Report could not be generated: AI provider '{e.provider}' is unavailable ({e.reason}).",
        )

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
    """Fetch report details. Caller must belong to the owning workspace.

    A report synthesizes a tenant's documents and tasks into an executive
    summary, so reading one by id is a tenant-sensitive access exactly like the
    document vault — membership is verified before any content is returned."""
    rep = await _report_or_404(db, id)
    await ensure_workspace_member(db, current_user, rep.workspace_id)
    return rep


@router.get("/reports/{id}/export")
async def export_report(
    id: str,
    format: str = "pdf",
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export report content in requested format (csv or pdf/text).

    The export carries the same synthesized tenant content as the read, so the
    owning-workspace membership check is applied before any bytes leave."""
    rep = await _report_or_404(db, id)
    await ensure_workspace_member(db, current_user, rep.workspace_id)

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
