"""Regressions for the six real-runtime audit failures, not stubbed browser data."""
import pytest
from sqlalchemy import select, func
from app.models.models import Report
from app.models.property import Listing, ListingStatus, SavedListing
from app.models.crm import Lead
from app.models.deal import Offer
from app.services.llm_adapter import llm_adapter
from tests.conftest import TestSessionLocal
from tests.listing_fixtures import activate_listing_fixture

pytestmark = pytest.mark.asyncio


async def registered(client, name):
    response = await client.post('/api/v1/auth/register', json={"accepted_terms": True, "accepted_privacy_notice": True,
        'email': f'{name}@example.com', 'name': name, 'password': 'StrongPass123!'})
    assert response.status_code == 201, response.text
    return {'Authorization': 'Bearer ' + response.json()['access_token']}


@pytest.mark.parametrize('state', ['draft', 'withdrawn'])
async def test_private_listing_buyer_paths_refuse_without_side_effects(async_client, state):
    owner = await registered(async_client, 'repair-owner')
    other = await registered(async_client, 'repair-other')
    prop = await async_client.post('/api/v1/properties/', headers=owner, json={
        'title': 'PRIVATE REPAIR TEST', 'address_line1': 'private test address', 'city': 'Mumbai',
        'state_province': 'MH', 'postal_code': '400001', 'country_code': 'IN', 'property_type': 'apartment'})
    assert prop.status_code == 201, prop.text
    listing = await async_client.post('/api/v1/listings/', headers=owner, json={
        'property_id': prop.json()['id'], 'listing_type': 'sale', 'asking_price': 10000000})
    assert listing.status_code == 201, listing.text
    lid = listing.json()['id']
    async with TestSessionLocal() as db:
        item = await db.get(Listing, lid)
        item.status = ListingStatus(state)
        await db.commit()
    requests = [
        (f'/api/v1/listings/{lid}/inquire', {}),
        ('/api/v1/deals/offers', {'listing_id': lid, 'offer_amount': 9000000}),
        (f'/api/v1/saved-homes/{lid}', {}),
    ]
    for path, body in requests:
        response = await async_client.post(path, headers=other, json=body)
        assert response.status_code == 404, response.text
        assert 'PRIVATE REPAIR TEST' not in response.text
    async with TestSessionLocal() as db:
        for model in (SavedListing, Offer, Lead):
            assert (await db.scalar(select(func.count()).select_from(model))) == 0


async def test_new_workspace_has_real_empty_pipeline(async_client):
    auth = await registered(async_client, 'repair-crm')
    workspaces = (await async_client.get('/api/v1/workspaces', headers=auth)).json()
    for workspace in workspaces:
        response = await async_client.get('/api/v1/crm/pipelines', headers={**auth, 'X-Workspace-Id': workspace['id']})
        assert response.status_code == 200
        pipeline = response.json()[0]
        assert pipeline['is_default'] and pipeline['stages']
    assert (await async_client.get('/api/v1/crm/leads', headers=auth)).json() == []
    created = await async_client.post('/api/v1/workspaces', headers=auth, json={'name': 'Additional empty workspace'})
    assert created.status_code == 201
    pipelines = await async_client.get('/api/v1/crm/pipelines', headers={**auth, 'X-Workspace-Id': created.json()['id']})
    assert pipelines.status_code == 200 and pipelines.json()[0]['stages']


