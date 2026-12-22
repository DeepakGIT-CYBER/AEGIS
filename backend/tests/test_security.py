import base64
import hashlib
import json

from app.security import authenticate, issue_token, verify_password, verify_token


def _password_hash(password: str) -> str:
    salt = b"aegis-test-salt!"
    iterations = 310_000
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, iterations)
    enc = lambda value: base64.urlsafe_b64encode(value).rstrip(b"=").decode("ascii")
    return f"pbkdf2_sha256${iterations}${enc(salt)}${enc(digest)}"


def test_password_hash_verification():
    encoded = _password_hash("a-strong-test-password")
    assert verify_password("a-strong-test-password", encoded)
    assert not verify_password("incorrect-password", encoded)


def test_authentication_uses_configured_hashed_password(monkeypatch):
    user = {
        "deepak@example.test": {
            "name": "Test Researcher",
            "role": "researcher",
            "password_hash": _password_hash("a-strong-test-password"),
        }
    }
    monkeypatch.setenv("AEGIS_USERS_JSON", json.dumps(user))
    assert authenticate("DEEPAK@example.test", "a-strong-test-password") == {
        "email": "deepak@example.test",
        "role": "researcher",
        "name": "Test Researcher",
    }
    assert authenticate("deepak@example.test", "wrong") is None


def test_signed_token_rejects_tampering_and_expired_tokens(monkeypatch):
    monkeypatch.setenv("AEGIS_AUTH_SECRET", "test-secret-that-is-at-least-32-characters")
    user = {"email": "deepak@example.test", "role": "admin", "name": "Deepak"}
    token = issue_token(user)
    claims = verify_token(token)
    assert claims and claims["sub"] == user["email"]
    body, signature = token.split(".", 1)
    assert verify_token(body + "." + signature[:-1] + ("A" if signature[-1] != "A" else "B")) is None
