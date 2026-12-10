# Product Requirements Document

## 1. Product Overview
- **Product name:** PROJECT AEGIS — Citizen-Centred AI Companion Research & Evaluation Platform
- **One-sentence description:** A citizen-centred research and evaluation platform for designing, testing, and evaluating inspectable, auditable interaction controls in AI-companion interactions compared with a conventional interface.
- **Problem being solved:** Conventional AI-companion interfaces often lack clear, inspectable, and enforceable controls, making it difficult for individuals to understand what is remembered, set behavioural boundaries, challenge or redirect responses, or pause/withdraw safely, and difficult for researchers to evaluate demonstrated control in a reproducible way.
- **Why this product should exist:** Researchers, reviewers, and citizen co-designers need a structured platform that combines a researcher command centre, a bounded scripted participant lab, memory and boundary controls, experiment versioning, governance, and reproducibility tooling—keeping scored tasks deterministic and isolated from live-model sandboxes.

## 2. Target Users
- **Primary users:**
  - **Researcher:** Configures approved studies, reviews permitted de-identified sessions, analyses data, and exports authorised datasets.
  - **Participant / study user:** Reviews information and consent, completes assigned tasks, uses assigned controls, and can pause, withdraw, or exit.
- **Secondary users:**
  - **Project owner / administrator:** Manages project settings, accounts, roles, retention configuration, and permitted exports; cannot rewrite immutable historical event records.
  - **Co-design facilitator:** Records workshop outputs, proposals, feedback, and design decisions with rationale and dissent.
  - **Reviewer / supervisor:** Reads approved documentation, protocol versions, and evidence summaries (read-only by default; no participant-identifying data).
  - **Developer / maintainer:** Operates and troubleshoots the environment using synthetic data with restricted, logged access.

## 3. Core User Outcome
A participant can understand and use inspectable, actionable interaction controls (behavioural boundaries, simulated memory inspection/correction/deletion, and interaction state controls) during bounded scripted tasks, while researchers can run reproducible protocol-versioned evaluations, score tasks against a rubric, and inspect auditable records and summaries.

## 4. Core Capabilities & Features

### Capability 1: Behavioural Boundaries
- **User need:** Users need explicit rules governing simulated interactions and clear visibility into how those rules are applied or triggered.
- **What the feature does:** Lets authorised users create, inspect, edit, activate, deactivate, and delete simulated behavioural boundaries with deterministic policy evaluation, priority/conflict handling, violation explanation, and event recording.
- **Inputs:** Category (e.g., topic limit, tone preference, disclosure limit, contact boundary), label, allowlisted deterministic rule definition, priority, scope, and active/inactive status.
- **Expected output:** Saved boundary revision, deterministic evaluation decision and explanation on relevant scripted responses, and an appended event record.
- **Acceptance criteria:**
  - CRUD, activation/deactivation, and deterministic conflict/priority evaluation work as specified and produce recorded events.
  - Inactive boundaries are excluded from evaluation; conflicting rules resolve deterministically with clear explanation.
- **Error or empty states:** Shows clear empty states when no boundaries exist, rejects unknown/invalid rule types with clear validation feedback, and surfaces conflict explanations rather than silent overrides.

### Capability 2: Inspectable and Editable Simulated Memory
- **User need:** Users need to see what simulated memory exists, where it came from, and how to correct or remove it within the prototype.
- **What the feature does:** Displays simulated memory items with category, provenance/source, scope, and timestamps, and supports creating/editing revisions and deleting memory so deleted or superseded items are excluded from active retrieval.
- **Inputs:** Memory category, content, source/provenance, scope, consent/purpose reference, revision edits/reason, or deletion action.
- **Expected output:** Versioned memory records (`memory_revisions`), updated active retrieval in subsequent scripted turns, and audit/event records without leaking deleted sensitive content into event payloads.
- **Acceptance criteria:**
  - Memory corrections create a new revision used in subsequent turns; memory deletions immediately remove records from active retrieval (verified by retrieval check).
  - User-facing explanations clearly state that simulated memory controls apply to AEGIS prototype state and do not delete data held by external AI providers.
- **Error or empty states:** Clear empty state when no simulated memories exist; clear feedback and validation when edits or deletions fail.

### Capability 3: Interaction Management & State Controls
- **User need:** Users need predictable controls to challenge, redirect, pause, resume, stop, reset (where allowed), report, or withdraw during an interaction.
- **What the feature does:** Enforces validated session/interaction state transitions and records every permitted action as an append-only event with clear feedback on what changed, what did not change, and whether the action is reversible.
- **Inputs:** Control action (`challenge`, `redirect`, `pause`, `resume`, `stop`, `reset`, `report`, `withdraw`) on an eligible session/task.
- **Expected output:** Validated state transition (or explicit rejection on invalid state/terminal state), explanatory feedback to the user, and an append-only event record.
- **Acceptance criteria:**
  - Valid state transitions update session/interaction state and append events; terminal states (`COMPLETED`, `WITHDRAWN`, `TECHNICAL_FAILURE`) cannot silently resume.
  - Invalid transitions are rejected cleanly without corrupting state.
