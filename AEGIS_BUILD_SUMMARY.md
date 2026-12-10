# AEGIS — Citizen-Centred AI Research & Evaluation Platform

Repository: `https://github.com/DeepakGIT-CYBER`

## Overview
AEGIS combines a **FastAPI + SQLite** governance and evaluation backend with a **Next.js App Router + TypeScript** research workbench designed for studying AI companion interactions, participant consent, session state transitions, memory inspection/correction, boundary evaluations, rubric task scoring, analytics summaries, reproducible exports, and local/remote LLM (such as Ollama) workflows.

## Key Capabilities
- **Governance & Lifecycle API:** Projects, protocols (`version_label`), consents (`GRANTED`), sessions (`CREATED` -> `CONSENTED` -> `ASSIGNED`), boundary evaluations, memory create/patch, rubric task scoring, analytics summaries, and SHA-256 export manifests.
- **Interactive Workbench:** Dashboard (including 1 -> 5 workflow pipeline), Companion Lab, Memory & Control, Experiment Studio, Analytics, Co-Design, Literature, Documentation, Governance, and Sign In Screen.
- **Deployment & CI Ready:** Includes Nginx reverse-proxy config, `systemd` service templates, `docker-compose.yml`, `.env.example`, and GitHub Actions CI workflow.

## Licensing & Legal Note
- Open-source software distributed under the **MIT License** (`LICENSE`).
- Software licensing under MIT does not by itself constitute patent issuance or legal advice; consult qualified legal counsel for formal IP or regulatory compliance.