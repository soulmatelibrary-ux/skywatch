"""SkyNet 키워드 알림 스키마 (작업 040). 글자 길이는 서비스가 잘라 저장한다(긴 제목 때문에 알림 전체가 거절되지 않게)."""
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class SkynetAlertItemIn(BaseModel):
    """문서는 id(SkyNet 문서 번호)·detail_url, 게시글은 atcl_id 가 있어야 한다."""
    id: int | None = None
    keyword: str | None = None
    title: str | None = None
    dept: str | None = None
    dept_name: str | None = None  # SkyNet 수집 부서 — 같은 문서 판단 키(수집 부서 + 문서번호)
    reg_date: str | None = None
    detail_url: str | None = None
    doc_number: str | None = None
    atcl_id: str | None = None
    brd_name: str | None = None
    reg_dt: str | None = None


class SkynetAlertIn(BaseModel):
    kind: Literal["docs", "board"]
    finished_at: datetime | None = None
    items: list[SkynetAlertItemIn] = Field(default_factory=list, max_length=1000)
    board_direct_url: str | None = None


class SkynetAlertReadIn(BaseModel):
    alert_ids: list[int] = Field(default_factory=list, max_length=200)
