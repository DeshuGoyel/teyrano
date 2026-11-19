"""Private local storage and deterministic display processing for listing photos.

This service is deliberately separate from the document/evidence vault. The uploaded
bytes are persisted exactly as received; only a new buyer-facing JPEG derivative is
orientation-corrected, resized and gently adjusted.
"""
from __future__ import annotations

from dataclasses import dataclass
from io import BytesIO
from pathlib import Path
import shutil
import uuid
import warnings

from PIL import Image, ImageEnhance, ImageOps, UnidentifiedImageError

from app.core.config import settings
from app.services import supabase_storage as remote

MAX_PROPERTY_PHOTO_BYTES = 8 * 1024 * 1024
MAX_PROPERTY_PHOTO_PIXELS = 30_000_000
MAX_PROPERTY_PHOTO_DIMENSION = 12_000
MAX_DISPLAY_DIMENSION = 1_920
MAX_PROPERTY_PHOTOS = 20

_ALLOWED_MIME_FORMATS = {
    "image/jpeg": ("JPEG", "jpg"),
    "image/png": ("PNG", "png"),
    "image/webp": ("WEBP", "webp"),
}
_FORMAT_MIME = {image_format: mime for mime, (image_format, _) in _ALLOWED_MIME_FORMATS.items()}


class PropertyPhotoInvalid(ValueError):
    """The upload is not a supported, decodable static image."""


class PropertyPhotoTooLarge(ValueError):
    """The upload exceeds the byte or decoded-image bounds."""


class PropertyPhotoStorageUnavailable(RuntimeError):
    """Local photo storage is not selected or cannot be safely used."""


@dataclass(frozen=True)
class ProcessedPropertyPhoto:
    original: bytes
    display: bytes
    original_mime: str
    original_extension: str
    width: int
    height: int
    display_width: int
    display_height: int


def process_property_photo(content: bytes, declared_content_type: str | None) -> ProcessedPropertyPhoto:
    """Validate a static JPEG/PNG/WebP and create a predictable, gentle preview.

    Source bytes are never altered here. The derivative contains no EXIF or other
    source metadata, and the transform does not synthesize or remove image content.
    """
    if len(content) > MAX_PROPERTY_PHOTO_BYTES:
        raise PropertyPhotoTooLarge("Photo exceeds the 8 MiB upload limit.")
    if not content:
        raise PropertyPhotoInvalid("The uploaded photo is empty.")

    mime = (declared_content_type or "").split(";", 1)[0].strip().lower()
    expected = _ALLOWED_MIME_FORMATS.get(mime)
    if expected is None:
        raise PropertyPhotoInvalid("Upload a JPEG, PNG or WebP image.")

    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(BytesIO(content)) as source:
                source_format = (source.format or "").upper()
                width, height = source.size
                if source_format not in _FORMAT_MIME:
                    raise PropertyPhotoInvalid("Upload a JPEG, PNG or WebP image.")
                if source_format != expected[0]:
                    raise PropertyPhotoInvalid("The file type does not match its image content.")
                if width <= 0 or height <= 0:
                    raise PropertyPhotoInvalid("The image dimensions are invalid.")
                if width * height > MAX_PROPERTY_PHOTO_PIXELS or max(width, height) > MAX_PROPERTY_PHOTO_DIMENSION:
                    raise PropertyPhotoTooLarge("Image dimensions exceed the processing limit.")
                if getattr(source, "is_animated", False) or getattr(source, "n_frames", 1) != 1:
                    raise PropertyPhotoInvalid("Animated images are not supported; upload a still photo.")
                source.verify()

            with Image.open(BytesIO(content)) as source:
                source.load()
                oriented = ImageOps.exif_transpose(source)
                has_alpha = oriented.mode in ("RGBA", "LA") or (
                    oriented.mode == "P" and "transparency" in oriented.info
                )
                if has_alpha:
                    rgba = oriented.convert("RGBA")
                    background = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
                    background.alpha_composite(rgba)
                    display = background.convert("RGB")
                else:
                    display = oriented.convert("RGB")

                if max(display.size) > MAX_DISPLAY_DIMENSION:
                    display.thumbnail(
                        (MAX_DISPLAY_DIMENSION, MAX_DISPLAY_DIMENSION),
                        Image.Resampling.LANCZOS,
                    )

                # Fixed, deliberately modest adjustments. No generative fill, cropping,
                # object removal, scene changes or sharpening halos are introduced.
                display = ImageEnhance.Brightness(display).enhance(1.035)
                display = ImageEnhance.Contrast(display).enhance(1.04)
                display = ImageEnhance.Color(display).enhance(1.03)
                display = ImageEnhance.Sharpness(display).enhance(1.05)
                display_width, display_height = display.size
                output = BytesIO()
                display.save(
                    output,
                    format="JPEG",
                    quality=90,
                    optimize=False,
                    progressive=False,
                    subsampling=0,
                )
    except (PropertyPhotoInvalid, PropertyPhotoTooLarge):
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError, Image.DecompressionBombWarning, OSError, ValueError) as exc:
        raise PropertyPhotoInvalid("The image could not be safely decoded.") from exc

    return ProcessedPropertyPhoto(
        original=content,
        display=output.getvalue(),
        original_mime=mime,
        original_extension=expected[1],
        width=width,
        height=height,
        display_width=display_width,
        display_height=display_height,
    )


