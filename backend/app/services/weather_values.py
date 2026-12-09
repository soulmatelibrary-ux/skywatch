"""근무 날씨 값 읽기 (작업 018) — 일지 행 weather JSONB 를 화면용 목록으로. 근무일지·기존 일지 응답이 같이 쓴다."""
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.log import Log
from app.schemas.shift_weather import WEATHER_CODES, WEATHER_MAX, WeatherEntry, WeatherInherited

# 이어받기 (작업 023): 야간에 자기 날씨가 없으면 같은 날 주간의 마지막 날씨. 주야·주간은 이어받지 않는다
INHERIT_FROM = {"야간": "주간"}


def entries_of(log: Log | None) -> list[WeatherEntry]:
    """저장된 값 중 올바른 항목만 (손으로 고친 DB 값이 화면을 깨지 않게)."""
    raw = (log.weather if log is not None else None) or []
    out = []
    for e in raw if isinstance(raw, list) else []:
        if isinstance(e, dict) and e.get("code") in WEATHER_CODES and e.get("at"):
            out.append(WeatherEntry(code=e["code"], at=str(e["at"]), by=e.get("by"), by_name=e.get("by_name")))
    return out[:WEATHER_MAX]


def last_code(log: Log) -> str | None:
    items = entries_of(log)
    return items[-1].code if items else None


def inherit_from(shift: str, own: list[WeatherEntry], source: Log | None) -> WeatherInherited | None:
    """이어받은 날씨 — 자기 기록이 있거나 이어받는 근무가 아니면 None. source 는 같은 날 주간 일지."""
    if shift not in INHERIT_FROM or own:
        return None
    items = entries_of(source)
    return WeatherInherited(**items[-1].model_dump(), from_shift=INHERIT_FROM[shift]) if items else None


def inherited(db: Session, d: date, shift: str, own: list[WeatherEntry]) -> WeatherInherited | None:
    """get·지금 근무·일지 상세·근무일지 보기가 같이 쓰는 이어받기 (저장·복사 없음)."""
    if shift not in INHERIT_FROM or own:
        return None
    source = db.scalar(select(Log).where(
        Log.date == d, Log.shift_type == INHERIT_FROM[shift], Log.is_deleted.is_(False)).limit(1))
    return inherit_from(shift, own, source)
