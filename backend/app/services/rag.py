import math
from dataclasses import dataclass, field
from typing import List, Dict, Any, Optional, Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.models.models import Document, Chunk, Citation, Message, Memory
from app.services.llm_adapter import (
    LLMUnavailableError,
    EmbeddingUnavailableError,
    llm_adapter,
    embedding_adapter,
)


@dataclass
class RagAnswer:
    """An answer plus the provenance needed to describe it honestly.

    `citations` are only ever populated when a model actually produced `text` from
    those chunks. An unavailable provider therefore returns zero citations rather
    than dressing a non-answer in real-looking sources.
    """

    text: str
    citations: List[Dict[str, Any]] = field(default_factory=list)
    ai_generated: bool = False
    model_provider: str = ""
    unavailable_reason: Optional[str] = None


def cosine_similarity(v1: List[float], v2: List[float]) -> float:
    """Compute cosine similarity between two dense vectors."""
    if not v1 or not v2 or len(v1) != len(v2):
        return 0.0
    dot = sum(a * b for a, b in zip(v1, v2))
    norm1 = math.sqrt(sum(a * a for a in v1))
    norm2 = math.sqrt(sum(b * b for b in v2))
    if norm1 == 0.0 or norm2 == 0.0:
        return 0.0
    return dot / (norm1 * norm2)


RAG_MAX_CANDIDATE_CHUNKS = 500  # Cap candidates fetched into memory for similarity scoring


async def retrieve_relevant_chunks(
    db: AsyncSession,
    workspace_id: str,
    query: str,
    top_k: int = 4,
) -> List[Tuple[Chunk, Document, float]]:
    """Retrieve top-k chunks in workspace by semantic cosine similarity."""
    query_vector = await embedding_adapter.get_embedding(query)

    # Candidate cap: score only the most recent chunks of the workspace's indexed
    # documents instead of loading the whole workspace. The embedding column is a
    # JSON array (no pgvector index), so retrieval cost grows with the scan size;
    # this bounds it per query. Documents are ordered by their id so the cap is
    # deterministic within a workspace. RAG_MAX_CANDIDATE_CHUNKS keeps the fetched
    # chunk set bounded for memory.
    doc_ids = (
        select(Document.id)
        .where(Document.workspace_id == workspace_id)
        .order_by(Document.created_at.desc(), Document.id)
        .limit(RAG_MAX_CANDIDATE_CHUNKS)
        .scalar_subquery()
    )
    stmt = (
        select(Chunk, Document)
        .join(Document, Chunk.document_id == Document.id)
        .where(Document.id.in_(doc_ids))
        .order_by(Document.created_at.desc(), Chunk.chunk_index.asc())
    )
    result = await db.execute(stmt)
    records = result.all()

    scored_chunks: List[Tuple[Chunk, Document, float]] = []
    for chunk, doc in records:
        if chunk.embedding:
            sim = cosine_similarity(query_vector, chunk.embedding)
        else:
            sim = 0.0
        
        # Keyword bonus for exact matches
        q_words = set(query.lower().split())
        c_words = set(chunk.content.lower().split())
        keyword_overlap = len(q_words.intersection(c_words)) / max(len(q_words), 1)
        composite_score = sim * 0.75 + keyword_overlap * 0.25

        scored_chunks.append((chunk, doc, composite_score))

    # Sort descending by score
    scored_chunks.sort(key=lambda x: x[2], reverse=True)
    return scored_chunks[:top_k]


async def _safe_retrieve(
    db: AsyncSession, workspace_id: str, query: str
) -> Tuple[List[Tuple[Chunk, Document, float]], Optional[str]]:
    """Retrieve chunks, returning (matches, search_error_reason).

    An empty match list is a normal answer to 'the knowledge base does not cover
    this'. A failed query embedding is different — semantic search could not run at
    all — so the two cases must not be collapsed into one falsy value.
    """
    try:
        return await retrieve_relevant_chunks(db, workspace_id, query, top_k=4), None
    except EmbeddingUnavailableError as e:
        return [], e.reason


