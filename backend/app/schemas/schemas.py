from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, EmailStr, Field, ConfigDict, field_validator
from app.models.models import RoleEnum, DocumentStatus, JobStatus, TaskStatus
from app.models.privacy import DeletionRequestStatus, ExportJobStatus


def validate_password_strength(password: str) -> str:
    """Market-ready baseline: length, bcrypt's 72-byte input limit, and a mix
    of character classes. Anything stricter (breach lists, zxcvbn) belongs in
    an async onboarding nudge, not in the hot path."""
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters long")
    if len(password.encode("utf-8")) > 72:
        raise ValueError("Password must not exceed 72 bytes (bcrypt limit)")
    classes = sum([
        any(c.islower() for c in password),
        any(c.isupper() for c in password),
        any(c.isdigit() for c in password),
        any(not c.isalnum() for c in password),
    ])
    if classes < 2:
        raise ValueError(
            "Password must combine at least two of: uppercase, lowercase, digits, symbols"
        )
    return password


def normalize_email_address(value: object) -> object:
    """Treat email identity consistently across signup, sign-in and recovery."""
    return value.strip().lower() if isinstance(value, str) else value


# -----------------------------
# Base / Shared
# -----------------------------
class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# Auth & User Schemas
# -----------------------------
class UserRegister(BaseModel):
    email: EmailStr
    name: str = Field(..., min_length=2, max_length=100)
    password: str = Field(..., min_length=8, max_length=128)
    accepted_terms: bool = False
    accepted_privacy_notice: bool = False
    terms_version: str = "2026-11-16-v1"
    privacy_version: str = "2026-11-16-v1"
    optional_ai_memory_opt_in: bool = False
    optional_marketing_opt_in: bool = False

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return normalize_email_address(value)

    @field_validator("password")
    @classmethod
    def check_strength(cls, v: str) -> str:
        return validate_password_strength(v)


class UserLogin(BaseModel):
    email: EmailStr
    password: str

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return normalize_email_address(value)


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class RefreshRequest(BaseModel):
    refresh_token: str = Field(..., min_length=16, max_length=256)


class LogoutRequest(BaseModel):
    refresh_token: Optional[str] = Field(None, max_length=256)  # omit to end all sessions


class UserUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    phone: Optional[str] = Field(None, min_length=5, max_length=32)


class PasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def check_strength(cls, v: str) -> str:
        return validate_password_strength(v)


class PasswordForgotRequest(BaseModel):
    email: EmailStr

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return normalize_email_address(value)


class PasswordResetRequest(BaseModel):
    token: str = Field(..., min_length=16, max_length=256)
    new_password: str = Field(..., min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def check_strength(cls, v: str) -> str:
        return validate_password_strength(v)


class SessionInfo(BaseModel):
    id: str
    created_at: datetime
    expires_at: datetime
    user_agent: Optional[str] = None


class UserResponse(ORMModel):
    id: str
    email: EmailStr
    name: str
    phone: Optional[str] = None
    is_admin: bool = False
    created_at: datetime


# -----------------------------
# Workspace & Membership Schemas
# -----------------------------
class WorkspaceCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)


class WorkspaceUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    plan: Optional[str] = None


class WorkspaceResponse(ORMModel):
    id: str
    name: str
    owner_id: str
    plan: str
    created_at: datetime
    role: Optional[RoleEnum] = None


class MemberAdd(BaseModel):
    email: EmailStr
    role: RoleEnum = RoleEnum.VIEWER


class MemberUpdate(BaseModel):
    role: RoleEnum


class MemberResponse(ORMModel):
    id: str
    user_id: str
    workspace_id: str
    role: RoleEnum
    created_at: datetime
    user: Optional[UserResponse] = None