- **Error or empty states:** Clear explanation when an action is unavailable or invalid in the current state; safe exit/support information on pause, report, or withdrawal.

### Capability 4: Experiment Protocols, Scripted Tasks, Scoring & Research Operations
- **User need:** Researchers need versioned protocols, fixed scripted tasks across conditions, rubric scoring, analytics with clear denominators/provenance, governance/reproducibility manifests, and supporting research workspaces.
- **What the feature does:** Supports versioned protocols/conditions/scenarios/tasks/rubrics (locking used versions as immutable), consent gating before scored tasks, deterministic task scoring (`0–2` per domain across issue recognition, action choice, and consequence explanation, or configured rubric), descriptive summaries with explicit numerators/denominators and freshness, exports with manifests, and isolated modules across the 12-module platform.
- **Inputs:** Draft protocol versions, condition assignments, scripted task responses, domain scores, filter/export selections, co-design proposals, literature records, assistant queries over authorised sources, or sandbox model runs.
- **Expected output:** Immutable version references on sessions, scored task results (only when required domains are valid), auditable exports/manifests, and isolated sandbox outputs never mixed into scored experimental tasks.
- **Acceptance criteria:**
  - No scored task proceeds without valid recorded consent; used protocol versions cannot be mutated; incomplete scores are never silently converted to zero.
  - Sandbox model runs remain isolated from scored experimental sessions.
- **Error or empty states:** Explicit empty states (never fabricating sample records or metrics), clear validation errors, data-quality warnings, and non-disclosing permission/error responses.

## 5. Scope

### Included in version one (Initial Prototype Scope)
- Core workflows across the platform's 12 modules: **01 Command Centre**, **02 Companion Lab**, **03 Memory & Control Lab**, **04 Experiment Studio**, **05 Research Intelligence**, **06 Citizen Co-Design Studio**, **07 Literature Intelligence**, **08 AI Research Assistant**, **09 Model Evaluation Lab** (isolated sandbox), **10 Documentation Centre**, **11 Security & Governance Centre**, and **12 Reproducibility Centre**.
- Deterministic scripted tasks for scored evaluation workflows with immutable protocol/scenario/task/rubric versioning.
- Behavioural boundary evaluation, simulated memory inspection/correction/deletion with revision history, and interaction state controls with append-only events.
- Role-based access, consent gating, task scoring, analytics with denominators/provenance, and exports with manifests.
- Local development capability without paid third-party APIs or paid cloud hosting (zero-cost local execution where supported).

### Explicitly excluded from version one (Non-Goals)
- Production-scale public AI companion or general-purpose mental-health product.
- Clinical diagnosis, treatment, or safety guarantee.
- Proof of long-term protection in real-world companion use.
- Provider-side deletion of data held by external AI providers.
- Live-LLM scored experimental tasks (scored tasks use deterministic scripts; optional model evaluation stays isolated in the sandbox).
- Automatic thesis-writing or research-findings generation.

### Possible later additions
- Institutional ethics approval, formal participant recruitment, pilot, and main study execution under approved research protocols.
- Multi-user/production deployment hardening with TLS reverse proxy, automated backup restore drills, and formalised institutional retention/deletion schedules.
- Optional expansion of AI Research Assistant, literature ingestion, or model sandbox features once MVP scope decisions are confirmed.

## 6. User Stories
- As a **participant**, I want to review study information and give consent before starting, so that my participation is informed and properly recorded.
- As a **participant**, I want to inspect, edit, or delete simulated memories and set behavioural boundaries, so that I can see what the system holds and test how controls behave.
- As a **participant**, I want to challenge, redirect, pause, resume, stop, report, or withdraw with clear explanations of effects and limits, so that I stay in control during a session.
- As a **researcher**, I want versioned protocols, fixed scripted tasks, rubric scoring, and reproducible exports with manifests, so that evaluation runs are traceable and auditable.
- As a **reviewer / administrator**, I want role-enforced access, immutable historical/event records, and clear evidence status labels (`PLANNED`, `IMPLEMENTED`, `TESTED`, `RESEARCH-VALIDATED`), so that claims never outrun verified evidence.

