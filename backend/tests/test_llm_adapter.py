import pytest

import app.services.llm_adapter as adapters
from app.services.llm_adapter import LLMAdapter, EmbeddingAdapter


def _fresh_llm(provider, openai_key="", anthropic_key=""):
    a = LLMAdapter()
    a.provider = provider
    a.openai_key = openai_key
    a.anthropic_key = anthropic_key
    a.retries = 0  # no backoff sleeps in tests
    return a


def _fresh_embed(provider, openai_key=""):
    a = EmbeddingAdapter()
    a.provider = provider
    a.openai_key = openai_key
    a.retries = 0
    return a


@pytest.mark.asyncio
async def test_mock_llm_is_deterministic_and_used_when_no_live_provider():
    a = _fresh_llm("mock")
    r1 = await a.generate_response("sys", "What is escrow?")
    r2 = await a.generate_response("sys", "What is escrow?")
    assert r1 == r2
    assert "escrow" in r1


@pytest.mark.asyncio
async def test_openai_without_key_falls_back_to_mock():
    a = _fresh_llm("openai", openai_key="")  # no key -> not live
    res = await a.generate_response("sys", "hello world")
    assert res.startswith("Based on the provided workspace context")


@pytest.mark.asyncio
async def test_llm_provider_failure_degrades_to_mock(monkeypatch):
    a = _fresh_llm("openai", openai_key="sk-test")

    async def boom(*args, **kwargs):
        raise RuntimeError("provider down")

    monkeypatch.setattr(adapters, "_post_json", boom)
    res = await a.generate_response("sys", "some question")
    assert res.startswith("Based on the provided workspace context")  # no exception raised


@pytest.mark.asyncio
async def test_anthropic_routing_and_headers(monkeypatch):
    a = _fresh_llm("anthropic", anthropic_key="sk-ant-test")
    captured = {}

    async def fake_post(url, *, payload, headers=None, timeout, retries):
        captured["url"] = url
        captured["headers"] = headers
        captured["payload"] = payload
        return {"content": [{"type": "text", "text": "claude says hi"}]}

    monkeypatch.setattr(adapters, "_post_json", fake_post)
    res = await a.generate_response("sys prompt", "user prompt")
    assert res == "claude says hi"
    assert captured["url"].endswith("/v1/messages")
    assert captured["headers"]["anthropic-version"] == "2023-06-01"
    assert captured["headers"]["x-api-key"] == "sk-ant-test"
    assert captured["payload"]["system"] == "sys prompt"


@pytest.mark.asyncio
async def test_openai_chat_routing(monkeypatch):
    a = _fresh_llm("openai", openai_key="sk-test")

    async def fake_post(url, *, payload, headers=None, timeout, retries):
        return {"choices": [{"message": {"content": "gpt answer"}}]}

    monkeypatch.setattr(adapters, "_post_json", fake_post)
    res = await a.generate_response("sys", "q")
    assert res == "gpt answer"


@pytest.mark.asyncio
async def test_mock_embedding_dimension_and_norm():
    a = _fresh_embed("mock")
    v = await a.get_embedding("hello")
    assert len(v) == a.dimension
    norm = sum(x * x for x in v) ** 0.5
    assert abs(norm - 1.0) < 1e-3
    assert await a.get_embedding("hello") == v  # deterministic


@pytest.mark.asyncio
async def test_embedding_provider_failure_falls_back_to_mock_vector(monkeypatch):
    a = _fresh_embed("openai", openai_key="sk-test")

    async def boom(*args, **kwargs):
        raise RuntimeError("embeddings unavailable")

    monkeypatch.setattr(adapters, "_post_json", boom)
    v = await a.get_embedding("chunk text")
    assert len(v) == a.dimension  # degraded, but indexing does not fail


@pytest.mark.asyncio
async def test_openai_embedding_routing(monkeypatch):
    a = _fresh_embed("openai", openai_key="sk-test")

    async def fake_post(url, *, payload, headers=None, timeout, retries):
        assert url.endswith("/v1/embeddings")
        assert headers["Authorization"] == "Bearer sk-test"
        return {"data": [{"embedding": [0.1, 0.2, 0.3]}]}

    monkeypatch.setattr(adapters, "_post_json", fake_post)
    v = await a.get_embedding("text")
    assert v == [0.1, 0.2, 0.3]
