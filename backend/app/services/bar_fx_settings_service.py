"""상단 바 효과 설정 (작업 022) — 기념일마다 며칠 전부터 상단 바에 예고할지. 모든 PC 공통.

skywatch_configs 의 bar_fx 행 하나에 {"lead_days": {기념일 코드: 0~30}} 을 둔다(DB 스키마 변경 없음).
모르는 코드는 버리고, 빠진 코드는 기본값(성탄절 10일, 나머지 1일=전날). 화면 utils/holidays.ts 와 같은 코드·기본값.
"""
import json

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.config import Config

KEY = "bar_fx"
LEAD_MIN, LEAD_MAX = 0, 30
DEFAULT_LEAD: dict[str, int] = {
    "newyear": 1, "seollal": 1, "samil": 1, "children": 1, "buddha": 1, "memorial": 1,
    "liberation": 1, "gaecheon": 1, "hangul": 1, "chuseok": 1, "christmas": 10,
}


class SettingsInvalid(ValueError):
    """예고 일수가 0~30 정수가 아니다."""


def _valid(v) -> bool:
    return isinstance(v, int) and not isinstance(v, bool) and LEAD_MIN <= v <= LEAD_MAX


def _merge(raw) -> dict[str, int]:
    """저장값(깨졌을 수 있음)을 기본값 위에 얹는다. 틀린 값·모르는 코드는 버린다."""
    lead = dict(DEFAULT_LEAD)
    if isinstance(raw, dict):
        for code, v in raw.items():
            if code in lead and _valid(v):
                lead[code] = v
    return lead


def _row(db: Session, lock: bool = False) -> Config | None:
    q = select(Config).where(Config.setting_key == KEY)
    return db.scalar(q.with_for_update() if lock else q)


def get_settings(db: Session) -> dict:
    """{lead_days, defaults} — 행이 없거나 깨졌으면 기본값."""
    row = _row(db)
    try:
        stored = json.loads(row.setting_value) if row is not None and row.setting_value else None
    except (ValueError, RecursionError):
        stored = None
    raw = stored.get("lead_days") if isinstance(stored, dict) else None
    return {"lead_days": _merge(raw), "defaults": dict(DEFAULT_LEAD)}


def save_settings(db: Session, lead_days: dict) -> dict:
    """받은 값 중 아는 코드만 검사해 저장한다(빠진 코드는 기본값). 마지막 저장이 이긴다."""
    clean = dict(DEFAULT_LEAD)
    for code, v in lead_days.items():
        if code not in clean:
            continue
        if not _valid(v):
            raise SettingsInvalid(f"예고 일수는 {LEAD_MIN}~{LEAD_MAX} 사이 정수여야 합니다.")
        clean[code] = v
    value = json.dumps({"lead_days": clean}, ensure_ascii=False)
    for attempt in (1, 2):   # 첫 저장을 두 PC 가 동시에 하면 한쪽 INSERT 가 겹친다 → 되돌리고 다시 읽어 덮어쓴다 (작업 023)
        row = _row(db, lock=True)
        if row is None:
            db.add(Config(setting_key=KEY, setting_value=value))
        else:
            row.setting_value = value
        try:
            db.commit()
            break
        except IntegrityError:
            db.rollback()
            if attempt == 2:
                raise
    return {"lead_days": clean, "defaults": dict(DEFAULT_LEAD)}