# -----------------------------
# Document & Chunks Schemas
# -----------------------------
class DocumentResponse(ORMModel):
    id: str
    workspace_id: str
    title: str
    type: str
    source_url: Optional[str] = None
    status: DocumentStatus
    checksum: Optional[str] = None
    file_size: Optional[int] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ChunkResponse(ORMModel):
    id: str
    document_id: str
    content: str
    page: Optional[int] = None
    timestamp_start: Optional[float] = None
    timestamp_end: Optional[float] = None
    chunk_index: int


class DocumentStatusResponse(BaseModel):
    id: str
    status: DocumentStatus
    chunk_count: int
    error_message: Optional[str] = None


class ReindexResponse(BaseModel):
    document_id: str
    job_id: str
    status: str = "queued"


# -----------------------------
# YouTube Schemas
# -----------------------------
class YouTubeCreate(BaseModel):
    video_url: str
    title: Optional[str] = None


class YouTubeResponse(ORMModel):
    id: str
    document_id: str
    video_url: str
    language: str
    status: DocumentStatus
    created_at: datetime
    document: Optional[DocumentResponse] = None


# -----------------------------
# Chat & Citations Schemas
# -----------------------------
class CitationResponse(ORMModel):
    id: str
    message_id: str
    document_id: Optional[str] = None
    chunk_id: Optional[str] = None
    quote: str
    page: Optional[int] = None
    timestamp: Optional[float] = None
    document_title: Optional[str] = None


class MessageCreate(BaseModel):
    content: str = Field(..., min_length=1)


class MessageResponse(ORMModel):
    id: str
    session_id: str
    role: str
    content: str
    feedback: Optional[str] = None
    # Provenance, surfaced so the console can badge a reply that no model produced.
    # None means 'recorded before provenance tracking' and is not claimed as real.
    ai_generated: Optional[bool] = None
    model_provider: Optional[str] = None
    created_at: datetime
    citations: List[CitationResponse] = []


class ChatSessionCreate(BaseModel):
    title: Optional[str] = "New Chat"


class ChatSessionResponse(ORMModel):
    id: str
    workspace_id: str
    user_id: str
    title: str
    created_at: datetime
    messages_count: Optional[int] = 0


class FeedbackCreate(BaseModel):
    feedback: str = Field(..., pattern="^(thumbs_up|thumbs_down)$")


# -----------------------------
# Memory Schemas
# -----------------------------
class MemoryCreate(BaseModel):
    key: str = Field(..., min_length=1, max_length=100)
    value: str = Field(..., min_length=1)
    editable: bool = True
    consent: bool = True


class MemoryUpdate(BaseModel):
    key: Optional[str] = None
    value: Optional[str] = None
    editable: Optional[bool] = None
    consent: Optional[bool] = None


class MemoryResponse(ORMModel):
    id: str
    workspace_id: str
    user_id: str
    key: str
    value: str
    editable: bool
    consent: bool
    created_at: datetime
    updated_at: datetime


# -----------------------------
# Task Schemas
# -----------------------------
class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    assignee: Optional[str] = None
    due_date: Optional[datetime] = None
    status: TaskStatus = TaskStatus.TODO


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    assignee: Optional[str] = None
    due_date: Optional[datetime] = None
    status: Optional[TaskStatus] = None


class TaskResponse(ORMModel):
    id: str
    workspace_id: str
    title: str
    description: Optional[str] = None
    assignee: Optional[str] = None
    due_date: Optional[datetime] = None
    status: TaskStatus
    source_message_id: Optional[str] = None
    created_at: datetime


# -----------------------------
# Report Schemas
# -----------------------------
class ReportCreate(BaseModel):
    type: str = Field(..., pattern="^(summary|analytics|executive)$")
    format: str = "markdown"  # markdown, pdf, csv
    prompt_focus: Optional[str] = None


class ReportResponse(ORMModel):
    id: str
    workspace_id: str
    type: str
    content: str
    format: str
    created_at: datetime


# -----------------------------
# Automation & n8n Schemas
# -----------------------------
class AutomationCreate(BaseModel):
    provider: str = "n8n"
    config: Dict[str, Any] = {}


