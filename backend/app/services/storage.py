"""Explicit local/private-object storage; provider failures never fall back."""
import os
import re
from pathlib import Path
from typing import Optional
from app.core.config import settings
from app.services import supabase_storage as remote

StorageUnavailable = remote.StorageUnavailable


class StorageBackendNotImplemented(StorageUnavailable):
    pass


def _supported():
    if settings.STORAGE_BACKEND not in ('local', 'supabase'):
        raise StorageBackendNotImplemented(f"Storage backend '{settings.STORAGE_BACKEND}' is not implemented; local file storage was not used.")


def _storage_dir():
    base = Path(settings.LOCAL_STORAGE_DIR or './storage_data').resolve()
    base.mkdir(mode=0o700, parents=True, exist_ok=True)
    return str(base)


def _local_reference(path):
    try:
        value = Path(path).resolve()
        value.relative_to(Path(settings.LOCAL_STORAGE_DIR or './storage_data').resolve())
        return value
    except (ValueError, TypeError):
        raise StorageUnavailable('Stored local file is outside the configured storage directory.') from None


def store_document(content: bytes, document_id: str, ext: str) -> str:
    _supported()
    ext = (ext or '').lstrip('.')
    if not re.fullmatch(r'[A-Za-z0-9_-]{1,100}', document_id) or not re.fullmatch(r'[A-Za-z0-9]{0,12}', ext):
        raise StorageUnavailable('Invalid internal document key.')
    name = document_id + ('.'+ext if ext else '')
    if settings.STORAGE_BACKEND == 'supabase':
        return remote.put(remote.reference('documents/'+name), content)
    path = _local_reference(os.path.join(_storage_dir(), name))
    with path.open('xb') as handle:
        handle.write(content)
    path.chmod(0o600)
    return str(path)


def read_document(storage_path: Optional[str]) -> Optional[bytes]:
    _supported()
    if not storage_path:
        return None
    if storage_path.startswith('supabase://'):
        return remote.read(storage_path)
    path = _local_reference(storage_path)
    return path.read_bytes() if path.is_file() else None


def delete_document(storage_path: Optional[str]) -> bool:
    _supported()
    if not storage_path:
        return False
    if storage_path.startswith('supabase://'):
        return remote.delete(storage_path)
    path = _local_reference(storage_path)
    if not path.is_file():
        return False
    try:
        path.unlink()
        return True
    except OSError:
        raise StorageUnavailable('Stored local file could not be deleted.') from None


def storage_health():
    if settings.STORAGE_BACKEND == 'supabase':
        try:
            remote.probe()
            return True, 'supabase:private'
        except StorageUnavailable:
            return False, 'supabase:unavailable'
    return (True, 'local') if settings.STORAGE_BACKEND == 'local' else (False, 'unsupported:s3')
