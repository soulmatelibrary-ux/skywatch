"""SkyNet 키워드 알림 받기 (작업 040).

SkyNet 이 수집 끝에 "이번에 새로 매칭된 문서·게시글"을 보내면 이미 알린 것을 빼고 알림 한 건을 저장한다.
종 알림은 활성 사용자 전원에게 한 줄씩(읽음은 사람마다), 화면 상자·소리는 WebSocket 접속자에게만 보낸다.
"""
import asyncio
from datetime import datetime

from sqlalchemy import insert, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from app.models.notification import Notification
from app.models.skynet_alert import SkynetAlert, SkynetAlertKey
from app.models.user import User
from app.schemas.skynet_alert import SkynetAlertIn
from app.services.skynet_alert_items import clean, http_only


def notification_body(alert: SkynetAlert) -> str:
    """예: SkyNet 12:04 키워드 문서 3건: 레이더 자료처리장치 정기… 외 2건 (작성자 이름 없음)."""
    hhmm = alert.finished_at.astimezone().strftime("%H:%M")
    what = "문서" if alert.kind == "docs" else "게시글"
    first = (alert.items[0].get("title") or "(제목 없음)") if alert.items else ""
    if len(first) > 30:
        first = first[:30] + "…"
    more = f" 외 {alert.total - 1}건" if alert.total > 1 else ""
    return f"SkyNet {hhmm} 키워드 {what} {alert.total}건: {first}{more}"


def receive(db: Session, data: SkynetAlertIn) -> SkynetAlert | None:
    """새로 알릴 것이 없으면 None(매칭 0건·이미 알린 문서). 있으면 알림 + 종 알림(활성 사용자 전원) 저장.

    키는 INSERT ... ON CONFLICT DO NOTHING 으로 넣어 실제로 들어간 키의 항목만 남긴다 — 같은 수집분이
    동시에 들어오거나 일부만 겹쳐도 새 항목은 버리지 않는다.
    """
    rows = clean(data)
    if not rows:
        return None
    finished = (data.finished_at or datetime.now()).astimezone()
    alert = SkynetAlert(kind=data.kind, finished_at=finished, total=0, items=[],
                        board_url=http_only(data.board_direct_url))
    db.add(alert)
    db.flush()
    got = set(db.scalars(
        pg_insert(SkynetAlertKey).values([{"item_key": k, "alert_id": alert.id} for k, _ in rows])
        .on_conflict_do_nothing(index_elements=["item_key"]).returning(SkynetAlertKey.item_key)
    ).all())
    fresh = [it for k, it in rows if k in got]
    if not fresh:
        db.rollback()
        return None
    alert.items, alert.total = fresh, len(fresh)
    user_ids = db.scalars(select(User.id).where(User.is_active.is_(True))).all()
    body = notification_body(alert)
    ref_type = "skynet_docs" if alert.kind == "docs" else "skynet_board"
    if user_ids:
        db.execute(insert(Notification), [
            {"user_id": uid, "type": "skynet", "ref_type": ref_type, "ref_id": alert.id, "body": body}
            for uid in user_ids
        ])
    db.commit()
    db.refresh(alert)
    return alert


def broadcast(alert: SkynetAlert) -> None:
    """접속 중인 모든 창에 알림 상자 자료를 보낸다(요청 스레드에서 부름 — 이벤트 루프로 넘김)."""
    from app.core.loop_ref import get_loop
    from app.services.skynet_alert_query import to_out
    from app.websocket.manager import manager
    loop = get_loop()
    if loop and loop.is_running():
        asyncio.run_coroutine_threadsafe(manager.broadcast({"type": "skynet_alert", "alert": to_out(alert)}), loop)
