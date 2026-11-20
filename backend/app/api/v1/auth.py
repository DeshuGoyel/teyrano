from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response, status
from sqlalchemy import delete, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.rbac import get_current_user, log_audit_event
from app.core.security import (
    create_access_token,
    create_refresh_token,
    dummy_verify,
    get_password_hash,
    hash_refresh_token,
    verify_password,
)
from app.models.models import (
    RefreshToken,
    RoleEnum,
    User,
    Workspace,
    Membership,
    generate_uuid,
)
from app.services.email import deliver_password_reset
from app.services.crm_setup import create_initial_pipeline
from app.services.consent_guard import (
    ConsentValidationError,
    validate_and_record_signup_consent,
)
from app.schemas.schemas import (
    LogoutRequest,
    PasswordChange,
    PasswordForgotRequest,
    PasswordResetRequest,
    RefreshRequest,
    SessionInfo,
    TokenResponse,
    UserLogin,
    UserRegister,
    UserResponse,
    UserUpdate,
)

router = APIRouter(prefix="/auth", tags=["Auth"])


def _aware(dt: datetime | None) -> datetime | None:
    """SQLite returns tz-naive datetimes; normalize before comparing with
    aware utc_now() so lockout/expiry checks behave identically on every DB."""
    if dt is not None and dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def _lockout_response(minutes_left: int) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_423_LOCKED,
        detail=(
            "Too many failed sign-in attempts. This account is temporarily "
            f"locked; try again in {minutes_left} minutes."
        ),
    )


def _new_refresh_record(user: User, user_agent: str | None) -> tuple[RefreshToken, str]:
    """Create a refresh session row and raw token; only the hash is persisted."""
    raw_refresh = create_refresh_token()
    record = RefreshToken(
        id=generate_uuid(),
        user_id=user.id,
        token_hash=hash_refresh_token(raw_refresh),
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        user_agent=(user_agent or "")[:255] or None,
    )
    return record, raw_refresh


REFRESH_COOKIE = "teyrano_refresh"


