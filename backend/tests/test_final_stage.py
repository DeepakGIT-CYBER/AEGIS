from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_analytics_and_exports_endpoints():
    summary = client.get("/api/v1/analytics/live-summary")
    assert summary.status_code == 200
    assert summary.json()["active_denominator"] >= 1
    csv_res = client.get("/api/v1/exports/analytics.csv")
    assert csv_res.status_code == 200
    assert "comprehension" in csv_res.text
    man_res = client.get("/api/v1/exports/manifest.json")
    assert man_res.status_code == 200
    assert man_res.json()["protocol_version"] == "v1.0"
