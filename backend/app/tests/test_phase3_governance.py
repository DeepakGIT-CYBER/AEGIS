from fastapi.testclient import TestClient
from app.core.database import Base, engine
from app.main import app
from app.tests.auth_helpers import auth_headers

client = TestClient(app, headers=auth_headers())


def setup_function():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


def test_unauthenticated_rejected():
    res = TestClient(app).get("/api/v1/projects")
    assert res.status_code == 401


def test_participant_cannot_create_project():
    res = client.post(
        "/api/v1/projects",
        json={"name": "Unauthorized Study"},
        headers=auth_headers("reviewer@example.test", "reviewer"),
    )
    assert res.status_code == 403


def test_consent_gates_scored_task_and_records_events():
    res_proj = client.post(
        "/api/v1/projects",
        json={"name": "AEGIS Study 01", "description": "Baseline study"},
        headers={"X-Actor-Id": "res-01", "X-Actor-Role": "researcher"},
    )
    assert res_proj.status_code == 201
    project_id = res_proj.json()["id"]

    session_without_consent = client.post(
        "/api/v1/sessions",
        json={"project_id": project_id, "pseudonym_code": "PS-101"},
    )
    assert session_without_consent.status_code == 403

    res_blocked = client.post(
        "/api/v1/sessions/scored-gate-check",
        json={"pseudonym_code": "PS-101", "project_id": project_id},
        headers={"X-Actor-Id": "p-101", "X-Actor-Role": "participant"},
    )
    assert res_blocked.status_code == 403

    res_consent = client.post(
        "/api/v1/consents",
        json={
            "pseudonym_code": "PS-101",
            "project_id": project_id,
            "consent_version": "v1.0",
            "status": "GRANTED",
        },
        headers={"X-Actor-Id": "p-101", "X-Actor-Role": "participant"},
    )
    assert res_consent.status_code == 201

    res_allowed = client.post(
        "/api/v1/sessions/scored-gate-check",
        json={"pseudonym_code": "PS-101", "project_id": project_id},
        headers={"X-Actor-Id": "p-101", "X-Actor-Role": "participant"},
    )
    assert res_allowed.status_code == 200
    assert res_allowed.json()["allowed"] is True

    res_events = client.get(
        "/api/v1/governance/events",
        headers={"X-Actor-Id": "res-01", "X-Actor-Role": "researcher"},
    )
    assert res_events.status_code == 200
    assert len(res_events.json()) >= 4
