"""Mocked provider HTTP only; these checks are not a live Supabase connection."""
import httpx
import pytest
from app.core.config import settings
from app.services import supabase_storage as remote
from app.services import storage

@pytest.fixture
def provider(monkeypatch,tmp_path):
    monkeypatch.setattr(settings,'SUPABASE_URL','https://synthetic.supabase.co')
    monkeypatch.setattr(settings,'SUPABASE_STORAGE_BUCKET','private-test')
    monkeypatch.setattr(settings,'SUPABASE_SERVICE_ROLE_KEY','synthetic-server-only-secret')
    monkeypatch.setattr(settings,'STORAGE_BACKEND','supabase')
    monkeypatch.setattr(settings,'LOCAL_STORAGE_DIR',str(tmp_path/'unused'))
    return monkeypatch

def transport(monkeypatch, handler):
    monkeypatch.setattr(remote,'_client',lambda: httpx.Client(base_url='https://synthetic.supabase.co/storage/v1',headers={'Authorization':'Bearer synthetic-server-only-secret'},transport=httpx.MockTransport(handler)))

def test_private_upload_read_delete_authenticated(provider):
    calls=[]
    def handler(request):
        calls.append(request)
        assert request.headers['authorization']=='Bearer synthetic-server-only-secret'
        if request.url.path.endswith('/bucket/private-test'): return httpx.Response(200,json={'id':'private-test','public':False})
        assert request.url.path.startswith('/storage/v1/object/private-test')
        if request.method=='POST':
            assert request.headers['x-upsert']=='false' and request.content==b'private bytes'
            return httpx.Response(200,json={'Key':'hidden'})
        if request.method=='GET': return httpx.Response(200,content=b'private bytes')
        return httpx.Response(200,json=[{'name':'documents/doc-1.pdf'}])
    transport(provider,handler)
    ref=storage.store_document(b'private bytes','doc-1','.pdf')
    assert ref=='supabase://synthetic/private-test/documents/doc-1.pdf'
    assert storage.read_document(ref)==b'private bytes'
    storage.delete_document(ref)
    assert len(calls)==6

def test_public_bucket_failure_never_falls_back(provider,tmp_path):
    transport(provider,lambda req:httpx.Response(200,json={'id':'private-test','public':True}))
    with pytest.raises(remote.StorageUnavailable,match='private bucket'): storage.store_document(b'x','doc-1','.pdf')
    assert not (tmp_path/'unused').exists()

@pytest.mark.parametrize('reference',[
    'supabase://other/private-test/documents/id.pdf',
    'supabase://synthetic/other/documents/id.pdf',
    'supabase://synthetic/private-test/documents/../id.pdf',
    'supabase://synthetic/private-test/documents/id.pdf?token=secret',
])
def test_wrong_project_bucket_traversal_refused(provider,reference):
    with pytest.raises(remote.StorageUnavailable): remote.parse_reference(reference)

def test_provider_error_body_not_exposed(provider):
    transport(provider,lambda req:httpx.Response(500,text='private provider secret'))
    with pytest.raises(remote.StorageUnavailable) as error: storage.store_document(b'x','doc-1','.pdf')
    assert 'private provider secret' not in str(error.value)

@pytest.mark.parametrize('overrides',[
    {'SUPABASE_URL':'http://synthetic.supabase.co'},
    {'SUPABASE_URL':'https://internal.example.test'},
    {'SUPABASE_URL':'https://synthetic.supabase.co/path'},
    {'SUPABASE_STORAGE_BUCKET':'../public'},
    {'SUPABASE_SERVICE_ROLE_KEY':'REPLACE_WITH_SERVER_ONLY_SERVICE_ROLE_KEY'},
])
def test_supabase_configuration_rejects_unsafe_origin_bucket_or_placeholder(overrides):
    from app.core.config import Settings
    from pydantic import ValidationError
    base={'STORAGE_BACKEND':'supabase','SUPABASE_URL':'https://synthetic.supabase.co','SUPABASE_STORAGE_BUCKET':'private-test','SUPABASE_SERVICE_ROLE_KEY':'synthetic-only-'+('x'*40)}
    with pytest.raises(ValidationError): Settings(_env_file=None,**{**base,**overrides})
