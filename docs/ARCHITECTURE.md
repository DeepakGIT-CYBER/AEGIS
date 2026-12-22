# AEGIS Architecture Notes

## Scope

This document describes the current repository-level architecture and distinguishes implemented components from work that remains to be verified. It is not a security certification or a claim that every module is production-ready.

## Current application shape

```mermaid
flowchart LR
  Browser[Browser] --> Next[Next.js / React frontend]
  Next -->|HTTP JSON| FastAPI[FastAPI backend]
  FastAPI --> SQLite[(SQLite)]
  FastAPI -. optional .-> Ollama[Ollama-compatible local model]
  FastAPI --> OpenAPI[OpenAPI / Swagger]
```

## Authentication and authorisation

The upgrade branch adds a server-side login endpoint at `/auth/login`. Accounts are provisioned through the backend-only `AEGIS_USERS_JSON` secret using PBKDF2-SHA256 password hashes. Successful login issues an HMAC-SHA256 signed bearer token with an eight-hour expiry. Every `/api/v1/*` request requires a valid token; caller-supplied actor and role headers are replaced with identity claims from the signed token. Reviewer accounts are read-only. Browser origins are restricted by `AEGIS_CORS_ORIGINS`.

This is a first security baseline, not a completed enterprise identity system. There is no external identity provider, MFA, distributed login rate limiting, token revocation list, fine-grained project-level policy, or independent penetration-test evidence yet. Keep accounts and signing secrets in the backend secret store only.

## Frontend

The Next.js application is under `frontend/`. Its main workbench is implemented in the App Router and presents dashboard, companion, memory, experiment, analytics, co-design, literature, documentation, and governance views. The public project overview is available at `/about`.

The frontend obtains its API origin from `NEXT_PUBLIC_API_BASE_URL`. This value is public by design; do not place secrets in a `NEXT_PUBLIC_*` variable.

## Backend

The FastAPI application entry point is `backend/app/main.py`. It exposes health endpoints and research-oriented API routes for projects, consent, sessions, memory, proposals, analytics, exports, and AI interaction. The API schema is exposed through FastAPI's documentation endpoints.

The current backend includes SQLite access and an optional Ollama-compatible integration. Some endpoints and responses are prototype-level. In particular, fallback text and static/example citation or guardrail metadata must not be interpreted as evidence of a verified retrieval pipeline.

## Persistence

The current database configuration is SQLite. The task-score table now includes a compatibility migration for the fields used by the analytics endpoint, but this is not a general database migration framework. A local SQLite file is not a managed, highly available database. On ephemeral hosting storage, data may be lost on restart or redeploy. Production research use requires managed persistent storage, a complete migration framework, backup automation, restore testing, and a documented retention/deletion policy. PostgreSQL support has not yet been implemented; do not configure a PostgreSQL URL and assume the current SQLite-specific SQL will work.

## Trust boundaries and security work

The repository's current implementation still requires further security work before public research use:

- replace client-supplied identity/role headers and demonstration login assumptions with server-verified authentication;
- enforce authorisation on every protected endpoint, not only in the interface;
- restrict CORS to approved origins;
- store secrets only in the hosting environment or a dedicated secret manager;
- apply input validation, rate limits, secure session handling, and audit protections;
- remove seeded personal/example records from any real research deployment;
- separate demo data from actual study records;
- add automated security tests and an independent review.

## Deployment

The current Render configuration uses separate web services for the frontend and backend. The frontend is rooted at `frontend/`; the API is rooted at `backend/`. Both services have been configured to track the repository's `master` branch. Work on `aegis-v3.1-upgrade` is therefore not automatically reflected in the live services until deployment configuration is deliberately updated or the reviewed changes are merged to the configured branch.

## Verification required for a release

A release candidate should not be called complete until the following evidence exists:

1. Frontend type-check, lint, and production build pass.
2. Backend test suite passes against a clean test database.
3. API integration tests verify expected status codes and permission boundaries.
4. Browser tests cover the key workflows at desktop and mobile sizes.
5. AI tests distinguish model-backed answers, retrieval-grounded citations, and fallback responses.
6. Database backup and restore are demonstrated.
7. Dependency and security scans are reviewed.
8. The deployed commit SHA is confirmed and public routes are smoke-tested.
