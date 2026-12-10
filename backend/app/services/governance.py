from typing import Optional
from uuid import uuid4
from sqlalchemy.orm import Session
from app.models.governance import ConsentRecord, GovernanceEvent, Project, User


def append_event(
    db: Session,
    *,
    event_type: str,
    actor_role: str,
    summary: str,
    project_id: Optional[str] = None,
    pseudonym_code: Optional[str] = None,
    correlation_id: Optional[str] = None,
) -> GovernanceEvent:
    event = GovernanceEvent(
        project_id=project_id,
        pseudonym_code=pseudonym_code,
        event_type=event_type,
        actor_role=actor_role,
        summary=summary[:255],
        correlation_id=correlation_id or str(uuid4()),
    )
    db.add(event)
    return event


def ensure_user_exists(db: Session, user_id: str, role: str) -> User:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        user = User(id=user_id, email=f"{user_id}@local.aegis", role=role, is_active=True)
        db.add(user)
        db.flush()
    return user


def create_project_record(
    db: Session,
    *,
    name: str,
    description: Optional[str],
    owner_user_id: str,
    actor_role: str,
) -> Project:
    ensure_user_exists(db, owner_user_id, actor_role)
    project = Project(name=name, description=description, owner_user_id=owner_user_id, status="PLANNED")
    db.add(project)
    db.flush()
    append_event(
        db,
        event_type="PROJECT_CREATED",
        actor_role=actor_role,
        summary=f"Created project {project.id}",
        project_id=project.id,
    )
    db.commit()
    db.refresh(project)
    return project


def record_consent(
    db: Session,
    *,
    pseudonym_code: str,
    project_id: str,
    consent_version: str,
    consent_status: str,
    actor_role: str,
) -> ConsentRecord:
    record = ConsentRecord(
        pseudonym_code=pseudonym_code,
        project_id=project_id,
        consent_version=consent_version,
        status=consent_status,
    )
    db.add(record)
    db.flush()
    append_event(
        db,
        event_type="CONSENT_RECORDED",
        actor_role=actor_role,
        summary=f"Consent {consent_status} ({consent_version})",
        project_id=project_id,
        pseudonym_code=pseudonym_code,
    )
    db.commit()
    db.refresh(record)
    return record


def has_valid_consent(db: Session, *, pseudonym_code: str, project_id: str) -> bool:
    latest = (
        db.query(ConsentRecord)
        .filter(
            ConsentRecord.pseudonym_code == pseudonym_code,
            ConsentRecord.project_id == project_id,
        )
        .order_by(ConsentRecord.recorded_at.desc())
        .first()
    )
    return bool(latest and latest.status == "GRANTED")
