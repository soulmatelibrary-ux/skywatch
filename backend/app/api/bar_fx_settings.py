"""상단 바 효과 설정 API (작업 022) — 로그인한 근무자 누구나 읽고 바꾼다(관리자 제한 없음).

GET /api/bar-fx-settings   → {lead_days: {기념일 코드: 일}, defaults: {...}}
PUT /api/bar-fx-settings   ← {lead_days: {기념일 코드: 0~30}} → GET 과 같은 모양. 틀린 값은 400
"""
import logging

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.bar_fx_settings import BarFxSettingsSave
from app.services import bar_fx_settings_service as svc

router = APIRouter(prefix="/api/bar-fx-settings", tags=["bar-fx-settings"])
logger = logging.getLogger(__name__)


@router.get("")
def get_bar_fx_settings(response: Response, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    response.headers["Cache-Control"] = "no-store"
    return svc.get_settings(db)


@router.put("")
def save_bar_fx_settings(body: BarFxSettingsSave, db: Session = Depends(get_db),
                         me: User = Depends(get_current_user)):
    try:
        out = svc.save_settings(db, body.lead_days)
    except svc.SettingsInvalid as e:
        raise HTTPException(400, detail=str(e))
    logger.info("bar fx settings saved user_id=%s", me.id)
    return out
