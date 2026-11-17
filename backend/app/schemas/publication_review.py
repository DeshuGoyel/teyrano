from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, model_validator


class PublicationDecision(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    decision: Literal["approve", "revoke"]
    source: Literal["owner-provided", "agent-provided"] | None = None
    evidence_reference: str = Field(min_length=3, max_length=500)
    reason: str = Field(min_length=3, max_length=500)
    acknowledge_consent_review: bool = False
    is_available: bool | None = None

    @model_validator(mode="after")
    def approval_requires_review(self):
        if self.decision == "approve" and (not self.source or not self.acknowledge_consent_review):
            raise ValueError("Approval requires a source and explicit consent-review acknowledgement")
        return self


class PublicationReviewItem(BaseModel):
    listing_id: str
    title: str
    city: str | None
    country: str | None
    listing_status: str
    consent_verified: bool
    source: str | None
    is_available: bool | None
    is_demo: bool
    location_supported: bool
    reviewed_at: datetime | None
    evidence_reference: str | None
    review_reason: str | None


class PublicationReviewQueue(BaseModel):
    items: list[PublicationReviewItem]
    page: int
    total: int
    limit: int
