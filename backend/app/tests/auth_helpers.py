import os

from app.security import issue_token

os.environ.setdefault("AEGIS_AUTH_SECRET", "aegis-test-only-secret-key-with-more-than-32-characters")


def auth_headers(email: str = "researcher@example.test", role: str = "researcher") -> dict[str, str]:
    token = issue_token({"email": email, "role": role, "name": email})
    return {"Authorization": f"Bearer {token}"}
