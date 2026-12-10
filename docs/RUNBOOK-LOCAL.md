# Local Operations & Recovery Runbook (Zero-Cost / ₹0)

## 1. Local Startup
- **Backend (FastAPI + SQLite):** Run `alembic upgrade head` and `uvicorn app.main:app --reload --host 127.0.0.1 --port 8000` inside `backend` with `.venv` activated.
- **Frontend (Next.js):** Run `npm run dev` inside `frontend`.

## 2. Local SQLite Backup & Restore
- Backup `backend\aegis_local.db` to `aegis_local.db.bak` (outside tracked Git files).
- Restore `aegis_local.db.bak` back to `backend\aegis_local.db` if needed.

## 3. Status Claim Rule
- Only mark capabilities as `TESTED` when automated or verified checks have run and passed; keep unverified items `PLANNED`.