class AutomationResponse(ORMModel):
    id: str
    workspace_id: str
    provider: str
    status: str
    created_at: datetime


class WebhookPayload(BaseModel):
    event: str  # handled: "task.create", "chat.query"; anything else is refused 400
    data: Dict[str, Any]
    secret: Optional[str] = None


# -----------------------------
# Admin & Health Schemas
# -----------------------------
class HealthResponse(BaseModel):
    status: str
    environment: str
    database: str
    redis: str
    storage: str
    # Error-tracking state as the boot actually computed it ("on" / "off" /
    # "dsn_set_but_sdk_missing"). Optional so an older response shape still parses.
    sentry: Optional[str] = None
    timestamp: datetime


class JobResponse(ORMModel):
    id: str
    type: str
    status: JobStatus
    progress: int
    error: Optional[str] = None
    metadata_info: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime


class AuditLogResponse(ORMModel):
    id: str
    user_id: Optional[str] = None
    action: str
    entity: str
    metadata_info: Optional[Dict[str, Any]] = None
    ip: Optional[str] = None
    created_at: datetime


class UsageStatsResponse(BaseModel):
    workspace_count: int
    user_count: int
    document_count: int
    indexed_chunk_count: int
    chat_session_count: int
    failed_job_count: int


class WorkspaceStatsResponse(BaseModel):
    """Real, tenant-scoped counters.

    Deliberately separate from ``UsageStatsResponse``: those numbers span every
    tenant and are only readable by a platform admin, while these are this
    workspace's own rows and therefore safe for any member (viewer included).
    """

    workspace_id: str
    plan: str
    member_count: int
    document_count: int
    indexed_document_count: int
    chunk_count: int
    transcript_count: int
    chat_session_count: int
    message_count: int
    task_count: int
    open_task_count: int
    report_count: int
    memory_count: int
    consented_memory_count: int
    integration_count: int


# -----------------------------
# Privacy (S21: export & delete)
# -----------------------------
class ExportJobResponse(ORMModel):
    """Receipt for a served export. The payload is not in the row - it is the
    file the download route serves until ``expires_at``."""

    id: str
    status: ExportJobStatus
    filename: str
    size_bytes: Optional[int] = None
    # Section -> row counts, so the member can see what was collected without
    # re-downloading the file.
    sections: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    created_at: datetime
    expires_at: datetime


class DeletionRequestResponse(ORMModel):
    """Grace-period record. ``reason`` and the requester IP are deliberately not
    echoed back - they are written once and stripped at erasure."""

    id: str
    status: DeletionRequestStatus
    requested_at: datetime
    eligible_at: datetime
    cancelled_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    scope: Optional[Dict[str, Any]] = None


class DeletionRequestCreate(BaseModel):
    """Requesting erasure re-authenticates with the account password: the action
    is irreversible after the grace period, so a leftover open tab on a shared
    machine must not be enough to do it."""

    password: str
    acknowledge: bool
    reason: Optional[str] = Field(None, max_length=500)

    @field_validator("acknowledge")
    @classmethod
    def must_acknowledge(cls, v: bool) -> bool:
        if not v:
            raise ValueError(
                "acknowledge must be true: you are confirming that you understand "
                "the account and its records will be erased after the grace period"
            )
        return v


class DeletionStatusResponse(BaseModel):
    """What the member is entitled to know before they ask: the window, whether
    a request is already running, and what deletion will not remove."""

    grace_days: int
    export_retention_days: int
    erased: bool
    pending: Optional[DeletionRequestResponse] = None
    retained_after_deletion: List[str] = []


class ErasureResultResponse(BaseModel):
    request_id: str
    status: DeletionRequestStatus
    erased_at: datetime
    # Counts of what was removed / withdrawn / anonymised. Never contents.
    scope: Dict[str, Any]
    message: str
