"""Optional Google OpenID Connect login.

Google is an authentication provider only: account identity is issuer+subject,
workspace/admin authorization remains Teyrano-owned, and email is never used to
silently link an existing password account.
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import urlencode, quote, urlsplit

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import RedirectResponse
from jose import JWTError, jwt
from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy import delete, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.rbac import log_audit_event
from app.core.security import get_password_hash
from app.models.models import Membership, RoleEnum, User, Workspace, generate_uuid
from app.models.oauth import OAuthIdentity, OAuthLoginTransaction
from app.schemas.oauth import GoogleLoginExchangeRequest, OAuthProviderStatus
from app.schemas.schemas import TokenResponse
from app.api.v1.auth import _issue_session

router = APIRouter(prefix="/auth", tags=["Auth"])

_GOOGLE_AUTHORIZATION_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth"
_GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token"
_GOOGLE_JWKS_ENDPOINT = "https://www.googleapis.com/oauth2/v3/certs"
_GOOGLE_ISSUERS = {"https://accounts.google.com", "accounts.google.com"}
_GOOGLE_CANONICAL_ISSUER = "https://accounts.google.com"
_STATE_COOKIE = "teyrano_google_oauth_state"
_STATE_TTL = timedelta(minutes=10)
_LOGIN_CODE_TTL = timedelta(minutes=2)
_JWKS_TIMEOUT_SECONDS = 8.0


class GoogleOIDCError(ValueError):
    """A provider response or ID token failed validation."""


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _digest(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def _b64url(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).rstrip(b"=").decode("ascii")


def _callback_path() -> str:
    return f"{settings.API_V1_STR.rstrip('/')}/auth/google/callback"


def _cookie_secure() -> bool:
    return settings.GOOGLE_REDIRECT_URI.strip().lower().startswith("https://")


def _frontend_redirect(*, code: str | None = None, error: str | None = None) -> RedirectResponse:
    # GOOGLE_FRONTEND_URL is validated at configuration load and never comes from
    # a request parameter, so this cannot become an open redirect.
    target = settings.GOOGLE_FRONTEND_URL.strip()
    if code:
        target += "#google_auth_code=" + quote(code, safe="")
    else:
        target += "#google_auth_error=" + quote(error or "failed", safe="")
    response = RedirectResponse(target, status_code=status.HTTP_303_SEE_OTHER)
    response.delete_cookie(
        _STATE_COOKIE,
        path=_callback_path(),
        secure=_cookie_secure(),
        httponly=True,
        samesite="lax",
    )
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response


def _require_enabled() -> None:
    if not settings.google_oauth_enabled:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google sign-in is not configured",
        )


@router.get("/providers", response_model=OAuthProviderStatus)
async def provider_status() -> OAuthProviderStatus:
    """Report which sign-in providers are actually configured, without secrets."""
    return OAuthProviderStatus(google_enabled=settings.google_oauth_enabled)


@router.get("/google/start", include_in_schema=True)
async def google_start(db: AsyncSession = Depends(get_db)) -> RedirectResponse:
    _require_enabled()
    now = _utc_now()
    # Bound storage growth without expiring an in-flight flow or a fresh grant.
    await db.execute(
        delete(OAuthLoginTransaction).where(
            OAuthLoginTransaction.expires_at < now - timedelta(days=1)
        )
    )
    state = secrets.token_urlsafe(32)
    nonce = secrets.token_urlsafe(32)
    verifier = secrets.token_urlsafe(64)
    challenge = _b64url(hashlib.sha256(verifier.encode("ascii")).digest())
    db.add(OAuthLoginTransaction(
        state_hash=_digest(state),
        nonce_hash=_digest(nonce),
        pkce_verifier=verifier,
        expires_at=now + _STATE_TTL,
    ))
    await db.commit()

    query = urlencode({
        "client_id": settings.GOOGLE_CLIENT_ID.strip(),
        "redirect_uri": settings.GOOGLE_REDIRECT_URI.strip(),
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "nonce": nonce,
        "code_challenge": challenge,
        "code_challenge_method": "S256",
    })
    response = RedirectResponse(
        f"{_GOOGLE_AUTHORIZATION_ENDPOINT}?{query}",
        status_code=status.HTTP_302_FOUND,
    )
    response.set_cookie(
        _STATE_COOKIE,
        state,
        max_age=int(_STATE_TTL.total_seconds()),
        path=_callback_path(),
        secure=_cookie_secure(),
        httponly=True,
        samesite="lax",
    )
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response


def _parse_google_token_response(body: Any) -> tuple[str, str]:
    """Keep only the ID token and access token needed for OIDC validation."""
    if not isinstance(body, dict):
        raise GoogleOIDCError("Google token response was malformed")
    id_token = body.get("id_token")
    access_token = body.get("access_token")
    if not isinstance(id_token, str) or not id_token.strip():
        raise GoogleOIDCError("Google token response did not include an ID token")
    if not isinstance(access_token, str) or not access_token.strip():
        raise GoogleOIDCError("Google token response did not include an access token")
    return id_token, access_token


async def _exchange_google_code(code: str, code_verifier: str) -> tuple[str, str]:
    """Exchange the authorization code server-side; never expose client secret."""
    payload = {
        "code": code,
        "client_id": settings.GOOGLE_CLIENT_ID.strip(),
        "client_secret": settings.GOOGLE_CLIENT_SECRET,
        "redirect_uri": settings.GOOGLE_REDIRECT_URI.strip(),
        "grant_type": "authorization_code",
        "code_verifier": code_verifier,
    }
    try:
        async with httpx.AsyncClient(timeout=10.0, follow_redirects=False) as client:
            result = await client.post(_GOOGLE_TOKEN_ENDPOINT, data=payload)
            result.raise_for_status()
            body = result.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise GoogleOIDCError("Google token exchange failed") from exc
    return _parse_google_token_response(body)


async def _fetch_google_jwks() -> dict[str, Any]:
    """Fetch signing keys only from Google's fixed HTTPS JWKS endpoint."""
    try:
        async with httpx.AsyncClient(timeout=_JWKS_TIMEOUT_SECONDS, follow_redirects=False) as client:
            result = await client.get(_GOOGLE_JWKS_ENDPOINT)
            result.raise_for_status()
            body = result.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise GoogleOIDCError("Google signing keys could not be fetched") from exc
    if not isinstance(body, dict) or not isinstance(body.get("keys"), list):
        raise GoogleOIDCError("Google signing-key response was malformed")
    return body


