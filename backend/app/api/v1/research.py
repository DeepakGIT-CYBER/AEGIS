from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.auth import ActorContext, get_actor_context, require_roles
from app.core.database import get_db
from app.models.controls import ResearchSession
from app.models.governance import Project
from app.models.research import (
    CodesignProposal,
    LiteratureRecord,
    ProtocolVersion,
    SandboxModelRun,
    TaskScoreRecord,
)
from app.schemas.research import (
    AssistantQueryIn,
    CodesignCreate,
    ExportCreate,
    LiteratureCreate,
    ProtocolCreate,
    ProtocolOut,
    ProtocolPatch,
    SandboxRunIn,
    TaskScoreCreate,
    TaskScoreOut,
)
from app.services.research import (
    build_analytics_summary,
    compute_total_score,
    create_export_manifest,
    lock_protocol_if_needed,
)

router = APIRouter(prefix="/api/v1", tags=["phase5-research"])


@router.post("/protocols", response_model=ProtocolOut, status_code=status.HTTP_201_CREATED)
def create_protocol(
    payload: ProtocolCreate,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(require_roles("project_owner_admin", "researcher")),
):
    project = db.query(Project).filter(Project.id == payload.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail={"code": "PROJECT_NOT_FOUND", "message": "Project not found."})

    existing = (
        db.query(ProtocolVersion)
        .filter(
            ProtocolVersion.project_id == payload.project_id,
            ProtocolVersion.version_label == payload.version_label,
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=409,
            detail={"code": "VERSION_EXISTS", "message": "Protocol version already exists for this project."},
        )

    proto = ProtocolVersion(
        project_id=payload.project_id,
        version_label=payload.version_label,
        title=payload.title,
        status="DRAFT",
        locked=False,
    )
    db.add(proto)
    db.commit()
    db.refresh(proto)
    return ProtocolOut(
        id=proto.id,
        project_id=proto.project_id,
        version_label=proto.version_label,
        status=proto.status,
        locked=proto.locked,
        title=proto.title,
        created_at=proto.created_at,
    )


@router.patch("/protocols/{protocol_id}", response_model=ProtocolOut)
def update_protocol(
    protocol_id: str,
    payload: ProtocolPatch,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(require_roles("project_owner_admin", "researcher")),
):
    proto = db.query(ProtocolVersion).filter(ProtocolVersion.id == protocol_id).first()
    if not proto:
        raise HTTPException(status_code=404, detail={"code": "PROTOCOL_NOT_FOUND", "message": "Protocol not found."})

    has_session_usage = (
        db.query(TaskScoreRecord).filter(TaskScoreRecord.protocol_version_id == proto.id).first() is not None
    )
    if proto.locked or proto.status == "APPROVED" or has_session_usage:
        raise HTTPException(
            status_code=409,
            detail={
                "code": "PROTOCOL_IMMUTABLE",
                "message": "Approved or session-used protocol versions cannot be mutated.",
            },
        )

    if payload.title is not None:
        proto.title = payload.title
    if payload.status is not None:
        proto.status = payload.status
        lock_protocol_if_needed(db, proto)

    db.commit()
    db.refresh(proto)
    return ProtocolOut(
        id=proto.id,
        project_id=proto.project_id,
        version_label=proto.version_label,
        status=proto.status,
        locked=proto.locked,
        title=proto.title,
        created_at=proto.created_at,
    )


@router.post("/task-scores", response_model=TaskScoreOut, status_code=status.HTTP_201_CREATED)
def record_task_score(
    payload: TaskScoreCreate,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(get_actor_context),
):
    sess = db.query(ResearchSession).filter(ResearchSession.id == payload.session_id).first()
    if not sess:
        raise HTTPException(status_code=404, detail={"code": "SESSION_NOT_FOUND", "message": "Session not found."})
    proto = db.query(ProtocolVersion).filter(ProtocolVersion.id == payload.protocol_version_id).first()
    if not proto:
        raise HTTPException(status_code=404, detail={"code": "PROTOCOL_NOT_FOUND", "message": "Protocol not found."})

    total = compute_total_score(
        completion_status=payload.completion_status,
        issue_recognition=payload.issue_recognition,
        action_choice=payload.action_choice,
        consequence_explanation=payload.consequence_explanation,
    )
    rec = TaskScoreRecord(
        session_id=payload.session_id,
        protocol_version_id=payload.protocol_version_id,
        task_code=payload.task_code,
        completion_status=payload.completion_status,
        issue_recognition=payload.issue_recognition,
        action_choice=payload.action_choice,
        consequence_explanation=payload.consequence_explanation,
        total_score=total,
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return TaskScoreOut(
        id=rec.id,
        session_id=rec.session_id,
        protocol_version_id=rec.protocol_version_id,
        task_code=rec.task_code,
        completion_status=rec.completion_status,
        issue_recognition=rec.issue_recognition,
        action_choice=rec.action_choice,
        consequence_explanation=rec.consequence_explanation,
        total_score=rec.total_score,
        recorded_at=rec.recorded_at,
    )


@router.get("/analytics/summary")
def analytics_summary(
    project_id: str,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(
        require_roles("project_owner_admin", "researcher", "reviewer_supervisor")
    ),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail={"code": "PROJECT_NOT_FOUND", "message": "Project not found."})
    return build_analytics_summary(db, project_id=project_id)


@router.post("/exports")
def create_export(
    payload: ExportCreate,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(require_roles("project_owner_admin", "researcher")),
):
    project = db.query(Project).filter(Project.id == payload.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail={"code": "PROJECT_NOT_FOUND", "message": "Project not found."})
    manifest = create_export_manifest(
        db, project_id=payload.project_id, protocol_version_id=payload.protocol_version_id
    )
    return {
        "manifest_id": manifest.id,
        "project_id": manifest.project_id,
        "row_count": manifest.row_count,
        "checksum_sha256": manifest.checksum_sha256,
        "status_label": manifest.status_label,
        "created_at": manifest.created_at,
    }


@router.post("/codesign/proposals", status_code=status.HTTP_201_CREATED)
def create_codesign_proposal(
    payload: CodesignCreate,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(
        require_roles("project_owner_admin", "researcher", "codesign_facilitator")
    ),
):
    prop = CodesignProposal(
        project_id=payload.project_id,
        title=payload.title,
        theme_tag=payload.theme_tag,
        decision=payload.decision,
    )
    db.add(prop)
    db.commit()
    db.refresh(prop)
    return {"id": prop.id, "title": prop.title, "decision": prop.decision}


@router.post("/literature/records", status_code=status.HTTP_201_CREATED)
def create_literature_record(
    payload: LiteratureCreate,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(require_roles("project_owner_admin", "researcher")),
):
    lit = LiteratureRecord(
        project_id=payload.project_id,
        citation_key=payload.citation_key,
        title=payload.title,
        claim_summary=payload.claim_summary,
        verified=payload.verified,
    )
    db.add(lit)
    db.commit()
    db.refresh(lit)
    return {"id": lit.id, "citation_key": lit.citation_key, "verified": lit.verified}


@router.post("/assistant/query")
def query_research_assistant(
    payload: AssistantQueryIn,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(require_roles("project_owner_admin", "researcher", "reviewer_supervisor")),
):
    verified_refs = (
        db.query(LiteratureRecord)
        .filter(LiteratureRecord.project_id == payload.project_id, LiteratureRecord.verified.is_(True))
        .all()
    )
    return {
        "question": payload.question,
        "cited_sources": [
            {"citation_key": r.citation_key, "title": r.title, "claim_summary": r.claim_summary}
            for r in verified_refs
        ],
        "citation_count": len(verified_refs),
    }


@router.post("/sandbox/model-runs", status_code=status.HTTP_201_CREATED)
def run_sandbox_model(
    payload: SandboxRunIn,
    db: Session = Depends(get_db),
    actor: ActorContext = Depends(require_roles("project_owner_admin", "researcher", "developer_maintainer")),
):
    run = SandboxModelRun(
        project_id=payload.project_id,
        model_label=payload.model_label,
        prompt_text=payload.prompt_text,
        sandbox_output=f"[SANDBOX-ONLY:{payload.model_label}] {payload.prompt_text[:120]}",
        isolated_from_scored_sessions=True,
    )
    db.add(run)
    db.commit()
    db.refresh(run)
    return {
        "id": run.id,
        "model_label": run.model_label,
        "sandbox_output": run.sandbox_output,
        "isolated_from_scored_sessions": run.isolated_from_scored_sessions,
    }
