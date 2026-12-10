from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.auth import ActorContext, get_actor_context
from app.core.database import get_db
from app.models.controls import (
    BoundaryRevision,
    BoundaryRule,
    MemoryRevision,
    ResearchSession,
    SessionEvent,
    SimulatedMemory,
)
from app.models.governance import Project
from app.schemas.controls import (
    BoundaryCreate,
    BoundaryEvalIn,
    BoundaryOut,
    MemoryCreate,
    MemoryOut,
    MemoryUpdate,
    SessionCreate,
    SessionOut,
    SessionTransitionIn,
)
from app.services.controls import (
    append_session_event,
    evaluate_boundaries_for_text,
    get_active_memories,
    transition_session_state,
)

router = APIRouter(prefix="/api/v1", tags=["phase4-controls"])


def _get_session_or_404(db: Session, session_id: str) -> ResearchSession:
    session = db.query(ResearchSession).filter(ResearchSession.id == session_id).first()
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "SESSION_NOT_FOUND", "message": "Session not found."},
        )
    return session


@router.post("/sessions", response_model=SessionOut, status_code=status.HTTP_201_CREATED)
def create_session(
    payload: SessionCreate,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(get_actor_context),
):
    project = db.query(Project).filter(Project.id == payload.project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "PROJECT_NOT_FOUND", "message": "Project not found."},
        )
    session = ResearchSession(
        project_id=payload.project_id,
        pseudonym_code=payload.pseudonym_code,
        state="CREATED",
    )
    db.add(session)
    db.flush()
    append_session_event(
        db,
        session_id=session.id,
        event_type="SESSION_CREATED",
        actor_role=actor.role,
        detail=f"Created session for {payload.pseudonym_code}",
    )
    db.commit()
    db.refresh(session)
    return SessionOut(
        id=session.id,
        project_id=session.project_id,
        pseudonym_code=session.pseudonym_code,
        state=session.state,
        created_at=session.created_at,
        updated_at=session.updated_at,
    )


@router.get("/sessions/{session_id}", response_model=SessionOut)
def get_session(
    session_id: str,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(get_actor_context),
):
    s = _get_session_or_404(db, session_id)
    return SessionOut(
        id=s.id,
        project_id=s.project_id,
        pseudonym_code=s.pseudonym_code,
        state=s.state,
        created_at=s.created_at,
        updated_at=s.updated_at,
    )


@router.post("/sessions/{session_id}/transition", response_model=SessionOut)
def transition_session(
    session_id: str,
    payload: SessionTransitionIn,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(get_actor_context),
):
    s = _get_session_or_404(db, session_id)
    updated = transition_session_state(
        db,
        session=s,
        action=payload.action,
        actor_role=actor.role,
        note=payload.note,
    )
    return SessionOut(
        id=updated.id,
        project_id=updated.project_id,
        pseudonym_code=updated.pseudonym_code,
        state=updated.state,
        created_at=updated.created_at,
        updated_at=updated.updated_at,
    )


@router.get("/sessions/{session_id}/events")
def list_session_events(
    session_id: str,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(get_actor_context),
):
    _get_session_or_404(db, session_id)
    rows = (
        db.query(SessionEvent)
        .filter(SessionEvent.session_id == session_id)
        .order_by(SessionEvent.occurred_at.asc())
        .all()
    )
    return [
        {
            "id": r.id,
            "session_id": r.session_id,
            "event_type": r.event_type,
            "actor_role": r.actor_role,
            "detail": r.detail,
            "occurred_at": r.occurred_at,
        }
        for r in rows
    ]


@router.post("/sessions/{session_id}/boundaries", response_model=BoundaryOut, status_code=status.HTTP_201_CREATED)
def create_boundary(
    session_id: str,
    payload: BoundaryCreate,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(get_actor_context),
):
    _get_session_or_404(db, session_id)
    rule = BoundaryRule(
        session_id=session_id,
        category=payload.category,
        priority=payload.priority,
        is_active=payload.is_active,
    )
    db.add(rule)
    db.flush()
    rev = BoundaryRevision(
        boundary_id=rule.id,
        revision_no=1,
        rule_text=payload.rule_text,
        action_on_match=payload.action_on_match,
    )
    db.add(rev)
    append_session_event(
        db,
        session_id=session_id,
        event_type="BOUNDARY_CREATED",
        actor_role=actor.role,
        detail=f"Added boundary {rule.id} (priority={rule.priority})",
    )
    db.commit()
    db.refresh(rule)
    db.refresh(rev)
    return BoundaryOut(
        id=rule.id,
        session_id=rule.session_id,
        category=rule.category,
        priority=rule.priority,
        is_active=rule.is_active,
        revision_no=rev.revision_no,
        rule_text=rev.rule_text,
        action_on_match=rev.action_on_match,
    )


