from datetime import datetime, timedelta, timezone
from typing import Literal
from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, field_validator, model_validator


class Input(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)


def future_time(value):
    now = datetime.now(timezone.utc)
    if not now < value <= now + timedelta(days=180):
        raise ValueError('Choose a future time within 180 days, including its timezone.')
    return value.astimezone(timezone.utc)


class ViewingCreate(Input):
    proposed_at: AwareDatetime
    _future = field_validator('proposed_at')(future_time)


class ViewingAction(Input):
    action: Literal['accept', 'propose', 'decline', 'cancel']
    version: int = Field(ge=1)
    proposed_at: AwareDatetime | None = None

    @model_validator(mode='after')
    def proposal(self):
        if self.action == 'propose':
            if self.proposed_at is None:
                raise ValueError('A proposed time with timezone is required.')
            self.proposed_at = future_time(self.proposed_at)
        elif self.proposed_at is not None:
            raise ValueError('Only a proposal can supply a different time.')
        return self


class ViewingItem(BaseModel):
    id: str
    listing_id: str
    listing_title: str
    role: Literal['buyer', 'manager']
    status: Literal['requested', 'proposed', 'confirmed', 'declined', 'cancelled']
    proposed_at: datetime
    proposed_by_me: bool
    can_accept: bool
    listing_actionable: bool
    version: int
    confirmed_at: datetime | None
    created_at: datetime
    updated_at: datetime


class ViewingPage(BaseModel):
    items: list[ViewingItem]
    page: int
    total: int


class IssueCreate(Input):
    category: Literal['price', 'photos', 'availability', 'misleading_details', 'other']
    description: str = Field(min_length=10, max_length=2000)


class IssueReview(Input):
    status: Literal['reviewing', 'resolved', 'dismissed']
    reason: str = Field(min_length=3, max_length=1000)
    version: int = Field(ge=1)


class IssueItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    listing_id: str
    category: str
    description: str
    status: str
    version: int
    created_at: datetime
    updated_at: datetime


class IssueAdminItem(IssueItem):
    reporter_id: str
    reviewed_by: str | None
    review_note: str | None
    reviewed_at: datetime | None


class IssuePage(BaseModel):
    items: list[IssueItem]
    page: int
    total: int


class IssueAdminPage(BaseModel):
    items: list[IssueAdminItem]
    page: int
    total: int
