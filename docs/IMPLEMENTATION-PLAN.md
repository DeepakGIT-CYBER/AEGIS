# Implementation Plan

## 1. Current Project State
- **Existing code:** None yet (`AEGIS` workspace folder with `docs/` planning files).
- **Reusable parts:** Approved v3.0 specification documents (`PRD.md`, `TRD.md`, `APP-FLOW.md`, `UI-UX-DESIGN-BRIEF.md`, `BACKEND-SCHEMA.md`, and this `IMPLEMENTATION-PLAN.md`).
- **Missing foundations:** Backend project structure (`FastAPI`, `SQLAlchemy`, `Alembic`, `Pydantic`), frontend project structure (`Next.js`, `React`, `TypeScript`, `Tailwind CSS`, `shadcn/ui`, `Lucide`), environment files (`.env.example`, `.gitignore`), and automated test suites (`pytest`, Playwright/frontend checks).
- **Risks:**
  - Mutating protocol, scenario, task, or rubric versions already used by sessions breaks reproducibility.
  - Mixing sandbox model runs into scored experimental sessions or converting skipped/withdrawn/failed tasks silently into `0` corrupts evaluation integrity.
  - Implementing multiple phases at once or running out of local disk space during setup can slow down debugging—work one phase at a time and verify local space/tests per phase.

## 2. Build Principles
- **One vertical slice / phase at a time:** Follow `UI -> API -> service -> database -> test -> documentation` and complete one phase at a time with explicit approval before starting the next.
- **Preserve scope & zero-cost (`₹0`) local readiness:** Keep scored tasks deterministic; avoid paid cloud/API dependencies during local development; never claim `IMPLEMENTED`, `TESTED`, or `RESEARCH-VALIDATED` without real evidence.
- **Enforce governance & immutability:** Server-side RBAC/ownership checks, append-only events, separation of identity from pseudonymous research data, and immutable used/approved protocol versions.
- **Fix blockers before advancing:** Do not begin later phases while required build, migration, or test checks fail.

## 3. Repository Structure & Coding Standards
- **Target layout:**
  - `frontend/` (`src/app/{(auth),(researcher),(participant)}`, `components/{layout,ui,charts,forms}`, `features/...`, `hooks/`, `lib/`, `services/`, `styles/`, `types/`, `tests/`, `package.json`, `Dockerfile`)
  - `backend/` (`app/api/v1/`, `app/core/`, `app/models/`, `app/schemas/`, `app/repositories/`, `app/services/`, `app/domain/{boundaries,memory,interactions,experiments,scoring}/`, `app/tests/`, `alembic/`, `alembic.ini`, `pyproject.toml`, `Dockerfile`)
  - `research/` (`protocol/`, `instruments/`, `scenarios/`, `rubrics/`, `analysis/`)
  - `infrastructure/` (`docker/`, `compose/`, `ci/`)
  - `docs/` (including `docs/evidence/` for test outputs, screenshots, logs, and verification records)
  - `scripts/`, `tests/`, `.env.example`, `.gitignore`, `docker-compose.yml`, `README.md`, `LICENSE`
- **Coding standards:**
  - Python: type hints, linting/formatting, explicit dependency injection, and `pytest` fixtures.
  - TypeScript: strict mode, linting, typed API responses, and no implicit `any`.
  - Database & secrets: migrations for schema changes; `.env` ignored by Git; `.env.example` holds safe placeholders only; never commit secrets, `.env`, participant data, exports, or database dumps.

## 4. Ordered Roadmap & Phases

