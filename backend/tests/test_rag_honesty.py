"""The RAG answer builder is where the worst honesty failure could live: a
fabricated paragraph wearing genuine sources (ai-honesty invariant 2, and the
"worst failure mode" the contract names explicitly). Nothing here reaches a real
provider or database - every branch of `generate_rag_answer` is driven through
its two injected seams (`_safe_retrieve` and `llm_adapter`), so the provenance
decision is pinned in isolation and runs in milliseconds.

What the cases lock in:
  * a matched document is only ever turned into citations when a model actually
    read it - a down provider returns zero citations and says so;
  * an explicitly-configured mock is never dressed up as an AI answer;
  * only a live, successful generation attaches citations and sets ai_generated.
And the pure ranking primitive `cosine_similarity`, which silently orders every
retrieval result, is pinned against the degenerate inputs that must score 0.
"""

# R1 refocus: these tests exercise routes that register only when the module
# is in LABS_MODULES (knowledge). Off = skipped, never silently green.
from labs_marks import need

pytestmark = need('knowledge')

import types

import pytest

from app.services import rag as rag_module
from app.services.llm_adapter import LLMUnavailableError
from app.services.rag import RagAnswer, cosine_similarity, generate_rag_answer


def _matched_chunk():
    """A (chunk, doc, score) triple standing in for real indexed material that
    retrieval genuinely matched. It must never leak into citations unless a model
    answered from it."""
    doc = types.SimpleNamespace(id="doc-1", title="RERA Compliance Notes")
    chunk = types.SimpleNamespace(
        id="chunk-1",
        content="Builders must disclose carpet area under RERA.",
        page=3,
        timestamp_start=None,
        timestamp_end=None,
    )
    return (chunk, doc, 0.82)


def _patch_retrieval(monkeypatch, scored):
    async def fake_safe_retrieve(db, workspace_id, query):
        return scored, None

    monkeypatch.setattr(rag_module, "_safe_retrieve", fake_safe_retrieve)


# --------------------------------------------------------------------------- #
# invariant 2 / 1: the degraded path must drop the real sources it was holding
# --------------------------------------------------------------------------- #
@pytest.mark.asyncio
async def test_provider_failure_returns_no_citations_even_though_retrieval_matched(
    monkeypatch,
):
    _patch_retrieval(monkeypatch, [_matched_chunk()])

    async def boom(system_prompt, user_prompt, **kwargs):
        raise LLMUnavailableError("novita", "403 NOT_ENOUGH_BALANCE")

    monkeypatch.setattr(rag_module.llm_adapter, "provider", "novita")
    monkeypatch.setattr(rag_module.llm_adapter, "generate_response", boom)

    answer = await generate_rag_answer(db=None, workspace_id="ws", query="what is RERA")

    assert isinstance(answer, RagAnswer)
    # The single worst failure mode: a non-answer wearing genuine citations.
    assert answer.citations == []
    assert answer.ai_generated is False
    assert answer.model_provider == "novita"
    assert answer.unavailable_reason == "403 NOT_ENOUGH_BALANCE"
    # Retrieval really did happen, so naming the document is a true statement -
    # but the text must own that no answer was generated.
    assert "RERA Compliance Notes" in answer.text
    assert "No answer was generated" in answer.text


@pytest.mark.asyncio
async def test_mock_provider_is_never_presented_as_an_ai_answer(monkeypatch):
    _patch_retrieval(monkeypatch, [_matched_chunk()])

    async def dev(system_prompt, user_prompt, **kwargs):
        return rag_module.llm_adapter._dev_response(user_prompt)

    monkeypatch.setattr(rag_module.llm_adapter, "provider", "mock")
    monkeypatch.setattr(rag_module.llm_adapter, "generate_response", dev)

    answer = await generate_rag_answer(db=None, workspace_id="ws", query="anything")

    # mock read nothing, so despite matched material there are no sources to attach.
    assert answer.citations == []
    assert answer.ai_generated is False
    assert answer.model_provider == "mock"


# --------------------------------------------------------------------------- #
# the honest success path is the only one that attaches citations
# --------------------------------------------------------------------------- #
@pytest.mark.asyncio
async def test_live_successful_answer_attaches_citations_and_marks_provenance(
    monkeypatch,
):
    _patch_retrieval(monkeypatch, [_matched_chunk()])

    async def ok(system_prompt, user_prompt, **kwargs):
        return "Under RERA, builders must disclose carpet area [Source 1]."

    monkeypatch.setattr(rag_module.llm_adapter, "provider", "novita")
    monkeypatch.setattr(rag_module.llm_adapter, "generate_response", ok)

    answer = await generate_rag_answer(db=None, workspace_id="ws", query="what is RERA")

    assert answer.ai_generated is True
    assert answer.model_provider == "novita"
    assert len(answer.citations) == 1
    citation = answer.citations[0]
    assert citation["document_id"] == "doc-1"
    assert citation["chunk_id"] == "chunk-1"
    assert citation["document_title"] == "RERA Compliance Notes"


# --------------------------------------------------------------------------- #
# the ranking primitive that silently orders every retrieval result
# --------------------------------------------------------------------------- #
def test_cosine_similarity_scores_real_vectors():
    assert cosine_similarity([1.0, 0.0], [1.0, 0.0]) == pytest.approx(1.0)
    assert cosine_similarity([1.0, 0.0], [0.0, 1.0]) == pytest.approx(0.0)
    assert cosine_similarity([1.0, 0.0], [-1.0, 0.0]) == pytest.approx(-1.0)


@pytest.mark.parametrize(
    "a, b",
    [
        ([], [1.0, 2.0]),          # empty vector
        ([1.0, 2.0], []),          # empty on the other side
        ([1.0, 2.0], [1.0, 2.0, 3.0]),  # dimension mismatch
        ([0.0, 0.0], [1.0, 1.0]),  # zero-norm would divide by zero
    ],
)
def test_cosine_similarity_returns_zero_for_degenerate_inputs(a, b):
    # A 0 here ranks the chunk last rather than raising and collapsing retrieval.
    assert cosine_similarity(a, b) == 0.0
