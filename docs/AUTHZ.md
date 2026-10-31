# Authorization (AUTHZ)

Default-deny. Identity comes **only** from the bearer token
(`get_current_user` in `core/rbac.py`) — never from the request body. Every
tenant/party-scoped route re-checks membership per object; a client-supplied
`workspace_id`/`id` is a lookup key, not a permission.

## Two role systems, honestly separated

1. **Workspace roles** (`RoleEnum`): `owner` · `editor` · `viewer`, stored on
   `Membership(user, workspace, role)`. A user's personal workspace + OWNER
   membership is auto-created at `/auth/register`.
2. **Platform flag** `User.is_admin`: cross-tenant operator, granted at
   registration only for emails in `BOOTSTRAP_ADMIN_EMAILS`. Distinct from
   workspace roles.

The product roles named in the launch plan (`anonymous, buyer, owner,
agent_unverified, agent_verified, reviewer, admin`) are a **UI/business concept**
layered on top (e.g. `agent_verified` ≈ an approved `AgentProfile`/licence). That
mapping is not yet a single enum — see `docs/BACKLOG.md` S01/S02/S12 gaps.

## The four enforcement tiers (from `core/rbac.py`)

| Tier | Helper | Applies to | Rule |
|---|---|---|---|
| 1. Workspace-scoped | `get_active_workspace` → `require_ws_member/editor/owner` | listings, crm, workspaces routers | Resolve ws from `X-Workspace-Id` header → `workspace_id` query → earliest membership; **403** if not a member, **400** if none. Then role gate. |
| 2. Object-derived | `ensure_workspace_member(db,user,ws_id,roles)` | documents, tasks, chat (bare-id routes) | Discover the owning workspace from the object being touched, then verify membership. |
| 3. Party-scoped | inline checks on `{buyer_id, seller_id, agent_id}` / `DealParticipant` | deals, offers | Buyer and seller live in **different** workspaces — authorize on the *parties of the deal*, never on `workspace_id`. Listing read is public marketplace; writes need the owner/agent. |
| 4. Platform admin | `require_platform_admin` (`User.is_admin`) | `/admin/*` jobs, audit, usage, review queues | Cross-tenant only; ordinary authenticated users get 403. |

## Rules of engagement

- Path-param workspace id uses `RoleChecker`; resolved-active-workspace uses
  `WorkspaceRoleChecker`. Don't mix.
- A non-member probing someone else's workspace gets **403** (membership is
  verified before any tenant row is read) — this is the tenancy boundary.
- AI safety firewall: `POST /ai/actions` persists a **PENDING** `AgentAction` with
  **no side effect**; approval runs a whitelisted `EXECUTORS` map; actions are
  strictly per-user (`_action_or_404` filters `user_id`).
- Enum single-source: schemas import the exact enum classes the DB columns use
  (`models.crm/deal/agent_profile`); never redefine them (drift caused real 500s).

## Audit

`log_audit_event(db, user_id, action, entity, metadata_info, ip)` writes an
`AuditLog` row. Call it on every state change. `audit_logs` has no UPDATE/DELETE
path in the app; `GET /admin/audit` is admin-only.
**Known gap (S00 AC3):** `audit_logs` has no hash-chain (`prev_hash`/`hash`) or
`verifyAuditChain()` yet — tamper-evidence is a pending guardrail, not a claim.

## Test every endpoint with

one allowed + one denied case per role, plus an **IDOR attempt** (user A uses
user B's id and must get 403/404, never B's data).
