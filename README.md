# AEGIS 3.0.0 — Citizen-Centred AI Research & Evaluation Platform

<p align="center">
  <strong>Designed and developed by Deepak Reddy</strong><br/>
  <em>An independent research prototype for studying human agency, memory control, and accountable AI-companion interactions.</em>
</p>

<p align="center">
  <a href="https://aegis-web-ienf.onrender.com/">Live application</a> ·
  <a href="https://aegis-api-yxtu.onrender.com/docs">API documentation</a> ·
  <a href="https://github.com/DeepakGIT-CYBER/AEGIS">Source code</a> ·
  <a href="https://github.com/DeepakGIT-CYBER">Developer profile</a>
</p>

---

## Overview

**AEGIS** is an independently developed AI research and evaluation workbench focused on a practical question:

> How can people understand, challenge, correct, and retain meaningful control over AI-companion behaviour and stored conversational memory?

The platform brings together an interactive research interface, a Python API, structured local data storage, memory-control workflows, study and experiment views, analytics, co-design proposals, and governance-oriented records. The API now requires explicit GRANTED consent before creating a participant session; consent defaults to PENDING.

AEGIS is intended to support prototyping, research-method development, and controlled evaluation. It is **not represented as a clinically validated system, a certified safety product, or a production-ready enterprise platform**. Its safeguards, AI behaviour, access controls, and research workflows require further independent testing before real participant or sensitive data is used.

## Project links

| Resource | Link |
|---|---|
| Live web application (currently on the previous deployment branch) | https://aegis-web-ienf.onrender.com/ |
| New project overview route (available after the upgrade is deployed) | https://aegis-web-ienf.onrender.com/about |
| Backend API | https://aegis-api-yxtu.onrender.com/ |
| Interactive API reference | https://aegis-api-yxtu.onrender.com/docs |
| API liveness check | https://aegis-api-yxtu.onrender.com/health/live |
| API readiness check | https://aegis-api-yxtu.onrender.com/health/ready |
| GitHub repository | https://github.com/DeepakGIT-CYBER/AEGIS |
| Developer profile | https://github.com/DeepakGIT-CYBER |

The hosted services use Render's free plan. Initial page loads may take time after inactivity. Availability and the current deployed commit should be checked before relying on the hosted demonstration.

> **Which README are visitors seeing?** This documentation is on the `aegis-v3.1-upgrade` development branch. GitHub's repository homepage displays the README from the default `master` branch until the pull request is reviewed and merged. The upgrade is not deployed just because its branch or pull request exists. To read this version from any phone or computer, open the branch-specific [README link](https://github.com/DeepakGIT-CYBER/AEGIS/blob/aegis-v3.1-upgrade/README.md).

## What the platform contains

The current interface is organised into the following work areas:

| Area | Purpose |
|---|---|
| Command Centre | A consolidated view of project activity and system status. |
| Companion Lab | An interactive space for exploring AI-companion scenarios and control actions. |
| Memory & Control | Interfaces for inspecting and changing stored memory state. |
| Experiment Studio | Research and protocol-oriented workflows. |
| Analytics | Views and exports for recorded evaluation measures. |
| Co-Design | A place to record and review user or stakeholder proposals. |
| Literature | A research-oriented workspace for literature context. |
| Documentation | In-application project and workflow guidance. |
| Governance | Consent, access, audit, and reproducibility-oriented views. |

The presence of a screen or workflow does not, by itself, establish that the underlying process has been independently validated. Some interface values and example records may be demonstration data. Do not interpret sample metrics as findings from real participants.

## Design principles

AEGIS is being developed around these principles:

1. **Human agency:** people should be able to understand and challenge consequential system behaviour.
2. **Meaningful memory control:** stored information should be inspectable and correctable, with changes made visible.
3. **Transparency:** system actions and evaluation outputs should be traceable and explainable.
4. **Research integrity:** distinguish demonstration data, model output, measured results, and verified evidence.
5. **Privacy by design:** minimise personal data, limit access, and define retention and deletion procedures before collecting research data.
6. **Reproducibility:** document configurations, test assumptions, and make evaluation procedures repeatable.

## Architecture

```mermaid
flowchart TD
    U[Researcher / Reviewer] --> UI[Next.js and React web interface]
    UI -->|HTTP / JSON| API[FastAPI application]
    API --> DB[(SQLite database)]
    API --> AI[Optional local Ollama integration]
    API --> GOV[Memory, consent, audit and evaluation workflows]
    GOV --> DB
    API --> DOCS[OpenAPI / Swagger documentation]
```

