"""적응자료 변경 건 목록 — 거르기·찾기(띄어 쓴 말 AND·띄어쓰기 무시)·최신 순·페이지, 줄마다 단계 채움·동작별 수·문서 수."""
from datetime import date

from sqlalchemy import exists, func, or_, select
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeRow, AdaptChangeRowFile, AdaptChangeSet, AdaptChangeSetDoc
from app.services.adapt_change_common import REP_DATE, set_brief, stages, user_names
from app.services.adapt_change_match import all_terms, html_text_col, term_hit
from app.services.adapt_deploy_brief import deploys_of_sets
from app.services.adapt_deploy_common import adapt_version_cond, doc_no_key, looks_like_no, undeployed_conds
from app.utils.adapt_text import excerpt, html_text

S, R, D = AdaptChangeSet, AdaptChangeRow, AdaptChangeSetDoc
_NOTE_TEXT = html_text_col(S.work_note)


def _row_exists(*conds):
    return exists().where(R.change_set_id == S.id, R.is_deleted.is_(False), *conds)


def _term_filter(term: str):
    """말 하나: 건(제목·번호·요청 부서·작업 내용) 또는 살아 있는 줄(이름·사유·정의 전후·파일 이름)에 있음."""
    file_hit = exists().where(AdaptChangeRowFile.change_row_id == R.id, AdaptChangeRowFile.is_deleted.is_(False),
                              term_hit([AdaptChangeRowFile.original_name], term))
    by_no = [S.doc_no_key == doc_no_key(term)] if looks_like_no(term) else []   # "제2026-3호" = "2026-3호"
    return or_(term_hit([S.title, S.doc_no, S.request_dept, _NOTE_TEXT], term), *by_no,
               _row_exists(or_(term_hit([R.target_name, R.reason, R.def_before, R.def_after], term), file_hit)))


def build_query(source=None, change_type=None, review_result=None, system=None, target_kind=None,
                adapt_version=None, base_version=None, date_from: date | None = None,
                date_to: date | None = None, q: str | None = None, undeployed: bool = False):
    stmt = select(S).where(S.is_deleted.is_(False), *(undeployed_conds() if undeployed else ()))  # 배포일 없는 건만(작업 033)
    if source:
        stmt = stmt.where(S.source.in_(source))
    if change_type:
        stmt = stmt.where(S.change_type.in_(change_type))
    if review_result:
        stmt = stmt.where(S.review_result == review_result)
    if system:
        stmt = stmt.where(_row_exists(R.system.in_(system)))
    if target_kind:
        stmt = stmt.where(_row_exists(R.target_kind == target_kind))
    if adapt_version:
        stmt = stmt.where(adapt_version_cond(adapt_version))   # 묶음 버전 포함(작업 034)
    if base_version:
        stmt = stmt.where(S.base_version == base_version)
    if date_from:
        stmt = stmt.where(REP_DATE >= date_from)
    if date_to:
        stmt = stmt.where(REP_DATE <= date_to)
    cond = all_terms(_term_filter, q)
    if cond is not None:
        stmt = stmt.where(cond)
    return stmt


def summarize(db: Session, sets: list[AdaptChangeSet], q: str | None = None) -> list[dict]:
    """목록 줄 칸: 건 요약 + 단계 채움 + 동작별 수 + 대상 종류(나온 순) + 문서 수 + 작업 내용 발췌."""
    ids = [s.id for s in sets]
    if not ids:
        return []
    actions: dict[int, dict[str, int]] = {i: {"add": 0, "change": 0, "delete": 0} for i in ids}
    kinds: dict[int, list[str]] = {i: [] for i in ids}
    for sid, action, kind, cnt in db.execute(
        select(R.change_set_id, R.action, R.target_kind, func.count())
        .where(R.change_set_id.in_(ids), R.is_deleted.is_(False))
        .group_by(R.change_set_id, R.action, R.target_kind).order_by(R.change_set_id, func.min(R.sort_order))
    ).all():
        actions[sid][action] = actions[sid].get(action, 0) + cnt
        if kind not in kinds[sid]:
            kinds[sid].append(kind)
    roles: dict[int, list[str]] = {i: [] for i in ids}
    for sid, role in db.execute(select(D.change_set_id, D.role).where(D.change_set_id.in_(ids))).all():
        roles[sid].append(role)
    names = user_names(db, [s.proposer_id for s in sets] + [s.worker_id for s in sets])
    deploys = deploys_of_sets(db, ids)
    out = []
    for s in sets:
        row_count = sum(actions[s.id].values())
        out.append({
            **set_brief(s), "stages": stages(s, set(roles[s.id]), row_count),
            "row_count": row_count, "action_counts": actions[s.id], "target_kinds": kinds[s.id],
            "doc_count": len(roles[s.id]), "proposer_name": names.get(s.proposer_id),
            "worker_name": names.get(s.worker_id),
            "work_note_excerpt": excerpt(html_text(s.work_note), q) if q else None,
            "deploys": [{k: d[k] for k in ("id", "applied_date", "kind", "name", "status", "days_left")}
                        for d in deploys[s.id]],
            "no_deploy": s.no_deploy_at is not None,
        })
    return out


def list_sets(db: Session, page: int = 1, per_page: int = 50, **filters) -> tuple[list[dict], int]:
    stmt = build_query(**filters)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    sets = db.scalars(stmt.order_by(REP_DATE.desc(), S.id.desc())
                      .offset((page - 1) * per_page).limit(per_page)).all()
    return summarize(db, list(sets), filters.get("q")), total
