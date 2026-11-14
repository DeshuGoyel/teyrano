import os
import logging
from typing import Optional

from app.core.config import settings

logger = logging.getLogger(__name__)


class StorageBackendNotImplemented(RuntimeError):
    """Raised when the selected storage backend has no implemented adapter."""


def _require_local_backend() -> None:
    backend = settings.STORAGE_BACKEND
    if backend != "local":
        raise StorageBackendNotImplemented(
            f"Storage backend '{backend}' is not implemented; local file storage was not used."
        )


def _storage_dir() -> str:
    base = settings.LOCAL_STORAGE_DIR or "./storage_data"
    os.makedirs(base, exist_ok=True)
    return base


def store_document(content: bytes, document_id: str, ext: str) -> str:
    """Persist raw upload bytes locally and return the file path."""
    _require_local_backend()
    ext = (ext or "").lstrip(".")
    filename = f"{document_id}.{ext}" if ext else document_id
    path = os.path.abspath(os.path.join(_storage_dir(), filename))
    with open(path, "wb") as f:
        f.write(content)
    return path


def read_document(storage_path: Optional[str]) -> Optional[bytes]:
    """Return the stored bytes for a document, or None if the file is missing."""
    _require_local_backend()
    if not storage_path or not os.path.isfile(storage_path):
        return None
    with open(storage_path, "rb") as f:
        return f.read()


def delete_document(storage_path: Optional[str]) -> bool:
    """Best-effort removal of the stored file. Returns True if a file was deleted."""
    _require_local_backend()
    if storage_path and os.path.isfile(storage_path):
        try:
            os.remove(storage_path)
            return True
        except OSError as e:
            logger.warning("Failed to delete stored file %s: %s", storage_path, e)
    return False
