import math
from typing import List, Dict, Any, Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.models.models import Document, Chunk, Citation, Message, Memory
from app.services.llm_adapter import llm_adapter, embedding_adapter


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


async def retrieve_relevant_chunks(
    db: AsyncSession,
    workspace_id: str,
    query: str,
    top_k: int = 4,
) -> List[Tuple[Chunk, Document, float]]:
    """Retrieve top-k chunks in workspace by semantic cosine similarity."""
    query_vector = await embedding_adapter.get_embedding(query)

    # Fetch all chunks in workspace's indexed documents
    stmt = (
        select(Chunk, Document)
        .join(Document, Chunk.document_id == Document.id)
        .where(Document.workspace_id == workspace_id)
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
) -> Tuple[str, List[Dict[str, Any]]]:
    """
    RAG Pipeline:
    1. Retrieve top chunks.
    2. Build context prompt with numbered sources.
    3. Generate answer via LLM adapter.
    4. Construct structured citation objects with document title, page, and timestamp.
    """
    scored = await retrieve_relevant_chunks(db, workspace_id, query, top_k=4)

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

    context_str = "\n\n".join(context_snippets) if context_snippets else "No indexed workspace documents found."

    memories = await _consented_memories(db, workspace_id, user_id) if user_id else []

    system_prompt = (
        "You are NEXUS AI, a private knowledge assistant. "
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

    answer_text = await llm_adapter.generate_response(system_prompt, user_prompt)

    return answer_text, citations_data
