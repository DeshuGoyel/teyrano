"""API router for Remote Special Power of Attorney (PoA) and Embassy Attestation Tracker.

Slice S43: Enables NRIs and cross-border buyers to generate structured Special PoAs
with strict negative covenants, track the 5-stage consular legalization lifecycle,
and comply with Section 18 of the Indian Stamp Act, 1899.
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user, get_active_workspace, log_audit_event
from app.models.models import User, Membership
from app.schemas.poa_attestation import (
    PoADraftRequest,
    PoADraftResponse,
    PoAWorkflow,
    PoAWorkflowCreate,
    UpdateMilestoneRequest,
    JurisdictionRuleInfo,
)
from app.services.poa_attestation import (
    JURISDICTION_RULES,
    generate_poa_deed,
    get_all_workflows,
    get_workflow_by_id,
    create_workflow,
    update_milestone_status,
)

router = APIRouter(prefix="/attestation", tags=["attestation"])


@router.get("/rules/{country_code}", response_model=JurisdictionRuleInfo)
async def get_jurisdiction_rule(
    country_code: str,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
) -> JurisdictionRuleInfo:
    """Retrieve consular legalization and Section 18 adjudication rules for a given country."""
    rule = JURISDICTION_RULES.get(country_code.upper())
    if not rule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No verified consular rules found for country code '{country_code}'."
        )
    return rule


@router.post("/poa-draft", response_model=PoADraftResponse)
async def generate_poa_draft(
    request: PoADraftRequest,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> PoADraftResponse:
    """Generate structured Special Power of Attorney deed text with mandatory negative covenants."""
    result = generate_poa_deed(request)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="attestation.poa_drafted",
        entity=request.property_title,
        metadata_info={
            "property_title": request.property_title,
            "target_registry": request.target_registry_office,
            "overseas_jurisdiction": request.overseas_jurisdiction,
        },
    )

    return result


@router.get("/workflows", response_model=List[PoAWorkflow])
async def list_poa_workflows(
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
) -> List[PoAWorkflow]:
    """List all active and completed PoA attestation tracking workflows."""
    return get_all_workflows()


@router.get("/workflows/{workflow_id}", response_model=PoAWorkflow)
async def get_poa_workflow(
    workflow_id: str,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
) -> PoAWorkflow:
    """Get status, milestone details, and statutory requirements for a specific PoA workflow."""
    wf = get_workflow_by_id(workflow_id)
    if not wf:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"PoA workflow '{workflow_id}' not found."
        )
    return wf


@router.post("/workflows", response_model=PoAWorkflow, status_code=status.HTTP_201_CREATED)
async def create_poa_workflow(
    data: PoAWorkflowCreate,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> PoAWorkflow:
    """Initiate a new 5-stage PoA attestation tracking workflow for a property transaction."""
    wf = create_workflow(data)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="attestation.workflow_created",
        entity=wf.id,
        metadata_info={
            "workflow_id": wf.id,
            "reference_code": wf.reference_code,
            "property_title": wf.property_title,
            "target_registry": wf.target_registry_office,
        },
    )

    return wf


@router.patch("/workflows/{workflow_id}/milestones", response_model=PoAWorkflow)
async def update_workflow_milestone(
    workflow_id: str,
    data: UpdateMilestoneRequest,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> PoAWorkflow:
    """Update milestone stage status, reference numbers, or submission evidence."""
    wf = update_milestone_status(
        workflow_id=workflow_id,
        stage=data.stage,
        new_status=data.status,
        reference_number=data.reference_number,
    )
    if not wf:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"PoA workflow '{workflow_id}' not found."
        )

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="attestation.milestone_updated",
        entity=workflow_id,
        metadata_info={
            "workflow_id": workflow_id,
            "stage": data.stage.value,
            "status": data.status.value,
            "reference_number": data.reference_number,
        },
    )

    return wf
