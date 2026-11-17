"""Encrypted file-storage backups for a small persistent-volume pilot.

No public API, cloud writes or in-place production restore. Database backups are
separate. Default source limit is 64 MiB; larger estates need managed backup tooling.
"""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import shutil
import tempfile
import zipfile
from cryptography.fernet import Fernet

MAX_BYTES = 64 * 1024 * 1024
MAX_FILES = 10000


def load_key(path):
    path = Path(path)
    if path.is_symlink() or (os.name == 'posix' and path.stat().st_mode & 0o077):
        raise ValueError('Key file must be private and must not be a symlink')
    return Fernet(path.read_bytes().strip())


def private_write(path, content):
    descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(descriptor, 'wb') as handle:
        handle.write(content)


def create_backup(source, backup, key_file):
    source, backup = Path(source).resolve(), Path(backup).absolute()
    if not source.is_dir() or backup.resolve().is_relative_to(source):
        raise ValueError('Use an existing source directory and a backup outside it')
    if Path(key_file).resolve().is_relative_to(source):
        raise ValueError('Keep the encryption key outside the source directory')
    cipher = load_key(key_file)
    entries, total = [], 0
    archive = io.BytesIO()
    with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_STORED) as bundle:
        for path in sorted(source.rglob('*')):
            if path.is_symlink():
                raise ValueError('Symlinks are not supported in file-storage backups')
            if path.is_dir():
                continue
            if not path.is_file():
                raise ValueError('Only regular storage files can be backed up')
            before = path.stat()
            if total + before.st_size > MAX_BYTES or len(entries) >= MAX_FILES:
                raise ValueError('Pilot backup size/file-count limit exceeded')
            descriptor = os.open(path, os.O_RDONLY | getattr(os, 'O_NOFOLLOW', 0))
            with os.fdopen(descriptor, 'rb') as handle:
                content = handle.read(MAX_BYTES - total + 1)
                after = os.fstat(handle.fileno())
            total += len(content)
            if total > MAX_BYTES:
                raise ValueError('Pilot backup size/file-count limit exceeded')
            if len(content) != before.st_size or before.st_mtime_ns != after.st_mtime_ns or before.st_ino != after.st_ino:
                raise ValueError('Storage changed during backup; retry in a maintenance window')
            relative = path.relative_to(source).as_posix()
            entries.append({'path': relative, 'size': len(content), 'sha256': hashlib.sha256(content).hexdigest()})
            bundle.writestr(f'files/{relative}', content)
        bundle.writestr('manifest.json', json.dumps({'version': 1, 'files': entries}))
    if len(archive.getvalue()) > MAX_BYTES + 10 * 1024 * 1024:
        raise ValueError('Backup metadata limit exceeded')
    private_write(backup, cipher.encrypt(archive.getvalue()))
    return {'files': len(entries), 'bytes': total}


def verified_contents(backup, key_file):
    backup = Path(backup)
    if backup.stat().st_size > MAX_BYTES * 2 + 20 * 1024 * 1024:
        raise ValueError('Encrypted backup exceeds the pilot size limit')
    plaintext = load_key(key_file).decrypt(backup.read_bytes())
    result = []
    with zipfile.ZipFile(io.BytesIO(plaintext)) as bundle:
        if len(bundle.namelist()) > MAX_FILES + 1 or len(set(bundle.namelist())) != len(bundle.namelist()):
            raise ValueError('Invalid archive entry count')
        if bundle.getinfo('manifest.json').file_size > 10 * 1024 * 1024:
            raise ValueError('Manifest exceeds the pilot size limit')
        manifest = json.loads(bundle.read('manifest.json'))
        if manifest.get('version') != 1 or not isinstance(manifest.get('files'), list):
            raise ValueError('Unsupported backup manifest')
        total, expected = 0, {'manifest.json'}
        for entry in manifest['files']:
            name = entry['path']
            path = PurePosixPath(name)
            if not name or name == '.' or path.is_absolute() or '..' in path.parts or '\\' in name or '\x00' in name or str(path) != name:
                raise ValueError('Unsafe archive path')
            member = f'files/{name}'
            if member in expected:
                raise ValueError('Duplicate archive path')
            expected.add(member)
            size = bundle.getinfo(member).file_size
            total += size
            if total > MAX_BYTES or size != entry['size']:
                raise ValueError('Backup size validation failed')
            content = bundle.read(member)
            if hashlib.sha256(content).hexdigest() != entry['sha256']:
                raise ValueError('Backup checksum validation failed')
            result.append((name, content))
        if set(bundle.namelist()) != expected:
            raise ValueError('Unlisted archive contents')
    return result


def verify_backup(backup, key_file):
    contents = verified_contents(backup, key_file)
    return {'files': len(contents), 'bytes': sum(len(data) for _, data in contents)}


def restore_backup(backup, key_file, destination):
    destination = Path(destination).absolute()
    if destination.exists() or destination.is_symlink():
        raise ValueError('Restore requires a new staging directory; no in-place overwrite')
    contents = verified_contents(backup, key_file)
    stage = Path(tempfile.mkdtemp(prefix='.teyrano-restore-', dir=destination.parent))
    try:
        for name, content in contents:
            path = stage / name
            path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
            private_write(path, content)
        stage.rename(destination)
    except Exception:
        shutil.rmtree(stage, ignore_errors=True)
        raise
    return {'files': len(contents), 'bytes': sum(len(data) for _, data in contents)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['generate-key', 'create', 'verify', 'restore'])
    parser.add_argument('--key-file', required=True)
    parser.add_argument('--source')
    parser.add_argument('--backup')
    parser.add_argument('--destination')
    args = parser.parse_args()
    try:
        if args.command == 'generate-key':
            private_write(args.key_file, Fernet.generate_key())
            result = {'key_created': True, 'note': 'Keep this key separate from backups; loss prevents recovery.'}
        elif not args.backup:
            raise ValueError('A backup path is required')
        elif args.command == 'create' and args.source:
            result = create_backup(args.source, args.backup, args.key_file)
        elif args.command == 'verify':
            result = verify_backup(args.backup, args.key_file)
        elif args.command == 'restore' and args.destination:
            result = restore_backup(args.backup, args.key_file, args.destination)
        else:
            raise ValueError('Required source or staging destination is missing')
        print(json.dumps(result))
        return 0
    except Exception as exc:
        print(json.dumps({'error': type(exc).__name__, 'operation_completed': False}))
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
