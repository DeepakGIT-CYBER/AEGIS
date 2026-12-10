from fastapi import APIRouter, HTTPException, status
from app.core.database import check_db_connection

router = APIRouter()


@router.get("/health/live")
def health_live():
    return {"status": "ok", "service": "aegis-backend"}


@router.get("/health/ready")
def health_ready():
    if not check_db_connection():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"status": "unavailable", "database": "unreachable"},
        )
    return {"status": "ready", "database": "connected"}
