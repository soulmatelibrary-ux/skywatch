"""상단 바 효과 설정 저장 스키마 (작업 022). 값 검사는 서비스가 한다(모르는 코드는 무시)."""
from typing import Any

from pydantic import BaseModel, Field


class BarFxSettingsSave(BaseModel):
    lead_days: dict[str, Any] = Field(max_length=50)