def _set_refresh_cookie(response: Response, raw_refresh: str) -> None:
    """Store the refresh token in an HttpOnly cookie: invisible to JavaScript,
    so an XSS payload cannot exfiltrate it. SameSite=Lax keeps it attached to
    top-level navigations to the API origin but not to cross-site posts."""
    response.set_cookie(
        key=REFRESH_COOKIE,
        value=raw_refresh,
        httponly=True,
        secure=settings.ENVIRONMENT.lower() in ("production", "prod"),
        samesite="lax",
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600,
        path="/api/v1/auth",
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(key=REFRESH_COOKIE, path="/api/v1/auth")


def _presented_refresh(payload: RefreshRequest | None, request: Request) -> str | None:
    """An explicit body token wins (the caller asked for that exact session);
    the HttpOnly cookie is the ambient fallback once clients stop sending the
    body. Either way only a hashed, persisted row is honoured."""
    if payload and payload.refresh_token:
        return payload.refresh_token
    return request.cookies.get(REFRESH_COOKIE)


def _token_response(user: User, raw_refresh: str) -> TokenResponse:
    return TokenResponse(
        access_token=create_access_token(user.id),
        refresh_token=raw_refresh,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


async def _issue_session(
    db: AsyncSession, user: User, user_agent: str | None
) -> TokenResponse:
    """Create an access/refresh pair and persist only the refresh hash."""
    record, raw_refresh = _new_refresh_record(user, user_agent)
    db.add(record)
    return _token_response(user, raw_refresh)


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: UserRegister, request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    """Register a new user, automatically creates default personal workspace with Owner role."""
    try:
        consent_record = validate_and_record_signup_consent(
            email=payload.email,
            accepted_terms=payload.accepted_terms,
            accepted_privacy_notice=payload.accepted_privacy_notice,
            terms_version=payload.terms_version,
            privacy_version=payload.privacy_version,
            optional_ai_memory_opt_in=payload.optional_ai_memory_opt_in,
            optional_marketing_opt_in=payload.optional_marketing_opt_in,
        )
    except ConsentValidationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    stmt = select(User).where(func.lower(User.email) == payload.email.lower())
    existing = await db.execute(stmt)
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email already exists",
        )

    environment = (settings.ENVIRONMENT or "development").lower()
    # Public registration does not verify mailbox ownership in this build. The
    # bootstrap allowlist is therefore development-only; production operators
    # promote an already-created account through the audited CLI utility.
    may_bootstrap_admin = environment not in ("production", "prod")
    user = User(
        email=payload.email,
        name=payload.name,
        password_hash=get_password_hash(payload.password),
        is_admin=may_bootstrap_admin and payload.email.lower() in settings.BOOTSTRAP_ADMIN_EMAILS,
    )
    db.add(user)
    await db.flush()

    # Create default workspace
    workspace = Workspace(
        name=f"{payload.name}'s Brain",
        owner_id=user.id,
        plan="pro",
    )
    db.add(workspace)
    await db.flush()

    membership = Membership(
        user_id=user.id,
        workspace_id=workspace.id,
        role=RoleEnum.OWNER,
    )
    db.add(membership)

    pipeline = await create_initial_pipeline(db, workspace.id)

    token = await _issue_session(db, user, request.headers.get("user-agent"))
    _set_refresh_cookie(response, token.refresh_token)
    await log_audit_event(
        db,
        user.id,
        "auth.register",
        "user",
        {
            "email": user.email,
            "initial_pipeline_id": pipeline.id,
            "terms_version": consent_record["terms_version"],
            "privacy_version": consent_record["privacy_version"],
            "optional_ai_memory_opt_in": consent_record["optional_ai_memory_opt_in"],
            "optional_marketing_opt_in": consent_record["optional_marketing_opt_in"],
        },
    )
    await db.commit()
    return token


@router.post("/login", response_model=TokenResponse)
async def login(payload: UserLogin, request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    """Authenticate with email and password to receive an access/refresh pair.

    Repeated failures lock the account for LOGIN_LOCKOUT_MINUTES to blunt
    credential-stuffing; the lockout check runs before password verification.
    """
    stmt = select(User).where(func.lower(User.email) == payload.email.lower())
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        # Equalize timing with the real-verification path so email addresses
        # cannot be enumerated by response latency.
        dummy_verify()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    now = datetime.now(timezone.utc)
    locked_until = _aware(user.locked_until)
    if locked_until and locked_until > now:
        minutes_left = max(1, int((locked_until - now).total_seconds() // 60) + 1)
        await log_audit_event(db, user.id, "auth.login_blocked", "user")
        await db.commit()
        raise _lockout_response(minutes_left)

    if not verify_password(payload.password, user.password_hash):
        user.failed_login_attempts = (user.failed_login_attempts or 0) + 1
        detail_msg = "Invalid email or password"
        if user.failed_login_attempts >= settings.LOGIN_MAX_FAILED_ATTEMPTS:
            user.locked_until = now + timedelta(minutes=settings.LOGIN_LOCKOUT_MINUTES)
            user.failed_login_attempts = 0
            await log_audit_event(db, user.id, "auth.account_locked", "user")
            await db.commit()
            raise _lockout_response(settings.LOGIN_LOCKOUT_MINUTES)
        await log_audit_event(db, user.id, "auth.login_failed", "user")
        await db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=detail_msg)

    user.failed_login_attempts = 0
    user.locked_until = None
    token = await _issue_session(db, user, request.headers.get("user-agent"))
    _set_refresh_cookie(response, token.refresh_token)
    await log_audit_event(db, user.id, "auth.login", "user")
    await db.commit()
    return token


@router.post("/refresh", response_model=TokenResponse)
async def refresh(request: Request, response: Response, payload: RefreshRequest | None = None, db: AsyncSession = Depends(get_db)):
    """Exchange a refresh token for a new pair. Tokens rotate on every use:
    the presented row is revoked and linked to its replacement. Replaying an
    already-rotated token is treated as theft and revokes every session for
    that user (forced re-login everywhere)."""
    presented = _presented_refresh(payload, request)
    if not presented:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing refresh token",
        )
    record = await db.execute(
        select(RefreshToken).where(RefreshToken.token_hash == hash_refresh_token(presented))
    )
    stored = record.scalar_one_or_none()

    invalid = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired refresh token",
    )
    if not stored:
        raise invalid

    now = datetime.now(timezone.utc)
    if stored.revoked_at is not None:
        # Only a token marked as replaced was replayed after rotation. A token
        # revoked by logout/password change is simply invalid, not a signal to
        # terminate sessions created independently afterwards.
        if stored.replaced_by_id is None:
            raise invalid
        # Reuse of a rotated token: revoke every active session for the user.
        await db.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == stored.user_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=now)
        )
        await log_audit_event(db, stored.user_id, "auth.refresh_token_reuse", "user")
        await db.commit()
        raise invalid
    if _aware(stored.expires_at) <= now:
        raise invalid

    user_row = await db.execute(select(User).where(User.id == stored.user_id))
    user = user_row.scalar_one_or_none()
    if not user or user.erased_at is not None:
        raise invalid

    replacement, raw_refresh = _new_refresh_record(
        user, request.headers.get("user-agent") or stored.user_agent
    )
    # Compare-and-set makes rotation single-use under concurrent requests. A
    # second request that read the old active row cannot mint a parallel token.
    claimed = await db.execute(
        update(RefreshToken)
        .where(
            RefreshToken.id == stored.id,
            RefreshToken.revoked_at.is_(None),
            RefreshToken.expires_at > now,
        )
        .values(revoked_at=now, replaced_by_id=replacement.id)
        .execution_options(synchronize_session=False)
    )
    if claimed.rowcount != 1:
        # A racing request may have completed the rotation after our initial
        # read. Refresh the identity-map row before deciding whether this was
        # replay of a rotated token or an unrelated expiry/revocation.
        latest = await db.execute(
            select(RefreshToken)
            .where(RefreshToken.id == stored.id)
            .execution_options(populate_existing=True)
        )
        latest_stored = latest.scalar_one_or_none()
        if latest_stored and latest_stored.revoked_at is not None and latest_stored.replaced_by_id:
            await db.execute(
                update(RefreshToken)
                .where(RefreshToken.user_id == latest_stored.user_id, RefreshToken.revoked_at.is_(None))
                .values(revoked_at=now)
            )
            await log_audit_event(db, latest_stored.user_id, "auth.refresh_token_reuse", "user")
        raise invalid

    db.add(replacement)
    token = _token_response(user, raw_refresh)
    _set_refresh_cookie(response, raw_refresh)
    await log_audit_event(db, user.id, "auth.refresh", "user")
    await db.commit()
    return token


