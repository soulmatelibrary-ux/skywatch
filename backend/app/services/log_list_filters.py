"""업무일지 목록 거르기 조건.

조건은 모두 skywatch_logs 기준으로만 건다. 카드·댓글·첨부·근무자 조건은
상관 EXISTS 대신 한 번만 계산되는 `Log.id IN (하위쿼리)` 로 만든다 —
OR 안의 상관 EXISTS 는 일지마다 따로 실행돼 검색이 느렸다.
"""
from datetime import date as Date
from typing import Optional

from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import aliased

from app.models.log import Comment, Log, LogCard, LogParticipant
from app.models.schedule import Attachment
from app.models.user import User


def _like(term: str) -> str:
    esc = term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{esc}%"


def _expand(or_groups: list[list[str]]) -> list[list[str]]:
    """통합검색과 같은 동의어 확장 (그룹당 최대 12개)."""
    try:
        from app.services.synonym_service import get_expanded_terms
        expanded: list[list[str]] = []
        for group in or_groups:
            merged: list[str] = []
            seen: set[str] = set()
            for t in group:
                for s in (get_expanded_terms(t) if t else []):
                    if s.lower() not in seen:
                        seen.add(s.lower())
                        merged.append(s)
            if merged:
                expanded.append(merged[:12])
        return expanded or or_groups
    except Exception:
        return or_groups


def _term_match(term: str):
    """일지 제목·근무·작성자, 카드 제목·본문, 댓글, 첨부 이름, 근무자 이름·비고 중 하나라도 포함.

    낱말마다 하위쿼리를 따로 둔다 — 낱말을 한 하위쿼리에 OR 로 묶으면 트라이그램 인덱스를
    못 쓰고 카드 본문 전체를 낱말 수만큼 재확인해 더 느렸다(작업 기록 참고).
    """
    lk, kw = _like(term), {"escape": "\\"}
    worker = aliased(User)
    card_ids = select(LogCard.log_id).where(
        LogCard.is_deleted.is_(False),
        or_(LogCard.title.ilike(lk, **kw), LogCard.content.ilike(lk, **kw)))
    comment_ids = select(Comment.log_id).where(Comment.is_deleted.is_(False), Comment.body.ilike(lk, **kw))
    attach_ids = (
        select(LogCard.log_id)
        .join(Attachment, and_(LogCard.id == Attachment.owner_id, Attachment.owner_type == "card"))
        .where(LogCard.is_deleted.is_(False), Attachment.is_deleted.is_(False),
               Attachment.original_name.ilike(lk, **kw)))
    part_ids = (
        select(LogParticipant.log_id)
        .join(worker, worker.id == LogParticipant.user_id)
        .where(or_(worker.name.ilike(lk, **kw), func.coalesce(LogParticipant.note, "").ilike(lk, **kw))))
    subs = [s.correlate(None) for s in (card_ids, comment_ids, attach_ids, part_ids)]
    return or_(Log.title.ilike(lk, **kw), Log.shift_type.ilike(lk, **kw), User.name.ilike(lk, **kw),
               *[Log.id.in_(s) for s in subs])


def apply_filters(
    stmt,
    team: Optional[str] = None,
    date_from: Optional[Date] = None,
    date_to: Optional[Date] = None,
    q: Optional[str] = None,
    category_id: Optional[int] = None,
    exclude_notice: bool = False,
):
    """stmt 는 Log 와 작성자 User 를 FROM 에 가진 select."""
    if exclude_notice:
        stmt = stmt.where(Log.shift_type != "공지")
    if team:
        member = aliased(User)
        stmt = stmt.where(Log.id.in_(
            select(LogParticipant.log_id).join(member, member.id == LogParticipant.user_id)
            .where(member.team == team).correlate(None)))
    if category_id:
        stmt = stmt.where(Log.id.in_(
            select(LogCard.log_id)
            .where(LogCard.category_id == category_id, LogCard.is_deleted.is_(False)).correlate(None)))
    if date_from:
        stmt = stmt.where(Log.date >= date_from)
    if date_to:
        stmt = stmt.where(Log.date <= date_to)
    if q:
        from app.services.search_service import _parse_search_query
        or_groups, exclude_terms = _parse_search_query(q)
        for group in _expand(or_groups):
            terms = [t for t in group if t]
            if terms:
                stmt = stmt.where(or_(*[_term_match(t) for t in terms]))
        for term in exclude_terms:
            stmt = stmt.where(~_term_match(term))
    return stmt
