"""Service layer for Remote Special Power of Attorney (PoA) and Embassy Attestation Tracker.

Encapsulates consular jurisdiction rules (UAE, UK, US, SG, CA),
statutory timelines, negative covenants under Section 18 of the Indian Stamp Act, 1899,
and milestone state machines.
"""

import uuid
from datetime import datetime, timezone
from typing import Dict, List, Optional
from app.schemas.poa_attestation import (
    PoAWorkflowStage,
    PoAMilestoneStatus,
    AttestationMilestone,
    PoADraftRequest,
    PoADraftResponse,
    PoAWorkflow,
    PoAWorkflowCreate,
    JurisdictionRuleInfo,
)

JURISDICTION_RULES: Dict[str, JurisdictionRuleInfo] = {
    "AE": JurisdictionRuleInfo(
        country_code="AE",
        country_name="United Arab Emirates",
        consulate_name="Consulate General of India, Dubai / Embassy of India, Abu Dhabi",
        notary_requirement="Notarization at Dubai Courts Notary Public or Abu Dhabi Judicial Dept",
        apostille_or_embassy="UAE Ministry of Foreign Affairs (MoFA) e-attestation, followed by IVS Global / CGI Dubai consular seal",
        hague_apostille_eligible=False,
        adjudication_rule="Adjudication within 90 days of receipt in India under Section 18 of Indian Stamp Act, 1899 at the Collector of Stamps office",
        estimated_timeline_weeks="2 to 3 weeks",
        statutory_authority_link_label="IVS Global UAE & CGI Dubai Attestation Services",
    ),
    "GB": JurisdictionRuleInfo(
        country_code="GB",
        country_name="United Kingdom",
        consulate_name="High Commission of India, London / VFS Goswell Road",
        notary_requirement="Execution before a registered UK Notary Public or practicing Solicitor",
        apostille_or_embassy="UK Foreign, Commonwealth & Development Office (FCDO) Apostille (Hague Convention apostille accepted in India without embassy visit) or VFS Consular Attestation",
        hague_apostille_eligible=True,
        adjudication_rule="Adjudication within 3 months of document arrival in India at District Registrar Office",
        estimated_timeline_weeks="1 to 2 weeks",
        statutory_authority_link_label="UK FCDO Legalisation Office & VFS Services UK",
    ),
    "US": JurisdictionRuleInfo(
        country_code="US",
        country_name="United States",
        consulate_name="Consulate General of India (New York, San Francisco, Chicago, Houston, Atlanta)",
        notary_requirement="State commissioned Notary Public with notarial acknowledgment certificate",
        apostille_or_embassy="State Secretary Apostille (Hague Convention) or direct VFS Indian Consular Attestation",
        hague_apostille_eligible=True,
        adjudication_rule="Mandatory adjudication within 90 days of receipt in India with proof of postal air waybill",
        estimated_timeline_weeks="2 to 3 weeks",
        statutory_authority_link_label="VFS Global USA Indian Embassy Services",
    ),
    "SG": JurisdictionRuleInfo(
        country_code="SG",
        country_name="Singapore",
        consulate_name="High Commission of India, Singapore",
        notary_requirement="Singapore Academy of Law (SAL) appointed Notary Public",
        apostille_or_embassy="Singapore Academy of Law (SAL) Legalisation followed by High Commission of India seal",
        hague_apostille_eligible=True,
        adjudication_rule="Sub-Registrar adjudication within 90 days of arrival in target Indian state",
        estimated_timeline_weeks="1 to 2 weeks",
        statutory_authority_link_label="Singapore Academy of Law Legalisation & HCI Singapore",
    ),
    "CA": JurisdictionRuleInfo(
        country_code="CA",
        country_name="Canada",
        consulate_name="High Commission of India, Ottawa / CGI Toronto & Vancouver",
        notary_requirement="Provincial Notary Public or Commissioner for Taking Affidavits",
        apostille_or_embassy="Global Affairs Canada (JLAC) authentication or provincial authentication office, followed by BLS International / CGI attestation",
        hague_apostille_eligible=True,
        adjudication_rule="Adjudication at District Stamp Collector within 90 days of receipt in India",
        estimated_timeline_weeks="3 to 4 weeks",
        statutory_authority_link_label="Global Affairs Canada & BLS Indian Visa Centers",
    ),
}

# In-memory storage for active demo/user workflows
_STORED_WORKFLOWS: Dict[str, PoAWorkflow] = {}


