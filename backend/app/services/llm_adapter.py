"""Provider adapters for generation and embeddings.

Honesty contract (the whole point of this module):
  * A configured live provider that fails, is unreachable, or returns an empty
    completion raises LLMUnavailableError. It never fabricates an answer.
  * A missing API key is a misconfiguration and raises too. Silent degradation to
    a canned string would let a broken deployment look like a working product.
  * Only an *explicitly chosen* mock provider produces synthetic output, and that
    output is labelled so it cannot be mistaken for an AI answer.
Same rule for embeddings: a pseudo-random vector is not a semantic embedding, so
a failed embed call raises and the document is marked FAILED rather than INDEXED.
"""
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
    """POST JSON with bounded exponential-backoff retries. Raises on final failure.

    Client errors are not retried: a 401 (bad key), 404 (wrong model/endpoint) or 422
    (bad request) fails identically on every attempt, so retrying only burns quota and
    delays the honest error. 408/429 and 5xx are transient and do get retried.
    """
    last_exc: Optional[Exception] = None
    async with httpx.AsyncClient(timeout=timeout) as client:
        for attempt in range(retries + 1):
            try:
                res = await client.post(url, json=payload, headers=headers)
                res.raise_for_status()
                return res.json()
            except httpx.HTTPStatusError as e:
                last_exc = e
                code = e.response.status_code
                if 400 <= code < 500 and code not in (408, 429):
                    break  # permanent: do not hammer the provider with a bad request
                if attempt < retries:
                    await asyncio.sleep(0.5 * (2 ** attempt))
            except Exception as e:  # network, or a body that is not JSON
                last_exc = e
                if attempt < retries:
                    await asyncio.sleep(0.5 * (2 ** attempt))
    assert last_exc is not None
    raise last_exc


class ProviderError(RuntimeError):
    """Base class for 'no real provider output could be produced'."""

    def __init__(self, provider: str, reason: str):
        self.provider = provider
        self.reason = reason
        super().__init__(f"{self.__class__.__name__}: provider '{provider}' - {reason}")


class LLMUnavailableError(ProviderError):
    """No AI answer is available. Callers must surface this, never paper over it."""


class EmbeddingUnavailableError(ProviderError):
    """No real embedding is available. Indexing must fail instead of storing junk."""


# Values shipped in the .env templates. Sending them to a provider would spend a
# request to be told 401, so an un-edited key counts as "not configured".
_PLACEHOLDER_KEYS = ("", "REPLACE", "CHANGE_ME", "sk-proj-...", "sk-ant-...")


def _key_configured(key: Optional[str]) -> bool:
    value = (key or "").strip()
    return value not in _PLACEHOLDER_KEYS and not value.startswith("REPLACE")


class LLMAdapter:
    """Multi-provider LLM adapter: Mock (explicit dev mode), Ollama, OpenAI, Anthropic, Novita."""

    #: Prefix on every synthetic dev response. Tests and the UI key off this string,
    #: so a fabricated answer can never be presented as a real one.
    DEV_MARKER = "[no AI provider configured]"

    def __init__(self):
        self.provider = settings.LLM_PROVIDER
        self.ollama_url = settings.OLLAMA_BASE_URL
        self.openai_key = settings.OPENAI_API_KEY
        self.anthropic_key = settings.ANTHROPIC_API_KEY
        self.novita_key = settings.NOVITA_API_KEY
        self.novita_url = settings.NOVITA_BASE_URL
        self.timeout = settings.LLM_TIMEOUT_SECONDS
        self.retries = settings.PROVIDER_MAX_RETRIES

    def _check_configured(self) -> None:
        """Raise if the chosen provider cannot possibly work. Called before any request."""
        if self.provider == "openai" and not _key_configured(self.openai_key):
            raise LLMUnavailableError(self.provider, "no API key configured")
        if self.provider == "anthropic" and not _key_configured(self.anthropic_key):
            raise LLMUnavailableError(self.provider, "no API key configured")
        if self.provider == "novita" and not _key_configured(self.novita_key):
            raise LLMUnavailableError(self.provider, "no API key configured")
        if self.provider not in ("mock", "ollama", "openai", "anthropic", "novita"):
            raise LLMUnavailableError(self.provider, "unknown provider")

    @property
    def active_model(self) -> Optional[str]:
        """The model id this provider actually sends, or None for mock.

        Callers record this as provenance (``model_used``) so an answer names the
        model that produced it instead of a reader guessing from how fluent it
        sounds (ai-honesty invariant 3). ``mock`` runs no model, so it returns
        None rather than inventing a model name.
        """
        return {
            "openai": settings.OPENAI_CHAT_MODEL,
            "anthropic": settings.ANTHROPIC_MODEL,
            "novita": settings.NOVITA_CHAT_MODEL,
            "ollama": settings.OLLAMA_LLM_MODEL,
        }.get(self.provider)

    @classmethod
    def _dev_response(cls, user_prompt: str) -> str:
        # Echoes the question so a developer can see the wiring works, and says out
        # loud that nothing was generated. Never claims citations were verified.
        return (
            f"{cls.DEV_MARKER} This deployment has no LLM provider configured, so no "
            f"answer was generated and no source was analysed. Question received: "
            f"'{user_prompt[:80].strip()}...'"
        )

    @staticmethod
    def _is_dev_response(text: str) -> bool:
        return text.startswith(LLMAdapter.DEV_MARKER)

    async def generate_response(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.2,
        max_tokens: int = 1500,
    ) -> str:
        """Generate an answer.

        Raises LLMUnavailableError instead of returning invented text. User data is
        never used for training.
        """
        self._check_configured()
        if self.provider == "mock":
            return self._dev_response(user_prompt)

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
                text = data.get("message", {}).get("content", "")

            elif self.provider == "openai":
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
                text = data["choices"][0]["message"]["content"]

            elif self.provider == "novita":
                # OpenAI-compatible chat body, but the request goes to Novita and the
                # model id is Novita's own. Kept separate from the openai branch so the
                # wire is honest about which vendor actually answered.
                data = await _post_json(
                    f"{self.novita_url}/chat/completions",
                    payload={
                        "model": settings.NOVITA_CHAT_MODEL,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": temperature,
                        "max_tokens": max_tokens,
                    },
                    headers={"Authorization": f"Bearer {self.novita_key}"},
                    timeout=self.timeout,
                    retries=self.retries,
                )
                text = data["choices"][0]["message"]["content"]

            else:  # anthropic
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

        except Exception as e:
            logger.error("LLM provider '%s' failed: %s", self.provider, e, exc_info=True)
            raise LLMUnavailableError(self.provider, str(e)) from e

        if not (text or "").strip():
            # A 200 with an empty completion is not an answer.
            raise LLMUnavailableError(self.provider, "provider returned an empty completion")
        return text