### Technology

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS.
- **Backend:** Python, FastAPI, Pydantic, Uvicorn.
- **Current database implementation:** SQLite, with SQLAlchemy database-engine configuration.
- **Optional model integration:** Ollama-compatible local model endpoint.
- **Hosting:** Render web services.
- **API contract:** FastAPI-generated OpenAPI documentation.

The architecture above describes the repository's current implementation direction. It does not imply that every integration is enabled in the hosted environment. In particular, a hosted model provider must be configured and tested before AI responses can be treated as genuine model-backed results.

## Repository layout

```text
AEGIS/
├── backend/
│   ├── app/
│   │   ├── core/
│   │   └── main.py
│   ├── requirements.txt
│   └── tests/                 # Test location, where present
├── frontend/
│   ├── src/
│   │   └── app/
│   ├── package.json
│   └── next.config.ts
├── docs/
│   ├── NORTHUMBRIA_STUDY_PROTOCOL.md
│   └── NORTHUMBRIA_READINESS_CHECKLIST.md
├── deploy/
└── README.md
```

Additional files may exist in the repository. This overview highlights the principal application areas rather than listing every source file.

## Configure secure local access

This branch no longer contains public demo usernames or passwords. API v1 endpoints require a server-issued bearer token. You must provision at least one account before signing in.

From the `backend` directory, run:

```powershell
python scripts/bootstrap_security.py --email you@example.com --name "Deepak Reddy" --role admin
```

Enter a strong password when prompted. The script creates `backend/.env`, which is excluded by Git. It contains:

- `AEGIS_USERS_JSON` — account metadata and a PBKDF2-SHA256 password hash;
- `AEGIS_AUTH_SECRET` — a random signing secret;
- `AEGIS_CORS_ORIGINS` — the allowed browser origin;
- `AEGIS_DB_PATH` — the local SQLite database path.

The backend loads this file automatically when it starts. Do not upload it, commit it, or share its contents publicly.

For Render, copy the values from this local `.env` file into the **backend service only** in the Render dashboard. Set `AEGIS_CORS_ORIGINS` to `https://aegis-web-ienf.onrender.com`. Never put secrets in GitHub, README files, frontend environment variables, or screenshots. If the secrets are missing, sign-in fails closed.

The current API uses SQLite. `AEGIS_DB_PATH` can point to a mounted persistent disk path, but the existing free Render service does not have a persistent disk configured. Do not use it for real research records until durable storage, backup, and restore have been provisioned and tested.

## Run AEGIS locally

Use the **upgrade branch** for the current v3.0 hardening work. The default `master` branch is still the previous deployed baseline.

### Windows 10/11 and VS Code

Requirements: Git, Python 3.11+, Node.js 22+, npm, and Visual Studio Code.

1. Open PowerShell. **If you are creating a fresh copy**, clone into a folder that does not already exist:

```powershell
git clone --single-branch --branch aegis-v3.1-upgrade https://github.com/DeepakGIT-CYBER/AEGIS.git D:\AEGIS
cd D:\AEGIS
code .
```

If `D:\AEGIS` already exists, **do not run git clone again**. Open that existing folder in VS Code, then update it safely:

```powershell
cd D:\AEGIS
git status
git fetch origin
git switch aegis-v3.1-upgrade
git pull --ff-only origin aegis-v3.1-upgrade
code .
```

If the branch is not yet present locally, use `git switch --track -c aegis-v3.1-upgrade origin/aegis-v3.1-upgrade` instead of the `git switch` line above. If `git status` shows work you need to keep, commit or back it up before switching branches.

