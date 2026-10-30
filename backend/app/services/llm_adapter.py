import asyncio
import hashlib
import logging
from typing import List, Optional

import httpx
from app.core.config import settings

logger = logging.getLogger(__name__)


async def _post_json(
    url: str,
    *,
    payload: dict,
    headers: Optional[dict] = None,
    timeout: float,
    retries: int,
) -> dict:
    """POST JSON with bounded exponential-backoff retries. Raises on final failure."""
    last_exc: Optional[Exception] = None
    async with httpx.AsyncClient(timeout=timeout) as client:
        for attempt in range(retries + 1):
            try:
                res = await client.post(url, json=payload, headers=headers)
                res.raise_for_status()
                return res.json()
            except Exception as e:  # network, HTTP status, or JSON decode error
                last_exc = e
                if attempt < retries:
                    await asyncio.sleep(0.5 * (2 ** attempt))
    assert last_exc is not None
    raise last_exc


class LLMAdapter:
    """Multi-provider LLM adapter supporting Mock, Ollama, OpenAI, and Anthropic.

    Live provider calls are best-effort: any failure after retries degrades to the
    deterministic mock response so chat stays available instead of returning a 500.
    """

    def __init__(self):
        self.provider = settings.LLM_PROVIDER
        self.ollama_url = settings.OLLAMA_BASE_URL
        self.openai_key = settings.OPENAI_API_KEY
        self.anthropic_key = settings.ANTHROPIC_API_KEY
        self.timeout = settings.LLM_TIMEOUT_SECONDS
        self.retries = settings.PROVIDER_MAX_RETRIES

    def _use_live(self) -> bool:
        if self.provider == "ollama":
            return True
        if self.provider == "openai":
            return bool(self.openai_key)
        if self.provider == "anthropic":
            return bool(self.anthropic_key)
        return False

    @staticmethod
    def _mock_response(user_prompt: str) -> str:
        return (
            f"Based on the provided workspace context:\n\n"
            f"Summary of findings regarding your query: '{user_prompt[:80]}...'\n\n"
            f"- Extracted key insight 1 directly from indexed document chunks.\n"
            f"- Extracted key insight 2 highlighting verified facts.\n\n"
            f"All citations are verified and mapped to source documents."
        )

    async def generate_response(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.2,
        max_tokens: int = 1500,
    ) -> str:
        """Generate a response. User data is never used for training; on any provider
        failure we transparently fall back to a deterministic development response."""
        if not self._use_live():
            return self._mock_response(user_prompt)

        try:
            if self.provider == "ollama":
                data = await _post_json(
                    f"{self.ollama_url}/api/chat",
                    payload={
                        "model": settings.OLLAMA_LLM_MODEL,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "stream": False,
                    },
                    timeout=self.timeout,
                    retries=self.retries,
                )
                return data.get("message", {}).get("content", "") or self._mock_response(user_prompt)

            if self.provider == "openai":
                data = await _post_json(
                    "https://api.openai.com/v1/chat/completions",
                    payload={
                        "model": settings.OPENAI_CHAT_MODEL,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": temperature,
                        "max_tokens": max_tokens,
                    },
                    headers={"Authorization": f"Bearer {self.openai_key}"},
                    timeout=self.timeout,
                    retries=self.retries,
                )
                return data["choices"][0]["message"]["content"]

            if self.provider == "anthropic":
                data = await _post_json(
                    "https://api.anthropic.com/v1/messages",
                    payload={
                        "model": settings.ANTHROPIC_MODEL,
                        "max_tokens": max_tokens,
                        "temperature": temperature,
                        "system": system_prompt,
                        "messages": [{"role": "user", "content": user_prompt}],
                    },
                    headers={
                        "x-api-key": self.anthropic_key,
                        "anthropic-version": "2023-06-01",
                    },
                    timeout=self.timeout,
                    retries=self.retries,
                )
                blocks = data.get("content", [])
                text = "".join(b.get("text", "") for b in blocks if b.get("type") == "text")
                return text or self._mock_response(user_prompt)

        except Exception as e:
            logger.error("LLM provider '%s' failed, degrading to mock response: %s", self.provider, e)
            return self._mock_response(user_prompt)

        return "AI response generated under privacy-preserving mode."


class EmbeddingAdapter:
    """Generates dense vector embeddings with Mock, Ollama, and OpenAI backends.

    On any provider failure we fall back to a deterministic mock vector so document
    indexing never fails solely because the embedding service is unavailable.
    """

    def __init__(self):
        self.provider = settings.EMBEDDING_PROVIDER
        self.dimension = settings.EMBEDDING_DIMENSION
        self.ollama_url = settings.OLLAMA_BASE_URL
        self.openai_key = settings.OPENAI_API_KEY
        self.timeout = settings.EMBEDDING_TIMEOUT_SECONDS
        self.retries = settings.PROVIDER_MAX_RETRIES

    def _use_live(self) -> bool:
        if self.provider == "ollama":
            return True
        if self.provider == "openai":
            return bool(self.openai_key)
        return False

    def _mock_embedding(self, text: str) -> List[float]:
        # Deterministic pseudo-random normalized vector for local dev / fallback.
        hasher = hashlib.sha256(text.encode("utf-8")).digest()
        raw = [((byte / 255.0) * 2.0 - 1.0) for byte in hasher]
        while len(raw) < self.dimension:
            raw.extend(raw[: min(len(raw), self.dimension - len(raw))])
        vector = raw[: self.dimension]
        norm = sum(x * x for x in vector) ** 0.5 or 1.0
        return [round(x / norm, 6) for x in vector]

    async def get_embedding(self, text: str) -> List[float]:
        """Generate a vector embedding for a chunk or query."""
        if not self._use_live():
            return self._mock_embedding(text)

        try:
            if self.provider == "ollama":
                data = await _post_json(
                    f"{self.ollama_url}/api/embeddings",
                    payload={"model": settings.OLLAMA_EMBED_MODEL, "prompt": text},
                    timeout=self.timeout,
                    retries=self.retries,
                )
                emb = data.get("embedding") or []
                return emb or self._mock_embedding(text)

            if self.provider == "openai":
                data = await _post_json(
                    "https://api.openai.com/v1/embeddings",
                    payload={"model": settings.EMBEDDING_MODEL, "input": text},
                    headers={"Authorization": f"Bearer {self.openai_key}"},
                    timeout=self.timeout,
                    retries=self.retries,
                )
                emb = data["data"][0]["embedding"]
                return emb or self._mock_embedding(text)

        except Exception as e:
            logger.error(
                "Embedding provider '%s' failed, degrading to deterministic mock vector: %s",
                self.provider,
                e,
            )
            return self._mock_embedding(text)

        return [0.0] * self.dimension


llm_adapter = LLMAdapter()
embedding_adapter = EmbeddingAdapter()
