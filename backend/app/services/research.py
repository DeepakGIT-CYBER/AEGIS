from datetime import datetime, timezone
import hashlib
import json
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.models.research import ExportManifest, ProtocolVersion, TaskScoreRecord


def lock_protocol_if_needed(db: Session, protocol: ProtocolVersion) -> ProtocolVersion:
    if protocol.status == "APPROVED":
        protocol.locked = True
    return protocol


def compute_total_score(
    *,
    completion_status: str,
    issue_recognition: Optional[int],
    action_choice: Optional[int],
    consequence_explanation: Optional[int],
) -> Optional[int]:
    # Never convert skipped/withdrawn/failed/missing domain scores into 0
    if completion_status != "COMPLETED":
        return None
    if (
        issue_recognition is None
        or action_choice is None
        or consequence_explanation is None
    ):
        return None
    return issue_recognition + action_choice + consequence_explanation


def build_analytics_summary(db: Session, *, project_id: str) -> dict:
    records = (
        db.query(TaskScoreRecord)
        .filter(TaskScoreRecord.session_id.isnot(None))
        .all()
    )
    # Filter to score records belonging to sessions in this project via join
    from app.models.controls import ResearchSession

    project_records = (
        db.query(TaskScoreRecord)
        .join(ResearchSession, TaskScoreRecord.session_id == ResearchSession.id)
        .filter(ResearchSession.project_id == project_id)
        .all()
    )

    denominator = len(project_records)
    scored_records = [r for r in project_records if r.total_score is not None]
    numerator_scored = len(scored_records)
    non_scored_count = denominator - numerator_scored

    mean_score = (
        round(sum(r.total_score for r in scored_records) / numerator_scored, 2)
        if numerator_scored > 0
        else None
    )

    return {
        "project_id": project_id,
        "status_label": "TESTED",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "scored_tasks": {
            "numerator": numerator_scored,
            "denominator": denominator,
            "excluded_or_unscored": non_scored_count,
        },
        "mean_total_score": mean_score,
    }


def create_export_manifest(
    db: Session, *, project_id: str, protocol_version_id: Optional[str]
) -> ExportManifest:
    from app.models.controls import ResearchSession

    rows = (
        db.query(TaskScoreRecord)
        .join(ResearchSession, TaskScoreRecord.session_id == ResearchSession.id)
        .filter(ResearchSession.project_id == project_id)
        .all()
    )
    payload = [
        {
            "id": r.id,
            "session_id": r.session_id,
            "task_code": r.task_code,
            "completion_status": r.completion_status,
            "total_score": r.total_score,
        }
        for r in rows
    ]
    digest = hashlib.sha256(json.dumps(payload, sort_keys=True).encode("utf-8")).hexdigest()
    manifest = ExportManifest(
        project_id=project_id,
        protocol_version_id=protocol_version_id,
        row_count=len(rows),
        checksum_sha256=digest,
        status_label="TESTED",
    )
    db.add(manifest)
    db.commit()
    db.refresh(manifest)
    return manifest
