"""적응자료 변경 건 입력 스키마 — 길이 제한은 컬럼 길이대로(작업 014).

글 칸은 NUL·제어문자(탭·줄바꿈 제외)·짝 없는 서로게이트와 앞뒤 공백을 지우고, 빈 글은 None(비움)으로 받는다.
"""
import re
from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, BeforeValidator, Field, StringConstraints


# DB(NUL)·엑셀 내려받기(제어문자)에서 오류가 나는 글자. 탭(09)·줄바꿈(0A·0D)은 둔다.
# 짝 없는 서로게이트는 DB 저장 때 utf-8 인코딩 오류를 내므로 지운다(doc_text_extract.clean_text 와 같은 방식)
_CTRL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff]")
# 대상 이름은 세로탭(0B)·폼피드(0C)를 남겨 norm_name 이 빈칸으로 바꾸게 한다(화면 normName 과 같은 결과)
_NAME_CTRL = re.compile(r"[\x00-\x08\x0e-\x1f\ud800-\udfff]")


def _clean(value):
    return _CTRL.sub("", value) if isinstance(value, str) else value


def _clean_name(value):
    return _NAME_CTRL.sub("", value) if isinstance(value, str) else value


def _blank_none(value):
    if isinstance(value, str):
        value = _clean(value).strip()
        return value or None
    return value


CleanStr = Annotated[str, BeforeValidator(_clean)]
NameStr = Annotated[str, BeforeValidator(_clean_name)]


def _opt(max_len: int | None = None):
    return Annotated[Annotated[str, StringConstraints(max_length=max_len)] | None, BeforeValidator(_blank_none)]


Source = Literal["committee", "request", "self", "vendor"]
ChangeType = Annotated[Literal["개선요청", "긴급변경", "정기변경"] | None, BeforeValidator(_blank_none)]
ReviewResult = Annotated[Literal["승인", "반려", "보류"] | None, BeforeValidator(_blank_none)]
DocRole = Literal["원본", "검토자료", "수정내역", "결과문서", "기타", "심의요청", "심의결과"]  # 심의요청·심의결과 = 작업 024
Action = Literal["add", "change", "delete"]
HTML_MAX = 2_000_000   # 작업 내용·검토 메모(그림은 업로드 주소라 HTML 자체는 작다)
TEXT_MAX = 200_000     # 정의 전/후·사유


class AdaptRowIn(BaseModel):
    target_kind: _opt(50) = None          # 비우면 '기타'
    action: Action = "change"
    target_name: NameStr = Field(max_length=200)   # 서버가 normName 으로 맞춘다
    system: _opt(20) = None
    val_before: _opt(200) = None
    val_after: _opt(200) = None
    unit: _opt(30) = None
    def_before: _opt(TEXT_MAX) = None
    def_after: _opt(TEXT_MAX) = None
    reason: _opt(TEXT_MAX) = None


class AdaptRowsCreate(BaseModel):
    rows: list[AdaptRowIn] = Field(min_length=1, max_length=1000)


class AdaptRowUpdate(BaseModel):
    """보낸 칸만 바꾼다. expected_updated_at 이 지금 값과 다르면 409."""
    target_kind: _opt(50) = None
    action: Action | None = None
    target_name: NameStr | None = Field(default=None, max_length=200)
    system: _opt(20) = None
    val_before: _opt(200) = None
    val_after: _opt(200) = None
    unit: _opt(30) = None
    def_before: _opt(TEXT_MAX) = None
    def_after: _opt(TEXT_MAX) = None
    reason: _opt(TEXT_MAX) = None
    expected_updated_at: datetime | None = None


class AdaptDocLinkIn(BaseModel):
    tech_doc_id: int
    role: DocRole = "기타"
    sort_order: int | None = None


class AdaptDocLinkUpdate(BaseModel):
    role: DocRole | None = None
    sort_order: int | None = None


class _SetFields(BaseModel):
    doc_no: _opt(100) = None
    change_type: ChangeType = None
    meeting_date: date | None = None
    review_result: ReviewResult = None
    request_dept: _opt(100) = None
    request_date: date | None = None
    reply: _opt(500) = None
    proposer_id: int | None = None
    review_note: _opt(HTML_MAX) = None
    work_note: _opt(HTML_MAX) = None
    worker_id: int | None = None
    work_date: date | None = None
    base_version: _opt(100) = None
    pr_batch_id: int | None = None
    adapt_version: _opt(100) = None
    applied_date: date | None = None


class AdaptSetCreate(_SetFields):
    source: Source = "committee"
    title: CleanStr = Field(min_length=1, max_length=500)
    docs: list[AdaptDocLinkIn] = Field(default_factory=list, max_length=100)
    rows: list[AdaptRowIn] = Field(default_factory=list, max_length=1000)


class AdaptSetUpdate(_SetFields):
    """보낸 칸만 바꾼다(null 을 보내면 비움). expected_updated_at 이 지금 값과 다르면 409."""
    source: Source | None = None
    title: CleanStr | None = Field(default=None, max_length=500)
    expected_updated_at: datetime | None = None
