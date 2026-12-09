"""적응자료 변경 건 서비스 공용 — 예외·대표 날짜·충돌 검사·단계 채움 계산."""
from datetime import datetime, timedelta, timezone

from sqlalchemy import Date, cast, func, select
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeSet
from app.models.user import User
from app.utils.adapt_text import has_html_content


class AdaptNotFound(Exception):
    """건·줄·연결이 없거나 지워짐 (404). 메시지는 화면에 그대로 보인다."""


class AdaptInvalid(ValueError):
    """잘못된 요청 (400). 메시지는 화면에 그대로 보인다."""


class AdaptConflict(Exception):
    """다른 근무자가 먼저 고침 (409). 메시지는 화면에 그대로 보인다."""


S = AdaptChangeSet
# 대표 날짜: 수정일 → 적용일 → 회의일 → 요청일 → 만든 날 (대상 이력·목록 정렬·기간 거르기 공통)
REP_DATE = func.coalesce(S.work_date, S.applied_date, S.meeting_date, S.request_date, cast(S.created_at, Date))


def rep_date(s: AdaptChangeSet):
    return s.work_date or s.applied_date or s.meeting_date or s.request_date or (
        s.created_at.date() if s.created_at else None)


def user_names(db: Session, ids) -> dict[int, str]:
    ids = {i for i in ids if i}
    return dict(db.execute(select(User.id, User.name).where(User.id.in_(ids))).all()) if ids else {}


def live_set(db: Session, set_id: int, lock: bool = False) -> AdaptChangeSet:
    q = select(S).where(S.id == set_id)
    obj = db.scalars(q.with_for_update() if lock else q).first()
    if obj is None or obj.is_deleted:
        raise AdaptNotFound("이 변경 건을 찾을 수 없습니다. 지워졌을 수 있습니다.")
    return obj


def check_expected(db: Session, obj, expected: datetime | None, user_id: int, what: str) -> None:
    """expected_updated_at 이 지금 값과 다르면 409(보내지 않으면 검사 안 함). 고친 사람 이름을 붙인다."""
    if expected is None:
        return
    if expected.tzinfo is None:
        expected = expected.replace(tzinfo=timezone.utc)
    if obj.updated_at is not None and abs(obj.updated_at - expected) < timedelta(milliseconds=1):
        return
    msg = f"다른 근무자가 먼저 이 {what}을 고쳤습니다. 새 내용을 불러온 뒤 다시 저장해 주세요."
    who = obj.updated_by if obj.updated_by and obj.updated_by != user_id else None
    name = user_names(db, [who]).get(who) if who else None
    raise AdaptConflict(f"{msg} ({name} 님이 고친 내용이 있습니다.)" if name else msg)


def stages(s: AdaptChangeSet, roles: set[str], row_count: int) -> dict:
    """단계 채움 4개. 수정 = 작업 내용·변경 줄·수정내역 문서 중 하나(2-14 A).
    자체 수정 건은 접수 문서가 없어도 정상이라 intake_self 로 따로 알린다."""
    has_work_note = has_html_content(s.work_note)
    return {
        "intake": bool(s.doc_no or s.meeting_date or s.change_type or s.review_result or s.request_dept
                       or s.request_date or s.reply or s.pr_batch_id or "원본" in roles),
        "review": has_html_content(s.review_note) or "검토자료" in roles,
        "work": has_work_note or row_count > 0 or "수정내역" in roles,
        "release": bool(s.adapt_version or s.base_version or s.applied_date or "결과문서" in roles),
        "intake_self": s.source == "self",
        "has_work_note": has_work_note,
    }


def set_brief(s: AdaptChangeSet) -> dict:
    """목록·연결 목록·관련 건에 공통으로 쓰는 건 요약 칸."""
    return {
        "id": s.id, "source": s.source, "doc_no": s.doc_no, "title": s.title,
        "change_type": s.change_type, "review_result": s.review_result,
        "meeting_date": s.meeting_date, "work_date": s.work_date, "applied_date": s.applied_date,
        "request_dept": s.request_dept, "base_version": s.base_version, "adapt_version": s.adapt_version,
        "pr_batch_id": s.pr_batch_id, "rep_date": rep_date(s), "updated_at": s.updated_at,
    }
