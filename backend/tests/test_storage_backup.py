import hashlib
import io
import json
from pathlib import Path
import zipfile
import pytest
from cryptography.fernet import Fernet, InvalidToken
from storage_backup import create_backup, restore_backup, verify_backup
import storage_backup


@pytest.fixture
def key(tmp_path):
    path = tmp_path / 'private.key'
    path.write_bytes(Fernet.generate_key())
    path.chmod(0o600)
    return path


def test_encrypted_round_trip_keeps_evidence_private_and_preserves_bytes(tmp_path, key):
    source = tmp_path / 'evidence'; source.mkdir()
    (source / 'nested').mkdir()
    (source / 'nested/original.bin').write_bytes(b'PRIVATE ORIGINAL EVIDENCE')
    (source / 'display.jpg').write_bytes(b'DISPLAY DERIVATIVE')
    backup = tmp_path / 'backup.encrypted'
    result = create_backup(source, backup, key)
    assert result['files'] == 2
    assert b'PRIVATE ORIGINAL' not in backup.read_bytes()
    assert b'original.bin' not in backup.read_bytes()
    assert backup.stat().st_mode & 0o077 == 0
    assert verify_backup(backup, key) == result
    restored = tmp_path / 'staging-restore'
    assert restore_backup(backup, key, restored) == result
    assert (restored / 'nested/original.bin').read_bytes() == b'PRIVATE ORIGINAL EVIDENCE'
    assert (restored / 'display.jpg').read_bytes() == b'DISPLAY DERIVATIVE'


def test_wrong_key_and_tampering_never_create_restore_directory(tmp_path, key):
    source = tmp_path / 'evidence'; source.mkdir(); (source / 'a').write_bytes(b'private')
    backup = tmp_path / 'backup'; create_backup(source, backup, key)
    wrong = tmp_path / 'wrong.key'; wrong.write_bytes(Fernet.generate_key()); wrong.chmod(0o600)
    target = tmp_path / 'restore'
    with pytest.raises(InvalidToken): restore_backup(backup, wrong, target)
    assert not target.exists()
    token = bytearray(backup.read_bytes()); token[-5] ^= 1; backup.write_bytes(token)
    with pytest.raises(InvalidToken): restore_backup(backup, key, target)
    assert not target.exists()


def test_authenticated_but_traversing_archive_is_rejected(tmp_path, key):
    data = b'escape'; archive = io.BytesIO()
    with zipfile.ZipFile(archive, 'w') as bundle:
        bundle.writestr('manifest.json', json.dumps({'version': 1, 'files': [{
            'path': '../escape', 'size': len(data), 'sha256': hashlib.sha256(data).hexdigest()}]}))
        bundle.writestr('files/../escape', data)
    backup = tmp_path / 'bad-backup'; backup.write_bytes(Fernet(key.read_bytes()).encrypt(archive.getvalue()))
    with pytest.raises(ValueError, match='Unsafe archive path'):
        restore_backup(backup, key, tmp_path / 'restore')
    assert not (tmp_path / 'escape').exists()


def test_symlinks_in_source_and_overwriting_existing_restore_are_refused(tmp_path, key):
    source = tmp_path / 'evidence'; source.mkdir(); (source / 'a').write_bytes(b'keep')
    backup = tmp_path / 'backup'; create_backup(source, backup, key)
    with pytest.raises(ValueError, match='no in-place overwrite'): restore_backup(backup, key, source)
    (source / 'link').symlink_to(key)
    with pytest.raises(ValueError, match='Symlinks'): create_backup(source, tmp_path / 'second', key)
    assert (source / 'a').read_bytes() == b'keep'


def test_key_inside_source_and_pilot_size_overflow_are_refused(tmp_path, key, monkeypatch):
    source = tmp_path / 'evidence'; source.mkdir()
    (source / 'secret.key').write_bytes(key.read_bytes()); (source / 'secret.key').chmod(0o600)
    with pytest.raises(ValueError, match='outside the source'):
        create_backup(source, tmp_path / 'backup', source / 'secret.key')
    (source / 'secret.key').unlink()
    (source / 'a').write_bytes(b'12345')
    monkeypatch.setattr(storage_backup, 'MAX_BYTES', 4)
    with pytest.raises(ValueError, match='limit exceeded'):
        create_backup(source, tmp_path / 'backup', key)
    assert not (tmp_path / 'backup').exists()


def test_mismatched_manifest_checksum_is_rejected_before_restore(tmp_path, key):
    archive = io.BytesIO()
    with zipfile.ZipFile(archive, 'w') as bundle:
        bundle.writestr('manifest.json', json.dumps({'version': 1, 'files': [{
            'path': 'photo', 'size': 4, 'sha256': 'incorrect'}]}))
        bundle.writestr('files/photo', b'data')
    backup = tmp_path / 'bad'; backup.write_bytes(Fernet(key.read_bytes()).encrypt(archive.getvalue()))
    with pytest.raises(ValueError, match='checksum'):
        restore_backup(backup, key, tmp_path / 'restore')
    assert not (tmp_path / 'restore').exists()


def test_public_key_permissions_and_existing_backup_are_refused(tmp_path, key):
    source = tmp_path / 'source'; source.mkdir(); (source / 'photo').write_bytes(b'data')
    backup = tmp_path / 'backup'; backup.write_bytes(b'preserve')
    with pytest.raises(FileExistsError): create_backup(source, backup, key)
    assert backup.read_bytes() == b'preserve'
    key.chmod(0o644)
    with pytest.raises(ValueError, match='private'):
        create_backup(source, tmp_path / 'new-backup', key)
