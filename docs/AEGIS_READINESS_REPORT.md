# AEGIS Readiness & Northumbria Alignment Report

- **Generated:** 2026-12-10 18:24:27 UTC
- **Target Baseline:** Preserves existing `v1.0.0`, `v2`, `v2.0`, and `v2.0.1` history untouched
- **Pytest Status:** Passed (`returncode=0`) — `12 passed, 1 warning in 3.01s`

## 1. Git Release Order & Recent Commits
- **Tags (chronological):** v1.0.0, v2, v2.0, v2.0.1
- **Recent log:**
  - `1a5b48b (HEAD -> master, tag: v2.0.1, origin/master, v2.0.1-backup) chore(structure): organize docs, clean caches, and normalize project layout after v2.0`
  - `254bdf6 (tag: v2.0, tag: v2, v2.0-backup, v2-backup) v2: safe row lookup for task_success, control_use, and usability in analytics`
  - `ba84271 v2: complete AEGIS v2 with safe analytics column access, passing tests, and MIT license`
  - `38c534a v2: safe withdrawn lookup in analytics summary`
  - `146504c v2: fix Path import, pass all tests, complete AEGIS workbench & exports`
  - `d4d73ee v2: complete AEGIS workbench, live analytics summary, and JSON/CSV exports`

## 2. Study Conditions & Scoring Rubric Marker Counts
- `familiarisation`: `2`
- `familiarization`: `0`
- `evaluation`: `40`
- `between-groups`: `0`
- `randomised`: `0`
- `randomized`: `0`
- `rubric`: `44`
- `comprehension`: `26`
- `task_success`: `14`
- `control_use`: `14`
- `usability`: `16`
- `agency`: `5`
- `calibration`: `2`
- `safety`: `4`

## 3. Demo/Seed Data & Privacy/Governance File Map
- **demo_email**: `README.md`, `frontend\src\app\page.tsx`
- **seed_logic**: `backend\app\main.py`
- **consent_flow**: `README.md`, `backend\app\api\v1\governance.py`, `backend\app\api\v1\rag_llm.py`, `backend\app\main.py`, `backend\app\schemas\controls.py`, `backend\app\services\controls.py`, `backend\app\services\governance.py`, `backend\app\tests\test_phase4_controls.py`, `docs\AEGIS_BUILD_SUMMARY.md`, `docs\APP-FLOW.md`, `docs\BACKEND-SCHEMA.md`, `docs\IMPLEMENTATION-PLAN.md`
- **withdrawal_flow**: `backend\app\schemas\controls.py`, `backend\app\services\controls.py`, `docs\APP-FLOW.md`, `docs\PRD.md`, `docs\TRD.md`
- **pseudonymisation**: `backend\alembic\versions\e64e7e1b2be6_phase3_governance_consent.py`, `backend\alembic\versions\f2f5a155574e_phase4_controls_state_machine.py`, `backend\app\api\v1\controls.py`, `backend\app\api\v1\governance.py`, `backend\app\api\v1\rag_llm.py`, `backend\app\main.py`, `backend\app\models\controls.py`, `backend\app\models\governance.py`, `backend\app\schemas\controls.py`, `backend\app\schemas\governance.py`, `backend\app\services\controls.py`, `backend\app\services\governance.py`

## 4. SQLite Databases & Row Counts
- **`backend\aegis.db`**
  - `projects`: `82`
  - `consents`: `68`
  - `sessions`: `69`
  - `boundaries`: `26`
  - `memories`: `13`
  - `protocols`: `26`
  - `task_scores`: `26`
  - `memory_state`: `1`
  - `memory_events`: `1`
  - `proposals`: `3`
  - `audit_events`: `337`
- **`backend\aegis_local.db`**
  - `alembic_version`: `1`
  - `baseline_records`: `0`
  - `users`: `2`
  - `projects`: `38`
  - `research_sessions`: `38`
  - `consent_records`: `38`
  - `identity_links`: `0`
  - `governance_events`: `76`
  - `protocol_versions`: `17`
  - `codesign_proposals`: `0`
  - `literature_records`: `0`
  - `sandbox_model_runs`: `0`
  - `session_events`: `70`
  - `boundary_rules`: `0`
  - `simulated_memories`: `7`
  - `task_score_records`: `11`
  - `export_manifests`: `12`
  - `boundary_revisions`: `0`
  - `memory_revisions`: `13`

## 5. Remaining Actions Before Formal Submission & Study
- Run end-to-end browser verification of sign-in, Companion Lab, memory/boundary revisions, session pause/resume/withdraw, task scoring, analytics denominators, and JSON/CSV/SHA-256 exports.
- Lock exact two-condition randomised between-groups setup, familiarisation + four evaluation tasks, and final citizen-informed scoring rubric.
- Review/clean demo credentials (`researcher@aegis.research`) and seeded test rows before real participant recruitment.
- Confirm CI workflows (`.github/workflows/aegis-ci.yml` and `deploy-pages.yml`) pass on the target branch and complete IELTS / Northumbria application requirements before **11 January 2027**.