### Phase 0: Repository Baseline & Environment Setup
- **Goal and user-visible outcome:** Clean repository structure, `.gitignore`, `.env.example`, `README.md`, and verified local tools on Windows/PowerShell (`₹0` cost) with no secrets committed.
- **Requirements covered:** `NFR-007`, `NFR-008`, `NFR-010`.
- **Components, routes, services and data involved:** Repository folders (`frontend`, `backend`, `research`, `infrastructure`, `docs`, `scripts`, `tests`), `.gitignore`, `.env.example`, `README.md`.
- **Expected files/areas to change:** Root repository files and folder structure; local Python/Node environment setup.
- **Dependencies:** Python, Node.js/npm, Git, and local disk space (plus Docker if using container workflows).
- **States (loading, empty, error, success):** Clear command/prerequisite checks; non-destructive inspection before scaffolding into non-empty folders.
- **Tests and manual verification:** Run prerequisite version checks (`python`, `node`, `npm`, `git`) and confirm clean Git status with no secrets or `.env` tracked.
- **Completion criteria:** Reproducible local workspace baseline exists and `.env` / secrets are excluded from version control.

### Phase 1: Architecture, Requirements & Traceability Alignment
- **Goal and user-visible outcome:** Approved requirements (`FR-001`–`FR-022`, `NFR-001`–`NFR-012`), role/permission rules, threat model, API conventions, data model, and screen flows aligned across `docs/`.
- **Requirements covered:** `FR-001`–`FR-022`, `NFR-001`–`NFR-012`.
- **Components, routes, services and data involved:** All six planning docs in `docs/` (`PRD.md`, `TRD.md`, `APP-FLOW.md`, `UI-UX-DESIGN-BRIEF.md`, `BACKEND-SCHEMA.md`, `IMPLEMENTATION-PLAN.md`) and traceability records.
- **Expected files/areas to change:** `docs/` specification files.
- **Dependencies:** Phase 0 baseline.
- **States:** Explicit status labels (`PLANNED`, `IMPLEMENTED`, `TESTED`, `RESEARCH-VALIDATED`) and documented open decisions (`OD-01`–`OD-14`).
- **Tests and manual verification:** Cross-check requirement IDs, API routes, entity names, and workflow states across `PRD.md`, `TRD.md`, `APP-FLOW.md`, `UI-UX-DESIGN-BRIEF.md`, and `BACKEND-SCHEMA.md`.
- **Completion criteria:** Specification set is consistent, complete, and approved for implementation.

### Phase 2: Platform Foundation (Backend Health, DB/Migrations & Frontend Shell)
- **Goal and user-visible outcome:** Runnable backend health endpoints (`GET /health/live`, `GET /health/ready`), database connection + initial migration via SQLAlchemy/Alembic, and frontend shell with command-centre tokens (`#0B1220` base, `#111C2E`, `#17263B`, `#8B7CFF`, `#35C6D8`), navigation structure, and live service-health indicator.
- **Requirements covered:** `NFR-004`, `NFR-007`, `NFR-008`, `NFR-011`, `NFR-012`.
- **Components, routes, services and data involved:** `backend/app/main.py`, `core/config.py`, `core/database.py`, `alembic/`, health routes, and `frontend` layout shell + theme tokens.
- **Expected files/areas to change:** `backend/` skeleton + Alembic initial migration; `frontend/` app shell, theme tokens, and navigation layout.
- **Dependencies:** Phases 0 and 1.
- **States:** Healthy vs. unhealthy readiness/service-health states without exposing sensitive details or stack traces.
- **Tests and manual verification:** Run `pytest` health/readiness checks and verify frontend starts/builds cleanly and reaches backend health endpoint.
- **Completion criteria:** Backend and frontend start locally, readiness check works against database, and initial migration applies cleanly.

