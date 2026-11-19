"""Secure listing-photo upload, storage and buyer-preview regressions."""
from hashlib import sha256
from io import BytesIO

import pytest
from httpx import AsyncClient
from PIL import Image
from sqlalchemy import select

from app.models.property import (
    Listing,
    ListingStatus,
    ListingType,
    PropertyDocument,
)
from app.models.models import AuditLog
from tests.conftest import TestSessionLocal

pytestmark = pytest.mark.asyncio
AUTH = "/api/v1/auth"
PROPERTIES = "/api/v1/properties"
PW = "StrongPass123!"


def _image_bytes(size=(120, 80), *, image_format="JPEG", orientation=None, color=(110, 130, 150)) -> bytes:
    image = Image.new("RGB", size, color)
    if orientation is not None:
        exif = Image.Exif()
        exif[274] = orientation
    else:
        exif = None
    output = BytesIO()
    options = {"exif": exif} if exif is not None else {}
    image.save(output, format=image_format, **options)
    return output.getvalue()


async def _register(client: AsyncClient, email: str) -> tuple[dict[str, str], str]:
    response = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Photo Owner", "password": PW})
    assert response.status_code == 201, response.text
    headers = {"Authorization": f"Bearer {response.json()['access_token']}"}
    me = await client.get(f"{AUTH}/me", headers=headers)
    assert me.status_code == 200, me.text
    return headers, me.json()["id"]


async def _make_property(client: AsyncClient, headers: dict[str, str]) -> str:
    response = await client.post(f"{PROPERTIES}/", headers=headers, json={
        "title": "North-facing Apartment", "address_line1": "7 Private Lane", "city": "Pune",
        "state_province": "MH", "postal_code": "411001", "country_code": "IN",
        "property_type": "apartment", "bedrooms": 2,
    })
    assert response.status_code == 201, response.text
    return response.json()["id"]


async def test_photo_upload_requires_authentication_and_property_ownership(async_client: AsyncClient):
    owner, owner_id = await _register(async_client, "photo.owner@secmail.io")
    stranger, _ = await _register(async_client, "photo.stranger@secmail.io")
    property_id = await _make_property(async_client, owner)
    photo = _image_bytes()
    endpoint = f"{PROPERTIES}/{property_id}/photos"

    anonymous = await async_client.post(endpoint, files={"file": ("room.jpg", photo, "image/jpeg")})
    assert anonymous.status_code == 401
    denied = await async_client.post(endpoint, headers=stranger, files={"file": ("room.jpg", photo, "image/jpeg")})
    assert denied.status_code == 403

    uploaded = await async_client.post(endpoint, headers=owner, files={"file": ("room.jpg", photo, "image/jpeg")})
    assert uploaded.status_code == 201, uploaded.text
    body = uploaded.json()
    assert body["property_id"] == property_id
    assert body["media_type"] == "photo"
    assert body["url"].endswith(f"/properties/{property_id}/photos/{body['id']}/display")
    assert body["thumbnail_url"] == body["url"]
    assert body["original_url"].endswith(f"/properties/{property_id}/photos/{body['id']}/original")
    async with TestSessionLocal() as session:
        audit = (await session.execute(select(AuditLog).where(AuditLog.user_id == owner_id, AuditLog.action == "property.photo_uploaded"))).scalars().all()
        assert len(audit) == 1
        assert "room.jpg" not in repr(audit[0].metadata_info)