@router.post("/logout")
async def logout(
    request: Request,
    response: Response,
    payload: LogoutRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Revoke the presented refresh session, or every active session when no
    token is given. Access JWTs stay valid only for their short remaining life."""
    now = datetime.now(timezone.utc)
    cookie_token = request.cookies.get(REFRESH_COOKIE)
    if payload and payload.refresh_token:
        await db.execute(
            update(RefreshToken)
            .where(
                RefreshToken.user_id == current_user.id,
                RefreshToken.token_hash == hash_refresh_token(payload.refresh_token),
                RefreshToken.revoked_at.is_(None),
            )
            .values(revoked_at=now)
        )
    elif cookie_token:
        await db.execute(
            update(RefreshToken)
            .where(
                RefreshToken.user_id == current_user.id,
                RefreshToken.token_hash == hash_refresh_token(cookie_token),
                RefreshToken.revoked_at.is_(None),
            )
            .values(revoked_at=now)
        )
    else:
        await db.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == current_user.id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=now)
        )
    _clear_refresh_cookie(response)
    await log_audit_event(db, current_user.id, "auth.logout", "user")
    await db.commit()
    return {"message": "Successfully logged out"}


@router.get("/sessions", response_model=list[SessionInfo])
async def list_sessions(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Active sessions (devices) for the current user."""
    result = await db.execute(
        select(RefreshToken)
        .where(
            RefreshToken.user_id == current_user.id,
            RefreshToken.revoked_at.is_(None),
            RefreshToken.expires_at > datetime.now(timezone.utc),
        )
        .order_by(RefreshToken.created_at.desc())
    )
    return result.scalars().all()


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    """Fetch profile of authenticated user."""
    return current_user


@router.patch("/me", response_model=UserResponse)
async def update_me(
    payload: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update the current user's profile (name and/or phone)."""
    data = payload.model_dump(exclude_unset=True)
    if not data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update")
    for field, value in data.items():
        setattr(current_user, field, value)
    await log_audit_event(db, current_user.id, "auth.profile_update", "user", {"fields": sorted(data)})
    await db.commit()
    return current_user


@router.post("/change-password")
async def change_password(
    payload: PasswordChange,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Change the account password and sign every other session out."""
    if not verify_password(payload.current_password, current_user.password_hash):
        await log_audit_event(db, current_user.id, "auth.change_password_failed", "user")
        await db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Current password is incorrect")
    if payload.current_password == payload.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must differ from the current one",
        )

    current_user.password_hash = get_password_hash(payload.new_password)
    current_user.password_changed_at = datetime.now(timezone.utc)
    await db.execute(
        update(RefreshToken)
        .where(RefreshToken.user_id == current_user.id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=datetime.now(timezone.utc))
    )
    await log_audit_event(db, current_user.id, "auth.password_changed", "user")
    await db.commit()
    return {"message": "Password changed. All other devices were signed out."}


_RESET_GENERIC = {
    "message": "If this address has an account and recovery email is configured, check its inbox for reset instructions."
}


@router.post("/forgot-password")
async def forgot_password(payload: PasswordForgotRequest, background_tasks: BackgroundTasks, db: AsyncSession = Depends(get_db)):
    """Begin password recovery.

    Always returns the same generic 200 so the response cannot be used to
    enumerate which emails have accounts. For a real account we mint a
    single-use, short-lived reset token, persist only its hash, and hand the
    raw token to the configured notifier without exposing delivery/account state."""
    user = (await db.execute(
        select(User).where(func.lower(User.email) == payload.email.lower())
    )).scalar_one_or_none()
    if not user:
        return _RESET_GENERIC

    raw_token = create_refresh_token()
    user.password_reset_token_hash = hash_refresh_token(raw_token)
    user.password_reset_expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=settings.PASSWORD_RESET_EXPIRE_MINUTES
    )
    await log_audit_event(db, user.id, "auth.password_reset_requested", "user")
    await db.commit()
    # Delivery is best-effort after the account-neutral response. Provider latency
    # must not make the public response disclose whether the address has an account.
    background_tasks.add_task(deliver_password_reset, user.email, raw_token)
    return _RESET_GENERIC


@router.post("/reset-password")
async def reset_password(payload: PasswordResetRequest, db: AsyncSession = Depends(get_db)):
    """Complete recovery with a single-use token.

    The token is consumed as the password changes (its hash is cleared), so it
    cannot be replayed, and every existing session is revoked so a prior
    compromise cannot survive the reset."""
    invalid = HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Invalid or expired password reset token",
    )
    user = (await db.execute(
        select(User).where(User.password_reset_token_hash == hash_refresh_token(payload.token))
    )).scalar_one_or_none()
    if not user:
        raise invalid
    expires = _aware(user.password_reset_expires_at)
    if expires is None or expires <= datetime.now(timezone.utc):
        raise invalid

    now = datetime.now(timezone.utc)
    user.password_hash = get_password_hash(payload.new_password)
    user.password_changed_at = now
    user.password_reset_token_hash = None
    user.password_reset_expires_at = None
    # A reset also clears any lockout an attacker may have triggered.
    user.failed_login_attempts = 0
    user.locked_until = None
    await db.execute(
        update(RefreshToken)
        .where(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    await log_audit_event(db, user.id, "auth.password_reset", "user")
    await db.commit()
    return {"message": "Password reset. Please sign in with your new password."}
