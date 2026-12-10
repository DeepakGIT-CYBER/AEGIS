from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from app.core.database import Base


def gen_uuid() -> str:
    return str(uuid4())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class ProtocolVersion(Base):
    __tablename__ = "protocol_versions"
    __table_args__ = (UniqueConstraint("project_id", "version_label", name="uq_proj_version"),)

    id = Column(String(36), primary_key=True, default=gen_uuid)
    project_id = Column(String(36), ForeignKey("projects.id"), nullable=False, index=True)
    version_label = Column(String(32), nullable=False)
    status = Column(String(32), nullable=False, default="DRAFT")  # DRAFT | APPROVED | SUPERSEDED
    locked = Column(Boolean, nullable=False, default=False)
    title = Column(String(160), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class TaskScoreRecord(Base):
    __tablename__ = "task_score_records"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    session_id = Column(String(36), ForeignKey("research_sessions.id"), nullable=False, index=True)
    protocol_version_id = Column(String(36), ForeignKey("protocol_versions.id"), nullable=False, index=True)
    task_code = Column(String(64), nullable=False)
    completion_status = Column(String(32), nullable=False)  # COMPLETED | SKIPPED | WITHDRAWN | TECHNICAL_FAILURE
    issue_recognition = Column(Integer, nullable=True)  # 0..2 when valid
    action_choice = Column(Integer, nullable=True)       # 0..2 when valid
    consequence_explanation = Column(Integer, nullable=True)  # 0..2 when valid
    total_score = Column(Integer, nullable=True)  # None unless all domains present and task COMPLETED
    recorded_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class ExportManifest(Base):
    __tablename__ = "export_manifests"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    project_id = Column(String(36), ForeignKey("projects.id"), nullable=False, index=True)
    protocol_version_id = Column(String(36), ForeignKey("protocol_versions.id"), nullable=True)
    row_count = Column(Integer, nullable=False)
    checksum_sha256 = Column(String(64), nullable=False)
    status_label = Column(String(32), nullable=False, default="TESTED")
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class CodesignProposal(Base):
    __tablename__ = "codesign_proposals"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    project_id = Column(String(36), ForeignKey("projects.id"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    theme_tag = Column(String(64), nullable=False)
    decision = Column(String(32), nullable=False, default="DEFERRED")  # ACCEPTED | REJECTED | DEFERRED
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class LiteratureRecord(Base):
    __tablename__ = "literature_records"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    project_id = Column(String(36), ForeignKey("projects.id"), nullable=False, index=True)
    citation_key = Column(String(64), nullable=False)
    title = Column(String(240), nullable=False)
    claim_summary = Column(Text, nullable=False)
    verified = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class SandboxModelRun(Base):
    __tablename__ = "sandbox_model_runs"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    project_id = Column(String(36), ForeignKey("projects.id"), nullable=False, index=True)
    model_label = Column(String(120), nullable=False)
    prompt_text = Column(Text, nullable=False)
    sandbox_output = Column(Text, nullable=False)
    isolated_from_scored_sessions = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
