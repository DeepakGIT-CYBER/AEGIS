from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, String, Text, UniqueConstraint
from app.core.database import Base


def gen_uuid() -> str:
    return str(uuid4())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    role = Column(String(64), nullable=False, default="researcher")
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class Project(Base):
    __tablename__ = "projects"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    name = Column(String(160), nullable=False)
    description = Column(Text, nullable=True)
    owner_user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    status = Column(String(32), nullable=False, default="PLANNED")
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class ConsentRecord(Base):
    __tablename__ = "consent_records"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    pseudonym_code = Column(String(64), nullable=False, index=True)
    project_id = Column(String(36), ForeignKey("projects.id"), nullable=False)
    consent_version = Column(String(32), nullable=False)
    status = Column(String(32), nullable=False)  # GRANTED | DECLINED | WITHDRAWN
    recorded_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class IdentityLink(Base):
    __tablename__ = "identity_links"
    __table_args__ = (UniqueConstraint("project_id", "pseudonym_code", name="uq_project_pseudonym"),)

    id = Column(String(36), primary_key=True, default=gen_uuid)
    project_id = Column(String(36), ForeignKey("projects.id"), nullable=False)
    pseudonym_code = Column(String(64), nullable=False)
    identity_reference = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class GovernanceEvent(Base):
    __tablename__ = "governance_events"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    project_id = Column(String(36), ForeignKey("projects.id"), nullable=True)
    pseudonym_code = Column(String(64), nullable=True, index=True)
    event_type = Column(String(64), nullable=False)
    actor_role = Column(String(64), nullable=False)
    summary = Column(String(255), nullable=False)
    correlation_id = Column(String(64), nullable=False)
    occurred_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
