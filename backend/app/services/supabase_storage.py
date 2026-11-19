"""Server-only private Supabase object transport. No signed/public URL exposure."""
import re
from urllib.parse import quote, urlsplit
import httpx
from app.core.config import settings


class StorageUnavailable(RuntimeError):
    pass


def project():
    url = urlsplit(settings.SUPABASE_URL)
    if (url.scheme != 'https' or not re.fullmatch(r'[a-z0-9-]{1,63}\.supabase\.co', url.hostname or '')
        or url.username or url.password or url.port or url.path not in ('', '/') or url.query or url.fragment
        or not settings.SUPABASE_SERVICE_ROLE_KEY):
        raise StorageUnavailable('Private object storage is not configured.')
    return url.hostname.split('.')[0]


def bucket_name(value=None):
    bucket = value or settings.SUPABASE_STORAGE_BUCKET
    if not re.fullmatch(r'[a-z0-9][a-z0-9_-]{0,62}', bucket):
        raise StorageUnavailable('Invalid private bucket configuration.')
    if bucket != settings.SUPABASE_STORAGE_BUCKET:
        raise StorageUnavailable('Stored object requires its original private bucket configuration.')
    return bucket


def key_name(value):
    if not isinstance(value, str) or len(value) > 500:
        raise StorageUnavailable('Invalid private object reference.')
    parts = value.split('/')
    if not parts or any(not re.fullmatch(r'[A-Za-z0-9_-]+(?:\.[A-Za-z0-9]{1,12})?', p) or p in ('.', '..') for p in parts):
        raise StorageUnavailable('Invalid private object reference.')
    if parts[0] not in ('documents', 'property-photos', 'intake-evidence'):
        raise StorageUnavailable('Invalid private object namespace.')
    return '/'.join(parts)


def reference(key):
    return f'supabase://{project()}/{bucket_name()}/{key_name(key)}'


def parse_reference(value):
    try:
        url = urlsplit(value)
        if url.scheme != 'supabase' or url.netloc != project() or url.query or url.fragment:
            raise ValueError()
        bucket, key = url.path.lstrip('/').split('/', 1)
        return bucket_name(bucket), key_name(key)
    except (ValueError, TypeError):
        raise StorageUnavailable('Stored object requires its original project configuration.') from None


def _client():
    project()
    return httpx.Client(base_url=settings.SUPABASE_URL.rstrip('/')+'/storage/v1',
        headers={'Authorization': 'Bearer '+settings.SUPABASE_SERVICE_ROLE_KEY,
                 'apikey': settings.SUPABASE_SERVICE_ROLE_KEY},
        timeout=httpx.Timeout(15, connect=5), follow_redirects=False)


def _private(client, bucket):
    response = client.get('/bucket/'+bucket)
    if response.status_code != 200:
        raise StorageUnavailable('Private bucket could not be verified.')
    try:
        data = response.json()
        if data.get('public') is not False or data.get('id') != bucket:
            raise ValueError()
    except (ValueError, AttributeError):
        raise StorageUnavailable('A verified private bucket is required; public buckets are refused.') from None


def _run(operation, value=None, content=None, content_type='application/octet-stream'):
    try:
        bucket, key = parse_reference(value) if value else (bucket_name(), None)
        with _client() as client:
            _private(client, bucket)
            if operation == 'probe':
                return True
            path = '/object/'+quote(bucket, safe='')+'/'+quote(key, safe='/')
            if operation == 'put':
                response = client.post(path, content=content,
                    headers={'Content-Type': content_type, 'x-upsert': 'false'})
                if response.status_code not in (200, 201):
                    raise StorageUnavailable('Private file upload was not accepted.')
                return value
            if operation == 'read':
                response = client.get(path)
                if response.status_code == 404:
                    return None
                # Supabase may wrap a missing object as a 400 JSON statusCode.
                if response.status_code == 400:
                    try:
                        if str(response.json().get('statusCode')) == '404': return None
                    except (ValueError, AttributeError): pass
                if response.status_code != 200:
                    raise StorageUnavailable('Private file could not be read.')
                if len(response.content) > 32 * 1024 * 1024:
                    raise StorageUnavailable('Private file exceeds the supported read limit.')
                return response.content
            response = client.request('DELETE', '/object/'+quote(bucket, safe=''), json={'prefixes': [key]})
            if response.status_code not in (200, 204):
                raise StorageUnavailable('Private file deletion was not confirmed.')
            return response.status_code == 204 or bool(response.json())
    except StorageUnavailable:
        raise
    except Exception:
        # Never return/log provider bodies, auth headers, signed URLs or credentials.
        raise StorageUnavailable('Private storage service unavailable; retry later.') from None


def probe(): return _run('probe')
def put(value, content, content_type='application/octet-stream'):
    if len(content) > 32 * 1024 * 1024:
        raise StorageUnavailable('Private file exceeds the supported upload limit.')
    return _run('put', value, content, content_type)
def read(value): return _run('read', value)
def delete(value): return _run('delete', value)
