import os
import io
import re
import csv
import html
import hashlib
import logging
from typing import List, Dict, Any, Tuple
from fastapi import UploadFile, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.core.config import settings
from app.models.models import Document, Chunk, DocumentStatus, Job, JobStatus
from app.services.llm_adapter import embedding_adapter

logger = logging.getLogger(__name__)

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt", ".md", ".html", ".htm", ".csv", ".py", ".json"}

# Plain-text / code-like formats we simply decode and hand back verbatim.
_TEXT_LIKE_TYPES = {"txt", "md", "py", "json"}


def _strip_html(content: bytes) -> str:
    """Reduce an HTML document to readable text (drop script/style, unwrap tags)."""
    raw = content.decode("utf-8", errors="ignore")
    # Remove non-content blocks entirely (scripts, styles, comments).
    raw = re.sub(r"<script[\s\S]*?</script>", " ", raw, flags=re.IGNORECASE)
    raw = re.sub(r"<style[\s\S]*?</style>", " ", raw, flags=re.IGNORECASE)
    raw = re.sub(r"<!--[\s\S]*?-->", " ", raw)
    # Convert block-level breaks to newlines so chunking keeps structure.
    raw = re.sub(r"(?i)</(p|div|li|tr|h[1-6]|section|article|br)>", "\n", raw)
    # Drop any remaining tags.
    raw = re.sub(r"<[^>]+>", " ", raw)
    raw = html.unescape(raw)
    # Collapse whitespace but preserve line breaks.
    lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in raw.splitlines()]
    return "\n".join(ln for ln in lines if ln)


def _flatten_csv(content: bytes) -> str:
    """Render CSV rows as readable "header: value" lines for text extraction."""
    text = content.decode("utf-8-sig", errors="ignore")
    reader = csv.reader(io.StringIO(text))
    rows = [r for r in reader if any(cell.strip() for cell in r)]
    if not rows:
        return ""
    header = rows[0]
    out: List[str] = []
    for row in rows[1:]:
        pairs = [
            f"{header[i].strip()}: {row[i].strip()}"
            for i in range(min(len(header), len(row)))
            if i < len(row) and row[i].strip()
        ]
        if pairs:
            out.append(" | ".join(pairs))
    # Prepend the header line so single-row files still yield context.
    return (" | ".join(h.strip() for h in header if h.strip()) + "\n" if header else "") + "\n".join(out)


def calculate_checksum(content: bytes) -> str:
    """Compute SHA-256 hash for incremental deduplication."""
    return hashlib.sha256(content).hexdigest()


async def validate_file(file: UploadFile) -> Tuple[str, bytes]:
    """Validate extension and file size."""
    filename = file.filename or "unknown"
    _, ext = os.path.splitext(filename.lower())
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{ext}'. Allowed formats: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    content = await file.read()
    if len(content) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"File exceeds maximum size of {settings.MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)}MB",
        )
    return ext[1:], content


def extract_text_from_bytes(file_type: str, content: bytes) -> List[Dict[str, Any]]:
    """
    Extract text and page metadata from file bytes.
    Returns list of dicts: [{"text": str, "page": int}]
    """
    pages_data: List[Dict[str, Any]] = []

    if file_type == "pdf":
        try:
            import pypdf
            reader = pypdf.PdfReader(io.BytesIO(content))
            for page_num, page in enumerate(reader.pages, start=1):
                extracted = page.extract_text() or ""
                if extracted.strip():
                    pages_data.append({"text": extracted, "page": page_num})
        except Exception as e:
            logger.warning(f"pypdf extraction error, fallback to raw text: {e}")
            pages_data.append({"text": content.decode("utf-8", errors="ignore"), "page": 1})

    elif file_type == "docx":
        try:
            import docx
            doc = docx.Document(io.BytesIO(content))
            full_text = "\n".join([p.text for p in doc.paragraphs if p.text.strip()])
            pages_data.append({"text": full_text, "page": 1})
        except Exception as e:
            logger.warning(f"docx parsing error: {e}")
            pages_data.append({"text": content.decode("utf-8", errors="ignore"), "page": 1})

    elif file_type in ("html", "htm"):
        pages_data.append({"text": _strip_html(content), "page": 1})

    elif file_type == "csv":
        pages_data.append({"text": _flatten_csv(content), "page": 1})

    else:  # txt, md, py, json
        text = content.decode("utf-8", errors="ignore")
        pages_data.append({"text": text, "page": 1})

    return pages_data