### Phase 3: Identity, Roles, Consent & Governance Foundations
- **Goal and user-visible outcome:** Server-side authentication/role checks, project management, consent gating before session assignment/scored tasks, separated identity vs. pseudonymous research records, and append-only audit/event logging.
- **Requirements covered:** `FR-001`, `FR-002`, `FR-004`, `FR-013`, `FR-022`, `NFR-001`, `NFR-002`, `NFR-012`.
- **Components, routes, services and data involved:** `users`, `roles`, `user_roles`, `projects`, `consent_records`, `identity_links`, `events`, `audit_logs`, auth/project/consent/event endpoints and services.
- **Expected files/areas to change:** Backend auth/permissions/models/schemas/services/routes + tests; frontend auth/consent/governance UI views.
- **Dependencies:** Phase 2.
- **States:** `401`/`403`/`404` non-disclosing access denials; consent required before scored tasks; append-only event/audit persistence.
- **Tests and manual verification:** Positive and negative RBAC/IDOR tests (`AT-011`, `AT-017`) and consent-gate verification.
- **Completion criteria:** Unauthorised access is rejected server-side and no scored session/task proceeds without valid consent.

### Phase 4: Core Control Vertical Slice (Boundaries, Simulated Memory & Interaction State Machine)
- **Goal and user-visible outcome:** Working behavioural boundary CRUD/activation and deterministic conflict/priority evaluation, inspectable/editable simulated memory with revision history and active retrieval exclusion on delete, and validated interaction state transitions (`CREATED` -> `CONSENTED` -> `ASSIGNED` -> `IN_PROGRESS` -> `PAUSED` / `COMPLETED` / `WITHDRAWN` / `TECHNICAL_FAILURE` plus `challenge`, `redirect`, `resume`, `stop`, `reset`, `report`) with append-only events.
- **Requirements covered:** `FR-007`–`FR-013`, `NFR-006`, `NFR-012`.
- **Components, routes, services and data involved:** `boundaries`, `boundary_revisions`, `memories`, `memory_revisions`, `sessions`, `events`, boundary/memory/interaction domain engines and endpoints, and Memory & Control Lab / Companion Lab flows.
- **Expected files/areas to change:** Backend domain engines/services/routes/tests + frontend memory/boundary/session control components and states.
- **Dependencies:** Phase 3.
- **States:** `409` on invalid state transitions; terminal states (`COMPLETED`, `WITHDRAWN`, `TECHNICAL_FAILURE`) never silently resume; deleted memory excluded from active retrieval; clear reversibility/provider-deletion notices.
- **Tests and manual verification:** Unit and integration tests covering `AT-001` through `AT-012` plus manual end-to-end control checks.
- **Completion criteria:** Boundary evaluation, memory revisions/deletion retrieval exclusion, and interaction state machine transitions pass automated and manual checks.

### Phase 5: Experiment Engine, Scoring, Analytics, Exports & Remaining Research Modules
- **Goal and user-visible outcome:** Immutable versioned protocols/conditions/scenarios/tasks/rubrics with condition content parity, deterministic task scoring (`0–2` per domain in the proposed rubric with explicit non-zero handling for skipped/withdrawn/missing/failed tasks), descriptive analytics with numerators/denominators/freshness, exports with manifests, and supporting modules (Co-Design, Literature, AI Research Assistant over authorised cited sources, isolated Model Evaluation Sandbox, Reproducibility Centre, and Documentation Centre).
- **Requirements covered:** `FR-003`, `FR-005`, `FR-006`, `FR-014`–`FR-021`, `NFR-003`, `NFR-005`, `NFR-009`.
- **Components, routes, services and data involved:** `protocol_versions`, `conditions`, `scenario_versions`, `task_versions`, `rubric_versions`, `assignments`, `task_results`, `score_ratings`, `export_manifests`, `codesign_proposals`, `design_decisions`, `literature_records`, `evidence_notes`, `model_configs`, `model_runs`, and corresponding UI views.
- **Expected files/areas to change:** Backend experiment/scoring/analytics/export/research modules + tests; frontend workspace screens, accessibility/responsive polish, and manifest/evidence views.
- **Dependencies:** Phase 4.
- **States:** Immutable used/approved versions; sandbox isolated from scored sessions; explicit denominators, missingness, and freshness on analytics; WCAG 2.2 AA keyboard/focus/contrast/zoom checks.
- **Tests and manual verification:** Tests for `AT-013`–`AT-018`, frontend build/lint/typecheck, Playwright critical journeys, and accessibility/responsive review.
- **Completion criteria:** Core experiment, scoring, analytics, export, and accessibility checks pass with evidence recorded.

