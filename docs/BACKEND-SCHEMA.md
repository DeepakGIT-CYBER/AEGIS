# Backend Schema

## 1. Data Overview
- **Database approach:** Relational SQL database via SQLAlchemy ORM and Alembic migrations (PostgreSQL in containerized/production topology; local SQLite or local relational DB supported where appropriate for zero-cost local setup without external server overhead).
- **Main data domains:**
  - **Users, Roles, Projects & Governance:** User accounts, role assignments, research projects, consent records, restricted identity-to-pseudonym mappings, audit logs, export manifests, and retention/deletion requests.
  - **Protocols, Experiments, Sessions & Events:** Immutable protocol versions, conditions, scenario/task/rubric versions, condition assignments, participant sessions with strict state machine transitions, and append-only events.
  - **Controls & Scoring:** Versioned behavioural boundaries and revisions, versioned simulated memories and revisions, interaction events, and task scores/ratings (with explicit missing/withdrawn/failed statuses).
  - **Research Operations:** Co-design proposals and decisions, literature records and evidence notes, and isolated model sandbox runs.
- **Ownership & separation model:** Logical separation between direct identity data and pseudonymous research records, with server-enforced role and object-level permissions and append-only historical/event records.

## 2. Authentication and Authorisation
- **User identity:** Authenticated accounts (`users`) and pseudonymous study identifiers (`pseudonym` on `sessions`), with restricted identity links (`identity_links`) separated from pseudonymous research records.
- **Sign-in methods:** Credential authentication via `/auth/login` (with rate limiting), session invalidation via `/auth/logout`, and current-user/role inspection via `/auth/me` or `/api/v1/me`.
- **Roles:** `project_owner_admin`, `researcher`, `codesign_facilitator`, `participant`, `reviewer_supervisor`, and `developer_maintainer` (as defined in the role matrix).
- **Permissions:** Enforced strictly server-side on every lookup and mutation to prevent IDOR; participants cannot access other participants or researcher analytics; reviewers are read-only by default without participant-identifying data; sandbox/model runs remain isolated from scored experimental sessions.
- **Session & cookie handling:** Prefer secure, `HttpOnly`, `SameSite` cookies for browser sessions where compatible with the deployment model, with `COOKIE_SECURE` and `SECRET_KEY` configured via environment variables (never hardcoded or committed).

## 3. Core Tables & Entities

### Identity, Projects & Governance Entities
- **`users`:** `id` (UUID PK), `email` (unique normalized), `password_hash` (hashed via Argon2id or approved scheme; never plaintext), `status`, `created_at` (UTC), `updated_at` (UTC).
- **`roles` & `user_roles`:** Role definitions and many-to-many user role assignments.
- **`projects`:** `id` (UUID PK), `name`, `description`, `owner_user_id` (FK -> `users.id`), `status`, `created_at` (UTC).
- **`requirements`:** Versioned product/research requirement traceability records.
- **`consent_records`:** Participant consent version, status, timestamp, and withdrawal state before session assignment/scored tasks.
- **`identity_links`:** Restricted mapping between participant identity and pseudonymous study code (access-controlled separately from research data).
- **`audit_logs`:** Sensitive administrative, access, export, and deletion actions (append-only; never logs raw sensitive disclosures or secrets).
- **`export_manifests`:** Export scope, applied filters, protocol version references, row counts, and checksums.
- **`deletion_requests`:** Approved retention/deletion workflow records and completion evidence.

### Protocol, Experiment, Session & Event Entities
- **`protocol_versions`:** `id` (UUID PK), `project_id` (FK -> `projects.id`), `version`, `status` (`DRAFT`, `SUBMITTED`, `APPROVED`, `SUPERSEDED`), `protocol_json`, `approved_at`, `created_at` (UTC); unique `(project_id, version)`; used/approved versions are immutable.
- **`conditions`:** Experimental condition definitions linked to a protocol version.
- **`scenario_versions`:** Versioned scenario content delivered deterministically across conditions (except approved UI manipulation).
- **`task_versions`:** Task instructions and scripted content linked to scenarios/protocols.
- **`rubric_versions`:** Scoring domains (such as issue recognition, action choice, and consequence explanation, each `0–2` in the proposed rubric), anchors, and scoring rules.
- **`assignments`:** Condition assignment and allocation method/version metadata linked to protocol/condition.
- **`sessions`:** `id` (UUID PK), `pseudonym`, `protocol_version_id` (FK -> `protocol_versions.id`), `condition_id` (FK -> `conditions.id`), `state` (`CREATED`, `CONSENTED`, `ASSIGNED`, `IN_PROGRESS`, `PAUSED`, `COMPLETED`, `WITHDRAWN`, `TECHNICAL_FAILURE`), `started_at`, `ended_at`.
- **`events`:** `id` (UUID PK), `session_id` (FK -> `sessions.id`), `event_type`, `occurred_at` (UTC), `actor_scope`, `payload_json` (allowlisted, size-limited, redacted), `protocol_version_id` (FK -> `protocol_versions.id`). Append-only—corrections are new records, never silent edits.

