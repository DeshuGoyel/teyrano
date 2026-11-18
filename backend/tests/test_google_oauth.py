import base64
import hashlib
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, urlsplit

import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from jose import jwt
from sqlalchemy import func, select
from httpx import AsyncClient, MockTransport, Response

from app.api.v1 import google_auth
from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.models.models import User, Workspace
from app.models.oauth import OAuthIdentity, OAuthLoginTransaction

pytestmark = pytest.mark.asyncio
API = "/api/v1/auth"
_EXCHANGE_GOOGLE_CODE = google_auth._exchange_google_code


def _b64url_int(value: int) -> str:
    raw = value.to_bytes((value.bit_length() + 7) // 8, "big")
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _at_hash(access_token: str) -> str:
    digest = hashlib.sha256(access_token.encode("ascii")).digest()[:16]
    return base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")


@pytest.fixture(scope="module")
def signing_keys():
    private = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_numbers = private.public_key().public_numbers()
    private_pem = private.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    )
    return private, private_pem, {
        "kty": "RSA",
        "kid": "test-google-key",
        "use": "sig",
        "alg": "RS256",
        "n": _b64url_int(public_numbers.n),
        "e": _b64url_int(public_numbers.e),
    }


@pytest.fixture(autouse=True)
def configure_google_and_forbid_network(monkeypatch):
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_ID", "test-client-id")
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_SECRET", "test-client-secret")
    monkeypatch.setattr(settings, "GOOGLE_REDIRECT_URI", "http://test/api/v1/auth/google/callback")
    monkeypatch.setattr(settings, "GOOGLE_FRONTEND_URL", "http://test/app.html")

    async def forbidden_exchange(_code, _verifier):
        raise AssertionError("A Google token request must be mocked in tests")

    async def forbidden_jwks():
        raise AssertionError("Google JWKS access must be mocked in tests")

    monkeypatch.setattr(google_auth, "_exchange_google_code", forbidden_exchange)
    monkeypatch.setattr(google_auth, "_fetch_google_jwks", forbidden_jwks)


async def _start(client: AsyncClient) -> dict[str, str]:
    response = await client.get(f"{API}/google/start", follow_redirects=False)
    assert response.status_code == 302
    query = parse_qs(urlsplit(response.headers["location"]).query)
    return {key: values[0] for key, values in query.items()}


def _signed_id_token(signing_keys, *, nonce: str, **overrides) -> str:
    private, private_pem, _ = signing_keys
    now = datetime.now(timezone.utc)
    claims = {
        "iss": "https://accounts.google.com",
        "aud": "test-client-id",
        "sub": "google-subject-123",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=5)).timestamp()),
        "nonce": nonce,
        "email": "buyer@example.com",
        "email_verified": True,
        "name": "Google Buyer",
    }
    claims.update(overrides)
    return jwt.encode(
        claims,
        private_pem,
        algorithm="RS256",
        headers={"kid": "test-google-key", "typ": "JWT"},
    )


def _mock_token_validation(monkeypatch, signing_keys):
    async def fake_jwks():
        return {"keys": [signing_keys[2]]}

    monkeypatch.setattr(google_auth, "_fetch_google_jwks", fake_jwks)


def _mock_exchange(
    monkeypatch,
    token: str,
    captured: list | None = None,
    access_token: str = "mock-access-token",
):
    async def fake_exchange(code, verifier):
        if captured is not None:
            captured.append((code, verifier))
        return token, access_token

    monkeypatch.setattr(google_auth, "_exchange_google_code", fake_exchange)


async def test_google_token_response_parser_keeps_only_required_tokens():
    parsed = google_auth._parse_google_token_response({
        "id_token": "test-id-token",
        "access_token": "test-access-token",
        "refresh_token": "ignored-extra-token",
        "expires_in": 3600,
    })
    assert parsed == ("test-id-token", "test-access-token")


@pytest.mark.parametrize(
    "body",
    [
        None,
        [],
        {},
        {"id_token": "test-id-token"},
        {"access_token": "test-access-token"},
        {"id_token": " ", "access_token": "test-access-token"},
        {"id_token": "test-id-token", "access_token": " "},
        {"id_token": 123, "access_token": "test-access-token"},
        {"id_token": "test-id-token", "access_token": 123},
    ],
    ids=["not-object", "array", "empty", "missing-access-token", "missing-id-token", "blank-id-token", "blank-access-token", "invalid-id-token-type", "invalid-access-token-type"],
)
async def test_google_token_response_parser_rejects_malformed_responses(body):
    with pytest.raises(google_auth.GoogleOIDCError):
        google_auth._parse_google_token_response(body)


