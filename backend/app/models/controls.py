from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from app.core.database import Base


def gen_uuid() -> str:
    return str(uuid4())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class ResearchSession(Base):
    __tablename__ = "research_sessions"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    project_id = Column(String(36), ForeignKey("projects.id"), nullable=False, index=True)
    pseudonym_code = Column(String(64), nullable=False, index=True)
    state = Column(String(32), nullable=False, default="CREATED")
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class SessionEvent(Base):
    __tablename__ = "session_events"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    session_id = Column(String(36), ForeignKey("research_sessions.id"), nullable=False, index=True)
    event_type = Column(String(64), nullable=False)
    actor_role = Column(String(64), nullable=False)
    detail = Column(String(255), nullable=False)
    occurred_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class BoundaryRule(Base):
    __tablename__ = "boundary_rules"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    session_id = Column(String(36), ForeignKey("research_sessions.id"), nullable=False, index=True)
    category = Column(String(64), nullable=False)
    priority = Column(Integer, nullable=False, default=1)  # higher number = higher priority
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class BoundaryRevision(Base):
    __tablename__ = "boundary_revisions"
    __table_args__ = (UniqueConstraint("boundary_id", "revision_no", name="uq_boundary_rev"),)

    id = Column(String(36), primary_key=True, default=gen_uuid)
    boundary_id = Column(String(36), ForeignKey("boundary_rules.id"), nullable=False, index=True)
    revision_no = Column(Integer, nullable=False)
    rule_text = Column(Text, nullable=False)
    action_on_match = Column(String(32), nullable=False, default="BLOCK")  # BLOCK | WARN | REDIRECT
    changed_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class SimulatedMemory(Base):
    __tablename__ = "simulated_memories"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    session_id = Column(String(36), ForeignKey("research_sessions.id"), nullable=False, index=True)
    category = Column(String(64), nullable=False)
    source = Column(String(64), nullable=False, default="scripted_turn")
    is_deleted = Column(Boolean, nullable=False, default=False)
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class MemoryRevision(Base):
    __tablename__ = "memory_revisions"
    __table_args__ = (UniqueConstraint("memory_id", "revision_no", name="uq_memory_rev"),)

    id = Column(String(36), primary_key=True, default=gen_uuid)
    memory_id = Column(String(36), ForeignKey("simulated_memories.id"), nullable=False, index=True)
    revision_no = Column(Integer, nullable=False)
    content = Column(Text, nullable=False)
    changed_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
