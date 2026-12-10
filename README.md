# AEGIS — Citizen-Centred AI Research & Evaluation Platform

GitHub Profile: https://github.com/DeepakGIT-CYBER

## Project Structure
- backend/app/main.py — FastAPI application and API v1 routes (SQLite persistence, consent, session transitions, boundary evaluation, memory, rubric scoring, analytics, SHA-256 exports)
- backend/app/tests/ — Automated pytest test suite
- frontend/src/app/page.tsx — Complete AEGIS research workbench UI (Sign In, Command Centre, Companion Lab, Memory & Control, Experiment Studio, Analytics, Co-Design, Literature, Documentation, Governance)
- deploy/ — Nginx, Docker Compose, and systemd service templates
- .env.example — Environment configuration template
- LICENSE — MIT License

## Step-by-Step Build & Run Guide
1. Start FastAPI backend on http://127.0.0.1:8000 from backend/.venv.
2. Start Next.js frontend on http://localhost:3000 from frontend/.
3. Sign in with valid email + password (default demo: researcher@aegis.research / Aegis@2026) or use workbench navigation after sign-in.
4. Click Bootstrap Live Study (SQLite) to create a project, protocol v1.0, consent, and session in SQLite.
5. Run rubric scores, analytics checks, Ollama prompts, and exports.