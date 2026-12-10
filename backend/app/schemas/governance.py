from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field


ALLOWED_ROLES = {
    "project_owner_admin",
    "researcher",
    "codesign_facilitator",
    "participant",
    "reviewer_supervisor",
    "developer_maintainer",
}


class ActorContext(BaseModel):
    user_id: str
    role: str


class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=160)
    description: Optional[str] = Field(default=None, max_length=1000)


class ProjectOut(BaseModel):
    id: str
    name: str
    description: Optional[str]
    owner_user_id: str
    status: str
    created_at: datetime


class ConsentCreate(BaseModel):
    pseudonym_code: str = Field(..., min_length=2, max_length=64)
    project_id: str = Field(..., min_length=1, max_length=64)
    consent_version: str = Field(..., min_length=1, max_length=32)
    status: Literal["GRANTED", "DECLINED", "WITHDRAWN"]


class ConsentOut(BaseModel):
    id: str
    pseudonym_code: str
    project_id: str
    consent_version: str
    status: str
    recorded_at: datetime


class ScoredTaskGateCheck(BaseModel):
    pseudonym_code: str
    project_id: str


class GovernanceEventOut(BaseModel):
    id: str
    project_id: Optional[str]
    pseudonym_code: Optional[str]
    event_type: str
    actor_role: str
    summary: str
    correlation_id: str
    occurred_at: datetime
