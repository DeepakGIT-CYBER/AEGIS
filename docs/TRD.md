# Technical Requirements Document

## 1. Technical Overview
- **Architecture summary:** Modular monolith architecture for the initial research prototype, with a web frontend, a versioned backend REST API service, domain/application services, and a relational database—avoiding premature microservices while keeping scored experimental tasks deterministic and isolated from any optional live-model sandbox.
- **Platforms:** Web application supporting current stable desktop browsers (Chrome, Edge, Firefox) and responsive modern mobile browsers, run locally on the developer's machine (`localhost`) for development/testing and deployable to a containerized environment when ready.
- **Main technical constraints:**
  - Strict zero-cost (`₹0`) local development/testing approach: use free/open-source or locally runnable tools without requiring paid cloud hosting or paid APIs for core functionality.
  - Strict alignment with `PRD.md` (`FR-001`–`FR-022`, `NFR-001`–`NFR-012`), immutability of protocol/rubric/scenario versions used by sessions, separation of direct identity data from pseudonymous research data, and append-only event/audit records.

## 2. Technology Stack
- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, and Lucide icons (with optional `recharts`, `axios`, `zod`, `react-hook-form`, `@hookform/resolvers` as needed).
  - *Reason:* Supports structured multi-module navigation, strict TypeScript typing, accessible UI components, and responsive researcher/participant views.
  - *Rejected alternatives:* Unstructured ad-hoc scripts or untyped plain JS bundles.
- **Backend:** FastAPI (Python) with Pydantic validation.
  - *Reason:* Clean REST API routing, typed schemas, deterministic domain service separation, and straightforward testability with `pytest`.
  - *Rejected alternatives:* Over-engineered microservice splits for an initial research prototype.
- **Database:** Relational SQL database via SQLAlchemy ORM and Alembic migrations (PostgreSQL in containerized/production topology; SQLite or local relational DB supported where appropriate for zero-cost local setup without external server overhead if desired).
  - *Reason:* Enforces foreign keys, uniqueness, state constraints, transactional updates, and versioned migrations.
  - *Rejected alternatives:* Unstructured flat-file stores without relational integrity or schema migrations.
- **Authentication:** Server-side authentication and role-based access control (RBAC) across project/researcher/participant/facilitator/reviewer/maintainer roles.
  - *Reason:* Enforces server-side authorization, object-level access checks, and separation of identity from pseudonymous research records.
  - *Rejected alternatives:* Client-side-only role checks or hidden UI buttons without server enforcement.
- **File storage:** Controlled export generation (with export manifests and checksums) and local/configured storage paths outside executable web roots.
  - *Reason:* Supports auditable, de-identified exports and provenance tracking without exposing sensitive or executable paths.
  - *Rejected alternatives:* Uncontrolled public file dumps or exports without manifests.
- **Hosting:** Local `localhost` services during development/testing; Docker Compose / reverse-proxy topology for containerized or production-like environments.
  - *Reason:* Enables free local iteration first and reproducible containerized environments later once approved.
  - *Rejected alternatives:* Paid cloud hosting required during initial local build.
- **Analytics:** Server-computed descriptive analytics and data-quality checks returning explicit numerators, denominators, applied filters, and data freshness timestamps.
  - *Reason:* Prevents misleading percentages, missing-data distortion, or unqualified causal claims.
  - *Rejected alternatives:* Third-party behavioral trackers or fabricated sample metrics.
- **Testing:** `pytest` (unit, integration, and API tests with `HTTPX` / `TestClient`), frontend component/lint/type checks, and Playwright for end-to-end journeys.
  - *Reason:* Verifies state transitions, boundary evaluation, memory revision/deletion retrieval checks, authorization rules, and critical user flows.
  - *Rejected alternatives:* Relying solely on manual clicks or unverified coverage numbers.

## 3. System Architecture
- **Client responsibilities:** Render role-aware researcher/participant interfaces, validate inputs client-side (while treating server validation as authoritative), display explicit loading/empty/error/success states, and pass correlation/request IDs without putting sensitive content in URLs.
- **Server responsibilities:** Handle HTTP routing, authentication/RBAC, Pydantic schema validation, domain orchestration (protocols, sessions, boundaries, simulated memory, interaction state machine, scoring, events, analytics, governance, exports), transactional DB writes, and structured logging with redaction.
- **Database responsibilities:** Store versioned protocols/conditions/scenarios/tasks/rubrics, consent/identity/assignment/session records, append-only events, versioned memory/boundary revisions, task scores, and governance/export manifests with relational constraints.
- **External service responsibilities:** None required for scored experimental tasks (which use deterministic scripts); any optional model evaluation sandbox stays isolated from scored session event streams and respects approved data/privacy rules.

