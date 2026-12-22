"""Small, auditable bearer-token authentication layer for AEGIS.

Users are provisioned through AEGIS_USERS_JSON in the hosting secret store.
Passwords must be PBKDF2-SHA256 hashes; plaintext passwords are rejected.
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import time
from typing import Any


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _unb64(value: str) -> bytes:
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def verify_password(password: str, encoded: str) -> bool:
    try:
        algorithm, rounds, salt, expected = encoded.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        iterations = int(rounds)
        if iterations < 200_000 or iterations > 2_000_000:
            return False
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), _unb64(salt), iterations)
        return hmac.compare_digest(_b64(actual), expected)
    except (ValueError, TypeError):
        return False


def load_users() -> dict[str, dict[str, str]]:
    raw = os.environ.get("AEGIS_USERS_JSON", "")
    if not raw:
        return {}
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise RuntimeError("AEGIS_USERS_JSON must contain valid JSON") from exc
    if not isinstance(parsed, dict):
        raise RuntimeError("AEGIS_USERS_JSON must be an object keyed by email")
    users: dict[str, dict[str, str]] = {}
    for email, item in parsed.items():
        if not isinstance(item, dict) or not item.get("password_hash"):
            raise RuntimeError(f"User {email!r} must include password_hash")
        role = str(item.get("role", "")).lower()
        if role not in {"admin", "researcher", "reviewer"}:
            raise RuntimeError(f"User {email!r} has an unsupported role")
        users[str(email).strip().lower()] = {
            "password_hash": str(item["password_hash"]),
            "role": role,
            "name": str(item.get("name") or email),
        }
    return users


def authenticate(email: str, password: str) -> dict[str, str] | None:
    user = load_users().get(email.strip().lower())
    if not user or not verify_password(password, user["password_hash"]):
        return None
    return {"email": email.strip().lower(), "role": user["role"], "name": user["name"]}


def issue_token(user: dict[str, str]) -> str:
    secret = os.environ.get("AEGIS_AUTH_SECRET", "")
    if len(secret) < 32:
        raise RuntimeError("AEGIS_AUTH_SECRET must contain at least 32 characters")
    now = int(time.time())
    payload = {
        "sub": user["email"],
        "role": user["role"],
        "name": user["name"],
        "iat": now,
        "exp": now + 8 * 60 * 60,
    }
    body = _b64(json.dumps(payload, separators=(",", ":"), sort_keys=True).encode())
    signature = hmac.new(secret.encode(), body.encode(), hashlib.sha256).digest()
    return body + "." + _b64(signature)


def verify_token(token: str) -> dict[str, Any] | None:
    secret = os.environ.get("AEGIS_AUTH_SECRET", "")
    if len(secret) < 32 or not token or "." not in token:
        return None
    body, supplied = token.rsplit(".", 1)
    expected = _b64(hmac.new(secret.encode(), body.encode(), hashlib.sha256).digest())
    if not hmac.compare_digest(supplied, expected):
        return None
    try:
        payload = json.loads(_unb64(body))
        if int(payload.get("exp", 0)) <= int(time.time()):
            return None
        if not payload.get("sub") or payload.get("role") not in {"admin", "researcher", "reviewer"}:
            return None
        return payload
    except (ValueError, TypeError, json.JSONDecodeError):
        return None
