# App Flow

## 1. Entry Points
- **First visit:** Researcher/staff users enter the workspace shell (or sign in when authentication is active) and reach the Command Centre or assigned module; participants enter through an assigned session/invitation link to review participant information and consent before any scored task begins.
- **Returning user:** Returning authenticated users land in their role-appropriate view (researcher workspace vs. distraction-free participant task shell), while returning sessions resume according to their persisted session state and protocol version.
- **Shared or deep link:** Direct navigation to a route loads that screen if authorised and valid; unauthenticated requests return `401`, unauthorised role/object access returns `403`/`404` without disclosing protected record existence, and missing/invalid session or resource IDs show a clear recovery notice.

## 2. Authentication Flow
- **Sign up / registration:** Managed according to approved project/role policy (`POST /auth/login`, `/auth/logout`, `/auth/me` or `/api/v1/me` for session inspection).
- **Sign in:** User submits credentials to `POST /auth/login` (subject to rate limiting); valid credentials establish a server-side session/cookie (`HttpOnly`, `SameSite`, `Secure` when HTTPS is used) and load role-appropriate navigation.
- **Verification:** Server-side role and object-level permission checks run on every protected route and API mutation; participant routes stay isolated from researcher analytics and condition labels that could bias responses.
- **Password recovery / account changes:** Handled through authorised project/administrator workflows and audited in governance logs.
- **Sign out:** `POST /auth/logout` invalidates the active session and returns the user to the sign-in/entry state.

## 3. Screen Inventory

| Screen Name | Route | Purpose | Entry Conditions | Main Content | Primary Action | Secondary Actions | Loading State | Empty State | Error State | Success State | Next Destination |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Command Centre | `/dashboard` (or workspace home) | Show verified project status, milestones, recent activity, service health, and module navigation | Authenticated researcher/reviewer/admin with project access | Status cards, milestone timeline, recent activity, live service-health indicator, and module links | Open active module or project | Switch project; inspect service health or recent activity | Skeleton/progress placeholders with stable layout | Plain-language empty notice when no records exist (never fabricated sample metrics) | Connection/API error notice or stale-data indicator with freshness timestamp | Live counts/status loaded from API | Selected module screen |
| Participant Consent & Session | `/consent` -> `/session/[sessionId]` | Present study information, record consent, and run bounded scripted companion tasks | Valid session link/assignment; unconsented users cannot start scored tasks | Information sheet, consent choice, familiarisation/scripted task transcript, task instructions, and control actions | Give/confirm consent or complete/advance current task | Use interaction controls (`challenge`, `redirect`, `pause`, `resume`, `stop`, `reset`, `report`, `withdraw`) where permitted | Loading state while loading session/task payload | Clear message if no task is active or assignment is pending | Clear error or `409` state-conflict explanation; safe exit/support info | Next task, `PAUSED`, `COMPLETED`, `WITHDRAWN`, or debrief/exit |
| Memory & Control Lab | `/memory` & `/boundaries` | Inspect, edit, or delete simulated memory and manage/evaluate behavioural boundaries | Authorised user/session with memory/boundary access | Simulated memory list (category, provenance, scope, revisions), boundary rules list/editor, and event timeline | Create/edit memory revision or save/toggle boundary rule | Delete memory (with retrieval check); evaluate boundary on candidate response; inspect events | Skeleton/list loading indicator | Clear empty state with explanation of simulated scope and next action | Validation error preserving input; `409`/policy conflict explanation; provider-deletion disclaimer | Persisted revision/rule/event + updated active retrieval | Stays on lab view or returns to session/dashboard |
| Experiment Studio | `/experiments` | Manage draft/approved protocol versions, conditions, scenarios, tasks, and rubrics | Researcher role; used/approved versions are locked as immutable | Protocol version selector, condition/scenario/task/rubric editors, and validation panel | Save draft or submit/approve protocol version | Create new version from locked protocol; inspect session progress | Loading state while fetching/validating protocol | Empty state prompting creation of a draft protocol | Validation error listing missing/conflicting protocol checks | Draft saved or version locked with immutable status | `/experiments` or `/analytics` |
| Research Intelligence & Export | `/analytics` & governance export | Review descriptive summaries with denominators/provenance and export approved de-identified data | Authorised researcher role | Dataset/filter controls, summary metrics/charts (with sample size, denominator, freshness, table alternative), and export trigger | Run/filter summary or export approved dataset + manifest | Inspect data-quality warnings; review export manifest metadata | Loading state for summary/export | Clear empty state when no matching records exist (no fabricated data) | Error banner or stale-data warning; permission notice if unauthorised | Summary rendered with provenance or export/manifest generated | `/analytics` or `/reproducibility` |
| Research & Governance Modules | `/codesign`, `/literature`, `/assistant`, `/model-lab`, `/governance`, `/reproducibility`, `/documentation` | Support co-design records, literature evidence, cited document Q&A, isolated model sandbox, governance/retention, reproducibility manifests, and docs | Role- and permission-gated access per module | Module-specific tables, forms, citations/flags, isolated sandbox banner, audit/retention logs, or version manifests | Create/update module record or run authorised action | Filter/inspect history, verify citations/manifests, or manage retention/deletion | Loading state per module | Clear empty state with permitted action | Non-disclosing permission denial (`403`/`404`) or validation/API error | Persisted record/manifest with audit trail | Same module or linked workspace view |

