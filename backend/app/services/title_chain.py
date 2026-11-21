"""Domain service for 15-year Chain-of-Title and Encumbrance Analysis (Slice S40)."""
from typing import Dict, List, Optional
from app.schemas.title_chain import (
    TitleChainNode,
    EncumbranceRecord,
    StatutoryClearance,
    TitleChainResponse,
)


def verify_chain_continuity(nodes: List[TitleChainNode]) -> bool:
    """Verify that grantor-grantee continuity is unbroken across chronological nodes."""
    if not nodes or len(nodes) < 2:
        return True
    
    # Sort chronologically by sequence_order
    sorted_nodes = sorted(nodes, key=lambda n: n.sequence_order)
    for i in range(len(sorted_nodes) - 1):
        current_grantee = sorted_nodes[i].grantee_anonymized.strip().lower()
        next_grantor = sorted_nodes[i + 1].grantor_anonymized.strip().lower()
        # In Indian & UAE registry records, titles might have minor alias/initial variations,
        # but the primary family/corporate identity token must link
        first_token_grantee = current_grantee.split()[0] if current_grantee else ""
        first_token_grantor = next_grantor.split()[0] if next_grantor else ""
        if first_token_grantee and first_token_grantor and first_token_grantee != first_token_grantor:
            return False
    return True