@pytest.mark.parametrize(
    "body, valid",
    [
        ({"id_token": "test-id-token", "access_token": "test-access-token", "refresh_token": "ignored"}, True),
        ({"id_token": "test-id-token"}, False),
        ({"access_token": "test-access-token"}, False),
        ([], False),
    ],
    ids=["valid-pair", "missing-access-token", "missing-id-token", "malformed-object"],
)
async def test_google_code_exchange_parses_token_endpoint_response(monkeypatch, body, valid):
    def handle(request):
        assert str(request.url) == google_auth._GOOGLE_TOKEN_ENDPOINT
        assert request.method == "POST"
        form = parse_qs(request.content.decode("ascii"))
        assert form["code"] == ["mock-authorization-code"]
        assert form["code_verifier"] == ["mock-verifier"]
        return Response(200, json=body)

    monkeypatch.setattr(
        google_auth.httpx,
        "AsyncClient",
        lambda **kwargs: AsyncClient(transport=MockTransport(handle), **kwargs),
    )
    if valid:
        pair = await _EXCHANGE_GOOGLE_CODE("mock-authorization-code", "mock-verifier")
        assert pair == ("test-id-token", "test-access-token")
    else:
        with pytest.raises(google_auth.GoogleOIDCError):
            await _EXCHANGE_GOOGLE_CODE("mock-authorization-code", "mock-verifier")


def _fragment_value(location: str, name: str) -> str:
    values = parse_qs(urlsplit(location).fragment).get(name, [])
    assert values
    return values[0]


async def _callback(client: AsyncClient, params: dict[str, str]):
    return await client.get(
        f"{API}/google/callback",
        params={"code": "mock-authorization-code", "state": params["state"]},
        follow_redirects=False,
    )


async def _finish_login(client: AsyncClient, location: str) -> dict:
    grant = _fragment_value(location, "google_auth_code")
    response = await client.post(f"{API}/google/exchange", json={"code": grant})
    assert response.status_code == 200, response.text
    return response.json()


async def test_google_provider_is_disabled_without_credentials(async_client: AsyncClient, monkeypatch):
    for field in ("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REDIRECT_URI", "GOOGLE_FRONTEND_URL"):
        monkeypatch.setattr(settings, field, "")
    status_response = await async_client.get(f"{API}/providers")
    assert status_response.status_code == 200
    assert status_response.json() == {"google_enabled": False}
    start = await async_client.get(f"{API}/google/start", follow_redirects=False)
    assert start.status_code == 503
    assert "not configured" in start.json()["detail"]


async def test_start_uses_state_cookie_nonce_and_pkce_s256(async_client: AsyncClient):
    params = await _start(async_client)
    assert params["response_type"] == "code"
    assert params["scope"] == "openid email profile"
    assert params["code_challenge_method"] == "S256"
    cookie = async_client.cookies.get(google_auth._STATE_COOKIE)
    assert cookie == params["state"]
    assert len(params["nonce"]) >= 32
    assert len(params["code_challenge"]) == 43


async def test_google_login_uses_verified_identity_and_existing_session_contract(
    async_client: AsyncClient, monkeypatch, signing_keys
):
    params = await _start(async_client)
    token = _signed_id_token(signing_keys, nonce=params["nonce"])
    _mock_token_validation(monkeypatch, signing_keys)
    exchanged = []
    _mock_exchange(monkeypatch, token, exchanged)

    callback = await _callback(async_client, params)
    assert callback.status_code == 303
    assert callback.headers["cache-control"] == "no-store"
    assert "access_token" not in callback.headers["location"]
    assert "refresh_token" not in callback.headers["location"]
    assert exchanged and exchanged[0][0] == "mock-authorization-code"
    verifier = exchanged[0][1]
    expected_challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode("ascii")).digest()).rstrip(b"=").decode("ascii")
    assert expected_challenge == params["code_challenge"]

    pair = await _finish_login(async_client, callback.headers["location"])
    profile = await async_client.get(
        f"{API}/me", headers={"Authorization": f"Bearer {pair['access_token']}"}
    )
    assert profile.status_code == 200
    assert profile.json()["email"] == "buyer@example.com"
    assert profile.json()["name"] == "Google Buyer"
    assert pair["refresh_token"]
    async with AsyncSessionLocal() as db:
        assert await db.scalar(select(func.count(OAuthIdentity.id))) == 1
        assert await db.scalar(select(func.count(Workspace.id))) == 1


async def test_google_login_accepts_valid_at_hash(async_client: AsyncClient, monkeypatch, signing_keys):
    params = await _start(async_client)
    access_token = "test-google-access-token"
    token = _signed_id_token(
        signing_keys,
        nonce=params["nonce"],
        at_hash=_at_hash(access_token),
    )
    _mock_token_validation(monkeypatch, signing_keys)
    _mock_exchange(monkeypatch, token, access_token=access_token)
    callback = await _callback(async_client, params)
    assert "google_auth_code=" in callback.headers["location"]
    pair = await _finish_login(async_client, callback.headers["location"])
    profile = await async_client.get(
        f"{API}/me", headers={"Authorization": f"Bearer {pair['access_token']}"}
    )
    assert profile.status_code == 200
    assert profile.json()["email"] == "buyer@example.com"


