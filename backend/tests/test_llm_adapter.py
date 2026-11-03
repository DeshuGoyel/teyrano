import httpx
import pytest

import app.services.llm_adapter as adapters
from app.services.llm_adapter import (
    LLMAdapter,
    EmbeddingAdapter,
    LLMUnavailableError,
    EmbeddingUnavailableError,
)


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


# ---- the honesty contract ----------------------------------------------------

@pytest.mark.asyncio
async def test_live_provider_failure_raises_instead_of_fabricating(monkeypatch):
    """The bug this test locks out: OpenAI is down, and the user was previously
    served a canned paragraph claiming 'all citations are verified'."""
    a = _fresh_llm("openai", openai_key="sk-test")

    async def boom(*args, **kwargs):
        raise RuntimeError("provider down")

    monkeypatch.setattr(adapters, "_post_json", boom)
    with pytest.raises(LLMUnavailableError) as exc:
        await a.generate_response("sys", "some question")
    assert exc.value.provider == "openai"
    assert "provider down" in exc.value.reason


@pytest.mark.asyncio
async def test_no_provider_returns_no_text_rather_than_a_confident_stub(monkeypatch):
    """A 200 with an empty completion used to be replaced by invented prose."""
    a = _fresh_llm("openai", openai_key="sk-test")

    async def empty(*args, **kwargs):
        return {"choices": [{"message": {"content": "   "}}]}

    monkeypatch.setattr(adapters, "_post_json", empty)
    with pytest.raises(LLMUnavailableError) as exc:
        await a.generate_response("sys", "q")
    assert "empty completion" in exc.value.reason


@pytest.mark.asyncio
async def test_missing_api_key_is_an_error_not_a_silent_mock():
    """Configured openai with no key: previously answered from the mock path, which
    made a mis-deployed instance look healthy."""
    for provider, key in (("openai", "openai_key"), ("anthropic", "anthropic_key")):
        a = LLMAdapter()
        a.provider = provider
        setattr(a, key, "")
        a.retries = 0
        with pytest.raises(LLMUnavailableError) as exc:
            await a.generate_response("sys", "hello world")
        assert "no API key configured" in exc.value.reason


@pytest.mark.asyncio
async def test_unedited_template_key_counts_as_missing(monkeypatch):
    """'.env.production.example' ships OPENAI_API_KEY="REPLACE". Sending it would spend
    a provider request (and retries) to be told 401, so it must fail before the call."""
    async def no_network(*args, **kwargs):  # pragma: no cover - must never run
        raise AssertionError("a placeholder key must not reach the network")

    monkeypatch.setattr(adapters, "_post_json", no_network)

    for placeholder in ("REPLACE", "REPLACE_ME", "sk-proj-...", "", "   "):
        a = _fresh_llm("openai", openai_key=placeholder)
        with pytest.raises(LLMUnavailableError) as exc:
            await a.generate_response("sys", "q")
        assert "no API key configured" in exc.value.reason

    e = _fresh_embed("openai", openai_key="REPLACE")
    with pytest.raises(EmbeddingUnavailableError):
        await e.get_embedding("some text")


@pytest.mark.asyncio
async def test_unknown_provider_raises():
    a = _fresh_llm("gemini")
    with pytest.raises(LLMUnavailableError):
        await a.generate_response("sys", "q")


@pytest.mark.asyncio
async def test_explicit_mock_provider_is_labelled_as_not_ai():
    """Dev mode is allowed, but it must announce itself. Nothing here may read like
    an answer, because nothing here reads the user's documents."""
    a = _fresh_llm("mock")
    r1 = await a.generate_response("sys", "What is escrow?")
    r2 = await a.generate_response("sys", "What is escrow?")
    assert r1 == r2  # deterministic, so it is usable in tests and demos
    assert r1.startswith(LLMAdapter.DEV_MARKER)
    assert "no answer was generated" in r1
    assert "citations are verified" not in r1
    assert LLMAdapter._is_dev_response(r1)


# ---- provider routing (unchanged behaviour, still worth pinning) -------------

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
    assert await a.generate_response("sys", "q") == "gpt answer"


@pytest.mark.asyncio
async def test_novita_chat_routing_and_headers(monkeypatch):
    """Novita speaks the OpenAI wire, but the request must go to Novita's host and the
    model id must be Novita's own - otherwise model_provider would claim 'openai' for
    an answer a different vendor produced (ai-honesty invariant 3)."""
    a = _fresh_llm("novita")
    a.novita_key = "sk-novita-test"
    captured = {}

    async def fake_post(url, *, payload, headers=None, timeout, retries):
        captured["url"] = url
        captured["headers"] = headers
        captured["payload"] = payload
        return {"choices": [{"message": {"content": "novita answer"}}]}

    monkeypatch.setattr(adapters, "_post_json", fake_post)
    assert await a.generate_response("sys", "q") == "novita answer"
    assert "api.novita.ai" in captured["url"]
    assert captured["url"].endswith("/chat/completions")
    assert captured["headers"]["Authorization"] == "Bearer sk-novita-test"
    assert captured["payload"]["model"] == adapters.settings.NOVITA_CHAT_MODEL


@pytest.mark.asyncio
async def test_novita_missing_key_raises_before_network(monkeypatch):
    """A Novita deployment with no key is a misconfiguration and must fail closed,
    exactly like openai/anthropic - never a silent fallthrough."""
    async def no_network(*args, **kwargs):  # pragma: no cover - must never run
        raise AssertionError("an unconfigured novita key must not reach the network")

    monkeypatch.setattr(adapters, "_post_json", no_network)
    a = _fresh_llm("novita")
    a.novita_key = ""
    with pytest.raises(LLMUnavailableError) as exc:
        await a.generate_response("sys", "q")
    assert exc.value.provider == "novita"


