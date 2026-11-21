"""Tests for 15-Year Chain-of-Title and Encumbrance Analysis (Slice S40)."""
import pytest
from httpx import AsyncClient
from app.schemas.title_chain import TitleChainNode
from app.services.title_chain import (
    verify_chain_continuity,
    evaluate_title_chain,
)


def test_chain_continuity_verification_success():
    nodes = [
        TitleChainNode(
            node_id="n1",
            sequence_order=1,
            year=2010,
            registration_date="2010-01-01",
            deed_type="Allotment",
            grantor_anonymized="Builder Group",
            grantee_anonymized="Anand Sharma",
            document_reference="DOC1",
            sub_registrar_office="Sub-Reg",
        ),
        TitleChainNode(
            node_id="n2",
            sequence_order=2,
            year=2016,
            registration_date="2016-06-01",
            deed_type="Sale Deed",
            grantor_anonymized="Anand Sharma",
            grantee_anonymized="Kiran Patel",
            document_reference="DOC2",
            sub_registrar_office="Sub-Reg",
        ),
        TitleChainNode(
            node_id="n3",
            sequence_order=3,
            year=2022,
            registration_date="2022-12-01",
            deed_type="Sale Deed",
            grantor_anonymized="Kiran Patel",
            grantee_anonymized="Deepak Verma",
            document_reference="DOC3",
            sub_registrar_office="Sub-Reg",
        ),
    ]
    assert verify_chain_continuity(nodes) is True


def test_chain_continuity_broken_lineage():
    # Gap: Grantee of n1 is Anand Sharma, but Grantor of n2 is a stranger Suresh Rao
    nodes = [
        TitleChainNode(
            node_id="n1",
            sequence_order=1,
            year=2010,
            registration_date="2010-01-01",
            deed_type="Allotment",
            grantor_anonymized="Builder Group",
            grantee_anonymized="Anand Sharma",
            document_reference="DOC1",
            sub_registrar_office="Sub-Reg",
        ),
        TitleChainNode(
            node_id="n2",
            sequence_order=2,
            year=2016,
            registration_date="2016-06-01",
            deed_type="Sale Deed",
            grantor_anonymized="Suresh Rao",
            grantee_anonymized="Kiran Patel",
            document_reference="DOC2",
            sub_registrar_office="Sub-Reg",
        ),
    ]
    assert verify_chain_continuity(nodes) is False


def test_dubai_title_chain_evaluation():
    resp = evaluate_title_chain(
        property_id="prop-dxb-101",
        property_title="Downtown Dubai Luxury Suite",
        city="Dubai",
        is_sample=True,
    )
    assert resp.city == "Dubai"
    assert resp.chain_continuity_verified is True
    assert resp.verdict == "clear_and_marketable"
    assert len(resp.nodes) == 3
    assert any("DLD" in n.document_reference for n in resp.nodes)
    assert len(resp.encumbrances) == 1
    assert resp.encumbrances[0].satisfaction_status == "discharged_noc"


def test_custom_data_with_active_mortgage():
    custom = {
        "nodes": [
            {
                "node_id": "n1",
                "sequence_order": 1,
                "year=2015": 2015,
                "year": 2015,
                "registration_date": "2015-05-10",
                "deed_type": "Sale Deed",
                "grantor_anonymized": "Developer Alpha",
                "grantee_anonymized": "Buyer Beta",
                "document_reference": "DOC-99",
                "sub_registrar_office": "SR Office",
            }
        ],
        "encumbrances": [
            {
                "record_id": "e1",
                "financial_institution": "ICICI Bank",
                "charge_nature": "Home Loan",
                "registered_year": 2020,
                "amount": 5000000.0,
                "currency": "INR",
                "satisfaction_status": "active_charge",
            }
        ],
        "statutory_clearance": {
            "property_tax_status": "Paid",
            "society_noc_status": "NOC Issued",
            "utility_dues_status": "Zero dues",
            "last_verified_date": "2025-11-01",
        },
    }
    resp = evaluate_title_chain(
        property_id="custom-p1",
        property_title="Unit 401",
        city="Mumbai",
        custom_data=custom,
    )
    assert resp.verdict == "conditional_pending_noc"
    assert "Active Bank Mortgage" in resp.verdict_headline


@pytest.mark.asyncio
async def test_get_title_chain_endpoint_404(async_client: AsyncClient):
    resp = await async_client.get("/api/v1/verifications/non-existent-property-id-000/title-chain")
    assert resp.status_code == 404