def build_default_milestones(country_code: str, city: str, target_registry: str) -> List[AttestationMilestone]:
    rule = JURISDICTION_RULES.get(country_code.upper(), JURISDICTION_RULES["AE"])

    return [
        AttestationMilestone(
            stage=PoAWorkflowStage.DRAFTING,
            step_number=1,
            title="Special PoA Drafting & Legal Vetting",
            description="Preparation of single-purpose Special Power of Attorney strictly limited to property acquisition with mandatory negative covenants.",
            status=PoAMilestoneStatus.VERIFIED,
            statutory_office="Teyrano Legal Scaffolding Desk",
            statutory_fee_estimate="Nil (included in Teyrano suite)",
            estimated_days=1,
            reference_number=f"DRAFT-{uuid.uuid4().hex[:6].upper()}",
            completed_at=datetime.now(timezone.utc).isoformat(),
            requirements=[
                "Grantor valid passport copy & address proof",
                "Attorney resident ID / Aadhaar card copy",
                "Complete property schedule with survey & unit details",
                "Strict limitation clause excluding general borrowing or encumbrance",
            ],
        ),
        AttestationMilestone(
            stage=PoAWorkflowStage.NOTARIZATION,
            step_number=2,
            title=f"Overseas Notarization ({city})",
            description=f"Execution of PoA before an authorized local Notary Public in {rule.country_name}. Grantor signs in physical presence of notary and two witnesses.",
            status=PoAMilestoneStatus.IN_PROGRESS,
            statutory_office=rule.notary_requirement,
            statutory_fee_estimate="~AED 150-300 / £40-80 / $15-50 (local notary fee)",
            estimated_days=2,
            requirements=[
                "Original passport for photo identification",
                "2 passport-sized color photographs of Grantor",
                "2 adult witnesses with valid national identity cards",
                "Notary seal and signature across all sheets and photo corner",
            ],
        ),
        AttestationMilestone(
            stage=PoAWorkflowStage.CONSULATE_ATTESTATION,
            step_number=3,
            title=f"Consular Legalization / Apostille ({rule.country_name})",
            description=f"Legalization via {rule.apostille_or_embassy}.",
            status=PoAMilestoneStatus.PENDING,
            statutory_office=rule.consulate_name,
            statutory_fee_estimate="Statutory Consular Fee (~AED 95 / £18 / $25)",
            estimated_days=5,
            requirements=[
                "Original notarized PoA document",
                "Self-attested passport and residency visa copies",
                "IVS / VFS appointment receipt and consular fee receipt",
                "Embassy / Apostille verification stamp affixed",
            ],
        ),
        AttestationMilestone(
            stage=PoAWorkflowStage.COURIER_DISPATCH,
            step_number=4,
            title="Secure Courier Dispatch to Destination City",
            description="International air courier dispatch with tracking and preserved postal receipt (critical for Section 18 adjudication window proof).",
            status=PoAMilestoneStatus.PENDING,
            statutory_office="DHL Express / FedEx / Emirates Post",
            statutory_fee_estimate="Standard International Courier Rates",
            estimated_days=4,
            requirements=[
                "Tamper-evident waterproof packaging",
                "Courier consignment note with timestamped dispatch receipt",
                "Recipient signature confirmation required upon delivery",
            ],
        ),
        AttestationMilestone(
            stage=PoAWorkflowStage.ADJUDICATION_STAMPING,
            step_number=5,
            title="Collector of Stamps Adjudication (Sec 18 Indian Stamp Act)",
            description=f"Adjudication and local stamp duty payment at {target_registry}. Must occur strictly within 90 days of receipt in India.",
            status=PoAMilestoneStatus.PENDING,
            statutory_office=f"District Registrar / Collector of Stamps ({target_registry})",
            statutory_fee_estimate="Adjudication fee + State Stamp Duty (~₹500 - ₹1,000 for family, or state schedule)",
            estimated_days=5,
            requirements=[
                "Original attested PoA with international postal envelope (proof of receipt date)",
                "Application under Section 18 of Indian Stamp Act, 1899",
                "Challan payment of state adjudication stamp duty",
                "Adjudication endorsement certificate stamped on the PoA document",
            ],
        ),
    ]