async def _verify_google_id_token(
    id_token: str,
    expected_nonce_hash: str,
    access_token: str,
) -> dict[str, Any]:
    """Validate RS256 signature and required OIDC claims before trusting them."""
    try:
        header = jwt.get_unverified_header(id_token)
        if not isinstance(header, dict) or header.get("alg") != "RS256":
            raise GoogleOIDCError("Unsupported ID-token signing algorithm")
        kid = header.get("kid")
        if not isinstance(kid, str) or not kid:
            raise GoogleOIDCError("ID token did not identify its signing key")
        jwks = await _fetch_google_jwks()
        matches = [key for key in jwks["keys"] if isinstance(key, dict) and key.get("kid") == kid]
        if len(matches) != 1:
            raise GoogleOIDCError("ID-token signing key was not uniquely identified")
        key = matches[0]
        if key.get("kty") != "RSA" or key.get("use", "sig") != "sig" or key.get("alg", "RS256") != "RS256":
            raise GoogleOIDCError("ID-token signing key was not an allowed RSA signing key")
        claims = jwt.decode(
            id_token,
            key,
            algorithms=["RS256"],
            audience=settings.GOOGLE_CLIENT_ID.strip(),
            options={
                "verify_signature": True,
                "verify_aud": True,
                "verify_exp": True,
                "verify_iat": True,
                "verify_nbf": True,
                "verify_at_hash": True,
                "verify_iss": False,
                "require_aud": True,
                "require_exp": True,
                "require_iat": True,
                "require_iss": True,
                "require_sub": True,
                "require_nonce": True,
            },
            access_token=access_token,
        )
    except GoogleOIDCError:
        raise
    except (JWTError, TypeError, ValueError, KeyError) as exc:
        raise GoogleOIDCError("Google ID token failed cryptographic validation") from exc

    issuer = claims.get("iss")
    if not isinstance(issuer, str) or issuer not in _GOOGLE_ISSUERS:
        raise GoogleOIDCError("ID token issuer was not Google")
    audience = claims.get("aud")
    if isinstance(audience, str):
        audiences = [audience]
    elif isinstance(audience, list) and all(isinstance(item, str) for item in audience):
        audiences = audience
    else:
        raise GoogleOIDCError("ID token audience was malformed")
    if settings.GOOGLE_CLIENT_ID.strip() not in audiences:
        raise GoogleOIDCError("ID token audience did not match this application")
    authorized_party = claims.get("azp")
    if (len(audiences) > 1 and authorized_party != settings.GOOGLE_CLIENT_ID.strip()) or (
        authorized_party is not None and authorized_party != settings.GOOGLE_CLIENT_ID.strip()
    ):
        raise GoogleOIDCError("ID token authorized party did not match this application")

    exp = claims.get("exp")
    issued_at = claims.get("iat")
    if isinstance(exp, bool) or not isinstance(exp, (int, float)):
        raise GoogleOIDCError("ID token expiry was malformed")
    if isinstance(issued_at, bool) or not isinstance(issued_at, (int, float)):
        raise GoogleOIDCError("ID token issue time was malformed")
    subject = claims.get("sub")
    if not isinstance(subject, str) or not subject or len(subject) > 255:
        raise GoogleOIDCError("ID token subject was malformed")
    nonce = claims.get("nonce")
    if not isinstance(nonce, str) or not hmac.compare_digest(_digest(nonce), expected_nonce_hash):
        raise GoogleOIDCError("ID token nonce did not match the sign-in request")
    if claims.get("email_verified") is not True:
        raise GoogleOIDCError("Google email is not verified")
    email = claims.get("email")
    if not isinstance(email, str) or len(email) > 255:
        raise GoogleOIDCError("Google email claim was malformed")
    try:
        normalized_email = str(TypeAdapter(EmailStr).validate_python(email.strip())).lower()
    except ValidationError as exc:
        raise GoogleOIDCError("Google email claim was malformed") from exc
    claims["email"] = normalized_email
    claims["iss"] = _GOOGLE_CANONICAL_ISSUER
    return claims