## 4. APIs and Integrations
- **Versioned REST API (`/api/v1` + health endpoints):**
  - *Purpose:* Health/readiness (`GET /health/live`, `GET /health/ready`), auth/session (`POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /api/v1/me`), projects and immutable protocol versions, sessions and interaction controls (`start`, `pause`, `resume`, `withdraw`, `advance`, `challenge`, `redirect`, `report`), boundaries and boundary evaluations, simulated memories and revisions/deletions, task scoring, analytics summaries, exports/manifests, co-design, literature, and isolated sandbox runs.
  - *Data sent and received:* JSON payloads with ISO-8601 UTC timestamps and structured error objects (`code`, `message`, `request_id`, `details`).
  - *Authentication method:* Server-verified sessions/credentials with role and object-level permission checks (returning `401` when unauthenticated, `403` when unauthorized, `409` on state/version conflicts, `422` on schema validation errors).
  - *Rate or usage limits:* Rate limits on sensitive/heavy endpoints (such as login, export, report, and expensive analytics) plus JSON size and nesting depth validation.
  - *Failure handling:* Reject invalid state transitions with `409`, unknown rule types or out-of-range inputs with validation errors, and return safe non-disclosing error messages without stack traces, SQL, or secrets.

## 5. Security and Privacy
- **Authentication and authorisation:** Server-enforced RBAC and object-level ownership/session checks on every lookup and mutation to prevent IDOR; no trust in client-only checks.
- **Input validation:** Strict Pydantic schema validation on all inputs, allowlisted rule types/event payloads, and safe parameterized ORM queries.
- **Secrets management:** Store secrets and environment settings in local environment variables / `.env` files (ignored by Git via `.gitignore`); never commit secrets or paste credentials into chat.
- **Sensitive data handling:** Separate direct identity records from pseudonymous research data, redact sensitive free text from events/logs, and never imply that AEGIS simulated-memory deletion deletes external AI provider data.
- **Abuse prevention:** Rate limiting on auth/export/report/analytics endpoints, payload size/depth limits, and audit logging of privileged actions without logging raw sensitive disclosures.

## 6. Performance Requirements
- **Expected usage:** Local single-user/small-team research and testing workflows scaling to multi-session evaluation runs.
- **Loading targets:** Provisional target of `< 500 ms` p95 API response for ordinary non-analytic requests at 25 concurrent users in the defined test environment (re-baselined once environment metrics are measured).
- **Caching approach:** Compute descriptive analytics with explicit denominators and freshness timestamps; avoid stale unlabelled data or premature complexity.
- **Media optimisation:** Lightweight UI assets, structured tables/summaries, and clean vector/stroke icons.

## 7. Testing and Quality
- **Unit tests:** Test deterministic boundary evaluation and conflict resolution, memory revision/retrieval exclusion, session state machine transitions, and rubric scoring validation using `pytest`.
- **Integration tests:** Test service orchestration, database transactions, constraints, and append-only event/audit persistence.
- **API tests:** Verify status codes (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `422`, `429`), schema validation, and negative authorization checks.
- **End-to-end & accessibility tests:** Verify consent gating, pause/resume/withdrawal, boundary/memory controls, scoring, and exports with Playwright plus keyboard/focus/contrast/zoom checks.

## 8. Development and Deployment
- **Environments:** Local development (`dev`), automated test (`test`), staging (`staging`), and production/research (`production`) with synthetic/approved test data only during development.
- **Environment variables:** `APP_ENV`, `DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS`, `COOKIE_SECURE`, `LOG_LEVEL`, `EXPORT_STORAGE_PATH`, `RETENTION_POLICY_VERSION` (with safe non-secret placeholders in `.env.example`).
- **CI checks:** Automated unit/integration/API tests, frontend lint/typecheck/build, migration checks, and secret/dependency checks.
- **Deployment approach:** Start locally on the developer machine first (`₹0` cost), then use Docker Compose / reverse-proxy topology with TLS, backups, restore drills, and incident procedures only when moving to a deployed environment.

## 9. Technical Risks and Open Questions
- **Risks:**
  - Mutating a protocol, rubric, scenario, or task version already referenced by a session could break reproducibility—enforce immutability on used versions.
  - Silent conversion of skipped/withdrawn/missing/failed tasks into `0` scores or mixing sandbox model runs into scored experimental sessions would corrupt research validity—keep statuses explicit and sandboxes isolated.
  - Local disk space limits during dependency installation or database/log growth—verify free disk space and keep local setup clean.
- **Open Questions:**
  - Confirm final database choice for local `₹0` runs (e.g., local SQLite/Postgres setup) and exact production/deployment hosting target (`OD-09`, `OD-10`, `OD-12`, `OD-14`).
  - Confirm whether AI Research Assistant, literature ingestion, and model sandbox are in MVP scope (`OD-11`).
```[cite: 4]

---

Once you paste that into `TRD.md` and save it, let me know if you approve this `TRD.md` so we can move on to **File 3 of 6: `APP-FLOW.md`**[cite: 2, 4].