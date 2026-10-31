import asyncio
import logging
import os
import sys

# Ensure app package is discoverable
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from datetime import datetime, timezone, timedelta
from app.core.database import AsyncSessionLocal, engine, Base, detect_schema_drift, describe_schema_drift
from app.core.security import get_password_hash
from app.models.models import (
    User,
    Workspace,
    Membership,
    RoleEnum,
    Document,
    Chunk,
    Transcript,
    DocumentStatus,
    ChatSession,
    Message,
    Citation,
    Task,
    TaskStatus,
    Report,
    Memory,
    Job,
    JobStatus,
    AuditLog,
    Integration,
)
from app.services.llm_adapter import embedding_adapter
from app.core.config import settings

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("seed")


async def run_seed():
    env = (settings.ENVIRONMENT or "").lower()
    if env in ("production", "prod"):
        raise RuntimeError(
            "Refusing to run the demo seed in production: it creates known "
            "weak-password accounts (Password123!) and a pre-paid enterprise "
            "workspace. Provision real accounts through registration instead."
        )
    logger.info("Initializing schema tables...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    # The seed writes to every table, so a schema that predates a migration would
    # fail mid-seed with a raw "no such column" error. Name the fix instead.
    drift = await detect_schema_drift(engine)
    if drift:
        raise RuntimeError(
            "Refusing to seed a database whose schema is behind the code - missing "
            f"columns [{describe_schema_drift(drift)}]. Run `alembic upgrade head` first."
        )

    async with AsyncSessionLocal() as session:
        # Check if already seeded
        from sqlalchemy.future import select
        res = await session.execute(select(User).where(User.email == "owner@nexus.ai"))
        if res.scalar_one_or_none():
            logger.info("Database already seeded. Skipping.")
            return

        logger.info("Creating seed users...")
        owner_user = User(
            email="owner@nexus.ai",
            name="Alex Mercer (Owner)",
            password_hash=get_password_hash("Password123!"),
        )
        editor_user = User(
            email="editor@nexus.ai",
            name="Samantha Reed (Editor)",
            password_hash=get_password_hash("Password123!"),
        )
        viewer_user = User(
            email="viewer@nexus.ai",
            name="David Chen (Viewer)",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([owner_user, editor_user, viewer_user])
        await session.flush()

        logger.info("Creating workspace and memberships...")
        workspace = Workspace(
            name="Teyrano Demo Brain",
            owner_id=owner_user.id,
            plan="enterprise",
        )
        session.add(workspace)
        await session.flush()

        mem_owner = Membership(workspace_id=workspace.id, user_id=owner_user.id, role=RoleEnum.OWNER)
        mem_editor = Membership(workspace_id=workspace.id, user_id=editor_user.id, role=RoleEnum.EDITOR)
        mem_viewer = Membership(workspace_id=workspace.id, user_id=viewer_user.id, role=RoleEnum.VIEWER)
        session.add_all([mem_owner, mem_editor, mem_viewer])
        await session.flush()

        logger.info("Creating documents and chunks...")
        doc1 = Document(
            workspace_id=workspace.id,
            title="Teyrano Architecture Whitepaper.pdf",
            type="pdf",
            status=DocumentStatus.INDEXED,
            checksum="a1b2c3d4e5f6001",
            file_size=245000,
        )
        doc2 = Document(
            workspace_id=workspace.id,
            title="Security & RBAC Operational Guide.docx",
            type="docx",
            status=DocumentStatus.INDEXED,
            checksum="a1b2c3d4e5f6002",
            file_size=180000,
        )
        session.add_all([doc1, doc2])
        await session.flush()

        # Chunk vectors come from the configured embedding provider. On the
        # development "mock" provider they are deterministic pseudo-vectors, so
        # semantic retrieval is only meaningful once a real provider is configured.
        c1_text = "Teyrano operates on a multi-tier modular architecture powered by FastAPI and pgvector. Data is segregated per workspace with strict tenant isolation."
        c2_text = "Incremental indexing prevents full re-builds by checking document checksums and updating only modified or newly added chunks."
        c3_text = "Role-based access control enforces three tiers: Owner for workspace settings and billing, Editor for content and ingestion, and Viewer for query-only."

        e1 = await embedding_adapter.get_embedding(c1_text)
        e2 = await embedding_adapter.get_embedding(c2_text)
        e3 = await embedding_adapter.get_embedding(c3_text)

        chunk1 = Chunk(document_id=doc1.id, content=c1_text, page=1, chunk_index=0, embedding=e1)
        chunk2 = Chunk(document_id=doc1.id, content=c2_text, page=2, chunk_index=1, embedding=e2)
        chunk3 = Chunk(document_id=doc2.id, content=c3_text, page=1, chunk_index=0, embedding=e3)
        session.add_all([chunk1, chunk2, chunk3])
        await session.flush()

        logger.info("Creating YouTube video transcript...")
        yt_doc = Document(
            workspace_id=workspace.id,
            title="Vector RAG Deep Dive & Benchmarks",
            type="youtube",
            source_url="https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            status=DocumentStatus.INDEXED,
        )
        session.add(yt_doc)
        await session.flush()

        transcript = Transcript(
            document_id=yt_doc.id,
            video_url="https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            language="en",
            status=DocumentStatus.INDEXED,
            raw_text="[0.0s] Exploring pgvector vs dedicated vector databases in enterprise production environments.",
        )
        session.add(transcript)

        yt_chunk_text = "When indexing video transcripts, each knowledge chunk binds exact timestamp intervals enabling citations to jump directly to relevant video seconds."
        yt_emb = await embedding_adapter.get_embedding(yt_chunk_text)
        yt_chunk = Chunk(
            document_id=yt_doc.id,
            content=yt_chunk_text,
            timestamp_start=45.0,
            timestamp_end=72.0,
            chunk_index=0,
            embedding=yt_emb,
        )
        session.add(yt_chunk)
        await session.flush()

        logger.info("Creating chat session with citations...")
        chat = ChatSession(
            workspace_id=workspace.id,
            user_id=owner_user.id,
            title="Architecture & Incremental Indexing Query",
        )
        session.add(chat)
        await session.flush()

        msg_user = Message(
            session_id=chat.id,
            role="user",
            content="How does Teyrano handle document updates without re-indexing the whole system?",
        )
        session.add(msg_user)
        await session.flush()

        # Demo content, written by this seed script - not produced by a model. It is
        # labelled so the console cannot present a fixture as an AI answer.
        msg_asst = Message(
            session_id=chat.id,
            role="assistant",
            content="Teyrano uses incremental indexing by computing cryptographic file checksums upon upload. When updates occur, only modified chunks are refreshed without rebuilding unaffected documents.",
            ai_generated=False,
            model_provider="seed-demo",
        )
        session.add(msg_asst)
        await session.flush()

        cit1 = Citation(
            message_id=msg_asst.id,
            document_id=doc1.id,
            chunk_id=chunk2.id,
            quote="Incremental indexing prevents full re-builds by checking document checksums and updating only modified or newly added chunks.",
            page=2,
            document_title=doc1.title,
        )
        session.add(cit1)

        logger.info("Creating tasks, memory, and reports...")
        task1 = Task(
            workspace_id=workspace.id,
            title="Configure staging pgvector index tuning",
            description="Run IVFFlat / HNSW performance audit with k6 load runner",
            assignee="Alex Mercer",
            due_date=datetime.now(timezone.utc) + timedelta(days=3),
            status=TaskStatus.IN_PROGRESS,
            source_message_id=msg_asst.id,
        )
        task2 = Task(
            workspace_id=workspace.id,
            title="Review n8n automation webhook security payload",
            description="Ensure X-Nexus-Secret authentication header is verified on all ingestion triggers",
            assignee="Samantha Reed",
            due_date=datetime.now(timezone.utc) + timedelta(days=5),
            status=TaskStatus.TODO,
        )
        session.add_all([task1, task2])

        mem1 = Memory(
            workspace_id=workspace.id,
            user_id=owner_user.id,
            key="preferred_tone",
            value="Concise, technical, with code snippets and bulleted key points",
            editable=True,
            consent=True,
        )
        mem2 = Memory(
            workspace_id=workspace.id,
            user_id=owner_user.id,
            key="domain_context",
            value="Enterprise SaaS AI automation and knowledge retrieval",
            editable=True,
            consent=True,
        )
        session.add_all([mem1, mem2])

        report1 = Report(
            workspace_id=workspace.id,
            type="executive",
            content="# Teyrano Demo Executive Brief\n\n- **Resources in this workspace:** 3 documents, 4 indexed chunks, 1 video transcript\n- **Chat sessions:** 1\n- **Note:** every record in this workspace was created by `app/seeds/seed_data.py` and is demo data, not customer data.",
            format="markdown",
        )
        session.add(report1)

        integ = Integration(
            workspace_id=workspace.id,
            provider="n8n",
            status="active",
        )
        session.add(integ)

        job1 = Job(
            type="ingest_document",
            status=JobStatus.COMPLETED,
            progress=100,
            metadata_info={"document_id": doc1.id},
        )
        session.add(job1)

        audit1 = AuditLog(
            user_id=owner_user.id,
            action="workspace.seed",
            entity="system",
            metadata_info={"status": "initial_seed_completed"},
        )
        session.add(audit1)

        await session.commit()
        logger.info("Successfully completed Teyrano demo seed initialization!")


if __name__ == "__main__":
    asyncio.run(run_seed())
