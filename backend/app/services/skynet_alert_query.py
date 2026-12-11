"""SkyNet 키워드 알림 읽기 (작업 040) — 알림 상자 복원, 목록 띠(한 수집분 전부), 내 종 알림 읽음.

알림 뒤에 매칭 해제·삭제된 문서·게시글은 SkyNet DB 를 보고 뺀다(SkyNet DB 를 못 읽으면 저장한 그대로).
"""
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select, text, update
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.notification import Notification
from app.models.skynet_alert import SkynetAlert
from app.services.skynet_alert_items import http_only

logger = logging.getLogger(__name__)
BOX_ITEMS = 5
_POST_COLS = "id, atcl_id, brd_name, title, body_text, reg_dt, author, view_cnt, matched_keyword"


def board_direct_url(alert: SkynetAlert) -> str | None:
    return http_only(settings.BOARD_DIRECT_URL) or http_only(alert.board_url)


def to_out(alert: SkynetAlert, items: list[dict] | None = None, limit: int | None = BOX_ITEMS) -> dict:
    """화면용 — items 를 주면(살아 있는 것만 거른 목록) 그것으로 건수를 센다."""
    rows = alert.items if items is None else items
    return {"id": alert.id, "kind": alert.kind, "finished_at": alert.finished_at.isoformat(),
            "total": len(rows), "items": rows[:limit] if limit else rows,
            "board_direct_url": board_direct_url(alert)}


def _live(sk: Session, alert: SkynetAlert) -> tuple[list[dict], list[dict]]:
    """(아직 목록에 있는 항목, 게시글 전체 칸) — 문서는 매칭·숨김 여부, 게시글은 남아 있는지."""
    items = list(alert.items or [])
    try:
        if alert.kind == "docs":
            ids = [it["id"] for it in items if isinstance(it.get("id"), int)]
            alive = set(sk.execute(text(
                "SELECT id FROM crawl_documents WHERE id = ANY(:ids) AND matched_keyword IS NOT NULL AND (is_hidden IS NULL OR is_hidden = 0)"
            ), {"ids": ids}).scalars().all()) if ids else set()
            return [it for it in items if it.get("id") in alive], []
        atcl = [it["atcl_id"] for it in items if it.get("atcl_id")]
        posts = [dict(r) for r in sk.execute(text(
            f"SELECT {_POST_COLS} FROM crawl_board_posts WHERE atcl_id = ANY(:ids)"
        ), {"ids": atcl}).mappings().all()] if atcl else []
        alive = {p["atcl_id"] for p in posts}
        return [it for it in items if it.get("atcl_id") in alive], posts
    except Exception as e:  # SkyNet DB 를 못 읽어도 알림은 보여 준다
        logger.warning("skynet alert live check skipped: %s", e)
        sk.rollback()
        return items, []


def recent(db: Session, sk: Session, user_id: int, hours: int = 12) -> list[dict]:
    """최근 hours 시간 안, 내 종 알림이 아직 안 읽음인 알림(최신 먼저) — 새로고침·새 로그인 때 상자 복원."""
    since = datetime.now(timezone.utc) - timedelta(hours=hours)
    alerts = db.scalars(
        select(SkynetAlert)
        .join(Notification, (Notification.ref_id == SkynetAlert.id) & (Notification.type == "skynet"))
        .where(Notification.user_id == user_id, Notification.read_at.is_(None), SkynetAlert.created_at >= since)
        .order_by(SkynetAlert.id.desc()).limit(20)
    ).unique().all()
    return [to_out(a, _live(sk, a)[0]) for a in alerts]


def detail(db: Session, sk: Session, alert_id: int) -> dict | None:
    """한 수집분 전부(5건 제한 없음) + 게시판이면 게시글 칸 전체(상세 창용)."""
    alert = db.get(SkynetAlert, alert_id)
    if not alert:
        return None
    items, posts = _live(sk, alert)
    out = to_out(alert, items, limit=None)
    out["posts"] = posts
    return out


def mark_read(db: Session, user_id: int, alert_ids: list[int]) -> int:
    """내 SkyNet 종 알림만 읽음 — 다른 사람 알림은 그대로."""
    if not alert_ids:
        return 0
    res = db.execute(
        update(Notification)
        .where(Notification.user_id == user_id, Notification.type == "skynet",
               Notification.ref_id.in_(alert_ids), Notification.read_at.is_(None))
        .values(read_at=datetime.now(timezone.utc))
    )
    db.commit()
    return res.rowcount or 0