async def test_saved_reads_and_notes_stop_disclosing_withdrawn_inventory(async_client):
    owner = await registered(async_client, 'repair-saved-owner')
    buyer = await registered(async_client, 'repair-saved-buyer')
    ids = []
    for index in range(2):
        prop = await async_client.post('/api/v1/properties/', headers=owner, json={
            'title': f'private withdrawn {index}', 'address_line1': 'private', 'city': 'Mumbai',
            'state_province': 'MH', 'postal_code': '400001', 'country_code': 'IN', 'property_type': 'apartment'})
        listing = await async_client.post('/api/v1/listings/', headers=owner, json={
            'property_id': prop.json()['id'], 'listing_type': 'sale', 'asking_price': 10000000})
        lid = listing.json()['id']; ids.append(lid)
        await activate_listing_fixture(lid)
        saved = await async_client.post(f'/api/v1/saved-homes/{lid}', headers=buyer)
        assert saved.status_code == 201
    async with TestSessionLocal() as db:
        item = await db.get(Listing, ids[0]); item.status = ListingStatus.WITHDRAWN
        await db.commit()
    saved = await async_client.get('/api/v1/saved-homes', headers=buyer)
    assert [item['listing_id'] for item in saved.json()] == [ids[1]]
    status = await async_client.get(f'/api/v1/saved-homes/{ids[0]}/status', headers=buyer)
    assert status.json()['is_saved'] is False
    compare = await async_client.post('/api/v1/saved-homes/compare', headers=buyer, json={'listing_ids': ids})
    assert compare.status_code == 404
    notes = await async_client.patch(f'/api/v1/saved-homes/{ids[0]}/notes', headers=buyer, json={'notes': 'update'})
    assert notes.status_code == 404 and 'private withdrawn' not in notes.text


@pytest.mark.parametrize('country', ['ZZ', 'SG', 'US'])
async def test_unknown_cost_rules_return_no_numeric_estimate(async_client, country):
    response = await async_client.post('/api/v1/ai/all-in-cost', params={'country_code': country, 'price': 10000000})
    assert response.status_code == 422, response.text
    assert response.json()['code'] == 'unsupported_charge_rules'
    assert 'stamp_duty' not in response.json() and 'total_cost' not in response.json()


# AE (Dubai DLD 4%) and GB (England SDLT bands) now have sourced reference packs;
# unsupported jurisdictions must still fail closed with no numbers.
@pytest.mark.parametrize('country,expected_stamp', [('AE', 400_000.0), ('GB', 1_113_750.0)])
async def test_ae_gb_sourced_packs_return_numbers(async_client, country, expected_stamp):
    response = await async_client.post('/api/v1/ai/all-in-cost', params={'country_code': country, 'price': 10_000_000})
    assert response.status_code == 200, response.text
    body = response.json()
    assert body['stamp_duty'] == expected_stamp
    assert body['total_cost'] > 10_000_000
    assert any('verify before paying' in note.lower() for note in body['breakdown_notes'])
    assert any('not included' in note.lower() for note in body['breakdown_notes'])


async def test_mock_provider_cannot_persist_executive_report(async_client, monkeypatch):
    auth = await registered(async_client, 'repair-report')
    ws = (await async_client.get('/api/v1/workspaces', headers=auth)).json()[0]['id']
    monkeypatch.setattr(llm_adapter, 'provider', 'mock')
    response = await async_client.post(f'/api/v1/workspaces/{ws}/reports', headers=auth, json={'type': 'executive'})
    assert response.status_code == 503, response.text
    async with TestSessionLocal() as db:
        assert await db.scalar(select(func.count()).select_from(Report)) == 0


async def test_successful_provider_can_persist_report(async_client, monkeypatch):
    auth = await registered(async_client, 'repair-live-report')
    ws = (await async_client.get('/api/v1/workspaces', headers=auth)).json()[0]['id']
    monkeypatch.setattr(llm_adapter, 'provider', 'openai')
    async def generated(*args):
        return 'Controlled test provider result'
    monkeypatch.setattr(llm_adapter, 'generate_response', generated)
    response = await async_client.post(f'/api/v1/workspaces/{ws}/reports', headers=auth, json={'type': 'executive'})
    assert response.status_code == 201, response.text
    assert response.json()['content'] == 'Controlled test provider result'


async def test_unsupported_market_inventory_remains_browsable_without_costs(async_client):
    from app.services.inventory import _all_in
    from app.models.property import Property
    # Still-unsupported market: no sourced pack → no numbers, browse still works.
    result = _all_in(Listing(asking_price=1000000, currency='SGD'), Property(country_code='SG'))
    assert result['total'] is None and result['tds_withheld'] is None
    assert result['lines'] == [] and result['provenance']
    # AE now has a sourced reference pack: numbers flow with provenance.
    dubai = _all_in(Listing(asking_price=1000000, currency='AED'), Property(country_code='AE', state_province='Dubai'))
    assert dubai['total'] == 1_099_495.0 and dubai['tds_withheld'] == 0.0
    assert dubai['lines'] and any('verify before paying' in p.lower() for p in dubai['provenance'])