def _verified_display_name(claims: dict[str, Any]) -> str:
    name = claims.get("name")
    if isinstance(name, str) and name.strip():
        return name.strip()[:255]
    return str(claims["email"]).split("@", 1)[0][:255] or "Google user"


async def _resolve_google_user(db: AsyncSession, claims: dict[str, Any]) -> tuple[User, bool]:
    issuer = claims["iss"]
    subject = claims["sub"]
    identity = await db.scalar(
        select(OAuthIdentity).where(OAuthIdentity.issuer == issuer, OAuthIdentity.subject == subject)
    )
    if identity is not None:
        user = await db.scalar(select(User).where(User.id == identity.user_id))
        if user is None or user.erased_at is not None:
            raise GoogleOIDCError("This Teyrano account is unavailable")
        return user, False

    # A verified email is not proof that this Google identity may take over an
    # existing Teyrano account. The owner must continue using its current method.
    email = claims["email"]
    existing_user = await db.scalar(select(User).where(func.lower(User.email) == email))
    if existing_user is not None:
        raise GoogleOIDCError("Existing account requires its current sign-in method")

    user = User(
        email=email,
        name=_verified_display_name(claims),
        # A random secret with no browser exposure means password login cannot
        # authenticate this account unless the owner later completes password reset.
        password_hash=get_password_hash(secrets.token_urlsafe(48)),
    )
    db.add(user)
    await db.flush()
    workspace = Workspace(name=f"{user.name}'s Brain", owner_id=user.id, plan="pro")
    db.add(workspace)
    await db.flush()
    db.add(Membership(user_id=user.id, workspace_id=workspace.id, role=RoleEnum.OWNER))
    from app.services.crm_setup import create_initial_pipeline
    await create_initial_pipeline(db, workspace.id)
    db.add(OAuthIdentity(user_id=user.id, issuer=issuer, subject=subject))
    await db.flush()
    return user, True


