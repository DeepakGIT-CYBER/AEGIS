from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field


class ProtocolCreate(BaseModel):
    project_id: str = Field(..., min_length=1, max_length=64)
    version_label: str = Field(..., min_length=1, max_length=32)
    title: str = Field(..., min_length=2, max_length=160)


class ProtocolPatch(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=160)
    status: Optional[Literal["DRAFT", "APPROVED", "SUPERSEDED"]] = None


class ProtocolOut(BaseModel):
    id: str
    project_id: str
    version_label: str
    status: str
    locked: bool
    title: str
    created_at: datetime


class TaskScoreCreate(BaseModel):
    session_id: str = Field(..., min_length=1, max_length=64)
    protocol_version_id: str = Field(..., min_length=1, max_length=64)
    task_code: str = Field(..., min_length=1, max_length=64)
    completion_status: Literal["COMPLETED", "SKIPPED", "WITHDRAWN", "TECHNICAL_FAILURE"]
    issue_recognition: Optional[int] = Field(default=None, ge=0, le=2)
    action_choice: Optional[int] = Field(default=None, ge=0, le=2)
    consequence_explanation: Optional[int] = Field(default=None, ge=0, le=2)


class TaskScoreOut(BaseModel):
    id: str
    session_id: str
    protocol_version_id: str
    task_code: str
    completion_status: str
    issue_recognition: Optional[int]
    action_choice: Optional[int]
    consequence_explanation: Optional[int]
    total_score: Optional[int]
    recorded_at: datetime


class ExportCreate(BaseModel):
    project_id: str = Field(..., min_length=1, max_length=64)
    protocol_version_id: Optional[str] = None


class CodesignCreate(BaseModel):
    project_id: str = Field(..., min_length=1, max_length=64)
    title: str = Field(..., min_length=2, max_length=160)
    theme_tag: str = Field(..., min_length=2, max_length=64)
    decision: Literal["ACCEPTED", "REJECTED", "DEFERRED"] = "DEFERRED"


class LiteratureCreate(BaseModel):
    project_id: str = Field(..., min_length=1, max_length=64)
    citation_key: str = Field(..., min_length=2, max_length=64)
    title: str = Field(..., min_length=2, max_length=240)
    claim_summary: str = Field(..., min_length=2, max_length=1000)
    verified: bool = True


class AssistantQueryIn(BaseModel):
    project_id: str = Field(..., min_length=1, max_length=64)
    question: str = Field(..., min_length=2, max_length=500)


class SandboxRunIn(BaseModel):
    project_id: str = Field(..., min_length=1, max_length=64)
    model_label: str = Field(..., min_length=2, max_length=120)
    prompt_text: str = Field(..., min_length=1, max_length=1000)
