"""근무 날씨 기록 API (작업 018) — 근무일지 쓰기·기존 일지 작성 창의 날씨 칸, 상단 바 효과의 지금 근무 날씨."""
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.common import ApiResponse
from app.schemas.shift_weather import ShiftWeatherOut, WeatherPut
from app.services import shift_weather_service as weather_service
from app.services.shift_log_service import ShiftLogError

router = APIRouter(prefix="/api/shift-logs", tags=["shift-logs"])
_SHIFT = Path(pattern="^(주간|야간|주야)$")


@router.get("/current-weather", response_model=ApiResponse[ShiftWeatherOut])
def get_current_weather(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    """KST 지금 근무(자정 넘은 야간은 전날 야간)의 날씨. 일지가 없거나 비어 있으면 빈 목록."""
    return ApiResponse.ok(data=weather_service.current(db))


@router.get("/{d}/{shift_type}/weather", response_model=ApiResponse[ShiftWeatherOut])
def get_weather(d: date, shift_type: str = _SHIFT, db: Session = Depends(get_db),
                _: User = Depends(get_current_user)):
    return ApiResponse.ok(data=weather_service.get(db, d, shift_type))


@router.put("/{d}/{shift_type}/weather", response_model=ApiResponse[ShiftWeatherOut])
def put_weather(body: WeatherPut, d: date, shift_type: str = _SHIFT, db: Session = Depends(get_db),
                me: User = Depends(get_current_user)):
    """누구나. expected 가 지금 값과 다르면 409, 일지 행이 없으면 날씨만으로 만든다."""
    try:
        data = weather_service.put(db, me, d, shift_type, body)
    except weather_service.WeatherConflict as e:
        raise HTTPException(status_code=409, detail=str(e))
    except ShiftLogError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return ApiResponse.ok(data=data, message="날씨를 저장했습니다")