def generate_poa_deed(request: PoADraftRequest) -> PoADraftResponse:
    draft_id = f"POA-S43-{uuid.uuid4().hex[:8].upper()}"

    deed_text = f"""SPECIAL POWER OF ATTORNEY FOR ACQUISITION OF REAL PROPERTY

TO ALL TO WHOM THESE PRESENTS SHALL COME, I:
{request.grantor.full_name}, holder of Passport No. {request.grantor.passport_or_id_number},
residing at {request.grantor.residence_address}, ({request.overseas_city}, {request.overseas_jurisdiction})
[hereinafter referred to as the "PRINCIPAL" / "GRANTOR"]

DO HEREBY APPOINT, NOMINATE AND CONSTITUTE:
{request.attorney.full_name}, holder of ID/Passport No. {request.attorney.passport_or_id_number},
residing at {request.attorney.residence_address}
[hereinafter referred to as the "ATTORNEY-IN-FACT"]

to be my true and lawful attorney in my name and on my behalf to perform exclusively the following
acts, deeds and things in connection with the purchase/acquisition of the property described herein:

PROPERTY SCHEDULE:
Title: {request.property_title}
Location: {request.property_city}, {request.property_country}
Jurisdiction Registry: {request.target_registry_office}
Legal Description: {request.property_legal_description}

SPECIFIC POWERS GRANTED:
1. To represent the Principal before the Builder/Seller, Sub-Registrar of Assurances, Municipal Authority,
   and Real Estate Regulatory Authority (RERA).
2. To sign, execute and deliver the Agreement for Sale, Sale Deed, Conveyance Deed, or Allotment Transfer.
3. To present said documents for registration before the {request.target_registry_office} and admit execution thereof.
4. To accept physical and symbolic possession of the scheduled property, collect possession letters,
   keys, and occupancy certificates.
5. To deposit statutory stamp duty, registration charges, and municipal fees strictly sourced from the
   Principal's designated bank account or approved institutional escrow partner.

MANDATORY RESTRICTIVE COVENANTS (NEGATIVE COVENANTS):
- NO AUTHORITY TO ALIENATE: The Attorney-in-Fact shall have NO authority to sell, gift, lease for over 11 months,
  or transfer the scheduled property to themselves, relatives, or any third party.
- NO BORROWING OR MORTGAGING: The Attorney-in-Fact shall NOT borrow money, create any mortgage, charge,
  lien or encumbrance upon the property.
- NO DIRECT FINANCIAL RECEIPT: The Attorney-in-Fact shall NOT receive or accept any refund, concession,
  or financial settlement into their personal bank account. All financial movements shall trace directly
  to the Principal's verified NRE/NRO or overseas bank account.
- REVOCABILITY: This Special Power of Attorney is strictly revocable at the sole will and discretion
  of the Principal by written notice to the Sub-Registrar and Attorney-in-Fact.

IN WITNESS WHEREOF, the Principal has signed and executed this Special Power of Attorney on this
_____ day of ____________, 2026 at {request.overseas_city}, {request.overseas_jurisdiction}.

___________________________                ___________________________
Signature of PRINCIPAL                     Signature of ATTORNEY-IN-FACT
({request.grantor.full_name})              ({request.attorney.full_name})

WITNESS 1:                                 WITNESS 2:
Signature: __________________              Signature: __________________
Name: _______________________              Name: _______________________
Address: ____________________              Address: ____________________
"""

    negative_covenants = [
        "Cannot sell, mortgage, pledge, or encumber the subject property to any party.",
        "Cannot receive property considerations or developer refunds into personal accounts (NRE/NRO or institutional escrow only).",
        "Authority strictly limited to the specific property unit listed in the Property Schedule.",
        "Irrevocable clauses are expressly forbidden; Principal retains full unilateral revocation rights.",
        "Valid only upon consular legalization/apostille and adjudication under Section 18 of the Indian Stamp Act, 1899.",
    ]

    compliance_checklist = [
        "Print deed on standard A4 executive bond paper (double space, clear margins).",
        "Affix 1 passport-size photograph each of Grantor and Attorney on the final sheet.",
        "Sign in original black ink before the Notary Public in foreign jurisdiction.",
        "Obtain Notary seal across photograph corner and signature block.",
        "Submit to Indian Consulate / Apostille Office along with original passport and proof of residence.",
        "Ensure Indian postal courier tracking slip is preserved for Section 18 90-day adjudication proof.",
    ]

    return PoADraftResponse(
        draft_id=draft_id,
        title=f"Special PoA - {request.property_title}",
        deed_text=deed_text.strip(),
        negative_covenants=negative_covenants,
        statutory_compliance_checklist=compliance_checklist,
    )


