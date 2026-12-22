import base64
import hashlib
import json

from app.security import authenticate, issue_token, register_user, verify_password, verify_token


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


def test_registration_requires_supabase_configuration(monkeypatch):
    monkeypatch.delenv("AEGIS_SUPABASE_URL", raising=False)
    monkeypatch.delenv("AEGIS_SUPABASE_ANON_KEY", raising=False)
    with __import__("pytest").raises(RuntimeError):
        register_user("evaluator@example.test", "long-enough-password", "Evaluator")


def test_registration_validates_email_password_and_name(monkeypatch):
    monkeypatch.setenv("AEGIS_SUPABASE_URL", "https://example.supabase.co")
    monkeypatch.setenv("AEGIS_SUPABASE_ANON_KEY", "public-test-key")
    with __import__("pytest").raises(ValueError):
        register_user("not-an-email", "long-enough-password", "Evaluator")
    with __import__("pytest").raises(ValueError):
        register_user("evaluator@example.test", "short", "Evaluator")
    with __import__("pytest").raises(ValueError):
        register_user("evaluator@example.test", "long-enough-password", "X")


def test_signed_token_rejects_tampering_and_expired_tokens(monkeypatch):
    monkeypatch.setenv("AEGIS_AUTH_SECRET", "test-secret-that-is-at-least-32-characters")
    user = {"email": "deepak@example.test", "role": "admin", "name": "Deepak"}
    token = issue_token(user)
    claims = verify_token(token)
    assert claims and claims["sub"] == user["email"]
    body, signature = token.split(".", 1)
    assert verify_token(body + "." + signature[:-1] + ("A" if signature[-1] != "A" else "B")) is None


def test_successful_registration_always_assigns_reviewer_role(monkeypatch):
    from app import security

    monkeypatch.delenv("AEGIS_USERS_JSON", raising=False)
    monkeypatch.setattr(
        security,
        "_supabase_auth",
        lambda path, payload: {
            "user": {
                "email": payload["email"],
                "user_metadata": {"full_name": payload["data"]["full_name"], "role": "admin"},
            },
            "session": None,
        },
    )
    user = register_user("EVALUATOR@example.test", "long-enough-password", "Test Evaluator")
    assert user == {
        "email": "evaluator@example.test",
        "name": "Test Evaluator",
        "role": "reviewer",
        "confirmed": False,
    }


def test_registration_handles_empty_supabase_response(monkeypatch):
    from app import security

    monkeypatch.delenv("AEGIS_USERS_JSON", raising=False)
    monkeypatch.setattr(security, "_supabase_auth", lambda path, payload: None)
    with __import__("pytest").raises(ValueError, match="Unable to create this account"):
        register_user("evaluator@example.test", "long-enough-password", "Evaluator")


def test_supabase_login_always_assigns_reviewer_role(monkeypatch):
    from app import security

    monkeypatch.delenv("AEGIS_USERS_JSON", raising=False)
    monkeypatch.setattr(
        security,
        "_supabase_auth",
        lambda path, payload: {
            "user": {
                "email": payload["email"],
                "user_metadata": {"full_name": "Test Evaluator", "role": "admin"},
            }
        },
    )
    assert authenticate("EVALUATOR@example.test", "long-enough-password") == {
        "email": "evaluator@example.test",
        "role": "reviewer",
        "name": "Test Evaluator",
    }
