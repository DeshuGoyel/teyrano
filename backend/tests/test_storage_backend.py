import pytest

from app.core.config import settings
from app.services import storage


def test_s3_backend_never_creates_reads_or_deletes_local_files(tmp_path, monkeypatch):
    local_dir = tmp_path / "local-storage"
    existing = tmp_path / "existing.bin"
    existing.write_bytes(b"keep me")
    monkeypatch.setattr(settings, "LOCAL_STORAGE_DIR", str(local_dir))
    monkeypatch.setattr(settings, "STORAGE_BACKEND", "s3")

    with pytest.raises(storage.StorageBackendNotImplemented, match="not implemented"):
        storage.store_document(b"new", "new-document", "bin")
    with pytest.raises(storage.StorageBackendNotImplemented, match="not implemented"):
        storage.read_document(str(existing))
    with pytest.raises(storage.StorageBackendNotImplemented, match="not implemented"):
        storage.delete_document(str(existing))

    assert not local_dir.exists()
    assert existing.read_bytes() == b"keep me"


def test_local_backend_stores_reads_and_deletes_files(tmp_path, monkeypatch):
    local_dir = tmp_path / "local-storage"
    monkeypatch.setattr(settings, "LOCAL_STORAGE_DIR", str(local_dir))
    monkeypatch.setattr(settings, "STORAGE_BACKEND", "local")

    path = storage.store_document(b"document contents", "doc-1", ".pdf")
    assert path.endswith("doc-1.pdf")
    assert storage.read_document(path) == b"document contents"
    assert storage.delete_document(path) is True
    assert storage.read_document(path) is None
    assert not (local_dir / "doc-1.pdf").exists()