@pytest.mark.parametrize(
    "hash_claim",
    [_at_hash("different-access-token"), None, 123, [], "not-a-base64url-hash", ""],
    ids=["mismatch", "null", "number", "array", "malformed", "empty"],
)
async def test_google_login_rejects_invalid_at_hash_without_creating_account(
    async_client: AsyncClient, monkeypatch, signing_keys, hash_claim
):
    params = await _start(async_client)
    token = _signed_id_token(
        signing_keys,
        nonce=params["nonce"],
        at_hash=hash_claim,
    )
    _mock_token_validation(monkeypatch, signing_keys)
    _mock_exchange(monkeypatch, token, access_token="test-google-access-token")
    callback = await _callback(async_client, params)
    assert "google_auth_error=failed" in callback.headers["location"]
    async with AsyncSessionLocal() as db:
        assert await db.scalar(select(func.count(OAuthIdentity.id))) == 0
        assert await db.scalar(select(func.count(User.id))) == 0


async def test_same_google_subject_reuses_the_existing_identity_without_duplicates(
    async_client: AsyncClient, monkeypatch, signing_keys
):
    _mock_token_validation(monkeypatch, signing_keys)
    user_ids = []
    for _ in range(2):
        params = await _start(async_client)
        token = _signed_id_token(signing_keys, nonce=params["nonce"])
        _mock_exchange(monkeypatch, token)
        callback = await _callback(async_client, params)
        pair = await _finish_login(async_client, callback.headers["location"])
        profile = await async_client.get(
            f"{API}/me", headers={"Authorization": f"Bearer {pair['access_token']}"}
        )
        user_ids.append(profile.json()["id"])
    assert user_ids[0] == user_ids[1]
    async with AsyncSessionLocal() as db:
        assert await db.scalar(select(func.count(OAuthIdentity.id))) == 1
        assert await db.scalar(select(func.count(User.id))) == 1
        assert await db.scalar(select(func.count(Workspace.id))) == 1


async def test_existing_password_account_is_never_implicitly_linked(
    async_client: AsyncClient, monkeypatch, signing_keys
):
    password = "StrongPassword123!"
    registered = await async_client.post(
        f"{API}/register",
        json={"accepted_terms": True, "accepted_privacy_notice": True, "email": "buyer@example.com", "name": "Existing Buyer", "password": password},
    )
    assert registered.status_code == 201
    params = await _start(async_client)
    token = _signed_id_token(signing_keys, nonce=params["nonce"])
    _mock_token_validation(monkeypatch, signing_keys)
    _mock_exchange(monkeypatch, token)
    callback = await _callback(async_client, params)
    assert "google_auth_error=account_conflict" in callback.headers["location"]
    async with AsyncSessionLocal() as db:
        user = await db.scalar(select(User).where(User.email == "buyer@example.com"))
        assert user is not None
        assert await db.scalar(select(func.count(OAuthIdentity.id))) == 0
    password_login = await async_client.post(
        f"{API}/login", json={"email": "buyer@example.com", "password": password}
    )
    assert password_login.status_code == 200


async def test_state_mismatch_is_rejected_before_provider_exchange(async_client: AsyncClient, monkeypatch):
    params = await _start(async_client)
    calls = []

    async def exchange(code, verifier):
        calls.append((code, verifier))
        return "must-not-be-used"

    monkeypatch.setattr(google_auth, "_exchange_google_code", exchange)
    response = await async_client.get(
        f"{API}/google/callback",
        params={"code": "mock-authorization-code", "state": "not-the-state"},
        follow_redirects=False,
    )
    assert "google_auth_error=failed" in response.headers["location"]
    assert calls == []


