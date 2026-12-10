# 문의사항 관리대장 Pydantic 스키마
from datetime import date, datetime
from pydantic import BaseModel, Field


class InquiryCreate(BaseModel):
    occurred_date: date
    occurred_time: str | None = None
    controller_sector: str | None = None
    sw_version: str | None = None
    received_by: int | None = None
    category: str | None = None
    keyword: str | None = None
    content: str | None = None
    status: str = "in_progress"
    completed_date: date | None = None
    pr_no: str | None = None
    note: str | None = None
    card_id: int | None = None


class InquiryUpdate(BaseModel):
    occurred_date: date | None = None
    occurred_time: str | None = None
    controller_sector: str | None = None
    sw_version: str | None = None
    received_by: int | None = None
    category: str | None = None
    keyword: str | None = None
    content: str | None = None
    status: str | None = None
    completed_date: date | None = None
    pr_no: str | None = None
    note: str | None = None


class InquiryResponse(BaseModel):
    id: int
    inquiry_no: str
    occurred_date: date
    occurred_time: str | None
    controller_sector: str | None
    sw_version: str | None
    received_by: int | None
    received_by_name: str | None
    received_by_raw: str | None
    category: str | None
    keyword: str | None
    content: str | None
    status: str
    completed_date: date | None
    pr_no: str | None
    note: str | None
    card_id: int | None
    created_by: int | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class CardInquiryDraft(BaseModel):
    """문의 분류 카드(근무일지·업무일지)와 함께 저장할 문의사항 칸 (작업 038). 제목·본문은 카드 것을 쓴다. 모두 선택."""
    enabled: bool = True                  # False 면 이번 저장에서는 문의사항을 만들지 않는다
    occurred_time: str | None = Field(None, max_length=10)   # 예) 0500z
    controller_sector: str | None = Field(None, max_length=100)
    sw_version: str | None = Field(None, max_length=20)
    category: str | None = Field(None, max_length=100)
    pr_no: str | None = Field(None, max_length=20)
    note: str | None = None