async def test_original_checksum_is_preserved_and_buyer_gets_only_derivative(async_client: AsyncClient):
    owner, owner_id = await _register(async_client, "photo.bytes@secmail.io")
    property_id = await _make_property(async_client, owner)
    original = _image_bytes((800, 600), orientation=6)
    uploaded = await async_client.post(
        f"{PROPERTIES}/{property_id}/photos", headers=owner,
        files={"file": ("oriented.jpg", original, "image/jpeg")},
    )
    assert uploaded.status_code == 201, uploaded.text
    photo = uploaded.json()

    async with TestSessionLocal() as session:
        media_count = (await session.execute(select(PropertyDocument.id).where(PropertyDocument.property_id == property_id))).scalars().all()
        assert media_count == []
        listing = Listing(
            property_id=property_id, seller_id=owner_id,
            listing_type=ListingType.SALE, asking_price=12_000_000, currency="INR",
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)
        await session.commit()
        listing_id = listing.id

    private_original = await async_client.get(photo["original_url"], headers=owner)
    assert private_original.status_code == 200
    assert sha256(private_original.content).digest() == sha256(original).digest()
    assert private_original.headers["content-disposition"].startswith("attachment;")
    assert (await async_client.get(photo["original_url"])).status_code == 401

    display = await async_client.get(photo["url"])
    assert display.status_code == 200, display.text
    assert display.headers["content-type"].startswith("image/jpeg")
    assert display.headers["cache-control"] == "no-store"
    assert sha256(display.content).digest() != sha256(original).digest()
    with Image.open(BytesIO(display.content)) as derivative:
        assert derivative.format == "JPEG"
        assert derivative.size == (600, 800)  # EXIF orientation applied before display.
        assert 274 not in derivative.getexif()  # source metadata is not copied to the preview.

    stranger, _ = await _register(async_client, "photo.original.denied@secmail.io")
    assert (await async_client.get(photo["original_url"], headers=stranger)).status_code == 403

    catalogue = await async_client.get("/api/v1/markets/catalogue/search", params={"listing_id": listing_id})
    assert catalogue.status_code == 200, catalogue.text
    card = catalogue.json()["results"][0]
    assert card["photo_url"] == photo["url"]


async def test_invalid_image_content_and_mime_mismatch_are_rejected(async_client: AsyncClient):
    owner, _ = await _register(async_client, "photo.invalid@secmail.io")
    property_id = await _make_property(async_client, owner)
    endpoint = f"{PROPERTIES}/{property_id}/photos"

    fake_image = await async_client.post(endpoint, headers=owner, files={"file": ("fake.jpg", b"not an image", "image/jpeg")})
    assert fake_image.status_code == 422, fake_image.text
    wrong_mime = await async_client.post(endpoint, headers=owner, files={"file": ("real.png", _image_bytes(image_format="PNG"), "image/jpeg")})
    assert wrong_mime.status_code == 415, wrong_mime.text
    unsupported = await async_client.post(endpoint, headers=owner, files={"file": ("art.svg", b"<svg/>", "image/svg+xml")})
    assert unsupported.status_code == 415, unsupported.text


async def test_upload_size_limit_is_enforced_before_image_decode(async_client: AsyncClient):
    from app.services.property_photos import MAX_PROPERTY_PHOTO_BYTES

    owner, _ = await _register(async_client, "photo.oversize@secmail.io")
    property_id = await _make_property(async_client, owner)
    oversized = b"x" * (MAX_PROPERTY_PHOTO_BYTES + 1)
    response = await async_client.post(
        f"{PROPERTIES}/{property_id}/photos", headers=owner,
        files={"file": ("too-large.jpg", oversized, "image/jpeg")},
    )
    assert response.status_code == 413, response.text


async def test_photo_upload_rejects_chunked_request_without_content_length(async_client: AsyncClient):
    owner, _ = await _register(async_client, "photo.chunked@secmail.io")
    property_id = await _make_property(async_client, owner)

    async def chunked_body():
        yield b"--photo-boundary--\r\n"

    response = await async_client.post(
        f"{PROPERTIES}/{property_id}/photos",
        headers={**owner, "Content-Type": "multipart/form-data; boundary=photo-boundary"},
        content=chunked_body(),
    )
    assert response.status_code == 411, response.text


async def test_photo_processing_bounds_and_display_resize_are_deterministic():
    from app.services.property_photos import PropertyPhotoTooLarge, process_property_photo

    large_photo = _image_bytes((3000, 1000), orientation=6)
    first = process_property_photo(large_photo, "image/jpeg")
    second = process_property_photo(large_photo, "image/jpeg")
    assert first.display == second.display
    assert (first.width, first.height) == (3000, 1000)
    assert (first.display_width, first.display_height) == (640, 1920)
    with pytest.raises(PropertyPhotoTooLarge):
        process_property_photo(_image_bytes((5500, 5500)), "image/jpeg")