## 4. Primary User Journey
1. User signs in (or opens an assigned session link) and sees role-appropriate navigation and service health.
2. A participant reviews the information sheet and records consent (`CREATED` -> `CONSENTED` -> `ASSIGNED`); no scored task begins without valid consent.
3. The session starts (`IN_PROGRESS`), runs any separate practice/familiarisation step first (not scored), and delivers fixed scripted scenario tasks linked to immutable protocol/scenario/task/rubric versions.
4. During scripted turns, the user can inspect/correct/delete simulated memory, manage/evaluate behavioural boundaries, and use interaction controls (`challenge`, `redirect`, `pause`, `resume`, `stop`, `reset`, `report`, `withdraw`), with every permitted transition and boundary/memory check appended as a validated event.
5. Upon completing tasks (or withdrawing/stopping), the session reaches its state outcome, authorised raters score completed tasks against the versioned rubric without converting skipped/withdrawn/failed tasks into zero, and researchers review descriptive summaries (with numerators, denominators, and freshness) and export approved de-identified data with a manifest.

## 5. Secondary Journeys
- **Researcher protocol & rubric authoring:** Researcher creates a draft protocol, defines conditions/scenarios/tasks/rubrics, validates parity/completeness, and locks the version once approved/used so subsequent edits create a new version.
- **Memory correction & deletion verification:** User edits a simulated memory to create a new active revision used in later turns, or deletes a memory and verifies it is excluded from active retrieval while retaining only policy-approved minimal audit metadata.
- **Co-design, literature, assistant & sandbox workflows:** Facilitator logs co-design proposals/decisions with rationale and dissent; researcher manages literature/evidence links, queries authorised documents with source citations and uncertainty flags, or tests models inside the isolated sandbox separate from scored sessions.
- **Governance, reproducibility & documentation:** Administrator/researcher reviews audit/consent/retention/deletion workflows, inspects protocol/code/dependency/dataset/export manifests, and tracks module status (`PLANNED`, `IMPLEMENTED`, `TESTED`, `RESEARCH-VALIDATED`).

## 6. Decision Points
- **User action:** Submitting consent on the information/consent step
  - **Condition:** Valid consent version and affirmative status recorded.
  - **Result:** Transitions session from `CREATED` -> `CONSENTED` (and `ASSIGNED` if allocated); if declined, exits cleanly without starting a scored session.
  - **Destination:** Assigned session task flow (`/session/[sessionId]`) or exit screen.
- **User action:** Triggering an interaction control (`pause`, `resume`, `challenge`, `redirect`, `stop`, `reset`, `report`, `withdraw`)
  - **Condition:** Action is valid for the current session/task state and authorised by role/protocol.
  - **Result:** Executes state transition/event in a transaction (e.g., `IN_PROGRESS` -> `PAUSED`, `PAUSED` -> `IN_PROGRESS`, or terminal `WITHDRAWN` / `COMPLETED`); rejects invalid transitions with `409` without mutating state, and blocks silent resumption from terminal states (`COMPLETED`, `WITHDRAWN`, `TECHNICAL_FAILURE`).
  - **Destination:** Updated session view with clear explanation of what changed, what did not change, and reversibility.
- **User action:** Editing a locked/used protocol, scenario, task, or rubric version
  - **Condition:** Version is already approved or used by a session.
  - **Result:** Rejects in-place mutation of the used version and requires creating a new version.
  - **Destination:** `/experiments` with new draft version workflow.
- **User action:** Exporting research data
  - **Condition:** User holds export permission and selects an approved de-identified scope.
  - **Result:** Generates export plus manifest (filters, protocol version, checksum, row count) and records an audit event; rejects unauthorised requests with `403`.
  - **Destination:** `/analytics` or governance/reproducibility view.

## 7. Edge Cases and Recovery
- **Invalid input:** Client and server (Pydantic) validate schemas, score ranges (`0..2` per domain in the proposed rubric), rule types, and payload sizes/depth; invalid inputs show field-level messages while preserving safe user text.
- **Failed request / `409` state conflict:** Displays clear error code/message and allowed actions without silently mutating invalid state; preserves form context where safe.
- **Lost connection / API unavailable:** Shows a persistent connection notice and retry guidance; does not silently queue sensitive actions or treat optimistic UI as persisted truth.
- **Missing permissions / IDOR attempt:** Enforces server-side ownership and role checks, returning `401`/`403`/`404` with a non-disclosing message.
- **Expired session / unauthenticated access:** Redirects or prompts to sign in (`401`) without exposing protected data or stack traces.
- **Cancelled action:** Dismissing a dialog or cancelling a destructive action leaves current state and records untouched.

## 8. Navigation Rules
- **Global navigation:** Role-aware left navigation with collapsible groups and active page indicator, plus top bar with project selector, environment indicator, live service-health status, help, and account controls; participant views use a distraction-free shell without researcher navigation or analytics.
- **Back behaviour:** Browser back/forward and explicit navigation respect server-persisted session/protocol states rather than rewinding terminal or locked states.
- **Protected routes:** Enforced by server-side authentication, RBAC, and object-level checks—never by hiding UI controls alone.
- **Deep links:** Supported for authorised routes and session IDs, validating permissions and state on load.
```[cite: 3]

---

Once you paste that into `APP-FLOW.md` and save it, let me know if you approve this `APP-FLOW.md` so we can move on to **File 4 of 6: `UI-UX-DESIGN-BRIEF.md`**[cite: 2, 3].