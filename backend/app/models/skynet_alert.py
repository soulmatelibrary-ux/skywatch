"""SkyNet 키워드 알림 (작업 040) — 수집 한 번 = 알림 한 건, 같은 문서·게시글은 한 번만."""
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.dialects.postgresql import JSONB

from app.db.database import Base


class SkynetAlert(Base):
    __tablename__ = "skywatch_skynet_alerts"

    id          = Column(Integer, primary_key=True)
    kind        = Column(String(10), nullable=False)          # docs | board
    finished_at = Column(DateTime(timezone=True), nullable=False)
    total       = Column(Integer, nullable=False, default=0)
    items       = Column(JSONB, nullable=False, default=list)  # 문서: id·keyword·title·dept·reg_date·detail_url·doc_number / 게시글: atcl_id·keyword·title·brd_name·reg_dt
    board_url   = Column(String(1000))                         # SkyNet 이 보낸 게시판 원문 주소 앞부분
    created_at  = Column(DateTime(timezone=True), nullable=False, server_default=func.now())


class SkynetAlertKey(Base):
    """이미 알린 문서·게시글 — `doc:<문서 id>` / `board:<atcl_id>`. 다음 수집에서 다시 잡혀도 알리지 않는다."""
    __tablename__ = "skywatch_skynet_alert_keys"

    item_key = Column(String(120), primary_key=True)
    alert_id = Column(Integer, ForeignKey("skywatch_skynet_alerts.id", ondelete="CASCADE"), nullable=False)