async def test_photo_upload_does_not_change_the_evidence_document_route(async_client: AsyncClient):
    owner, _ = await _register(async_client, "photo.evidence.isolation@secmail.io")
    property_id = await _make_property(async_client, owner)
    evidence = await async_client.post(f"{PROPERTIES}/{property_id}/documents", headers=owner, json={
        "property_id": property_id,
        "document_type": "title_deed",
        "file_url": "https://vault.example/private/title-deed.pdf",
        "file_name": "title-deed.pdf",
        "file_size": 1234,
        "is_confidential": True,
    })
    assert evidence.status_code == 201, evidence.text

    photo = await async_client.post(
        f"{PROPERTIES}/{property_id}/photos", headers=owner,
        files={"file": ("living-room.jpg", _image_bytes(), "image/jpeg")},
    )
    assert photo.status_code == 201, photo.text

    documents = await async_client.get(f"{PROPERTIES}/{property_id}/documents", headers=owner)
    assert documents.status_code == 200
    assert len(documents.json()) == 1
    assert documents.json()[0]["file_url"] == "https://vault.example/private/title-deed.pdf"
    async with TestSessionLocal() as session:
        document_rows = (await session.execute(select(PropertyDocument).where(PropertyDocument.property_id == property_id))).scalars().all()
        assert len(document_rows) == 1
        assert document_rows[0].id != photo.json()["id"]

async def test_private_supabase_photo_preserves_original_and_public_derivative_authorization(async_client, monkeypatch):
    """Real API/DB/image processing, mocked remote HTTP, no local fallback."""
    import httpx
    from pathlib import Path
    from app.core.config import settings
    from app.services import supabase_storage as remote
    owner, _ = await _register(async_client, 'remote.photo.owner@example.com')
    stranger, _ = await _register(async_client, 'remote.photo.stranger@example.com')
    property_id = await _make_property(async_client, owner)
    monkeypatch.setattr(settings, 'STORAGE_BACKEND', 'supabase')
    monkeypatch.setattr(settings, 'SUPABASE_URL', 'https://synthetic.supabase.co')
    monkeypatch.setattr(settings, 'SUPABASE_STORAGE_BUCKET', 'private-test')
    monkeypatch.setattr(settings, 'SUPABASE_SERVICE_ROLE_KEY', 'synthetic-server-only-secret')
    objects = {}
    def handler(request):
        if '/bucket/' in request.url.path:
            return httpx.Response(200, json={'id':'private-test','public':False})
        if request.method == 'POST':
            objects[request.url.path] = request.content
            return httpx.Response(200, json={'Key':'private'})
        return httpx.Response(200, content=objects[request.url.path])
    monkeypatch.setattr(remote, '_client', lambda: httpx.Client(base_url=settings.SUPABASE_URL+'/storage/v1', transport=httpx.MockTransport(handler)))
    original=_image_bytes(orientation=6)
    response=await async_client.post(f'{PROPERTIES}/{property_id}/photos', headers=owner, files={'file':('room.jpg',original,'image/jpeg')})
    assert response.status_code==201,response.text
    assert 'supabase://' not in response.text and 'storage_path' not in response.text
    assert len(objects)==2
    assert not (Path(settings.LOCAL_STORAGE_DIR)/'property-photos').exists()
    media=response.json()['id']
    endpoint=f'{PROPERTIES}/{property_id}/photos/{media}/original'
    assert (await async_client.get(endpoint,headers=stranger)).status_code==403
    assert (await async_client.get(endpoint,headers=owner)).content==original
    display=await async_client.get(response.json()['url'],headers=owner)
    assert display.status_code==200
    with Image.open(BytesIO(display.content)) as image:
        assert not image.getexif()
