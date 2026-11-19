import asyncio
"""Owner-authorized listing-photo upload, private originals and public previews.

This router is intentionally separate from the legal/verification document routes.
"""
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.responses import Response

from app.core.config import settings
from app.core.database import get_db
from app.core.rbac import get_current_user, get_optional_user, log_audit_event
from app.models.models import User
from app.models.property import MediaType, PropertyMedia
from app.schemas.property_os import PropertyPhotoUploadResponse
from app.services.property_photos import (
    MAX_PROPERTY_PHOTO_BYTES,
    MAX_PROPERTY_PHOTOS,
    PropertyPhotoInvalid,
    PropertyPhotoStorageUnavailable,
    PropertyPhotoTooLarge,
    delete_property_photo,
    process_property_photo,
    read_property_photo_display,
    read_property_photo_original,
    store_property_photo,
)
from app.api.v1.properties import _owned_property_or_404, _visible_property_or_404

router = APIRouter(prefix="/properties", tags=["Property Photos"])


def _display_url(property_id: str, media_id: str) -> str:
    return f"{settings.API_V1_STR}/properties/{property_id}/photos/{media_id}/display"


def _original_url(property_id: str, media_id: str) -> str:
    return f"{settings.API_V1_STR}/properties/{property_id}/photos/{media_id}/original"


def _safe_image_response(content: bytes, media_type: str, *, disposition: str = "inline", filename: str | None = None) -> Response:
    headers = {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
    }
    if filename:
        headers["Content-Disposition"] = f'{disposition}; filename="{filename}"'
    return Response(content=content, media_type=media_type, headers=headers)


@router.post(
    "/{property_id}/photos",
    response_model=PropertyPhotoUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a listing photo and create a display-only derivative",
)
async def upload_property_photo(
    property_id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Accept an image only from the property owner (or platform admin).

    The upload uses the configured private photo store, separate from the evidence vault.
    The original is preserved byte-for-byte; a separate derivative is returned for
    display. This does not publish or verify a listing.
    """
    prop = await _owned_property_or_404(db, property_id, current_user)
    if settings.STORAGE_BACKEND not in ("local", "supabase"):
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Selected photo storage is not enabled.")

    photo_count = (await db.execute(
        select(func.count(PropertyMedia.id)).where(
            PropertyMedia.property_id == prop.id,
            PropertyMedia.media_type == MediaType.PHOTO,
        )
    )).scalar_one()
    if photo_count >= MAX_PROPERTY_PHOTOS:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This property already has the maximum of 20 photos.")

    content = await file.read(MAX_PROPERTY_PHOTO_BYTES + 1)
    if len(content) > MAX_PROPERTY_PHOTO_BYTES:
        raise HTTPException(status_code=status.HTTP_413_CONTENT_TOO_LARGE, detail="Photo exceeds the 8 MiB upload limit.")
    try:
        processed = await asyncio.to_thread(process_property_photo, content, file.content_type)
    except PropertyPhotoTooLarge as exc:
        raise HTTPException(status_code=status.HTTP_413_CONTENT_TOO_LARGE, detail=str(exc)) from exc
    except PropertyPhotoInvalid as exc:
        detail = str(exc)
        code = status.HTTP_415_UNSUPPORTED_MEDIA_TYPE if "JPEG, PNG or WebP" in detail or "file type" in detail else status.HTTP_422_UNPROCESSABLE_CONTENT
        raise HTTPException(status_code=code, detail=detail) from exc

    media_id = str(uuid4())
    display_url = _display_url(prop.id, media_id)
    media = PropertyMedia(
        id=media_id,
        property_id=prop.id,
        media_type=MediaType.PHOTO,
        url=display_url,
        thumbnail_url=display_url,
        sort_order=int(photo_count),
        is_primary=(photo_count == 0),
        geo_tagged=False,
    )
    try:
        refs = await asyncio.to_thread(store_property_photo, prop.id, media_id, processed)
        if refs:
            media.original_storage_path, media.display_storage_path = refs
    except PropertyPhotoStorageUnavailable as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc

    db.add(media)
    try:
        await db.commit()
        await db.refresh(media)
    except Exception:
        await db.rollback()
        await asyncio.to_thread(delete_property_photo, prop.id, media_id, refs)
        raise

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="property.photo_uploaded",
        entity="property_media",
        metadata_info={
            "property_id": prop.id,
            "media_id": media.id,
            "byte_length": len(processed.original),
            "original_mime": processed.original_mime,
            "display_width": processed.display_width,
            "display_height": processed.display_height,
        },
    )
    values = {
        "id": media.id,
        "property_id": media.property_id,
        "media_type": media.media_type,
        "url": media.url,
        "thumbnail_url": media.thumbnail_url,
        "caption": media.caption,
        "sort_order": media.sort_order,
        "is_primary": media.is_primary,
        "ai_quality_score": media.ai_quality_score,
        "geo_tagged": media.geo_tagged,
        "created_at": media.created_at,
        "original_url": _original_url(prop.id, media.id),
    }
    return PropertyPhotoUploadResponse.model_validate(values)


@router.get(
    "/{property_id}/photos/{media_id}/display",
    summary="Read the display derivative for a visible property photo",
    responses={200: {"content": {"image/jpeg": {}}}},
)
async def get_property_photo_display(
    property_id: str,
    media_id: str,
    viewer: User | None = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    """Public buyers may read only a home's derivative after it is published."""
    await _visible_property_or_404(db, property_id, viewer)
    media = (await db.execute(
        select(PropertyMedia).where(
            PropertyMedia.id == media_id,
            PropertyMedia.property_id == property_id,
            PropertyMedia.media_type == MediaType.PHOTO,
            PropertyMedia.url == _display_url(property_id, media_id),
        )
    )).scalar_one_or_none()
    if media is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Photo not found")
    try:
        content = await asyncio.to_thread(read_property_photo_display, property_id, media_id, media.display_storage_path)
    except PropertyPhotoStorageUnavailable as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    if content is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Photo preview not found")
    return _safe_image_response(content, "image/jpeg")


@router.get(
    "/{property_id}/photos/{media_id}/original",
    summary="Download a property's unchanged original photo (owner/admin only)",
    responses={200: {"content": {"image/jpeg": {}, "image/png": {}, "image/webp": {}}}},
)
async def get_property_photo_original(
    property_id: str,
    media_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Download the byte-identical original; publication never makes it public."""
    prop = await _owned_property_or_404(db, property_id, current_user)
    media = (await db.execute(
        select(PropertyMedia).where(
            PropertyMedia.id == media_id,
            PropertyMedia.property_id == prop.id,
            PropertyMedia.media_type == MediaType.PHOTO,
            PropertyMedia.url == _display_url(prop.id, media_id),
        )
    )).scalar_one_or_none()
    if media is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Photo not found")
    try:
        stored = await asyncio.to_thread(read_property_photo_original, prop.id, media_id, media.original_storage_path)
    except PropertyPhotoStorageUnavailable as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    if stored is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Original photo not found")
    content, content_type, extension = stored
    return _safe_image_response(
        content,
        content_type,
        disposition="attachment",
        filename=f"property-photo-original.{extension}",
    )
