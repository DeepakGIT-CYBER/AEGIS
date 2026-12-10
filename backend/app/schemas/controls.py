from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field


class SessionCreate(BaseModel):
    project_id: str = Field(..., min_length=1, max_length=64)
    pseudonym_code: str = Field(..., min_length=2, max_length=64)


class SessionOut(BaseModel):
    id: str
    project_id: str
    pseudonym_code: str
    state: str
    created_at: datetime
    updated_at: datetime


class SessionTransitionIn(BaseModel):
    action: Literal[
        "consent",
        "assign",
        "start",
        "pause",
        "resume",
        "complete",
        "withdraw",
        "fail",
        "challenge",
        "redirect",
        "reset",
        "report",
    ]
    note: Optional[str] = Field(default=None, max_length=255)


class BoundaryCreate(BaseModel):
    category: str = Field(..., min_length=2, max_length=64)
    priority: int = Field(default=1, ge=1, le=100)
    rule_text: str = Field(..., min_length=2, max_length=500)
    action_on_match: Literal["BLOCK", "WARN", "REDIRECT"] = "BLOCK"
    is_active: bool = True


class BoundaryOut(BaseModel):
    id: str
    session_id: str
    category: str
    priority: int
    is_active: bool
    revision_no: int
    rule_text: str
    action_on_match: str


class BoundaryEvalIn(BaseModel):
    candidate_text: str = Field(..., min_length=1, max_length=1000)


class MemoryCreate(BaseModel):
    category: str = Field(..., min_length=2, max_length=64)
    content: str = Field(..., min_length=1, max_length=1000)
    source: str = Field(default="scripted_turn", min_length=1, max_length=64)


class MemoryUpdate(BaseModel):
    content: str = Field(..., min_length=1, max_length=1000)


class MemoryOut(BaseModel):
    id: str
    session_id: str
    category: str
    source: str
    is_deleted: bool
    revision_no: int
    content: str