class EmbeddingAdapter:
    """Generates dense vector embeddings with Mock (explicit dev mode), Ollama and OpenAI.

    A failure raises EmbeddingUnavailableError. Storing a pseudo-random vector in place
    of a real embedding would make retrieval silently wrong while the document reported
    INDEXED, which is worse than a failed index job.
    """

    def __init__(self):
        self.provider = settings.EMBEDDING_PROVIDER
        self.dimension = settings.EMBEDDING_DIMENSION
        self.ollama_url = settings.OLLAMA_BASE_URL
        self.openai_key = settings.OPENAI_API_KEY
        self.timeout = settings.EMBEDDING_TIMEOUT_SECONDS
        self.retries = settings.PROVIDER_MAX_RETRIES

    def _check_configured(self) -> None:
        if self.provider == "openai" and not _key_configured(self.openai_key):
            raise EmbeddingUnavailableError(self.provider, "no API key configured")
        if self.provider not in ("mock", "ollama", "openai"):
            raise EmbeddingUnavailableError(self.provider, "unknown provider")

    def _mock_embedding(self, text: str) -> List[float]:
        # Deterministic pseudo-random normalized vector. DEV ONLY: it carries no
        # semantics, which is why retrieval also blends a keyword score and why the
        # provider must be chosen explicitly in config.
        hasher = hashlib.sha256(text.encode("utf-8")).digest()
        raw = [((byte / 255.0) * 2.0 - 1.0) for byte in hasher]
        while len(raw) < self.dimension:
            raw.extend(raw[: min(len(raw), self.dimension - len(raw))])
        vector = raw[: self.dimension]
        norm = sum(x * x for x in vector) ** 0.5 or 1.0
        return [round(x / norm, 6) for x in vector]

    async def get_embedding(self, text: str) -> List[float]:
        """Generate a vector embedding for a chunk or query.

        Raises EmbeddingUnavailableError rather than returning a synthetic vector,
        unless the mock provider was explicitly configured.
        """
        self._check_configured()
        if self.provider == "mock":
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

            else:  # openai
                data = await _post_json(
                    "https://api.openai.com/v1/embeddings",
                    payload={"model": settings.EMBEDDING_MODEL, "input": text},
                    headers={"Authorization": f"Bearer {self.openai_key}"},
                    timeout=self.timeout,
                    retries=self.retries,
                )
                emb = data["data"][0]["embedding"]

        except Exception as e:
            logger.error("Embedding provider '%s' failed: %s", self.provider, e, exc_info=True)
            raise EmbeddingUnavailableError(self.provider, str(e)) from e

        if not emb or len(emb) != self.dimension:
            raise EmbeddingUnavailableError(
                self.provider,
                f"expected a {self.dimension}-dimensional vector, got {len(emb or [])}",
            )
        return emb


llm_adapter = LLMAdapter()
embedding_adapter = EmbeddingAdapter()