2. **Run the one-command local setup and launch helper** from the repository root:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force
.\scripts\repair-and-start.ps1
```

The helper creates the Python virtual environment if needed, installs backend requirements, installs the exact frontend dependencies from `package-lock.json`, and securely prompts you to provision the first administrator if `backend\.env` does not exist. It never prints your password or writes secrets into Git. It then invokes the verification/startup script.

The verification/startup script runs backend compilation and tests, frontend lint, TypeScript checks and a production build. It chooses free local ports without terminating unknown processes, backs up the local environment file outside the repository, updates the local CORS allow-list, verifies that the backend exposes `/auth/login`, checks the browser-origin preflight, and starts both services only after the checks pass. Logs are written under `logs\`.

Use the exact URLs printed by the script. The default ports are 8000 (API) and 3000 (web), but another free port may be selected if either default is occupied. If a code or test check fails, the helper stops and prints the failure; it does **not** blindly rewrite source code, because automatic unreviewed code mutation could damage the project.

### macOS / Linux

The one-command repair/start helper is Windows PowerShell-specific. On macOS or Linux, create a Python virtual environment in `backend`, install `backend/requirements.txt`, install frontend dependencies with `npm ci`, provision an administrator with `backend/scripts/bootstrap_security.py`, then start Uvicorn and Next.js in separate terminals. Set `AEGIS_CORS_ORIGINS` to the exact browser origin and `NEXT_PUBLIC_API_BASE_URL` to the API URL before starting the frontend.

### Manual checks

Backend (from `backend`, with its virtual environment active):

```bash
python -m compileall -q app
python -m pytest -q
```

Frontend (from `frontend`):

```bash
npx tsc --noEmit
npm run lint
npm run build
```

A passing test suite and production build verify only the checks they execute; they do not establish production security, research validity, or correctness of every participant workflow.

## Configuration

The frontend reads the API base URL from `NEXT_PUBLIC_API_BASE_URL`. The backend uses `AEGIS_CORS_ORIGINS`, `AEGIS_AUTH_SECRET`, `AEGIS_USERS_JSON`, and `AEGIS_DB_PATH`, plus optional `OLLAMA_BASE_URL` and `OLLAMA_MODEL`.

Do not commit API keys, passwords, `backend/.env`, database files, participant records, or other secrets. Use the hosting provider's secret environment-variable settings for deployments.

## Research integrity and responsible use

Before using AEGIS in a study involving people or personal information, the deployment must be reviewed and appropriately prepared. At minimum:

- obtain the necessary institutional ethics approval and informed consent;
- use pseudonymisation and data minimisation;
- define access permissions and secure authentication;
- document retention, withdrawal, export, and deletion procedures;
- verify that backups and recovery procedures work;
- test privacy and security controls;
- distinguish real model output from fallback or demonstration responses;
- validate citations against actual source documents;
- ensure that analytics are calculated from real, consented records;
- do not upload confidential or identifiable research data to this public demonstration.

The upgrade branch adds server-side login using PBKDF2 password hashes, signed eight-hour bearer tokens, reviewer read-only enforcement, and an explicit CORS allowlist. It also removes fabricated sample metrics, unverified citations, and untested guardrail pass claims from the application views. These controls are not active on the existing public deployment until this branch is reviewed, configured with secrets, and deployed. The current data layer remains SQLite; managed PostgreSQL, persistent production storage, distributed rate limiting, stronger session lifecycle controls, model-backed retrieval, and end-to-end security testing remain outstanding. Treat the hosted instance as a demonstration only.

## Version history and development approach

AEGIS has been developed iteratively. Earlier project versions are retained in Git history and should remain available for comparison and reproducibility.

The 3.0.0 hardening work is being developed on the separate branch:

`aegis-v3.1-upgrade` (branch label retained for continuity; application release target is 3.0.0).

This branch is intended to provide a controlled next iteration without rewriting historical version files or tags. Changes should be reviewed and tested before they are merged into the deployment branch. A branch name is a development label, not a claim that a release has passed verification.

## Roadmap

| Priority | Workstream | Completion evidence |
|---|---|---|
| 1 | Deployment reliability | Latest intended commit deployed; frontend/API integration and public routes checked. |
| 2 | Authentication and authorisation | Secure identity, server-side role enforcement, protected endpoints, restricted CORS, and security tests. |
| 3 | Data durability | Managed persistent database, migrations, backups, restore drills, and documented retention controls. |
| 4 | AI and retrieval validation | Configured model provider, source-grounded citations, fallback transparency, memory tests, and repeatable evaluations. |
| 5 | Research governance | Verified consent and withdrawal flows, audit integrity, data minimisation, and documented study procedures. |
| 6 | Public presentation | Architecture documentation, screenshots, demonstration recording, contribution notes, and release notes. |
| 7 | Quality assurance | Automated tests, dependency checks, accessibility review, responsive testing, and reproducible deployment. |

A feature is considered complete only when its implementation, tests, and evidence support that claim.

## Creator and project attribution

**Creator and developer:** Deepak Reddy  
**GitHub:** [DeepakGIT-CYBER](https://github.com/DeepakGIT-CYBER)  
**Project repository:** [github.com/DeepakGIT-CYBER/AEGIS](https://github.com/DeepakGIT-CYBER/AEGIS)

AEGIS is an independent software and research-prototyping project. The repository is the primary source for implementation history, code, and project documentation.

## Licence

This project is distributed under the [MIT License](LICENSE). Please read the licence file for the applicable permissions, conditions, and warranty disclaimer. The MIT License permits reuse subject to its terms; it does not prevent others from copying or redistributing code. Preserve appropriate copyright and licence notices when distributing permitted copies.

## Acknowledgements

AEGIS builds on the open-source technologies listed above. Their respective authors and communities retain ownership of their projects and trademarks.

---

<p align="center">
  <strong>AEGIS — Human agency. Transparent memory. Accountable AI.</strong><br/>
  Created and developed by Deepak Reddy.
</p>