@pytest.mark.parametrize(
    "overrides, bad_nonce, bad_signature",
    [
        ({"aud": "another-client"}, False, False),
        ({"iss": "https://attacker.example"}, False, False),
        ({"exp": int((datetime.now(timezone.utc) - timedelta(minutes=1)).timestamp())}, False, False),
        ({"email_verified": False}, False, False),
        ({}, True, False),
        ({}, False, True),
    ],
    ids=["audience", "issuer", "expired", "unverified-email", "nonce", "signature"],
)
async def test_invalid_id_token_is_rejected(
    async_client: AsyncClient,
    monkeypatch,
    signing_keys,
    overrides,
    bad_nonce,
    bad_signature,
):
    params = await _start(async_client)
    nonce = "wrong-nonce" if bad_nonce else params["nonce"]
    if bad_signature:
        rogue_private = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        rogue_pem = rogue_private.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.PKCS8,
            encryption_algorithm=serialization.NoEncryption(),
        )
        now = datetime.now(timezone.utc)
        claims = {
            "iss": "https://accounts.google.com",
            "aud": "test-client-id",
            "sub": "google-subject-123",
            "iat": int(now.timestamp()),
            "exp": int((now + timedelta(minutes=5)).timestamp()),
            "nonce": nonce,
            "email": "buyer@example.com",
            "email_verified": True,
        }
        claims.update(overrides)
        token = jwt.encode(claims, rogue_pem, algorithm="RS256", headers={"kid": "test-google-key"})
    else:
        token = _signed_id_token(signing_keys, nonce=nonce, **overrides)
    _mock_token_validation(monkeypatch, signing_keys)
    _mock_exchange(monkeypatch, token)
    callback = await _callback(async_client, params)
    assert "google_auth_error=failed" in callback.headers["location"]
    async with AsyncSessionLocal() as db:
        assert await db.scalar(select(func.count(OAuthIdentity.id))) == 0
        assert await db.scalar(select(func.count(User.id))) == 0


async def test_google_login_grant_is_single_use(async_client: AsyncClient, monkeypatch, signing_keys):
    params = await _start(async_client)
    token = _signed_id_token(signing_keys, nonce=params["nonce"])
    _mock_token_validation(monkeypatch, signing_keys)
    _mock_exchange(monkeypatch, token)
    callback = await _callback(async_client, params)
    grant = _fragment_value(callback.headers["location"], "google_auth_code")
    first = await async_client.post(f"{API}/google/exchange", json={"code": grant})
    second = await async_client.post(f"{API}/google/exchange", json={"code": grant})
    assert first.status_code == 200
    assert second.status_code == 401


async def test_missing_or_wrong_state_cookie_is_rejected(async_client: AsyncClient, monkeypatch):
    params = await _start(async_client)
    async_client.cookies.delete(google_auth._STATE_COOKIE, path=google_auth._callback_path())
    calls = []

    async def exchange(code, verifier):
        calls.append((code, verifier))
        return "must-not-be-used"

    monkeypatch.setattr(google_auth, "_exchange_google_code", exchange)
    response = await _callback(async_client, params)
    assert "google_auth_error=failed" in response.headers["location"]
    assert calls == []


async def test_replayed_callback_state_is_rejected(async_client: AsyncClient, monkeypatch, signing_keys):
    params = await _start(async_client)
    token = _signed_id_token(signing_keys, nonce=params["nonce"])
    _mock_token_validation(monkeypatch, signing_keys)
    calls = []
    _mock_exchange(monkeypatch, token, calls)
    first = await _callback(async_client, params)
    assert "google_auth_code=" in first.headers["location"]

    async_client.cookies.set(
        google_auth._STATE_COOKIE,
        params["state"],
        path=google_auth._callback_path(),
    )
    replay = await _callback(async_client, params)
    assert "google_auth_error=failed" in replay.headers["location"]
    assert len(calls) == 1


async def test_multiple_audiences_require_the_correct_authorized_party(
    async_client: AsyncClient, monkeypatch, signing_keys
):
    params = await _start(async_client)
    token = _signed_id_token(
        signing_keys,
        nonce=params["nonce"],
        aud=["test-client-id", "another-client"],
    )
    _mock_token_validation(monkeypatch, signing_keys)
    _mock_exchange(monkeypatch, token)
    callback = await _callback(async_client, params)
    assert "google_auth_error=failed" in callback.headers["location"]


async def test_google_configuration_is_all_or_nothing_and_urls_are_fixed():
    from pydantic import ValidationError
    from app.core.config import Settings

    assert not Settings(_env_file=None, GOOGLE_CLIENT_ID="client-only").google_oauth_enabled
    assert not Settings(
        _env_file=None,
        GOOGLE_CLIENT_ID="client-id",
        GOOGLE_CLIENT_SECRET="your_google_client_secret",
        GOOGLE_REDIRECT_URI="https://api.example.com/api/v1/auth/google/callback",
        GOOGLE_FRONTEND_URL="https://app.example.com/app.html",
    ).google_oauth_enabled
    configured = Settings(
        _env_file=None,
        GOOGLE_CLIENT_ID="client-id",
        GOOGLE_CLIENT_SECRET="real-secret-value",
        GOOGLE_REDIRECT_URI="https://api.example.com/api/v1/auth/google/callback",
        GOOGLE_FRONTEND_URL="https://app.example.com/app.html",
    )
    assert configured.google_oauth_enabled
    with pytest.raises(ValidationError, match="GOOGLE_REDIRECT_URI"):
        Settings(
            _env_file=None,
            GOOGLE_REDIRECT_URI="http://attacker.example/callback",
        )