## 7. Functional Requirements
- **FR-001 (Identity and access):** Authenticate users and enforce role permissions server-side.
- **FR-002 (Project management):** Create and configure research projects visible only to authorised roles.
- **FR-003 (Protocol versioning):** Create draft protocol versions; keep versions used by sessions immutable.
- **FR-004 (Consent):** Record consent version/status before any study session assignment or scored task begins.
- **FR-005 (Condition assignment):** Record auditable condition assignment linked to protocol version.
- **FR-006 (Scenario delivery):** Deliver fixed scripted scenario content for versioned tasks with parity across conditions except approved UI manipulation.
- **FR-007 (Boundaries):** Create, inspect, update, activate/deactivate, and delete simulated behavioural boundaries.
- **FR-008 (Boundary evaluation):** Deterministically evaluate relevant scripted responses against active boundaries, resolving conflicts and recording explanations/events.
- **FR-009 (Memory inspection):** Return authorised simulated memory with category, provenance, scope, and timestamps.
- **FR-010 (Memory correction):** Edit/correct memory into a new active revision used in subsequent turns.
- **FR-011 (Memory deletion):** Remove deleted memory from active retrieval while retaining only policy-approved minimal audit metadata.
- **FR-012 (Interaction controls):** Support `challenge`, `redirect`, `pause`, `resume`, `stop`, `reset`, `report`, and `withdraw` with validated state transitions and events.
- **FR-013 (Event recording):** Append validated, schema-allowlisted events with timestamp, session, type, version references, and correlation ID.
- **FR-014 (Task scoring):** Score tasks against a versioned rubric with range validation and links to task, rubric, and rater.
- **FR-015 (Analytics):** Display summaries from authorised records showing numerator, denominator, filters, and data freshness.
- **FR-016 (Co-design):** Record proposals and decisions with rationale, dissent, and linked revisions.
- **FR-017 (Literature):** Store reference metadata, evidence notes, verification status, and claim-source links.
- **FR-018 (Research assistant):** Answer only from selected authorised documents with source citations, uncertainty/unsupported flags, and human review.
- **FR-019 (Model sandbox):** Keep optional model evaluations isolated from scored experimental sessions.
- **FR-020 (Export):** Export approved de-identified datasets with permission, filters, protocol version, and checksum manifest.
- **FR-021 (Reproducibility):** Preserve protocol, scenario, rubric, code, and environment identifiers for session traceability.
- **FR-022 (Governance):** Manage retention and deletion workflows under approved policy with authorisation and audit logging.

## 8. Non-Functional Requirements
- **NFR-001 (Security):** Server-side authorisation, secure password hashing, protected secrets, input validation, and rate limits.
- **NFR-002 (Privacy):** Minimise personal data, separate identity from research records, and redact sensitive free text from events.
- **NFR-003 (Performance):** Target sub-500 ms p95 API response for ordinary non-analytic requests at 25 concurrent users in the defined test environment (baseline after setup).
- **NFR-004 (Availability):** Expose health/readiness checks and fail clearly when dependencies are unavailable.
- **NFR-005 (Accessibility):** Target WCAG 2.2 AA for core participant and researcher workflows (keyboard operation, focus visibility, contrast, labels, zoom support).
- **NFR-006 (Usability):** State what each control changes, what it does not change, and whether an action is reversible.
- **NFR-007 (Reproducibility):** Pin dependencies and preserve migration, protocol, scenario, rubric, and code versions.
- **NFR-008 (Maintainability):** Modular boundaries, typed schemas, linting, migrations, and automated tests.
- **NFR-009 (Compatibility):** Support current stable Chrome, Edge, and Firefox desktop browsers plus responsive modern mobile browsers.
- **NFR-010 (Recovery):** Document backup, restore, and migration rollback; define RPO/RTO before deployment.
- **NFR-011 (Observability):** Structured logs, correlation IDs, health checks, and redaction of sensitive data.
- **NFR-012 (Data integrity):** Enforce foreign keys, uniqueness, state constraints, and transactional state changes.

## 9. Success Criteria
- **Technical success:** End-to-end workflows operate across UI, API, domain services, and database; server-side authorisation and state rules are enforced; provenance/version links and append-only events are preserved; automated tests pass.
- **Evidence discipline:** Modules and claims use accurate status labels (`PLANNED`, `IMPLEMENTED`, `TESTED`, `RESEARCH-VALIDATED`) backed by real evidence rather than unverified assertions.
- **Research success (separate):** Requires institutional/supervisor approval, valid instruments, actual participant data under an approved protocol, and appropriate statistical analysis.

## 10. Assumptions and Open Questions
- **Assumptions:**
  - Initial architecture is a modular monolith; all scored tasks use deterministic scripted interactions while live-model evaluation remains isolated in the sandbox.
  - Human-participant recruitment, co-design workshops, pilot, and main study require prior ethics and supervisor approval.
- **Open Questions (from v3.0 open decisions):**
  - Confirm official project name/acronym expansion, supervisor-approved research questions, and institutional ethics approval details.
  - Confirm participant eligibility/sample size/randomisation, task count/duration/scenarios, demonstrated-control rubric refinement, and approved instruments/licences.
  - Confirm retention/withdrawal/deletion/backup policy, hosting/data residency, MVP scope for the AI Research Assistant/literature/sandbox modules, load targets, citation style, and deployment target.
```[cite: 4]

---

Once you paste that into `PRD.md` and save it, let me know if you approve this `PRD.md` so we can move on to **File 2 of 6: `TRD.md`**[cite: 2, 4].