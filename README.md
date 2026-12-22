# AEGIS 3.0 — Citizen-Centred AI Research & Evaluation Platform

**AEGIS 3.0** (`v3.0` / `v3.0.0`) is a reproducible research and evaluation workbench designed to investigate how adults can understand, challenge, correct, and govern problematic or over-reliant AI-companion interactions.

---

## Core Architecture & Workbench Modules

- **SHIELD LAB**: Research entry and study framing focused on agency, friction, correction, and governance in AI-companion interactions.
- **Companion Lab**: Interactive environment for live controls, behavioural observation, and execution tracing.
- **Memory & Control**: Persistent inspection and revision management over stored interaction state and local SQLite records.
- **Governance Hub**: Consent controls, policy boundaries, and auditability logs supporting accountable human-AI evaluation.

---

## Technology Stack

- **Backend**: Python, FastAPI, SQLAlchemy / SQLite (local persistence), and local model/LLM integration (Ollama).
- **Frontend**: Next.js (Turbopack), TypeScript, and static/standard build support (`NEXT_EXPORT_STATIC`).
- **Verification & CI**: Automated backend test suite (`pytest`), TypeScript type-checking (`tsc --noEmit`), production/static build checks, and GitHub Actions (`AEGIS CI Verification`).

---

## Repository & Study Documentation

- `docs/NORTHUMBRIA_STUDY_PROTOCOL.md` — Research study protocol, experimental framing, and evaluation methodology.
- `docs/NORTHUMBRIA_READINESS_CHECKLIST.md` — Readiness tracking and alignment checklist for PhD research milestones.
- `deploy/` — Local and deployment configuration assets.

---

## Local Setup & Verification

### 1. Backend (FastAPI on :8000)

```powershell
cd C:\Users\Dell\Desktop\AEGIS\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Run backend tests:

```powershell
cd C:\Users\Dell\Desktop\AEGIS\backend
$env:PYTHONPATH = (Get-Location).Path
.\.venv\Scripts\python.exe -m pytest -q
```

### 2. Frontend (Next.js on :3000)

```powershell
cd C:\Users\Dell\Desktop\AEGIS\frontend
npx tsc --noEmit
npm run build
npm run start -- -H 127.0.0.1 -p 3000
```

### 3. Health Checks

- Backend readiness: http://127.0.0.1:8000/health/ready
- Frontend workbench: http://127.0.0.1:3000/

---

## Versioning & Release Baseline

- **Current Baseline**: `v3.0` / `v3.0.0` (**AEGIS 3.0**)
- **Historical Continuity**: Prior version tags (`v1.0.0` through `v2.0.7`) are preserved in Git history for full traceability.

---

## Author & Research Context

- **Author**: Gajula Deepak (`DeepakGIT-CYBER`)
- **Context**: Northumbria PhD research preparation and citizen-centred AI evaluation systems.
- **License**: See `LICENSE` (MIT).
