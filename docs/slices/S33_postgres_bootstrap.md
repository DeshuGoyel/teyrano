# S33 — PostgreSQL staging bootstrap repair

The operator supplied Render logs at deployed commit cdc7049. Database readiness
succeeded, but migration 005 tried to create agent_actions referencing
ai_conversations before 005a created that table. PostgreSQL rejected it; SQLite's
forward-reference DDL tolerance hid the defect. This is a code/migration failure,
not evidence of a wrong Supabase password. Local branch: slice/s33-postgres-bootstrap.

Plan: reproduce against real PostgreSQL; preserve immutable historical revisions;
scope a compatibility adapter to the one historical forward FK; add a forward repair
revision; verify actual API writes and any further schema mismatch; add mandatory
PostgreSQL CI checks; rerun full backend/frontend checks. No direct hosted DB commands,
manual table creation, migration stamping, RLS changes or production deployment.

## Changes

- `app/core/migration_compat.py` plus `alembic/env.py`: only PostgreSQL table creation
  for the historical agent_actions.conversation_id → ai_conversations.id FK is
  deferred. Other FKs remain. The in-memory DDL/table and implementation are restored
  even on exceptions. SQLite's existing FK declaration is left intact.
- New revision 024 installs that deferred FK once both tables exist. An existing
  equivalent FK is retained by name; no table/data replacement occurs.
- Actual PostgreSQL signup then exposed a second legacy mismatch: initial migration
  enum labels were lowercase while the existing ORM binds uppercase enum member
  names. New revision 025 renames role/document/job/task enum labels in place. Existing
  rows and constraints are preserved; already-uppercase installations are unchanged.
  Mixed-case conflicts fail transactionally rather than silently rewriting data.
- New PostgreSQL CI service/job runs a guarded local-only migration checker.
  The checker creates/drops only uniquely named disposable local test databases,
  refuses hosted origins and requires an explicit test flag. No create_all bootstrap.

Historical revision files 001–023 are unchanged. The single new head is
025_core_enum_labels. The old migration failure rolls back transactionally on
PostgreSQL; do not ask operators to delete Supabase tables or stamp past the error.

## Evidence

The exact prior commit was exported to a separate temporary checkout. Its fresh
PostgreSQL upgrade reproduced UndefinedTableError at migration 005. The repaired
chain completed. Before enum repair, an actual PostgreSQL signup reproduced 500
with invalid enum input OWNER; after repair, signup and login passed.

Real PostgreSQL 16 with pgvector 0.8.1: **21/21 checks pass**:
fresh head; all model tables/columns; conversation FK; core enum labels; registration;
login; workspace-role read; task create/update; default pipeline; document/job writes
and persisted background completion;
physical FK rejection; ON DELETE SET NULL; repeated head; legacy 023→head; preserved
legacy user/membership; retained pre-existing FK. All data was synthetic/local.

The local stock PostgreSQL image had pgvector compiled for the fixture because the
larger image exceeded this sandbox's nested-Docker layer space. Extension support
was installed, not disabled or simulated. CI uses pgvector/pgvector:pg16 directly.

Four additional unit cases check exact hook scope, SQLite behavior, other tables
and exception restoration. The full suite still runs on SQLite; the new PostgreSQL
job supplies the formerly missing database-dialect coverage.

Final suites: backend **551 passed, zero failed**, two dependency deprecation
warnings; frontend **166 unit passed**, **190 browser passed**, three conditional
inventory skips. Lint/build/design/SEO, actionlint, clean SQLite upgrade and single
Alembic head checks passed. OpenAPI is unchanged; no endpoint contracts changed.

## Operator recovery

Keep DATABASE_URL using postgresql+asyncpg and the working Supabase Session pooler.
Keep RUN_MIGRATIONS=true. After the tested fix reaches the Render-linked staging
branch, deploy its latest commit. Logs should reach 024, 025, then the server start.
Verify /api/v1/health and a synthetic signup before calling staging operational.
Do not reset the database, disable RLS or set RUN_MIGRATIONS=false to bypass this.
The patch was tested locally; only fresh Render logs can confirm the hosted result.
