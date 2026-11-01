---
trigger: glob
globs: backend/app/**/*.py,frontend/src/**/*.{ts,tsx},backend/tests/**/*.py
---

# Teyrano AI Honesty Contract

Applies to anything that generates, stores or renders model output: the LLM/embedding
adapters, RAG, chat, reports, tasks, ingestion, and the console that displays them.
The rule in one line: **if no model produced it, nothing may present it as if one did.**

## Invariants

1. **No silent fallback.** A provider that fails, is unreachable, is missing a key or
   returns an empty completion raises (`LLMUnavailableError` /
   `EmbeddingUnavailableError`). It never returns canned prose. Callers surface it.
2. **No answer generated ⇒ no citations.** Retrieved chunks are attached only to text
   that was actually generated from them. A degraded answer carries `citations: []`.
3. **Every assistant message records provenance**: `ai_generated` (bool) and the model
   column that goes with it (`messages.model_provider`,
   `ai_conversation_messages.model_used`). `NULL` means "predates provenance tracking" -
   the UI must label it as unknown, never as an AI answer. Persist it; a badge derived
   only from a POST response disappears on reload. Both transcript tables are covered:
   `messages` (revision 012, the RAG deal-room chat) and `ai_conversation_messages`
   (revision 015, the advisor console - which had no provenance at all until a model
   answer and one of its canned paragraphs stored identically).
4. **Write endpoints fail loudly when a provider was configured and failed.** Report
   generation and task extraction return **503** and store nothing rather than
   persisting invented rows.
5. **Indexing failure is visible.** If embeddings fail, the document is
   `status=failed` with `error_message` set, and no chunk is persisted. A pseudo-random
   vector is not a semantic embedding - storing one makes retrieval meaningless while
   the UI reports INDEXED.
6. **`mock` is a development choice, never a disguise.** It is not a provider failure,
   so it does not 503: every string it returns starts with `LLMAdapter.DEV_MARKER`
   (`[no AI provider configured]`), is stored with `ai_generated=false`, and carries no
   citations. Production refuses to boot on it.
7. **A template asserts nothing.** Deterministic copy writers (e.g.
   `/ai/generate-listing`, and the four canned paragraphs `/ai/chat` chooses between)
   state only facts the caller supplied, keep unknown facts as visible `CONFIRM:`
   placeholders, and never claim legal title, OC/CC, ROI or dues status. Label such
   payloads `ai_generated: false`, and say in the reply itself that no model ran.
8. **Config is fail-fast.** Production refuses the development default `SECRET_KEY`, a
   key under 32 chars, an un-edited template placeholder, and mock providers - at boot,
   not at first request. A placeholder API key counts as unconfigured, so no request is
   spent to burn retries on a guaranteed 401.
9. **A stale database cannot record provenance, so boot says so.** `create_all()` only
   adds missing tables and never ALTERs an existing one, so `alembic upgrade head` is
   the only schema source of truth. Startup and the seed detect column drift against the
   models, name the fix (`alembic upgrade head`), and production refuses to boot; a
   missing `messages.ai_generated` column would otherwise surface as a 500 on the first
   chat message.
10. **Fixtures announce themselves.** `VITE_USE_MOCK` is opt-in, but the mock layer ships
    in the bundle either way, so demo mode is labelled where the user looks: the sticky
    `Demo data` banner, the catalogue nav tag reading `Demo` instead of `Live`, and a
    sign-in caption saying a fixture may still have come from the API (mock is a
    *fallback*, so "no backend was contacted" would itself be a lie). `apiClient` exports
    `IS_MOCK` for this; `design_audit.py` fails the build if the label disappears. An API
    base URL of `localhost` in a shipped bundle is the same bug in reverse - defaults are
    relative.
11. **Boot names the database it opened.** A wrong `DATABASE_URL` is invisible by
    default: relative SQLite paths resolve against the launcher's directory and a
    Windows drive letter gets escaped in the URL, so the process serves an empty database
    and every user reads as "invalid email or password". Startup logs the target
    (password masked) and production refuses to serve with no creatable schema.
12. **Marketing copy is a claim about the code.** README, `frontend/index.html` and the
    console's assistant view state capabilities, so every sentence must trace to an
    endpoint, a column or a persisted record. An unbuilt capability is written as *designed
    to*, with what is missing named - never in present tense. `design_audit.py` forbids the
    phrases that were here and are not true ("27 languages", "Live market intelligence",
    "from registered sales", "Passkey on", money already sitting in escrow, "AI Real Estate
    Advisor" over a keyword matcher) and requires the preview notice and the `Example` chip
    on listing cards to stay while the fixtures are there.

## Traps that have already bitten this codebase

- **A fabricated answer wearing real sources** is the worst failure mode here: it looks
  verified because the citations *are* genuine. Fix the generator, not the citation
  renderer.
- **A keyword matcher describing its own output as a search** is the same lie in a smaller
  costume: `/ai/chat` reported "N active listings matched your query" while it read none of
  the query's city or BHK words and took the healthiest ACTIVE rows of the catalogue. Say
  what was selected and on what basis; when nothing was filtered, say that instead.
- **Two rows flushed in one transaction share a timestamp.** A transcript ordered by
  `created_at` alone can put the answer before the question it answers; make the stored
  order explicit rather than hoping the clock ticked between inserts.
- **Empty results are not errors.** `search_failed` must come from a raised provider
  error, not from `not scored` - "no matches" and "search broken" are different messages.
- **Retries are `_post_json`'s job.** A test that stubs `_post_json` cannot observe the
  retry budget; permanent 4xx (except 408/429) must not be retried.
- **`logger` must exist** before a module uses it (`import logging` +
  `logger = logging.getLogger(__name__)`).
- **Nullable columns are the honest shape** for provenance: legacy rows must not be
  retroactively claimed as AI-generated.
- **A 401 can be an infrastructure failure wearing a credentials costume.** Before
  investigating a user or a seed password, check which database the running process
  opened - the boot log names it.
- **An unconfigured integration must not return `success: true`.** The WhatsApp dispatcher's
  "simulation mode" reported `delivered_in_sandbox`, so a CRM entry could claim an agent had
  been notified when nothing left the process. Absent credentials are a refusal with a
  reason, not a passing status.
- **A default value is not a measurement.** Keyword matchers and `0.0` placeholders read
  as real when they are echoed back under confident names (`language_detected`,
  "AI Score: 0/100", a budget ceiling assumed from the word "crore"). Say what was actually
  read, and list what was not understood.
- **Copy is verified by a reader, not by intent.** The first pass on the demo banner claimed
  "no backend is contacted" and was wrong, because mock only replaces a *failed* request.
  Have the browser verifier try to falsify the sentence you just wrote.
- **Migrations and models drift apart silently.** `Base.metadata` is only complete if
  every model module is imported - `alembic/env.py` must import `app.models`, not just
  `app.models.models`, or autogenerate tries to drop the Property OS, CRM and deal-room
  tables.

## Tests that lock this in

`backend/tests/test_llm_adapter.py`, `test_ai_honesty.py`,
`test_ai_chat_provenance.py`, `test_config_guards.py`,
`test_listing_copy_honesty.py`, `test_schema_drift_guard.py`, `test_unbacked_gates.py`,
`test_migrations_match_models.py`, and `frontend/scripts/design_audit.py` (provenance,
fabrication, demo-label, assistant-claim and public-site-claims sections). If a change makes
one of these lie, the change is wrong.