### Phase 6: Security Hardening, Operational Readiness & Documentation Audit
- **Goal and user-visible outcome:** Security/rate-limit/CSRF/CORS/redaction verification, backup/restore/rollback documentation and operational runbook checks, and final documentation/evidence audit ensuring all status claims (`PLANNED`, `IMPLEMENTED`, `TESTED`, `RESEARCH-VALIDATED`) match verified artifacts.
- **Requirements covered:** `NFR-001`, `NFR-002`, `NFR-004`, `NFR-007`, `NFR-008`, `NFR-010`, `NFR-011`.
- **Components, routes, services and data involved:** Security controls, environment/Docker/compose configs, backup/restore procedures, `docs/evidence/`, and traceability/status records.
- **Expected files/areas to change:** Hardening fixes, operational/recovery docs, and `docs/evidence/` verification records.
- **Dependencies:** Phase 5.
- **States:** Verified error redaction, rate-limit/auth checks, migration upgrade/rollback checks, and accurate evidence-backed status labels.
- **Tests and manual verification:** Security/negative tests, migration/startup checks, and full review against the release rule (no unverified `completed`, `secure`, `validated`, `production-ready`, or `effective` claims).
- **Completion criteria:** All quality gates pass and documentation/evidence is consistent and verified.

## 5. Requirement Traceability Matrix

| Requirement / Capability | Implementation Phase | Verification Method |
| :--- | :--- | :--- |
| `FR-001`, `FR-002`, `FR-004`, `FR-022` (Auth/RBAC, projects, consent, governance) | Phase 3 & Phase 6 | Negative auth/IDOR tests (`AT-011`), consent-gate tests (`AT-017`), audit log checks |
| `FR-007`–`FR-012` (Boundaries, simulated memory revisions/deletion, interaction controls) | Phase 4 | Unit/integration tests (`AT-001`–`AT-012`) + retrieval-exclusion & `409` state tests |
| `FR-013`, `FR-021` (Append-only events, version traceability & reproducibility manifests) | Phase 3, Phase 4 & Phase 5 | Event payload/append-only tests + session version & manifest checks (`AT-015`) |
| `FR-003`, `FR-005`, `FR-006` (Protocol immutability, assignment, scripted scenario parity) | Phase 5 | Immutability tests (`AT-013`), condition parity tests (`AT-016`), state/workflow tests |
| `FR-014`, `FR-015`, `FR-020` (Rubric scoring, analytics with denominators/freshness, exports) | Phase 5 | Scoring validation tests (`AT-014`), analytics reconciliation (`AT-018`), export manifest tests |
| `FR-016`–`FR-019` (Co-design, literature, cited research assistant, isolated model sandbox) | Phase 5 | Isolation & citation/provenance tests + role/permission checks |
| `NFR-001`–`NFR-012` (Security, privacy, performance, availability, WCAG 2.2 AA, recovery) | Phase 0–Phase 6 | Automated test suites, migration/health checks, accessibility/browser checks, evidence audit |

## 6. Final Verification & Windows PowerShell Reference
- **Final verification checklist:**
  - Backend and frontend run locally without errors; migrations apply cleanly.
  - Core unit, integration, API, and E2E tests pass and evidence is recorded in `docs/evidence/`.
  - No secrets, `.env`, or unverified claims (`completed`, `secure`, `validated`, `production-ready`, `effective`) exist in repository/docs.
- **Windows PowerShell quick-reference commands (from v3.0 Appendix B):**
  - Check tools: `python --version`, `node --version`, `npm --version`, `git --version`
  - Backend venv & tests (inside `backend`): `python -m venv .venv`, `.\.venv\Scripts\Activate.ps1`, `pytest -v`
  - Frontend dev/build (inside `frontend`): `npm install`, `npm run dev` / `npm run build`