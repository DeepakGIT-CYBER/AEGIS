# AEGIS — Citizen-Centred AI Research & Evaluation Platform

- **License:** MIT License (see `LICENSE`)
- **Backend:** FastAPI + SQLite (`GET /health/ready`, `/api/v1/projects`, `/api/v1/protocols`, `/api/v1/consents`, `/api/v1/sessions`, `/api/v1/memories`, `/api/v1/task-scores`, `/api/v1/analytics/summary`, `/api/v1/exports`)
- **Frontend:** Next.js App Router + TypeScript workbench (`Dashboard`, `Companion Lab`, `Memory & Control`, `Experiment Studio`, `Analytics`, `Co-Design`, `Literature`, `Documentation`, `Governance`, and `Sign In Screen`)
- **Verification:** `pytest`, `tsc --noEmit`, `npm run build`, and live SQLite end-to-end API checks.