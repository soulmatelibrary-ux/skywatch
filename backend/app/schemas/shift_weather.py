"""근무 날씨 기록 스키마 (작업 018). 값은 일지 행 weather JSONB 의 [{code, at, by, by_name}]."""
from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, Field

WeatherCode = Literal["clear", "clouds", "overcast", "rain", "snow", "fog", "dust", "wind", "storm"]
WEATHER_CODES = ("clear", "clouds", "overcast", "rain", "snow", "fog", "dust", "wind", "storm")
WEATHER_MAX = 3


class WeatherEntry(BaseModel):
    code: str
    at: str                       # ISO 시각(KST, +09:00) — 서버가 정한다
    by: Optional[int] = None      # 넣은 사람 user id
    by_name: Optional[str] = None


class WeatherKey(BaseModel):
    """화면이 보낸 항목. 기존 항목은 (code, at) 로 알아보고, at 이 없으면 새로 넣은 날씨다."""
    code: WeatherCode
    at: Optional[str] = None


class WeatherPut(BaseModel):
    weather: list[WeatherKey] = Field(default_factory=list, max_length=WEATHER_MAX)
    expected: list[WeatherKey] = Field(default_factory=list)   # 화면이 마지막으로 본 값 (다르면 409)


class WeatherInherited(WeatherEntry):
    """야간에 자기 날씨가 없을 때 같은 날 주간의 마지막 날씨 (작업 023). 저장하지 않고 보여 줄 때만 붙는다."""
    from_shift: str = "주간"


class ShiftWeatherOut(BaseModel):
    date: date
    shift_type: str
    log_id: Optional[int] = None
    weather: list[WeatherEntry] = []          # 이 근무 자체 기록 (put 의 expected 와 비교하는 값)
    inherited: Optional[WeatherInherited] = None   # weather 가 비었을 때만 (야간 ← 주간)
