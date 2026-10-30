import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Union, Optional
from jose import jwt, JWTError
from passlib.context import CryptContext
from app.core.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Pre-computed hash used to equalize timing on the "unknown email" login path
# so attackers cannot enumerate registered addresses via response latency.
_DUMMY_HASH = pwd_context.hash("teyrano-timing-equalizer-not-a-real-password")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify plain password against hashed password."""
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Generate bcrypt password hash."""
    return pwd_context.hash(password)


def dummy_verify() -> None:
    """Burn the same bcrypt work factor as a real verification."""
    pwd_context.verify("x", _DUMMY_HASH)


def create_refresh_token() -> str:
    """Generate an opaque, high-entropy refresh token (never a JWT: it must be
    revocable server-side, so its hash is stored in the refresh_tokens table)."""
    return secrets.token_urlsafe(48)


def hash_refresh_token(token: str) -> str:
    """SHA-256 hex digest of a refresh token for safe at-rest storage."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_access_token(
    subject: Union[str, Any], expires_delta: Optional[timedelta] = None
) -> str:
    """Generate signed JWT access token (short-lived, carries type=access)."""
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )
    
    to_encode = {
        "sub": str(subject),
        "type": "access",
        "exp": expire,
        "iat": datetime.now(timezone.utc),
    }
    encoded_jwt = jwt.encode(
        to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM
    )
    return encoded_jwt


def decode_access_token(token: str, expected_type: str = "access") -> Optional[dict]:
    """Decode and validate JWT; rejects wrong token types (e.g. a refresh
    token replayed against an access-protected endpoint)."""
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        if payload.get("type", "access") != expected_type:
            return None
        return payload
    except JWTError:
        return None