def _canonical_uuid(value: str) -> str:
    try:
        return str(uuid.UUID(value))
    except (ValueError, AttributeError, TypeError) as exc:
        raise PropertyPhotoStorageUnavailable("Invalid internal photo storage key.") from exc


def _photo_directory(property_id: str, media_id: str) -> Path:
    if settings.STORAGE_BACKEND not in ("local", "supabase"):
        raise PropertyPhotoStorageUnavailable("Selected property photo storage is not implemented.")
    base = Path(settings.LOCAL_STORAGE_DIR or "./storage_data").resolve()
    root = base / "property-photos"
    property_dir = root / _canonical_uuid(property_id)
    media_dir = property_dir / _canonical_uuid(media_id)
    try:
        root.mkdir(mode=0o700, parents=True, exist_ok=True)
        property_dir.mkdir(mode=0o700, exist_ok=True)
        media_dir.mkdir(mode=0o700, exist_ok=True)
        media_dir.resolve().relative_to(root.resolve())
    except (OSError, ValueError) as exc:
        raise PropertyPhotoStorageUnavailable("Local property photo storage is unavailable.") from exc
    return media_dir


def store_property_photo(property_id: str, media_id: str, photo: ProcessedPropertyPhoto) -> tuple[str, str] | None:
    """Store original and derivative in a private, non-static local directory."""
    if settings.STORAGE_BACKEND == 'supabase':
        prefix = f'property-photos/{_canonical_uuid(property_id)}/{_canonical_uuid(media_id)}/'
        original = remote.reference(prefix+'original.'+photo.original_extension)
        display = remote.reference(prefix+'display.jpg')
        try:
            remote.put(original, photo.original, photo.original_mime)
            remote.put(display, photo.display, 'image/jpeg')
        except remote.StorageUnavailable:
            for ref in (original, display):
                try: remote.delete(ref)
                except remote.StorageUnavailable: pass
            raise PropertyPhotoStorageUnavailable('Private photo storage unavailable; upload was not completed.') from None
        return original, display
    directory = _photo_directory(property_id, media_id)
    files = (
        (directory / f"original.{photo.original_extension}", photo.original),
        (directory / "display.jpg", photo.display),
    )
    try:
        for path, content in files:
            with path.open("xb") as handle:
                handle.write(content)
            path.chmod(0o600)
    except OSError as exc:
        delete_property_photo(property_id, media_id)
        raise PropertyPhotoStorageUnavailable("Could not persist the property photo locally.") from exc


def read_property_photo_display(property_id: str, media_id: str, storage_path: str | None = None) -> bytes | None:
    if storage_path:
        try: return remote.read(storage_path)
        except remote.StorageUnavailable: raise PropertyPhotoStorageUnavailable('Private photo preview unavailable.') from None
    directory = _photo_directory(property_id, media_id)
    path = directory / "display.jpg"
    try:
        return path.read_bytes() if path.is_file() else None
    except OSError as exc:
        raise PropertyPhotoStorageUnavailable("Could not read the local photo preview.") from exc


def read_property_photo_original(property_id: str, media_id: str, storage_path: str | None = None) -> tuple[bytes, str, str] | None:
    if storage_path:
        try:
            content = remote.read(storage_path)
            extension = storage_path.rsplit('.', 1)[-1]
            mime = {'jpg':'image/jpeg','png':'image/png','webp':'image/webp'}.get(extension)
            if not mime: raise remote.StorageUnavailable('Invalid original photo type.')
            return (content, mime, extension) if content is not None else None
        except remote.StorageUnavailable: raise PropertyPhotoStorageUnavailable('Private photo original unavailable.') from None
    directory = _photo_directory(property_id, media_id)
    for extension, mime in (("jpg", "image/jpeg"), ("png", "image/png"), ("webp", "image/webp")):
        path = directory / f"original.{extension}"
        if path.is_file():
            try:
                return path.read_bytes(), mime, extension
            except OSError as exc:
                raise PropertyPhotoStorageUnavailable("Could not read the private original photo.") from exc
    return None


def property_photo_display_exists(property_id: str, media_id: str) -> bool:
    directory = _photo_directory(property_id, media_id)
    return (directory / "display.jpg").is_file()


def delete_property_photo(property_id: str, media_id: str, refs: tuple[str, str] | None = None) -> None:
    """Remove only the generated UUID-scoped photo directory after a failed DB write."""
    if refs:
        for ref in refs:
            try: remote.delete(ref)
            except remote.StorageUnavailable: pass
        return
    directory = _photo_directory(property_id, media_id)
    try:
        shutil.rmtree(directory, ignore_errors=True)
        parent = directory.parent
        if parent.exists() and not any(parent.iterdir()):
            parent.rmdir()
    except OSError:
        # A failed cleanup is recoverable and must not hide the original write error.
        pass