def initialize_seed_workflows():
    """Seed sample workflows for demonstration and testing if empty."""
    if _STORED_WORKFLOWS:
        return

    sample1_id = "poa-wf-dubai-001"
    now_str = datetime.now(timezone.utc).isoformat()
    _STORED_WORKFLOWS[sample1_id] = PoAWorkflow(
        id=sample1_id,
        reference_code="TEY-POA-DXB-9021",
        property_title="Godrej Woodsman Estate 3BHK",
        property_city="Bengaluru",
        property_country="IN",
        grantor_name="Vikramaditya Singhania (NRI - Dubai)",
        grantor_country="AE",
        attorney_name="Col. Ramesh Singhania (Retd.)",
        target_registry_office="Sub-Registrar Hebbal, Bengaluru",
        current_stage=PoAWorkflowStage.NOTARIZATION,
        created_at=now_str,
        updated_at=now_str,
        milestones=build_default_milestones("AE", "Dubai", "Sub-Registrar Hebbal, Bengaluru"),
    )

    sample2_id = "poa-wf-london-002"
    _STORED_WORKFLOWS[sample2_id] = PoAWorkflow(
        id=sample2_id,
        reference_code="TEY-POA-LDN-4182",
        property_title="Lodha World View Luxury Tower",
        property_city="Mumbai",
        property_country="IN",
        grantor_name="Pooja Merchant (PIO - London)",
        grantor_country="GB",
        attorney_name="Adv. Anand Joshi (High Court Mumbai)",
        target_registry_office="Sub-Registrar Worli, Mumbai",
        current_stage=PoAWorkflowStage.CONSULATE_ATTESTATION,
        created_at=now_str,
        updated_at=now_str,
        milestones=build_default_milestones("GB", "London", "Sub-Registrar Worli, Mumbai"),
    )


def get_all_workflows() -> List[PoAWorkflow]:
    initialize_seed_workflows()
    return list(_STORED_WORKFLOWS.values())


def get_workflow_by_id(workflow_id: str) -> Optional[PoAWorkflow]:
    initialize_seed_workflows()
    return _STORED_WORKFLOWS.get(workflow_id)


def create_workflow(data: PoAWorkflowCreate) -> PoAWorkflow:
    initialize_seed_workflows()
    wf_id = f"poa-wf-{uuid.uuid4().hex[:8]}"
    ref_code = f"TEY-POA-{data.grantor_country.upper()}-{uuid.uuid4().hex[:4].upper()}"
    now_str = datetime.now(timezone.utc).isoformat()

    milestones = build_default_milestones(
        country_code=data.grantor_country,
        city="Overseas City",
        target_registry=data.target_registry_office,
    )

    wf = PoAWorkflow(
        id=wf_id,
        reference_code=ref_code,
        property_title=data.property_title,
        property_city=data.property_city,
        property_country=data.property_country,
        grantor_name=data.grantor_name,
        grantor_country=data.grantor_country,
        attorney_name=data.attorney_name,
        target_registry_office=data.target_registry_office,
        current_stage=PoAWorkflowStage.NOTARIZATION,
        created_at=now_str,
        updated_at=now_str,
        milestones=milestones,
    )
    _STORED_WORKFLOWS[wf_id] = wf
    return wf


def update_milestone_status(
    workflow_id: str,
    stage: PoAWorkflowStage,
    new_status: PoAMilestoneStatus,
    reference_number: Optional[str] = None,
) -> Optional[PoAWorkflow]:
    initialize_seed_workflows()
    wf = _STORED_WORKFLOWS.get(workflow_id)
    if not wf:
        return None

    now_str = datetime.now(timezone.utc).isoformat()
    for m in wf.milestones:
        if m.stage == stage:
            m.status = new_status
            if reference_number:
                m.reference_number = reference_number
            if new_status == PoAMilestoneStatus.VERIFIED:
                m.completed_at = now_str
            break

    # Update current_stage to next pending stage
    for m in wf.milestones:
        if m.status != PoAMilestoneStatus.VERIFIED:
            wf.current_stage = m.stage
            break
    else:
        wf.current_stage = PoAWorkflowStage.COMPLETED

    wf.updated_at = now_str
    _STORED_WORKFLOWS[workflow_id] = wf
    return wf
