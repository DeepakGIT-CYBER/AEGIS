from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.auth import get_actor_context, require_roles
from app.core.database import get_db
from app.models.governance import GovernanceEvent, Project
from app.schemas.governance import (
    ActorContext,
    ConsentCreate,
    ConsentOut,
    GovernanceEventOut,
    ProjectCreate,
    ProjectOut,
    ScoredTaskGateCheck,
)
from app.services.governance import (
    append_event,
    create_project_record,
    has_valid_consent,
    record_consent,
)

router = APIRouter(prefix="/api/v1", tags=["phase3-governance"])


@router.get("/me")
def get_current_actor(actor: ActorContext = Depends(get_actor_context)):
    return {"user_id": actor.user_id, "role": actor.role, "status": "authenticated"}


@router.post("/projects", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(require_roles("project_owner_admin", "researcher")),
):
    project = create_project_record(
        db,
        name=payload.name,
        description=payload.description,
        owner_user_id=actor.user_id,
        actor_role=actor.role,
    )
    return ProjectOut(
        id=project.id,
        name=project.name,
        description=project.description,
        owner_user_id=project.owner_user_id,
        status=project.status,
        created_at=project.created_at,
    )


@router.get("/projects", response_model=list[ProjectOut])
def list_projects(
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(
        require_roles("project_owner_admin", "researcher", "codesign_facilitator", "reviewer_supervisor")
    ),
):
    rows = db.query(Project).order_by(Project.created_at.desc()).all()
    return [
        ProjectOut(
            id=r.id,
            name=r.name,
            description=r.description,
            owner_user_id=r.owner_user_id,
            status=r.status,
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.post("/consents", response_model=ConsentOut, status_code=status.HTTP_201_CREATED)
def submit_consent(
    payload: ConsentCreate,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(require_roles("participant", "researcher", "project_owner_admin")),
):
    project = db.query(Project).filter(Project.id == payload.project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "PROJECT_NOT_FOUND", "message": "Requested project was not found."},
        )
    rec = record_consent(
        db,
        pseudonym_code=payload.pseudonym_code,
        project_id=payload.project_id,
        consent_version=payload.consent_version,
        consent_status=payload.status,
        actor_role=actor.role,
    )
    return ConsentOut(
        id=rec.id,
        pseudonym_code=rec.pseudonym_code,
        project_id=rec.project_id,
        consent_version=rec.consent_version,
        status=rec.status,
        recorded_at=rec.recorded_at,
    )


@router.post("/sessions/scored-gate-check")
def check_scored_session_gate(
    payload: ScoredTaskGateCheck,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(get_actor_context),
):
    allowed = has_valid_consent(
        db,
        pseudonym_code=payload.pseudonym_code,
        project_id=payload.project_id,
    )
    append_event(
        db,
        event_type="SCORED_GATE_CHECK",
        actor_role=actor.role,
        summary=f"Scored task gate {'ALLOWED' if allowed else 'BLOCKED'}",
        project_id=payload.project_id,
        pseudonym_code=payload.pseudonym_code,
    )
    db.commit()
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "CONSENT_REQUIRED",
                "message": "Valid GRANTED consent is required before starting a scored task.",
            },
        )
    return {"allowed": True, "pseudonym_code": payload.pseudonym_code, "project_id": payload.project_id}


@router.get("/governance/events", response_model=list[GovernanceEventOut])
def list_governance_events(
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(require_roles("project_owner_admin", "researcher", "reviewer_supervisor")),
):
    rows = db.query(GovernanceEvent).order_by(GovernanceEvent.occurred_at.desc()).limit(100).all()
    return [
        GovernanceEventOut(
            id=r.id,
            project_id=r.project_id,
            pseudonym_code=r.pseudonym_code,
            event_type=r.event_type,
            actor_role=r.actor_role,
            summary=r.summary,
            correlation_id=r.correlation_id,
            occurred_at=r.occurred_at,
        )
        for r in rows
    ]
