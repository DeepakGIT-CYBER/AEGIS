from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, String
from app.core.database import Base


class BaselineRecord(Base):
    __tablename__ = "baseline_records"

    id = Column(String(64), primary_key=True)
    name = Column(String(120), nullable=False)
    status = Column(String(32), nullable=False, default="PLANNED")
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
