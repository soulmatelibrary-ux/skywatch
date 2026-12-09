"""적응자료 변경 건 찾기(2-5·2-13 E·2-14 B) — 위 찾기칸 한 번에 대상·변경 건·문서 본문 세 묶음.
띄어 쓴 말은 모두(AND), 띄어쓰기·대소문자 무시. 대상은 이름이 정확히 같은 것을 맨 위에("이름 일치")."""
from sqlalchemy import exists, func, or_, select, tuple_
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeRow, AdaptChangeRowFile, AdaptChangeSet
from app.services import adapt_change_list_service as list_svc
from app.services.adapt_change_common import REP_DATE
from app.services.adapt_change_match import all_terms, exact_name, term_hit
from app.services.adapt_change_search_docs import search_docs
from app.utils.adapt_text import search_terms

S, R = AdaptChangeSet, AdaptChangeRow
TARGET_LIMIT = 50
SET_LIMIT = 100
_LIVE = (S.is_deleted.is_(False), R.is_deleted.is_(False))


def _row_term(term: str):
    """줄 하나에 말 하나: 종류·이름·사유·정의 전후·줄 파일 이름."""
    file_hit = exists().where(AdaptChangeRowFile.change_row_id == R.id, AdaptChangeRowFile.is_deleted.is_(False),
                              term_hit([AdaptChangeRowFile.original_name], term))
    return or_(term_hit([R.target_kind, R.target_name, R.reason, R.def_before, R.def_after], term), file_hit)


def search_targets(db: Session, q: str) -> tuple[list[dict], int]:
    """말이 든 줄이 있는 대상(종류+이름). 줄마다 기록 수·마지막 기록(동작·값·날짜·근거 건)."""
    cond = all_terms(_row_term, q)
    if cond is None:
        return [], 0
    keys = select(R.target_kind, R.target_name).join(S, S.id == R.change_set_id).where(*_LIVE, cond).distinct()
    total = db.scalar(select(func.count()).select_from(keys.subquery())) or 0
    part = (R.target_kind, R.target_name)
    sub = (select(R.target_kind, R.target_name, R.action, R.val_after, R.unit, R.system,
                  REP_DATE.label("d"), S.id.label("set_id"), S.source, S.doc_no, S.request_dept,
                  S.base_version, S.adapt_version, exact_name(R.target_name, q).label("exact"),
                  func.count().over(partition_by=part).label("cnt"),
                  func.row_number().over(partition_by=part, order_by=(REP_DATE.desc(), R.id.desc())).label("rn"))
           .join(S, S.id == R.change_set_id)
           .where(*_LIVE, tuple_(R.target_kind, R.target_name).in_(keys))).subquery()
    rows = db.execute(select(sub).where(sub.c.rn == 1)
                      .order_by(sub.c.exact.desc(), sub.c.d.desc(), sub.c.target_name).limit(TARGET_LIMIT)).all()
    return [{
        "target_kind": r.target_kind, "target_name": r.target_name, "system": r.system, "count": r.cnt,
        "exact": bool(r.exact), "last_action": r.action, "last_val_after": r.val_after, "unit": r.unit,
        "last_date": r.d,
        "last_set": {"id": r.set_id, "source": r.source, "doc_no": r.doc_no, "request_dept": r.request_dept,
                     "base_version": r.base_version, "adapt_version": r.adapt_version},
    } for r in rows], total


def search_sets(db: Session, q: str) -> tuple[list[dict], int]:
    """목록과 같은 찾기 규칙. 작업 내용에 걸리면 발췌(work_note_excerpt)."""
    items, total = list_svc.list_sets(db, page=1, per_page=SET_LIMIT, q=q)
    return items, total


def search(db: Session, q: str) -> dict:
    if not search_terms(q):
        empty = {"items": [], "total": 0}
        return {"q": q, "targets": empty, "sets": empty, "docs": empty}
    targets, target_total = search_targets(db, q)
    sets, set_total = search_sets(db, q)
    docs, doc_total = search_docs(db, q)
    return {
        "q": q,
        "targets": {"items": targets, "total": target_total},
        "sets": {"items": sets, "total": set_total},
        "docs": {"items": docs, "total": doc_total},
    }