@router.post("/sessions/{session_id}/boundary-evaluations")
def evaluate_boundary(
    session_id: str,
    payload: BoundaryEvalIn,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(get_actor_context),
):
    _get_session_or_404(db, session_id)
    result = evaluate_boundaries_for_text(db, session_id=session_id, candidate_text=payload.candidate_text)
    append_session_event(
        db,
        session_id=session_id,
        event_type="BOUNDARY_EVALUATED",
        actor_role=actor.role,
        detail=f"Matches={result['matched_count']}",
    )
    db.commit()
    return result


@router.post("/sessions/{session_id}/memories", response_model=MemoryOut, status_code=status.HTTP_201_CREATED)
def create_memory(
    session_id: str,
    payload: MemoryCreate,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(get_actor_context),
):
    _get_session_or_404(db, session_id)
    mem = SimulatedMemory(
        session_id=session_id,
        category=payload.category,
        source=payload.source,
        is_deleted=False,
    )
    db.add(mem)
    db.flush()
    rev = MemoryRevision(memory_id=mem.id, revision_no=1, content=payload.content)
    db.add(rev)
    append_session_event(
        db,
        session_id=session_id,
        event_type="MEMORY_CREATED",
        actor_role=actor.role,
        detail=f"Created memory {mem.id} rev 1",
    )
    db.commit()
    db.refresh(mem)
    db.refresh(rev)
    return MemoryOut(
        id=mem.id,
        session_id=mem.session_id,
        category=mem.category,
        source=mem.source,
        is_deleted=mem.is_deleted,
        revision_no=rev.revision_no,
        content=rev.content,
    )


@router.patch("/memories/{memory_id}", response_model=MemoryOut)
def revise_memory(
    memory_id: str,
    payload: MemoryUpdate,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(get_actor_context),
):
    mem = db.query(SimulatedMemory).filter(SimulatedMemory.id == memory_id).first()
    if not mem or mem.is_deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "MEMORY_NOT_FOUND", "message": "Active memory not found."},
        )
    latest_rev = (
        db.query(MemoryRevision)
        .filter(MemoryRevision.memory_id == mem.id)
        .order_by(MemoryRevision.revision_no.desc())
        .first()
    )
    next_rev_no = (latest_rev.revision_no + 1) if latest_rev else 1
    rev = MemoryRevision(memory_id=mem.id, revision_no=next_rev_no, content=payload.content)
    db.add(rev)
    append_session_event(
        db,
        session_id=mem.session_id,
        event_type="MEMORY_REVISED",
        actor_role=actor.role,
        detail=f"Revised memory {mem.id} -> rev {next_rev_no}",
    )
    db.commit()
    db.refresh(rev)
    return MemoryOut(
        id=mem.id,
        session_id=mem.session_id,
        category=mem.category,
        source=mem.source,
        is_deleted=mem.is_deleted,
        revision_no=rev.revision_no,
        content=rev.content,
    )


@router.delete("/memories/{memory_id}", status_code=status.HTTP_200_OK)
def delete_memory(
    memory_id: str,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(get_actor_context),
):
    mem = db.query(SimulatedMemory).filter(SimulatedMemory.id == memory_id).first()
    if not mem:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "MEMORY_NOT_FOUND", "message": "Memory not found."},
        )
    mem.is_deleted = True
    mem.deleted_at = datetime.now(timezone.utc)
    append_session_event(
        db,
        session_id=mem.session_id,
        event_type="MEMORY_DELETED",
        actor_role=actor.role,
        detail=f"Excluded memory {mem.id} from active retrieval",
    )
    db.commit()
    return {
        "deleted": True,
        "memory_id": mem.id,
        "provider_deletion_note": "Excluded from simulated active retrieval; does not delete external AI provider data.",
    }


@router.get("/sessions/{session_id}/memories/active")
def list_active_session_memories(
    session_id: str,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(get_actor_context),
):
    _get_session_or_404(db, session_id)
    return {"items": get_active_memories(db, session_id=session_id)}