async def _consented_memories(
    db: AsyncSession, workspace_id: str, user_id: str
) -> List[str]:
    """Facts the user stored for themselves and has not revoked consent on.

    Only the requesting user's own rows are read (memory is per-user), and only
    rows with consent=True are handed to the model. Revoking consent therefore
    removes a fact from future answers immediately.
    """
    rows = (
        await db.execute(
            select(Memory)
            .where(
                Memory.workspace_id == workspace_id,
                Memory.user_id == user_id,
                Memory.consent == True,  # noqa: E712 - SQLAlchemy column comparison
            )
            .order_by(Memory.updated_at.desc())
        )
    ).scalars().all()
    return [f"- {m.key}: {m.value}" for m in rows]


async def generate_rag_answer(
    db: AsyncSession,
    workspace_id: str,
    query: str,
    chat_history: List[Dict[str, str]] = None,
    user_id: str = None,
) -> RagAnswer:
    """
    RAG Pipeline:
    1. Retrieve top chunks.
    2. Build context prompt with numbered sources.
    3. Generate answer via LLM adapter.
    4. Construct structured citation objects with document title, page, and timestamp.

    If no answer can be generated, step 4 is skipped: retrieval found the material,
    but nothing read it, so there is nothing to attribute.
    """
    scored, search_error = await _safe_retrieve(db, workspace_id, query)

    context_snippets = []
    citations_data = []

    for idx, (chunk, doc, score) in enumerate(scored, start=1):
        source_label = f"Source [{idx}] - {doc.title}"
        if chunk.page is not None:
            source_label += f" (Page {chunk.page})"
        if chunk.timestamp_start is not None:
            source_label += f" ({int(chunk.timestamp_start)}s - {int(chunk.timestamp_end or chunk.timestamp_start)}s)"

        context_snippets.append(f"{source_label}:\n\"{chunk.content}\"")

        citations_data.append({
            "document_id": doc.id,
            "chunk_id": chunk.id,
            "quote": chunk.content[:200] + ("..." if len(chunk.content) > 200 else ""),
            "page": chunk.page,
            "timestamp": chunk.timestamp_start,
            "document_title": doc.title,
        })

    context_str = "\n\n".join(context_snippets) if context_snippets else (
        f"Semantic search was unavailable ({search_error})." if search_error
        else "No indexed workspace documents found."
    )

    memories = await _consented_memories(db, workspace_id, user_id) if user_id else []

    system_prompt = (
        "You are Teyrano AI, a private knowledge assistant. "
        "Strict rules:\n"
        "1. Never guess or hallucinate. Use only the provided workspace context and user memory.\n"
        "2. User data is strictly private and never used for model training.\n"
        "3. Every factual statement must cite its source (e.g., [Source 1], [Document Name], or timestamp).\n"
        "4. If no information is found in context, clearly state that the knowledge base lacks information on this topic.\n"
        "5. User memory holds consented preferences; apply them to style and constraints, "
        "never as a factual source about the workspace."
    )

    memory_block = ""
    if memories:
        memory_block = (
            "User Memory (explicitly consented preferences):\n"
            + "\n".join(memories)
            + "\n\n"
        )

    user_prompt = f"{memory_block}Workspace Context:\n{context_str}\n\nUser Question:\n{query}"

    provider = llm_adapter.provider
    try:
        answer_text = await llm_adapter.generate_response(system_prompt, user_prompt)
    except LLMUnavailableError as e:
        # The retrieval below really did happen, so naming the matched documents is a
        # true statement. Claiming an answer, or attaching citations, would not be.
        titles = sorted({c["document_title"] for c in citations_data if c.get("document_title")})
        matched = (
            " Retrieval did find relevant material in: " + ", ".join(titles[:5]) + "."
            if titles
            else " No indexed material matched this question either."
        )
        return RagAnswer(
            text=(
                f"No answer was generated — the AI provider '{e.provider}' is unavailable "
                f"({e.reason}). Everything below is your own indexed content, not an "
                f"AI conclusion." + matched
            ),
            citations=[],
            ai_generated=False,
            model_provider=e.provider,
            unavailable_reason=e.reason,
        )

    # An explicitly configured mock provider echoes the question; it has read nothing.
    if provider == "mock":
        return RagAnswer(
            text=answer_text,
            citations=[],
            ai_generated=False,
            model_provider=provider,
        )

    return RagAnswer(
        text=answer_text,
        citations=citations_data,
        ai_generated=True,
        model_provider=provider,
    )
