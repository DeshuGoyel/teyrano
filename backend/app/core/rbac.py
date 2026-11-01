from typing import List, Optional
from fastapi import Depends, HTTPException, status, Header, Request
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.models import User, Workspace, Membership, RoleEnum, AuditLog

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")
# Same scheme, but a missing token is not an error: it means "a visitor".
optional_oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Validate bearer token and return user."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = decode_access_token(token)
    if not payload:
        raise credentials_exception
    user_id: str = payload.get("sub")
    if not user_id:
        raise credentials_exception

    stmt = select(User).where(User.id == user_id)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    if not user:
        raise credentials_exception
    if user.erased_at is not None:
        # An erased account keeps its row as an unidentifiable tombstone (other
        # parties' deal and escrow records reference it), so the id in a
        # still-valid JWT resolves to something. Refusing here is what makes
        # deletion take effect immediately instead of at token expiry.
        raise credentials_exception
    return user


async def get_optional_user(
    token: Optional[str] = Depends(optional_oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    """Identify the caller on a route that is open to the public, or return None.

    Public catalogue reads need to know *who is asking* to decide whether an
    unpublished row is visible, without turning an absent or stale token into a
    401: a visitor reading a published home must not be bounced because somebody
    else's session expired. So every credential failure here is deliberately
    indistinguishable from "not signed in", and this must never be used to grant
    access - only to relax a visibility rule for the row's own owner.
    """
    if not token:
        return None
    try:
        return await get_current_user(token, db)
    except HTTPException:
        return None


async def get_workspace_membership(
    workspace_id: str,
    current_user: User,
    db: AsyncSession,
) -> Membership:
    """Retrieve membership and role for user in workspace."""
    stmt = select(Membership).where(
        Membership.workspace_id == workspace_id,
        Membership.user_id == current_user.id,
    )
    result = await db.execute(stmt)
    membership = result.scalar_one_or_none()
    if not membership:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this workspace",
        )
    return membership


class RoleChecker:
    """RBAC dependency to enforce permitted roles."""

    def __init__(self, allowed_roles: List[RoleEnum]):
        self.allowed_roles = allowed_roles

    async def __call__(
        self,
        request: Request,
        current_user: User = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ) -> Membership:
        workspace_id = request.path_params.get("id") or request.path_params.get("workspace_id")
        if not workspace_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Workspace ID missing in request path parameters",
            )
        membership = await get_workspace_membership(workspace_id, current_user, db)
        if membership.role not in self.allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Operation requires one of roles: {[r.value for r in self.allowed_roles]}. Your role: {membership.role.value}",
            )
        return membership


# Pre-configured RBAC dependencies
require_owner = RoleChecker([RoleEnum.OWNER])
require_editor = RoleChecker([RoleEnum.OWNER, RoleEnum.EDITOR])
require_viewer = RoleChecker([RoleEnum.OWNER, RoleEnum.EDITOR, RoleEnum.VIEWER])


async def _resolve_membership(db: AsyncSession, user: User, workspace_id: str) -> Membership:
    """Return the membership linking user to workspace or raise 403.

    A non-member probing someone else's workspace gets 403 (not 404) only when
    they explicitly name that workspace; this is the tenancy boundary every
    business router must pass before touching tenant rows.
    """
    result = await db.execute(
        select(Membership).where(
            Membership.workspace_id == workspace_id,
            Membership.user_id == user.id,
        )
    )
    membership = result.scalar_one_or_none()
    if not membership:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a member of this workspace",
        )
    return membership


async def get_active_workspace(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    x_workspace_id: Optional[str] = Header(None, alias="X-Workspace-Id"),
) -> Membership:
    """Resolve the workspace a request operates within, server-side.

    Order of precedence: explicit ``X-Workspace-Id`` header, then a
    ``workspace_id`` query param, then the user's earliest membership (their
    personal workspace created at signup). Membership is always verified, so
    the returned ``workspace_id`` is safe to filter queries with — the client
    can never act inside a workspace it does not belong to.
    """
    requested = x_workspace_id or request.query_params.get("workspace_id")
    if requested:
        return await _resolve_membership(db, current_user, requested)

    result = await db.execute(
        select(Membership)
        .where(Membership.user_id == current_user.id)
        .order_by(Membership.created_at.asc())
        .limit(1)
    )
    membership = result.scalar_one_or_none()
    if not membership:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active workspace. Create or join a workspace first.",
        )
    return membership


class WorkspaceRoleChecker:
    """RBAC guard scoped to the resolved active workspace (not a path param)."""

    def __init__(self, allowed_roles: List[RoleEnum]):
        self.allowed_roles = allowed_roles

    async def __call__(self, membership: Membership = Depends(get_active_workspace)) -> Membership:
        if membership.role not in self.allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    f"Operation requires one of roles: {[r.value for r in self.allowed_roles]}. "
                    f"Your role: {membership.role.value}"
                ),
            )
        return membership


# Active-workspace guards for tenant-scoped business routers.
require_ws_member = WorkspaceRoleChecker([RoleEnum.OWNER, RoleEnum.EDITOR, RoleEnum.VIEWER])
require_ws_editor = WorkspaceRoleChecker([RoleEnum.OWNER, RoleEnum.EDITOR])
require_ws_owner = WorkspaceRoleChecker([RoleEnum.OWNER])


async def get_current_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    """Gate for platform-wide, cross-tenant operations endpoints.

    Distinct from workspace roles: the audit trail, job queues, and usage
    stats span every tenant, so they must never be reachable by an ordinary
    authenticated user. Only users granted the is_admin flag (via the
    BOOTSTRAP_ADMIN_EMAILS allowlist) pass; everyone else gets 403."""
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Platform administrator privileges required",
        )
    return current_user


require_platform_admin = get_current_admin


async def ensure_workspace_member(
    db: AsyncSession,
    user: User,
    workspace_id: str,
    allowed_roles: Optional[List[RoleEnum]] = None,
) -> Membership:
    """Verify ``user`` belongs to ``workspace_id`` (optionally with one of
    ``allowed_roles``). Use on routes whose workspace is discovered from the
    object being touched (task id, chat session id) rather than the path."""
    membership = await _resolve_membership(db, user, workspace_id)
    if allowed_roles and membership.role not in allowed_roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                f"Operation requires one of roles: {[r.value for r in allowed_roles]}. "
                f"Your role: {membership.role.value}"
            ),
        )
    return membership


async def log_audit_event(
    db: AsyncSession,
    user_id: Optional[str],
    action: str,
    entity: str,
    metadata_info: Optional[dict] = None,
    ip: Optional[str] = None,
):
    """Record a tamper-evident audit entry for sensitive actions.

    Rows are chained (see app/core/audit.py), so editing one is detectable.
    """
    from app.core.audit import append_audit

    row = await append_audit(
        db,
        user_id=user_id,
        action=action,
        entity=entity,
        metadata_info=metadata_info,
        ip=ip,
    )
    await db.commit()
    return row
