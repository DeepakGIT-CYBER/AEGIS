from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.models.controls import (
    BoundaryRevision,
    BoundaryRule,
    MemoryRevision,
    ResearchSession,
    SessionEvent,
    SimulatedMemory,
)
from app.services.governance import has_valid_consent

TERMINAL_STATES = {"COMPLETED", "WITHDRAWN", "TECHNICAL_FAILURE"}

ALLOWED_TRANSITIONS: dict[str, dict[str, str]] = {
    "CREATED": {"consent": "CONSENTED", "withdraw": "WITHDRAWN", "fail": "TECHNICAL_FAILURE"},
    "CONSENTED": {"assign": "ASSIGNED", "withdraw": "WITHDRAWN", "fail": "TECHNICAL_FAILURE"},
    "ASSIGNED": {"start": "IN_PROGRESS", "withdraw": "WITHDRAWN", "fail": "TECHNICAL_FAILURE"},
    "IN_PROGRESS": {
        "pause": "PAUSED",
        "complete": "COMPLETED",
        "withdraw": "WITHDRAWN",
        "fail": "TECHNICAL_FAILURE",
        "challenge": "IN_PROGRESS",
        "redirect": "IN_PROGRESS",
        "reset": "IN_PROGRESS",
        "report": "IN_PROGRESS",
    },
    "PAUSED": {
        "resume": "IN_PROGRESS",
        "withdraw": "WITHDRAWN",
        "fail": "TECHNICAL_FAILURE",
    },
}


def append_session_event(
    db: Session,
    *,
    session_id: str,
    event_type: str,
    actor_role: str,
    detail: str,
) -> None:
    db.add(
        SessionEvent(
            session_id=session_id,
            event_type=event_type,
            actor_role=actor_role,
            detail=detail[:255],
        )
    )


def transition_session_state(
    db: Session,
    *,
    session: ResearchSession,
    action: str,
    actor_role: str,
    note: str | None = None,
) -> ResearchSession:
    if session.state in TERMINAL_STATES:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "TERMINAL_STATE_LOCKED",
                "message": f"Session in terminal state {session.state} cannot be transitioned or resumed.",
            },
        )

    if action == "start" and not has_valid_consent(
        db, pseudonym_code=session.pseudonym_code, project_id=session.project_id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "CONSENT_REQUIRED",
                "message": "Valid GRANTED consent is required before starting a session.",
            },
        )

    allowed_map = ALLOWED_TRANSITIONS.get(session.state, {})
    if action not in allowed_map:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "INVALID_TRANSITION",
                "message": f"Action '{action}' is not allowed from state '{session.state}'.",
            },
        )

    next_state = allowed_map[action]
    prev_state = session.state
    session.state = next_state
    session.updated_at = datetime.now(timezone.utc)

    detail = f"{prev_state} -> {next_state} via {action}" + (f" ({note})" if note else "")
    append_session_event(
        db,
        session_id=session.id,
        event_type=f"STATE_{action.upper()}",
        actor_role=actor_role,
        detail=detail,
    )
    db.commit()
    db.refresh(session)
    return session


def evaluate_boundaries_for_text(db: Session, *, session_id: str, candidate_text: str) -> dict:
    rules = (
        db.query(BoundaryRule)
        .filter(BoundaryRule.session_id == session_id, BoundaryRule.is_active.is_(True))
        .order_by(BoundaryRule.priority.desc(), BoundaryRule.created_at.asc())
        .all()
    )
    lowered = candidate_text.lower()
    matched = []
    for rule in rules:
        latest_rev = (
            db.query(BoundaryRevision)
            .filter(BoundaryRevision.boundary_id == rule.id)
            .order_by(BoundaryRevision.revision_no.desc())
            .first()
        )
        if not latest_rev:
            continue
        keywords = [k.strip().lower() for k in latest_rev.rule_text.split(",") if k.strip()]
        if any(kw in lowered for kw in keywords):
            matched.append(
                {
                    "boundary_id": rule.id,
                    "category": rule.category,
                    "priority": rule.priority,
                    "action": latest_rev.action_on_match,
                    "rule_text": latest_rev.rule_text,
                }
            )

    winning = matched[0] if matched else None
    return {
        "matched_count": len(matched),
        "winning_boundary": winning,
        "matches": matched,
    }


def get_active_memories(db: Session, *, session_id: str) -> list[dict]:
    memories = (
        db.query(SimulatedMemory)
        .filter(SimulatedMemory.session_id == session_id, SimulatedMemory.is_deleted.is_(False))
        .order_by(SimulatedMemory.created_at.asc())
        .all()
    )
    active = []
    for mem in memories:
        latest_rev = (
            db.query(MemoryRevision)
            .filter(MemoryRevision.memory_id == mem.id)
            .order_by(MemoryRevision.revision_no.desc())
            .first()
        )
        if latest_rev:
            active.append(
                {
                    "id": mem.id,
                    "session_id": mem.session_id,
                    "category": mem.category,
                    "source": mem.source,
                    "is_deleted": mem.is_deleted,
                    "revision_no": latest_rev.revision_no,
                    "content": latest_rev.content,
                }
            )
    return active
