"""AEGIS authentication: legacy provisioned accounts plus Supabase Auth registration.

Public registrations are always assigned the least-privileged reviewer role.
Only the Supabase anon/public key is used here; never put a service-role key in
the frontend or in this service's public configuration.
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import re
import time
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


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


def _supabase_config() -> tuple[str, str]:
    base_url = os.environ.get("AEGIS_SUPABASE_URL", "").strip().rstrip("/")
    anon_key = os.environ.get("AEGIS_SUPABASE_ANON_KEY", "").strip()
    if not base_url or not anon_key:
        raise RuntimeError(
            "Evaluator registration is not configured. Set AEGIS_SUPABASE_URL "
            "and AEGIS_SUPABASE_ANON_KEY on the backend."
        )
    if not base_url.startswith("https://"):
        raise RuntimeError("AEGIS_SUPABASE_URL must use HTTPS")
    return base_url, anon_key


def _supabase_auth(path: str, payload: dict[str, Any]) -> dict[str, Any] | None:
    base_url, anon_key = _supabase_config()
    body = json.dumps(payload).encode("utf-8")
    request = Request(
        f"{base_url}/auth/v1/{path}",
        data=body,
        headers={"apikey": anon_key, "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urlopen(request, timeout=12) as response:
            result = json.loads(response.read().decode("utf-8"))
            return result if isinstance(result, dict) else None
    except HTTPError as exc:
        # Do not disclose whether an email is already registered.
        if path == "signup":
            raise ValueError(
                "Unable to create this account. Check the details, use a password "
                "of at least 12 characters, or try signing in."
            ) from exc
        return None
    except (URLError, TimeoutError, OSError, json.JSONDecodeError) as exc:
        raise RuntimeError("The account service is temporarily unavailable. Please try again.") from exc


def register_user(email: str, password: str, name: str) -> dict[str, Any]:
    normalized_email = email.strip().lower()
    clean_name = " ".join(name.strip().split())
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", normalized_email):
        raise ValueError("Enter a valid email address.")
    if len(password) < 12 or len(password) > 128:
        raise ValueError("Use a password between 12 and 128 characters.")
    if len(clean_name) < 2 or len(clean_name) > 80:
        raise ValueError("Enter your name (2–80 characters).")
    if normalized_email in load_users():
        raise ValueError(
            "Unable to create this account. Check the details, use a password "
            "of at least 12 characters, or try signing in."
        )
    result = _supabase_auth(
        "signup",
        {"email": normalized_email, "password": password, "data": {"full_name": clean_name}},
    )
    if not isinstance(result, dict):
        raise ValueError(
            "Unable to create this account. Check the details, use a password "
            "of at least 12 characters, or try signing in."
        )
    user = result.get("user") or result
    if not isinstance(user, dict) or not user.get("email"):
        raise ValueError(
            "Unable to create this account. Check the details, use a password "
            "of at least 12 characters, or try signing in."
        )
    confirmed = bool(
        result.get("session")
        or user.get("email_confirmed_at")
        or user.get("confirmed_at")
    )
    return {
        "email": normalized_email,
        "name": clean_name,
        "role": "reviewer",
        "confirmed": confirmed,
    }


def authenticate(email: str, password: str) -> dict[str, str] | None:
    normalized_email = email.strip().lower()
    provisioned = load_users().get(normalized_email)
    if provisioned:
        if not verify_password(password, provisioned["password_hash"]):
            return None
        return {"email": normalized_email, "role": provisioned["role"], "name": provisioned["name"]}

    result = _supabase_auth(
        "token?grant_type=password",
        {"email": normalized_email, "password": password},
    )
    if not result or not isinstance(result.get("user"), dict):
        return None
    user = result["user"]
    metadata = user.get("user_metadata") or {}
    return {
        "email": str(user.get("email") or normalized_email).strip().lower(),
        "role": "reviewer",
        "name": str(metadata.get("full_name") or user.get("email") or normalized_email),
    }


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