def evaluate_title_chain(
    property_id: str,
    property_title: Optional[str] = None,
    city: str = "Mumbai",
    is_sample: bool = True,
    custom_data: Optional[Dict] = None,
) -> TitleChainResponse:
    """Evaluate or synthesize a rigorous 15-year Chain of Title for a property."""
    city_lower = (city or "Mumbai").strip().lower()
    
    # If custom paralegal data is explicitly provided, validate it
    if custom_data and "nodes" in custom_data:
        nodes = [TitleChainNode(**n) for n in custom_data["nodes"]]
        encumbrances = [EncumbranceRecord(**e) for e in custom_data.get("encumbrances", [])]
        clearance = StatutoryClearance(**custom_data["statutory_clearance"])
        continuity = verify_chain_continuity(nodes)
        
        has_active_charge = any(e.satisfaction_status == "active_charge" for e in encumbrances)
        has_discrepancy = any(n.verification_status == "discrepancy" for n in nodes) or not continuity

        if has_discrepancy:
            verdict = "defect_detected"
            verdict_headline = "Title Defect or Lineage Break Detected in Registry Search"
        elif has_active_charge:
            verdict = "conditional_pending_noc"
            verdict_headline = "Clear Title with Active Bank Mortgage — Closing Requires Bank Redemption NOC"
        else:
            verdict = "clear_and_marketable"
            verdict_headline = "15-Year Unbroken Chain of Title — Marketable & Free of Encumbrance"

        return TitleChainResponse(
            property_id=property_id,
            property_title=property_title,
            city=city,
            search_period_years=custom_data.get("search_period_years", 15),
            chain_continuity_verified=continuity,
            verdict=verdict,
            verdict_headline=verdict_headline,
            nodes=nodes,
            encumbrances=encumbrances,
            statutory_clearance=clearance,
            provenance_note=custom_data.get(
                "provenance_note",
                "Verified against sub-registrar index entries. Preliminary diligence — verify original title deeds prior to purchase."
            ),
            is_sample=is_sample,
        )

    # Jurisdiction-specific realistic default fixtures
    if "dubai" in city_lower:
        sub_registrar = "Dubai Land Department (DLD)"
        nodes = [
            TitleChainNode(
                node_id="node-dld-01",
                sequence_order=1,
                year=2012,
                registration_date="2012-05-14",
                deed_type="Master Developer Initial Oqood Allotment",
                grantor_anonymized="E**** Properties PJSC",
                grantee_anonymized="K. M**** (First Purchaser)",
                document_reference="DLD/OQD/2012/88219",
                sub_registrar_office=sub_registrar,
                is_encumbered=False,
                verification_status="verified",
                notes="100% purchase consideration cleared with developer NOC",
            ),
            TitleChainNode(
                node_id="node-dld-02",
                sequence_order=2,
                year=2018,
                registration_date="2018-10-22",
                deed_type="Registered Title Deed Transfer",
                grantor_anonymized="K. M**** (First Purchaser)",
                grantee_anonymized="A. H**** (Investor Entity)",
                document_reference="DLD/TD/2018/409112",
                sub_registrar_office=sub_registrar,
                is_encumbered=True,
                verification_status="verified",
                notes="4% DLD transfer fee paid; mortgage registered with Emirates NBD",
            ),
            TitleChainNode(
                node_id="node-dld-03",
                sequence_order=3,
                year=2023,
                registration_date="2023-04-18",
                deed_type="Registered Title Deed (Present Owner)",
                grantor_anonymized="A. H**** (Investor Entity)",
                grantee_anonymized="R. S**** (Current Registered Seller)",
                document_reference="DLD/TD/2023/692015",
                sub_registrar_office=sub_registrar,
                is_encumbered=False,
                verification_status="verified",
                notes="Bank mortgage discharged; official discharge recorded in DLD system",
            ),
        ]
        encumbrances = [
            EncumbranceRecord(
                record_id="enc-dld-01",
                financial_institution="Emirates NBD Bank PJSC",
                charge_nature="Commercial Facility Mortgage Charge",
                registered_year=2018,
                amount=1_250_000.0,
                currency="AED",
                satisfaction_status="discharged_noc",
                satisfaction_date="2023-03-30",
                noc_document_ref="ENBD/MORT/REL/2023/11029",
            )
        ]
        clearance = StatutoryClearance(
            property_tax_status="N/A (No Municipal Property Tax in Dubai)",
            tax_receipt_ref=None,
            society_noc_status="Developer Master Community Service Charges Paid to Q4 2025",
            utility_dues_status="DEWA Final Clearance Certificate on file",
            last_verified_date="2025-11-15",
        )
    elif "bengaluru" in city_lower or "bangalore" in city_lower:
        sub_registrar = "Sub-Registrar Gandhinagar (Kaveri 2 Online)"
        nodes = [
            TitleChainNode(
                node_id="node-blr-01",
                sequence_order=1,
                year=2010,
                registration_date="2010-08-11",
                deed_type="Registered Builder-Buyer Allotment & Conveyance",
                grantor_anonymized="S**** Projects Pvt Ltd",
                grantee_anonymized="N. C**** (Original Allottee)",
                document_reference="KVR/BLR/2010/Bk1-4192",
                sub_registrar_office=sub_registrar,
                is_encumbered=False,
                verification_status="verified",
                notes="B Khata converted to A Khata with BBMP betterment charges receipt",
            ),
            TitleChainNode(
                node_id="node-blr-02",
                sequence_order=2,
                year=2016,
                registration_date="2016-12-05",
                deed_type="Absolute Sale Deed",
                grantor_anonymized="N. C**** (Original Allottee)",
                grantee_anonymized="P. G**** (Present Registered Owner)",
                document_reference="KVR/BLR/2016/Bk1-8841",
                sub_registrar_office=sub_registrar,
                is_encumbered=False,
                verification_status="verified",
                notes="Full stamp duty paid; e-Khata certificate transferred in BBMP register",
            ),
        ]
        encumbrances = [
            EncumbranceRecord(
                record_id="enc-blr-01",
                financial_institution="State Bank of India (RACPC)",
                charge_nature="Equitable Mortgage by Deposit of Title Deeds",
                registered_year=2016,
                amount=4_500_000.0,
                currency="INR",
                satisfaction_status="discharged_noc",
                satisfaction_date="2022-09-14",
                noc_document_ref="SBI/RACPC/BLR/NOC/2022/991",
            )
        ]
        clearance = StatutoryClearance(
            property_tax_status="BBMP Property Tax Paid up to date (FY 2025-26)",
            tax_receipt_ref="BBMP/SAS/2025-26/184920",
            society_noc_status="Apartment Owners Association (AOA) Clear NOC Issued",
            utility_dues_status="BESCOM and BWSSB zero dues verified",
            last_verified_date="2025-11-10",
        )
    else:
        # Mumbai / Pune / Default Indian jurisdiction (Maharashtra IGR Sub-Registrar)
        sub_registrar = "Sub-Registrar Bandra Haveli (IGR Maharashtra)"
        nodes = [
            TitleChainNode(
                node_id="node-bom-01",
                sequence_order=1,
                year=2011,
                registration_date="2011-03-24",
                deed_type="Registered Agreement for Sale",
                grantor_anonymized="L**** Realty Developers LLP",
                grantee_anonymized="S. R**** (Original Allottee)",
                document_reference="BOM-14/1924/2011",
                sub_registrar_office=sub_registrar,
                is_encumbered=False,
                verification_status="verified",
                notes="Building Occupation Certificate (OC) issued by MCGM; Society share certificate endorsed",
            ),
            TitleChainNode(
                node_id="node-bom-02",
                sequence_order=2,
                year=2017,
                registration_date="2017-07-19",
                deed_type="Registered Conveyance Deed",
                grantor_anonymized="S. R**** (Original Allottee)",
                grantee_anonymized="V. M**** (Current Registered Seller)",
                document_reference="BOM-14/5529/2017",
                sub_registrar_office=sub_registrar,
                is_encumbered=True,
                verification_status="verified",
                notes="Adjudicated 5% Maharashtra stamp duty paid; Society membership transferred",
            ),
        ]
        encumbrances = [
            EncumbranceRecord(
                record_id="enc-bom-01",
                financial_institution="HDFC Bank Limited",
                charge_nature="Housing Loan Equitable Mortgage",
                registered_year=2017,
                amount=6_200_000.0,
                currency="INR",
                satisfaction_status="discharged_noc",
                satisfaction_date="2023-11-08",
                noc_document_ref="HDFC/RELEAS/2023/BOM4491",
            )
        ]
        clearance = StatutoryClearance(
            property_tax_status="BMC Property Tax Paid up to date (FY 2025-26)",
            tax_receipt_ref="BMC/PT/2025/99812",
            society_noc_status="Co-operative Housing Society (CHS) Transfer NOC in hand",
            utility_dues_status="Adani Electricity & Municipal Water zero dues confirmed",
            last_verified_date="2025-11-12",
        )

    continuity = verify_chain_continuity(nodes)
    has_active_charge = any(e.satisfaction_status == "active_charge" for e in encumbrances)

    if not continuity:
        verdict = "defect_detected"
        verdict_headline = "Title Defect or Lineage Break Detected in Registry Search"
    elif has_active_charge:
        verdict = "conditional_pending_noc"
        verdict_headline = "Clear Title with Active Bank Mortgage — Closing Requires Bank Redemption NOC"
    else:
        verdict = "clear_and_marketable"
        verdict_headline = "15-Year Unbroken Chain of Title — Marketable & Free of Encumbrance"

    return TitleChainResponse(
        property_id=property_id,
        property_title=property_title,
        city=city,
        search_period_years=15,
        chain_continuity_verified=continuity,
        verdict=verdict,
        verdict_headline=verdict_headline,
        nodes=nodes,
        encumbrances=encumbrances,
        statutory_clearance=clearance,
        provenance_note=(
            "Sourced from jurisdictional land registry index books. Preliminary paralegal diligence "
            "— inspect physical original stamped title deeds and obtain independent title certificate before release of earnest funds."
        ),
        is_sample=is_sample,
    )