def chunk_text(
    pages_data: List[Dict[str, Any]],
    chunk_size: int = 500,
    chunk_overlap: int = 50,
) -> List[Dict[str, Any]]:
    """
    Split text into overlapping chunks while preserving page numbers.
    """
    chunks = []
    chunk_idx = 0

    for item in pages_data:
        text = item["text"]
        page = item["page"]
        words = text.split()

        if not words:
            continue

        start = 0
        while start < len(words):
            end = min(start + chunk_size, len(words))
            chunk_str = " ".join(words[start:end])
            chunks.append({
                "content": chunk_str,
                "page": page,
                "chunk_index": chunk_idx,
            })
            chunk_idx += 1
            if end == len(words):
                break
            start += chunk_size - chunk_overlap

    return chunks


async def index_document_content(
    db: AsyncSession,
    document: Document,
    content: bytes,
    job: Job,
) -> int:
    """
    Full pipeline: extract -> chunk -> embed -> persist chunks in DB.
    """
    try:
        document.status = DocumentStatus.PROCESSING
        job.status = JobStatus.IN_PROGRESS
        job.progress = 10
        await db.commit()

        # 1. Extraction
        pages_data = extract_text_from_bytes(document.type, content)
        job.progress = 30
        await db.commit()

        # 2. Chunking
        raw_chunks = chunk_text(pages_data)
        if not raw_chunks:
            document.status = DocumentStatus.FAILED
            document.error_message = "No readable text content extracted"
            job.status = JobStatus.FAILED
            job.error = document.error_message
            await db.commit()
            return 0

        job.progress = 50
        await db.commit()

        # 3. Clean existing chunks if reindexing
        stmt = select(Chunk).where(Chunk.document_id == document.id)
        existing = await db.execute(stmt)
        for old_chunk in existing.scalars().all():
            await db.delete(old_chunk)

        # 4. Embed & save chunks
        total = len(raw_chunks)
        for i, c in enumerate(raw_chunks):
            embedding = await embedding_adapter.get_embedding(c["content"])
            chunk_obj = Chunk(
                document_id=document.id,
                content=c["content"],
                page=c.get("page"),
                chunk_index=c["chunk_index"],
                embedding=embedding,
            )
            db.add(chunk_obj)
            # Update progress between 50% and 95%
            progress_val = 50 + int((i / total) * 45)
            job.progress = min(progress_val, 95)

        document.status = DocumentStatus.INDEXED
        document.error_message = None
        job.status = JobStatus.COMPLETED
        job.progress = 100
        await db.commit()
        return total

    except Exception as e:
        # A provider that breaks partway through the embed loop has already left
        # chunks staged in this session, and a reindex has already deleted the
        # previous good chunks. Recording the failure must not commit either, so
        # roll the whole rebuild back first: a failed index then leaves no orphan
        # chunk wearing a FAILED banner, and never empties the vault of the content
        # it had before (ai-honesty invariant 5 - on failure, no chunk is persisted).
        doc_id, job_id = document.id, job.id
        await db.rollback()
        logger.error(f"Failed to index document {doc_id}: {e}", exc_info=True)
        # The rollback expired the in-session rows; reload them explicitly so the
        # FAILED write is a clean UPDATE that fires no lazy load mid-commit inside
        # the async greenlet.
        document = (
            await db.execute(select(Document).where(Document.id == doc_id))
        ).scalar_one_or_none()
        job = (
            await db.execute(select(Job).where(Job.id == job_id))
        ).scalar_one_or_none()
        if document is not None:
            document.status = DocumentStatus.FAILED
            document.error_message = str(e)
        if job is not None:
            job.status = JobStatus.FAILED
            job.error = str(e)
        await db.commit()
        raise
