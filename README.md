# AEGIS 3.0 - Citizen-Centred AI Research & Evaluation Platform

**AEGIS 3.0** (`v3.0` / `v3.0.0`) is a reproducible research and evaluation workbench designed to investigate how adults can understand, challenge, correct, and govern problematic or over-reliant AI-companion interactions.

- **Scope:** Independent engineering prototype informing (not replacing) the proposed Northumbria `CDTAI27` study.
- **License:** MIT (`https://github.com/DeepakGIT-CYBER/AEGIS`).

## Quick Start (Any OS)

1. Clone: `git clone https://github.com/DeepakGIT-CYBER/AEGIS.git && cd AEGIS`
2. Backend: `cd backend && python -m venv .venv && pip install -r requirements.txt && uvicorn app.main:app --host 127.0.0.1 --port 8000`
3. Frontend: `cd frontend && npm install && npm run dev`