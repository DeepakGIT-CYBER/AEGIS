#!/usr/bin/env python3
"""Generate AEGIS auth secrets locally; nothing is written to the repository."""
from __future__ import annotations

import argparse
import base64
import getpass
import hashlib
import json
import secrets


def hash_password(password: str, iterations: int = 310_000) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
    enc = lambda value: base64.urlsafe_b64encode(value).rstrip(b"=").decode("ascii")
    return f"pbkdf2_sha256${iterations}${enc(salt)}${enc(digest)}"


def main() -> None:
    parser = argparse.ArgumentParser(description="Create a password hash and signing secret for AEGIS.")
    parser.add_argument("--email", required=True, help="Account email")
    parser.add_argument("--name", required=True, help="Display name")
    parser.add_argument("--role", choices=("admin", "researcher", "reviewer"), default="admin")
    parser.add_argument("--cors-origin", default="https://aegis-web-ienf.onrender.com")
    args = parser.parse_args()

    password = getpass.getpass("New account password (hidden): ")
    confirm = getpass.getpass("Confirm password: ")
    if len(password) < 14 or password != confirm:
        raise SystemExit("Passwords must match and contain at least 14 characters.")

    users = {
        args.email.strip().lower(): {
            "name": args.name.strip(),
            "role": args.role,
            "password_hash": hash_password(password),
        }
    }
    print("\nAdd these values to the backend service environment settings. Do not commit them.\n")
    print("AEGIS_USERS_JSON=" + json.dumps(users, separators=(",", ":")))
    print("AEGIS_AUTH_SECRET=" + secrets.token_urlsafe(48))
    print("AEGIS_CORS_ORIGINS=" + args.cors_origin.strip())
    print("AEGIS_DB_PATH=/var/data/aegis.db  # only when a persistent disk is mounted at /var/data")


if __name__ == "__main__":
    main()
