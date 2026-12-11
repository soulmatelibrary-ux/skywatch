"""업무일지 목록 조회.

1) 거르기·정렬·건수는 skywatch_logs 만으로 구해 이 페이지의 일지 id 를 고르고
2) 카드·댓글·첨부·링크 수와 읽음은 그 일지들에 대해서만 일지별 하위쿼리로 센다.
(예전에는 전체 일지 × 전체 카드를 조인·집계한 뒤 50건만 잘라 냈다.)
"""
from datetime import date as Date
from typing import Optional

from sqlalchemy import and_, case, exists, func, select
from sqlalchemy.orm import aliased

from app.models.log import CardLink, Comment, Log, LogCard, LogParticipant, LogRead
from app.models.schedule import Attachment
from app.models.user import User
from app.schemas.common import Pagination
from app.schemas.log import LogOut
from app.services.log_list_filters import apply_filters

_NOTICE_FIRST = case((Log.shift_type == "공지", 0), else_=1)
_SHIFT_ORDER = case(
    (Log.shift_type == "야간", 0), (Log.shift_type == "주간", 1), (Log.shift_type == "주야", 2),
    (Log.shift_type == "비번", 3), (Log.shift_type == "휴가", 4), else_=9,
)


def _count(stmt):
    return stmt.correlate(Log).scalar_subquery()


def _base_stmt(current_user_id: int):
    """일지 한 줄 = 일지·작성자 + 일지별 하위쿼리 집계 (컬럼 순서는 _row_to_out 과 같다)."""
    pw = aliased(User, name="primary_worker")
    primary = select(LogParticipant.log_id).join(pw, pw.id == LogParticipant.user_id).where(
        LogParticipant.log_id == Log.id, LogParticipant.role == "primary")
    cards = select(func.count()).select_from(LogCard).where(LogCard.log_id == Log.id, LogCard.is_deleted.is_(False))
    attach = (select(func.count()).select_from(Attachment)
              .join(LogCard, and_(LogCard.id == Attachment.owner_id, Attachment.owner_type == "card"))
              .where(LogCard.log_id == Log.id, Attachment.is_deleted.is_(False)))
    links = (select(func.count()).select_from(CardLink)
             .join(LogCard, LogCard.id == CardLink.source_card_id).where(LogCard.log_id == Log.id))
    comments = select(func.count()).select_from(Comment).where(Comment.log_id == Log.id, Comment.is_deleted.is_(False))
    read = exists().where(LogRead.log_id == Log.id, LogRead.user_id == current_user_id).correlate(Log)
    return (
        select(
            Log, User.name.label("author_name"), User.team.label("team"),
            _count(primary.with_only_columns(func.min(pw.name))).label("primary_worker_name"),
            _count(primary.with_only_columns(func.min(pw.team))).label("primary_worker_team"),
            _count(cards).label("card_count"),
            _count(cards.where(LogCard.status == "open")).label("open_count"),
            _count(cards.where(LogCard.status.notin_(["done", "cancelled"]))).label("in_progress_count"),
            _count(comments).label("comment_count"),
            _count(attach).label("attach_count"),
            _count(links).label("link_count"),
            case((read, 1), else_=0).label("read_count"),
        )
        .join(User, User.id == Log.author_id)
        .where(Log.is_deleted.is_(False))
    )


def _row_to_out(row) -> LogOut:
    log, author_name, team, pw_name, pw_team, cards, opened, in_prog, comments, attach, links, read = row
    return LogOut(
        id=log.id, author_id=log.author_id, author_name=author_name, team=team,
        primary_worker_name=pw_name, primary_worker_team=pw_team,
        date=log.date, shift_type=log.shift_type, title=log.title, tags=log.tags or [],
        created_at=log.created_at, updated_at=log.updated_at,
        card_count=cards or 0, open_count=opened or 0, in_progress_count=in_prog or 0,
        comment_count=comments or 0, attach_count=attach or 0, link_count=links or 0,
        is_read=bool(read),
    )


def get_logs(
    db, current_user_id: int, page: int = 1, per_page: int = 50, team: Optional[str] = None,
    date_from: Optional[Date] = None, date_to: Optional[Date] = None, q: Optional[str] = None,
    category_id: Optional[int] = None, exclude_notice: bool = False,
) -> tuple[list[LogOut], Pagination]:
    ids_stmt = apply_filters(
        select(Log.id).join(User, User.id == Log.author_id).where(Log.is_deleted.is_(False)),
        team=team, date_from=date_from, date_to=date_to, q=q,
        category_id=category_id, exclude_notice=exclude_notice,
    )
    # 건수는 같은 조회에서 창 함수로 (거르기를 두 번 하지 않음). 빈 페이지일 때만 따로 센다.
    page_rows = db.execute(
        ids_stmt.add_columns(func.count().over().label("total"))
        .order_by(_NOTICE_FIRST, Log.date.desc(), _SHIFT_ORDER, Log.id.desc())
        .offset((page - 1) * per_page).limit(per_page)
    ).all()
    ids = [r[0] for r in page_rows]
    total = page_rows[0][1] if page_rows else (
        db.scalar(select(func.count()).select_from(ids_stmt.subquery())) or 0)
    rows = db.execute(_base_stmt(current_user_id).where(Log.id.in_(ids))).all() if ids else []
    pos = {lid: n for n, lid in enumerate(ids)}
    rows.sort(key=lambda r: pos[r[0].id])
    total_pages = max(1, (total + per_page - 1) // per_page)
    return (
        [_row_to_out(r) for r in rows],
        Pagination(page=page, per_page=per_page, total=total, total_pages=total_pages),
    )