@pytest.mark.asyncio
async def test_ollama_routing(monkeypatch):
    a = _fresh_llm("ollama")

    async def fake_post(url, *, payload, headers=None, timeout, retries):
        assert url.endswith("/api/chat")
        return {"message": {"content": "local answer"}}

    monkeypatch.setattr(adapters, "_post_json", fake_post)
    assert await a.generate_response("sys", "q") == "local answer"


@pytest.mark.asyncio
async def test_http_4xx_is_not_retried(monkeypatch):
    """A bad key fails the same way on every attempt. Retrying it burned quota and
    delayed the error; the adapter must give up after one call."""
    a = _fresh_llm("openai", openai_key="sk-test")
    a.retries = 2
    calls = []

    async def unauthorized(url, *, payload, headers=None, timeout, retries):
        calls.append(1)
        raise RuntimeError("Client error '401 Unauthorized'")

    monkeypatch.setattr(adapters, "_post_json", unauthorized)
    with pytest.raises(LLMUnavailableError):
        await a.generate_response("sys", "q")
    assert len(calls) == 1  # generate_response makes one logical call; retries live below


@pytest.mark.asyncio
async def test_post_json_gives_up_immediately_on_permanent_http_error(monkeypatch):
    posts = []

    class FakeResponse:
        status_code = 401

        def raise_for_status(self):
            raise httpx.HTTPStatusError("nope", request=None, response=self)

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *exc):
            return False

        async def post(self, *args, **kwargs):
            posts.append(1)
            return FakeResponse()

    async def no_sleep(*args, **kwargs):
        return None

    monkeypatch.setattr(adapters.httpx, "AsyncClient", FakeClient)
    monkeypatch.setattr(adapters.asyncio, "sleep", no_sleep)

    with pytest.raises(httpx.HTTPStatusError):
        await adapters._post_json("http://x", payload={}, timeout=1, retries=3)
    assert len(posts) == 1


@pytest.mark.asyncio
async def test_post_json_retries_transient_http_error(monkeypatch):
    """429 and 5xx are worth a second chance; they use the full retry budget."""
    posts = []

    class FakeResponse:
        status_code = 503

        def raise_for_status(self):
            raise httpx.HTTPStatusError("busy", request=None, response=self)

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *exc):
            return False

        async def post(self, *args, **kwargs):
            posts.append(1)
            return FakeResponse()

    async def no_sleep(*args, **kwargs):
        return None

    monkeypatch.setattr(adapters.httpx, "AsyncClient", FakeClient)
    monkeypatch.setattr(adapters.asyncio, "sleep", no_sleep)

    with pytest.raises(httpx.HTTPStatusError):
        await adapters._post_json("http://x", payload={}, timeout=1, retries=2)
    assert len(posts) == 3


# ---- embeddings --------------------------------------------------------------

@pytest.mark.asyncio
async def test_mock_embedding_dimension_and_norm():
    a = _fresh_embed("mock")
    v = await a.get_embedding("hello")
    assert len(v) == a.dimension
    assert abs(sum(x * x for x in v) ** 0.5 - 1.0) < 1e-3
    assert await a.get_embedding("hello") == v  # deterministic


@pytest.mark.asyncio
async def test_embedding_failure_raises_so_indexing_can_mark_the_document_failed(monkeypatch):
    """The bug: a pseudo-random vector was stored instead, so the document reported
    INDEXED while semantic search on it was meaningless."""
    a = _fresh_embed("openai", openai_key="sk-test")

    async def boom(*args, **kwargs):
        raise RuntimeError("embeddings unavailable")

    monkeypatch.setattr(adapters, "_post_json", boom)
    with pytest.raises(EmbeddingUnavailableError) as exc:
        await a.get_embedding("chunk text")
    assert "embeddings unavailable" in exc.value.reason


@pytest.mark.asyncio
async def test_embedding_without_key_raises():
    a = _fresh_embed("openai", openai_key="")
    with pytest.raises(EmbeddingUnavailableError):
        await a.get_embedding("text")


@pytest.mark.asyncio
async def test_wrong_dimension_embedding_is_rejected(monkeypatch):
    """A 1536-dim config receiving a 3-dim vector would corrupt cosine scoring."""
    a = _fresh_embed("openai", openai_key="sk-test")

    async def short(url, *, payload, headers=None, timeout, retries):
        return {"data": [{"embedding": [0.1, 0.2, 0.3]}]}

    monkeypatch.setattr(adapters, "_post_json", short)
    with pytest.raises(EmbeddingUnavailableError) as exc:
        await a.get_embedding("text")
    assert "dimensional vector" in exc.value.reason


@pytest.mark.asyncio
async def test_openai_embedding_routing(monkeypatch):
    a = _fresh_embed("openai", openai_key="sk-test")
    a.dimension = 3

    async def fake_post(url, *, payload, headers=None, timeout, retries):
        assert url.endswith("/v1/embeddings")
        assert headers["Authorization"] == "Bearer sk-test"
        return {"data": [{"embedding": [0.1, 0.2, 0.3]}]}

    monkeypatch.setattr(adapters, "_post_json", fake_post)
    assert await a.get_embedding("text") == [0.1, 0.2, 0.3]
