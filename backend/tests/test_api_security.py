import json

from fastapi.testclient import TestClient

from app import main
from app.security import issue_token


def _token(monkeypatch, email: str, role: str) -> str:
    monkeypatch.setenv("AEGIS_AUTH_SECRET", "test-secret-that-is-at-least-32-characters")
    return issue_token({"email": email, "role": role, "name": email})


def test_api_v1_requires_a_valid_bearer_token():
    client = TestClient(main.app)
    response = client.get("/api/v1/proposals")
    assert response.status_code == 401


def test_reviewer_can_read_but_cannot_write(tmp_path, monkeypatch):
    main.DB_PATH = str(tmp_path / "aegis-reviewer-test.db")
    token = _token(monkeypatch, "reviewer@example.test", "reviewer")
    client = TestClient(main.app)
    headers = {"Authorization": f"Bearer {token}"}
    assert client.get("/api/v1/proposals", headers=headers).status_code == 200
    response = client.post(
        "/api/v1/proposals",
        headers=headers,
        json={"title": "Blocked", "rationale": "Reviewers cannot create records"},
    )
    assert response.status_code == 403


def test_caller_cannot_spoof_actor_or_role_headers(tmp_path, monkeypatch):
    main.DB_PATH = str(tmp_path / "aegis-actor-test.db")
    token = _token(monkeypatch, "researcher@example.test", "researcher")
    client = TestClient(main.app)
    response = client.post(
        "/api/v1/projects",
        headers={
            "Authorization": f"Bearer {token}",
            "X-Actor-Id": "attacker@example.test",
            "X-Actor-Role": "admin",
        },
        json={"name": "Auth boundary test", "description": "Test signed identity"},
    )
    assert response.status_code == 201
    assert response.json()["owner_id"] == "researcher@example.test"


def test_cors_preflight_is_not_blocked_by_authentication():
    client = TestClient(main.app)
    response = client.options(
        "/api/v1/proposals",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "authorization",
        },
    )
    assert response.status_code == 200
