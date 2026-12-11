"""적응자료 대상(종류+이름) — 자동완성·대상 이력. 대상 목록은 저장하지 않고 변경 줄에서 계산한다.
날짜는 건의 대표 날짜(수정일 → 적용일 → 회의일 → 요청일 → 만든 날)."""
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.adapt_change import AdaptChangeRow, AdaptChangeSet, AdaptChangeSetDoc
from app.services.adapt_change_common import REP_DATE, rep_date, user_names
from app.services.adapt_change_match import ESCAPE, escape_like
from app.services.adapt_change_row_service import row_dict
from app.utils.adapt_text import norm_name

S, R, D = AdaptChangeSet, AdaptChangeRow, AdaptChangeSetDoc
_LIVE = (S.is_deleted.is_(False), R.is_deleted.is_(False))


def autocomplete(db: Session, kind: str | None, q: str | None, limit: int = 20) -> list[dict]:
    """고른 종류 안에서 이름에 q 가 든 대상. 정확히 같은 이름 먼저, 그다음 최근 기록 순.
    줄마다 마지막 기록의 동작·날짜·후 값/정의·단위·시스템과 기록 수."""
    part = (R.target_kind, R.target_name)
    sub = (select(R.target_kind, R.target_name, R.action, R.val_after, R.def_after, R.unit, R.system,
                  REP_DATE.label("d"), S.id.label("set_id"),
                  func.count().over(partition_by=part).label("cnt"),
                  func.row_number().over(partition_by=part, order_by=(REP_DATE.desc(), R.id.desc())).label("rn"))
           .join(S, S.id == R.change_set_id).where(*_LIVE))
    if kind and kind.strip():
        sub = sub.where(R.target_kind == kind.strip())
    name = norm_name(q)
    if name:
        sub = sub.where(R.target_name.ilike(f"%{escape_like(name)}%", escape=ESCAPE))
    sub = sub.subquery()
    rows = db.execute(
        select(sub).where(sub.c.rn == 1)
        .order_by((sub.c.target_name == name).desc(), sub.c.d.desc(), sub.c.target_name).limit(limit)
    ).all()
    return [{
        "target_kind": r.target_kind, "target_name": r.target_name, "count": r.cnt,
        "last_action": r.action, "last_date": r.d, "last_set_id": r.set_id,
        "last_val_after": r.val_after, "last_def_after": r.def_after, "unit": r.unit, "system": r.system,
    } for r in rows]


def history(db: Session, kind: str, name: str) -> dict:
    """대상 이력 — 최근 순. 줄마다 근거 건·원본/결과문서 TD 번호·적응자료/베이스 버전."""
    kind, name = (kind or "").strip() or "기타", norm_name(name)
    found = db.execute(
        select(R, S).join(S, S.id == R.change_set_id).options(selectinload(R.files))  # 줄마다 파일 조회 X
        .where(*_LIVE, R.target_kind == kind, R.target_name == name)
        .order_by(REP_DATE.desc(), S.id.desc(), R.sort_order.desc(), R.id.desc())
    ).all()
    set_ids = {s.id for _, s in found}
    docs: dict[int, dict[str, list[int]]] = {i: {"원본": [], "결과문서": []} for i in set_ids}
    if set_ids:
        for sid, td, role in db.execute(
            select(D.change_set_id, D.tech_doc_id, D.role)
            .where(D.change_set_id.in_(set_ids), D.role.in_(("원본", "결과문서"))).order_by(D.sort_order, D.id)
        ).all():
            docs[sid][role].append(td)
    names = user_names(db, [r.created_by for r, _ in found] + [r.updated_by for r, _ in found])
    items = [{
        **row_dict(r, names), "date": rep_date(s),
        "set": {"id": s.id, "source": s.source, "doc_no": s.doc_no, "title": s.title, "request_dept": s.request_dept,
                "adapt_version": s.adapt_version, "base_version": s.base_version,
                "applied_date": s.applied_date},
        "origin_doc_ids": docs[s.id]["원본"], "result_doc_ids": docs[s.id]["결과문서"],
    } for r, s in found]
    return {"target_kind": kind, "target_name": name, "count": len(items), "rows": items}
