from fastapi.testclient import TestClient
from app.main import app
from app.tests.auth_helpers import auth_headers

client = TestClient(app, headers=auth_headers())

def test_health_and_flow():
    assert client.get("/health/live").status_code == 200
    assert client.get("/health/ready").status_code == 200
    assert client.get("/api/v1/telemetry/summary").status_code == 200
    p = client.post("/api/v1/projects", json={"title": "Test Study", "owner_id": "res-01"})
    assert p.status_code == 201
    consent = client.post(
        "/api/v1/consents",
        json={"project_id": p.json()["id"], "pseudonym_code": "PS-001", "consent_version": "v1.0", "status": "GRANTED"},
    )
    assert consent.status_code == 201
    s = client.post("/api/v1/sessions", json={"project_id": p.json()["id"], "scenario": "Emotional Support"})
    assert s.status_code == 201
    r = client.post("/api/v1/ai/rag-chat", json={"query": "Check trace", "control_action": "Challenge", "top_k": 2})
    assert r.status_code == 200
