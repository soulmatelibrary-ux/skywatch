"""근무 날씨 기록 (작업 018) — 근무(날짜+근무 종류) 일지 행의 weather 읽기·저장, 지금 근무 날씨."""
from datetime import date, datetime, timedelta

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.models.log import Log
from app.models.user import User
from app.schemas.shift_weather import ShiftWeatherOut, WeatherPut
from app.services.roster_service import kst_now
from app.services.shift_log_service import ShiftLogError, ensure_log, find_log
from app.services.weather_values import entries_of, inherited


class WeatherConflict(Exception):
    """다른 사람이 먼저 바꿈 — current 에 지금 값."""
    def __init__(self, current: ShiftWeatherOut):
        super().__init__("다른 근무자가 먼저 날씨를 바꿨습니다. 바뀐 날씨를 다시 불러왔습니다.")
        self.current = current


def _out(db: Session, d: date, shift: str, log: Log | None) -> ShiftWeatherOut:
    own = entries_of(log)   # weather 는 자기 기록만 (put expected 비교 대상), 이어받은 날씨는 inherited 에 따로
    return ShiftWeatherOut(date=d, shift_type=shift, log_id=log.id if log else None, weather=own,
                           inherited=inherited(db, d, shift, own))


def current_shift(now: datetime) -> tuple[date, str]:
    """KST 지금 근무 — 09시 전은 전날 야간, 18시 전은 주간, 그 뒤는 야간 (utils/shiftText.currentShift 와 같음)."""
    if now.hour < 9:
        return now.date() - timedelta(days=1), "야간"
    return now.date(), "주간" if now.hour < 18 else "야간"


def current(db: Session) -> ShiftWeatherOut:
    d, shift = current_shift(kst_now())
    log = find_log(db, d, shift)
    if log is None:  # 그날 주야 일지면 그 일지가 지금 근무
        log = find_log(db, d, "주야")
        if log is not None:
            shift = "주야"
    return _out(db, d, shift, log)


def get(db: Session, d: date, shift: str) -> ShiftWeatherOut:
    return _out(db, d, shift, find_log(db, d, shift))


def _keys(items) -> list[tuple[str, str | None]]:
    return [(i.code, i.at) for i in items]


def put(db: Session, user: User, d: date, shift: str, body: WeatherPut) -> ShiftWeatherOut:
    # 새로 넣는 날씨만 바로 앞과 같은지 본다. 가운데를 지워 붙게 된 기존 날씨는 아래에서 하나로 합친다
    weather = body.weather
    if any(w.at is None and i and weather[i - 1].code == w.code for i, w in enumerate(weather)):
        raise ShiftLogError("같은 날씨를 연달아 넣을 수 없습니다.")
    log = find_log(db, d, shift)
    if log is None:
        if not body.weather:
            return _out(db, d, shift, None)
        log = ensure_log(db, d, shift, user)  # 날씨만으로도 일지 행을 만든다 (기존 생성 규칙 그대로)
    log = db.scalar(select(Log).where(Log.id == log.id).with_for_update().execution_options(populate_existing=True))
    stored = entries_of(log)
    if _keys(stored) != _keys(body.expected):
        db.rollback()
        raise WeatherConflict(get(db, d, shift))
    known = {(e.code, e.at): e for e in stored}
    now = kst_now().isoformat(timespec="seconds")
    result: list[dict] = []
    for w in body.weather:
        if w.at is None:
            result.append({"code": w.code, "at": now, "by": user.id, "by_name": user.name})
        elif (w.code, w.at) in known:
            result.append(known[(w.code, w.at)].model_dump())
        else:
            db.rollback()
            raise WeatherConflict(get(db, d, shift))
    # 연달아 같은 날씨는 앞의 것 하나만 남긴다 (화면 useShiftWeather.remove 와 같은 결과)
    result = [e for i, e in enumerate(result) if not i or result[i - 1]["code"] != e["code"]]
    # 날씨는 일지 본문 수정이 아니므로 updated_at(수정 시각)을 그대로 둔다
    db.execute(update(Log).where(Log.id == log.id).values(weather=result, updated_at=Log.updated_at))
    db.commit()
    return get(db, d, shift)
