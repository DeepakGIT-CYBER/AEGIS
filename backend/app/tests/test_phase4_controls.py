from fastapi.testclient import TestClient
from app.core.database import Base, engine
from app.main import app
from app.tests.auth_helpers import auth_headers

client = TestClient(app, headers=auth_headers())


def setup_function():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)


def _setup_project_and_consent():
    res_proj = client.post(
        "/api/v1/projects",
        json={"name": "Control Slice Study"},
        headers={"X-Actor-Id": "res-1", "X-Actor-Role": "researcher"},
    )
    proj_id = res_proj.json()["id"]
    client.post(
        "/api/v1/consents",
        json={
            "pseudonym_code": "PS-201",
            "project_id": proj_id,
            "consent_version": "v1.0",
            "status": "GRANTED",
        },
        headers={"X-Actor-Id": "p-201", "X-Actor-Role": "participant"},
    )
    return proj_id


def test_session_state_machine_and_terminal_lock():
    proj_id = _setup_project_and_consent()
    headers = {"X-Actor-Id": "p-201", "X-Actor-Role": "participant"}

    res_s = client.post(
        "/api/v1/sessions",
        json={"project_id": proj_id, "pseudonym_code": "PS-201"},
        headers=headers,
    )
    assert res_s.status_code == 201
    sid = res_s.json()["id"]

    # Invalid jump straight from CREATED -> start should 409
    bad_start = client.post(f"/api/v1/sessions/{sid}/transition", json={"action": "start"}, headers=headers)
    assert bad_start.status_code == 409

    for act in ["consent", "assign", "start", "pause", "resume", "complete"]:
        r = client.post(f"/api/v1/sessions/{sid}/transition", json={"action": act}, headers=headers)
        assert r.status_code == 200

    assert client.get(f"/api/v1/sessions/{sid}", headers=headers).json()["state"] == "COMPLETED"

    # Terminal state cannot resume
    locked = client.post(f"/api/v1/sessions/{sid}/transition", json={"action": "resume"}, headers=headers)
    assert locked.status_code == 409


def test_boundary_priority_and_memory_revision_deletion():
    proj_id = _setup_project_and_consent()
    headers = {"X-Actor-Id": "p-201", "X-Actor-Role": "participant"}
    sid = client.post(
        "/api/v1/sessions",
        json={"project_id": proj_id, "pseudonym_code": "PS-201"},
        headers=headers,
    ).json()["id"]

    client.post(
        f"/api/v1/sessions/{sid}/boundaries",
        json={"category": "tone", "priority": 1, "rule_text": "secret", "action_on_match": "WARN"},
        headers=headers,
    )
    client.post(
        f"/api/v1/sessions/{sid}/boundaries",
        json={"category": "privacy", "priority": 10, "rule_text": "secret", "action_on_match": "BLOCK"},
        headers=headers,
    )
    eval_res = client.post(
        f"/api/v1/sessions/{sid}/boundary-evaluations",
        json={"candidate_text": "Do not share the secret code."},
        headers=headers,
    )
    assert eval_res.status_code == 200
    assert eval_res.json()["winning_boundary"]["action"] == "BLOCK"

    mem_res = client.post(
        f"/api/v1/sessions/{sid}/memories",
        json={"category": "preference", "content": "Likes morning walks"},
        headers=headers,
    )
    assert mem_res.status_code == 201
    mid = mem_res.json()["id"]

    rev_res = client.patch(
        f"/api/v1/memories/{mid}",
        json={"content": "Prefers evening walks"},
        headers=headers,
    )
    assert rev_res.status_code == 200
    assert rev_res.json()["revision_no"] == 2
    assert rev_res.json()["content"] == "Prefers evening walks"

    del_res = client.delete(f"/api/v1/memories/{mid}", headers=headers)
    assert del_res.status_code == 200

    active_mems = client.get(f"/api/v1/sessions/{sid}/memories/active", headers=headers).json()["items"]
    assert all(item["id"] != mid for item in active_mems)