@router.get("/google/callback", include_in_schema=True)
async def google_callback(
    request: Request,
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    db: AsyncSession = Depends(get_db),
) -> RedirectResponse:
    _require_enabled()
    state_values = request.query_params.getlist("state")
    cookie_state = request.cookies.get(_STATE_COOKIE)
    if (
        len(state_values) != 1
        or not state
        or len(state) > 256
        or not cookie_state
        or not hmac.compare_digest(cookie_state, state)
    ):
        return _frontend_redirect(error="failed")

    now = _utc_now()
    flow = await db.scalar(
        select(OAuthLoginTransaction).where(
            OAuthLoginTransaction.state_hash == _digest(state),
            OAuthLoginTransaction.consumed_at.is_(None),
            OAuthLoginTransaction.expires_at > now,
        )
    )
    if flow is None:
        return _frontend_redirect(error="failed")
    verifier = flow.pkce_verifier
    claimed = await db.execute(
        update(OAuthLoginTransaction)
        .where(
            OAuthLoginTransaction.id == flow.id,
            OAuthLoginTransaction.consumed_at.is_(None),
            OAuthLoginTransaction.expires_at > now,
        )
        .values(consumed_at=now, pkce_verifier="")
        .execution_options(synchronize_session=False)
    )
    if claimed.rowcount != 1:
        await db.rollback()
        return _frontend_redirect(error="failed")
    nonce_hash = flow.nonce_hash
    flow_id = flow.id
    await db.commit()

    # Even provider cancellation consumes the matching state so it cannot be replayed.
    if error or not code:
        return _frontend_redirect(error="failed")
    try:
        id_token, access_token = await _exchange_google_code(code, verifier)
        claims = await _verify_google_id_token(id_token, nonce_hash, access_token)
    except (GoogleOIDCError, Exception):
        # Keep failures generic to the browser and never return/log provider payloads.
        await db.rollback()
        return _frontend_redirect(error="failed")

    try:
        user, created = await _resolve_google_user(db, claims)
        grant = secrets.token_urlsafe(32)
        grant_row = await db.scalar(
            select(OAuthLoginTransaction).where(OAuthLoginTransaction.id == flow_id)
        )
        if grant_row is None:
            await db.rollback()
            return _frontend_redirect(error="failed")
        grant_row.login_code_hash = _digest(grant)
        grant_row.login_code_expires_at = _utc_now() + _LOGIN_CODE_TTL
        grant_row.user_id = user.id
        await log_audit_event(
            db,
            user.id,
            "auth.google_register" if created else "auth.google_login",
            "user",
            {"provider": "google"},
        )
        await db.commit()
    except (IntegrityError, GoogleOIDCError):
        await db.rollback()
        # A concurrent callback for the same verified subject may have won the
        # unique constraint. It can safely retry from scratch; never link by email.
        return _frontend_redirect(error="account_conflict")
    except Exception:
        await db.rollback()
        return _frontend_redirect(error="failed")
    return _frontend_redirect(code=grant)


@router.post("/google/exchange", response_model=TokenResponse)
async def google_exchange(
    payload: GoogleLoginExchangeRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    _require_enabled()
    now = _utc_now()
    flow = await db.scalar(
        select(OAuthLoginTransaction).where(
            OAuthLoginTransaction.login_code_hash == _digest(payload.code),
            OAuthLoginTransaction.login_code_used_at.is_(None),
            OAuthLoginTransaction.login_code_expires_at > now,
        )
    )
    if flow is None or not flow.user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired Google sign-in code")
    user = await db.scalar(select(User).where(User.id == flow.user_id))
    if user is None or user.erased_at is not None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired Google sign-in code")
    claimed = await db.execute(
        update(OAuthLoginTransaction)
        .where(
            OAuthLoginTransaction.id == flow.id,
            OAuthLoginTransaction.login_code_used_at.is_(None),
            OAuthLoginTransaction.login_code_expires_at > now,
        )
        .values(login_code_used_at=now, user_id=None)
        .execution_options(synchronize_session=False)
    )
    if claimed.rowcount != 1:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired Google sign-in code")
    token = await _issue_session(db, user, request.headers.get("user-agent"))
    await log_audit_event(db, user.id, "auth.google_session_issued", "user", {"provider": "google"})
    await db.commit()
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"
    return token
