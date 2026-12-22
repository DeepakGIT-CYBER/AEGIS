from fastapi.testclient import TestClient
from app.core.database import Base, engine
from app.main import app
from app.tests.auth_helpers import auth_headers

client = TestClient(app, headers=auth_headers())


def setup_function():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


def _bootstrap_project_and_session():
    res_headers = {"X-Actor-Id": "res-1", "X-Actor-Role": "researcher"}
    p_headers = {"X-Actor-Id": "p-301", "X-Actor-Role": "participant"}
    proj_id = client.post("/api/v1/projects", json={"name": "Phase 5 Study"}, headers=res_headers).json()["id"]
    client.post(
        "/api/v1/consents",
        json={"pseudonym_code": "PS-301", "project_id": proj_id, "consent_version": "v1.0", "status": "GRANTED"},
        headers=p_headers,
    )
    sid = client.post(
        "/api/v1/sessions",
        json={"project_id": proj_id, "pseudonym_code": "PS-301"},
        headers=p_headers,
    ).json()["id"]
    proto_id = client.post(
        "/api/v1/protocols",
        json={"project_id": proj_id, "version_label": "v1.0", "title": "Core Protocol"},
        headers=res_headers,
    ).json()["id"]
    return proj_id, sid, proto_id


def test_protocol_immutability_after_approval():
    res_headers = {"X-Actor-Id": "res-1", "X-Actor-Role": "researcher"}
    proj_id, _, proto_id = _bootstrap_project_and_session()

    approve_res = client.patch(
        f"/api/v1/protocols/{proto_id}",
        json={"status": "APPROVED"},
        headers=res_headers,
    )
    assert approve_res.status_code == 200
    assert approve_res.json()["locked"] is True

    mutate_res = client.patch(
        f"/api/v1/protocols/{proto_id}",
        json={"title": "Tampered Title"},
        headers=res_headers,
    )
    assert mutate_res.status_code == 409


def test_scoring_non_zero_for_withdrawn_and_analytics_denominators():
    res_headers = {"X-Actor-Id": "res-1", "X-Actor-Role": "researcher"}
    proj_id, sid, proto_id = _bootstrap_project_and_session()

    # Valid scored task: 2 + 1 + 2 = 5
    s1 = client.post(
        "/api/v1/task-scores",
        json={
            "session_id": sid,
            "protocol_version_id": proto_id,
            "task_code": "T1",
            "completion_status": "COMPLETED",
            "issue_recognition": 2,
            "action_choice": 1,
            "consequence_explanation": 2,
        },
        headers=res_headers,
    )
    assert s1.status_code == 201
    assert s1.json()["total_score"] == 5

    # Withdrawn task must NOT become 0
    s2 = client.post(
        "/api/v1/task-scores",
        json={
            "session_id": sid,
            "protocol_version_id": proto_id,
            "task_code": "T2",
            "completion_status": "WITHDRAWN",
            "issue_recognition": 0,
            "action_choice": 0,
            "consequence_explanation": 0,
        },
        headers=res_headers,
    )
    assert s2.status_code == 201
    assert s2.json()["total_score"] is None

    summary = client.get(f"/api/v1/analytics/summary?project_id={proj_id}", headers=res_headers)
    assert summary.status_code == 200
    body = summary.json()
    assert body["scored_tasks"]["numerator"] == 1
    assert body["scored_tasks"]["denominator"] == 2
    assert body["mean_total_score"] == 5.0

    exp = client.post(
        "/api/v1/exports",
        json={"project_id": proj_id, "protocol_version_id": proto_id},
        headers=res_headers,
    )
    assert exp.status_code == 200
    assert exp.json()["row_count"] == 2
