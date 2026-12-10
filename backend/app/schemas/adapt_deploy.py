"""배포 묶음·심의 문서 올리기 입력 스키마 (작업 024). 글 칸 정리 규칙은 adapt_change 스키마와 같다."""
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.adapt_change import HTML_MAX, ReviewResult, _opt

DeployKind = Literal["base", "adapt", "non_skyline"]
DeployDocRole = Literal["plan", "result", "confirm", "other"]
# 올리기 표의 문서 종류: 심의 요청 / 심의 결과 / 적용 계획 / 적용 결과 / 2주 확인
UploadKind = Literal["request", "result", "plan", "applied", "confirm"]


class DeploySetCreate(BaseModel):
    applied_date: date | None = None
    kind: DeployKind = "adapt"
    pr_batch_id: int | None = None
    adapt_version: _opt(100) = None
    place: _opt(100) = None
    memo: _opt(20000) = None
    change_set_ids: list[int] = Field(default_factory=list, max_length=200)


class DeploySetUpdate(BaseModel):
    """보낸 칸만 바꾼다. cancelled 를 보내면 취소 표시/풀기. expected_updated_at 이 다르면 409."""
    applied_date: date | None = None
    kind: DeployKind | None = None
    pr_batch_id: int | None = None
    adapt_version: _opt(100) = None
    place: _opt(100) = None
    memo: _opt(HTML_MAX) = None   # [고치기] 메모는 편집기 HTML(작업 036) — 검토 메모와 같은 한도
    cancelled: bool | None = None
    expected_updated_at: datetime | None = None


class DeployMarkIn(BaseModel):
    """문서 없이 완료(결과 applied / 2주 confirmed) 표시·되돌리기."""
    mark: Literal["applied", "confirmed"]
    on: bool = True


class DeployItemsIn(BaseModel):
    change_set_ids: list[int] = Field(min_length=1, max_length=200)
    place: _opt(100) = None
    sort_order: int | None = None   # 빼기 되돌리기 — 뺀 자리로


class DeployMoveIn(BaseModel):
    to_deploy_set_id: int


class DeployDocIn(BaseModel):
    tech_doc_id: int
    role: DeployDocRole = "other"


class OnOffIn(BaseModel):
    on: bool = True


class UploadMeta(BaseModel):
    """파일 한 개 올리기의 확인된 값(미리보기에서 근무자가 고친 값). 모두 비워도 된다."""
    kind: UploadKind = "result"
    doc_no: _opt(100) = None
    title: _opt(500) = None
    meeting_date: date | None = None
    submit_dept: _opt(100) = None
    submit_date: date | None = None
    review_result: ReviewResult = None                     # 심의 결과 문서에서 읽은 결과(작업 035, kind=result 일 때만 채움)
    change_set_id: int | None = None                       # 붙일 기존 건(없으면 번호로 찾고, 그래도 없으면 새 건)
    deploy_set_ids: list[int] = Field(default_factory=list, max_length=10)   # 심의 건을 담을/배포 문서를 붙일 묶음