### Control & Scoring Entities
- **`memories`:** `id` (UUID PK), `session_id` (FK -> `sessions.id`), `category`, `content`, `source` (provenance), `scope`, `active_revision_id`, `deleted_at`. Active retrieval excludes deleted/superseded records immediately.
- **`memory_revisions`:** `id` (UUID PK), `memory_id` (FK -> `memories.id`), `revision_no`, `content`, `changed_by`, `changed_at` (UTC), `change_reason`; unique `(memory_id, revision_no)`; immutable revision history.
- **`boundaries`:** `id` (UUID PK), `session_id` (FK -> `sessions.id`), `category`, `priority`, `scope`, `status` (`draft`, `active`, `inactive`, `deleted`), `current_revision_id`.
- **`boundary_revisions`:** `id` (UUID PK), `boundary_id` (FK -> `boundaries.id`), `revision_no`, `rule_json`, `changed_at` (UTC); immutable revision history.
- **`task_results`:** `id` (UUID PK), `session_id` (FK -> `sessions.id`), `task_version_id` (FK -> `task_versions.id`), `rubric_version_id` (FK -> `rubric_versions.id`), `status` (`completed`, `skipped`, `withdrawn`, `technical_failure`, or approved alternative), `total_score` (nullable unless all required domains are valid; never silently defaulted to `0`).
- **`score_ratings`:** `id` (UUID PK), `task_result_id` (FK -> `task_results.id`), `rater_id`, `domain_scores_json` (validated range, e.g., `0..2` per domain in the proposed rubric), `adjudication_status`.

### Research Operations Entities
- **`codesign_proposals` & `design_decisions`:** Workshop proposals, source, theme tags, status (`accepted`, `rejected`, `deferred`), rationale, dissent, and linked design revisions.
- **`literature_records` & `evidence_notes`:** Reference metadata, DOI/URL, verification status, claim-source mappings, and evidence notes.
- **`model_configs` & `model_runs`:** Isolated sandbox configurations and outputs (strictly separated from scored experimental session data).

## 4. Relationships & Entity-Relationship Diagram
- **Key relationships:**
  - `projects` (1) -> `protocol_versions` (N); `protocol_versions` (1) -> `conditions`, `scenario_versions`, and `rubric_versions` (N); `scenario_versions` (1) -> `task_versions` (N).
  - `conditions` (1) -> `assignments` (N); `assignments` (1) -> `sessions` (1).
  - `sessions` (1) -> `events`, `memories`, `boundaries`, and `task_results` (N).
  - `memories` (1) -> `memory_revisions` (N); `boundaries` (1) -> `boundary_revisions` (N); `task_results` (1) -> `score_ratings` (N).
  - `users` (1) -> `audit_logs` (N); `projects` (1) -> `codesign_proposals` (N); `codesign_proposals` (1) -> `design_decisions` (N).
- **Mermaid ERD:**

```mermaid
erDiagram
    PROJECT ||--o{ PROTOCOL_VERSION : owns
    PROTOCOL_VERSION ||--o{ CONDITION : defines
    PROTOCOL_VERSION ||--o{ SCENARIO_VERSION : includes
    SCENARIO_VERSION ||--o{ TASK_VERSION : contains
    PROTOCOL_VERSION ||--o{ RUBRIC_VERSION : defines
    CONDITION ||--o{ ASSIGNMENT : allocated
    ASSIGNMENT ||--|| SESSION : creates
    SESSION ||--o{ EVENT : records
    SESSION ||--o{ TASK_RESULT : produces
    TASK_VERSION ||--o{ TASK_RESULT : assessed_by
    RUBRIC_VERSION ||--o{ TASK_RESULT : scores_with
    SESSION ||--o{ MEMORY : uses
    MEMORY ||--o{ MEMORY_REVISION : versions
    SESSION ||--o{ BOUNDARY : configures
    BOUNDARY ||--o{ BOUNDARY_REVISION : versions
    TASK_RESULT ||--o{ SCORE_RATING : rated_by
    USER ||--o{ AUDIT_LOG : performs
    PROJECT ||--o{ CODESIGN_PROPOSAL : receives
    CODESIGN_PROPOSAL ||--o{ DESIGN_DECISION : resolves