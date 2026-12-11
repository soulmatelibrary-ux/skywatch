"""SkyNet 키워드 알림 API (작업 040).

POST /api/skynet-alerts/internal   ← SkyNet 크롤러만(공유 토큰 헤더 X-SkyWatch-Alert-Token). 토큰 설정이 없거나 다르면 403
GET  /api/skynet-alerts/recent     → 최근 12시간 안 내 안 읽은 SkyNet 알림(상자 복원, 줄은 5건까지)
GET  /api/skynet-alerts/{id}       → 한 수집분 전부(+ 게시판이면 게시글 칸 전체)
POST /api/skynet-alerts/read       ← {alert_ids} 내 종 알림만 읽음
"""
import hmac
import logging

from fastapi import APIRouter, Depends, Header, HTTPException, Response
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.db.session import get_db
from app.db.skynet_session import get_skynet_db
from app.models.user import User
from app.schemas.skynet_alert import SkynetAlertIn, SkynetAlertReadIn
from app.services import skynet_alert_query as query
from app.services import skynet_alert_service as svc

router = APIRouter(prefix="/api/skynet-alerts", tags=["skynet-alerts"])
logger = logging.getLogger(__name__)


def _token_ok(given: str | None) -> bool:
    want = settings.SKYNET_ALERT_TOKEN.strip()
    return bool(want) and bool(given) and hmac.compare_digest(given.encode(), want.encode())


@router.post("/internal")
def receive_alert(body: SkynetAlertIn, db: Session = Depends(get_db),
                  x_skywatch_alert_token: str | None = Header(default=None)):
    if not _token_ok(x_skywatch_alert_token):
        raise HTTPException(403, detail="forbidden")
    alert = svc.receive(db, body)
    if alert is None:
        return {"ok": True, "alert_id": None}
    svc.broadcast(alert)
    logger.info("skynet alert saved id=%s kind=%s total=%s", alert.id, alert.kind, alert.total)
    return {"ok": True, "alert_id": alert.id}


@router.get("/recent")
def recent_alerts(response: Response, db: Session = Depends(get_db), sk: Session = Depends(get_skynet_db),
                  me: User = Depends(get_current_user)):
    response.headers["Cache-Control"] = "no-store"
    return {"items": query.recent(db, sk, me.id)}


@router.post("/read")
def read_alerts(body: SkynetAlertReadIn, db: Session = Depends(get_db), me: User = Depends(get_current_user)):
    return {"ok": True, "read": query.mark_read(db, me.id, body.alert_ids)}


@router.get("/{alert_id}")
def alert_detail(alert_id: int, db: Session = Depends(get_db), sk: Session = Depends(get_skynet_db),
                 _: User = Depends(get_current_user)):
    out = query.detail(db, sk, alert_id)
    if out is None:
        raise HTTPException(404, detail="알림을 찾을 수 없습니다.")
    return out
