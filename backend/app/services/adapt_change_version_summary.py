"""적응자료 버전 모아 보기(2-6·2-13 G) — 그 버전에 들어간 건·변경 줄·베이스, 베이스 변경 건(제작사 수정본)의 PR 수."""
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.adapt_change import AdaptChangeRow, AdaptChangeSet, AdaptChangeSetDoc
from app.models.pr_batch import PrBatch, PrBatchItem
from app.services import adapt_change_list_service as list_svc
from app.services.adapt_change_common import REP_DATE, AdaptNotFound, user_names
from app.services.adapt_change_row_service import row_dict

S, R, D = AdaptChangeSet, AdaptChangeRow, AdaptChangeSetDoc


def vendor_info(db: Session, sets: list[AdaptChangeSet]) -> list[dict]:
    """제작사 수정본 건 = 베이스 변경 건. 연결된 PR 버전의 이전 버전·PR 수.
    연결된 PR 버전이 지워졌으면 같은 이름의 살아 있는 PR 버전, 그것도 없으면 연결 없음.
    처음부터 연결하지 않은 건(pr_batch_id 없음)은 자동으로 연결하지 않는다."""
    vendors = [s for s in sets if s.source == "vendor"]
    link = {s.id: s.pr_batch_id for s in vendors}
    live = set(db.scalars(select(PrBatch.id).where(PrBatch.id.in_({b for b in link.values() if b}),
                                                   PrBatch.is_deleted.is_(False))).all()) if any(link.values()) else set()
    for s in vendors:
        if link[s.id] is not None and link[s.id] not in live:
            link[s.id] = base_batch_id(db, s.base_version)
    info = {}
    if any(link.values()):
        for bid, prev, cnt in db.execute(
            select(PrBatch.id, PrBatch.previous_version, func.count(PrBatchItem.id))
            .outerjoin(PrBatchItem, PrBatchItem.batch_id == PrBatch.id)
            .where(PrBatch.id.in_({b for b in link.values() if b}), PrBatch.is_deleted.is_(False))
            .group_by(PrBatch.id, PrBatch.previous_version)
        ).all():
            info[bid] = (prev, cnt)
    return [{"id": s.id, "title": s.title, "doc_no": s.doc_no, "base_version": s.base_version,
             "pr_batch_id": link[s.id], "previous_version": info.get(link[s.id], (None, 0))[0],
             "pr_count": info.get(link[s.id], (None, 0))[1]} for s in vendors]


def base_batch_id(db: Session, base_version: str | None) -> int | None:
    """베이스 버전 이름과 같은 PR 버전 검증의 버전(가장 최근)."""
    if not base_version:
        return None
    return db.scalar(select(PrBatch.id).where(PrBatch.is_deleted.is_(False), PrBatch.sw_version == base_version)
                     .order_by(PrBatch.agreed_date.desc(), PrBatch.id.desc()).limit(1))


def summary(db: Session, adapt_version: str) -> dict:
    sets = list(db.scalars(select(S).where(S.is_deleted.is_(False), S.adapt_version == adapt_version)
                           .order_by(REP_DATE.desc(), S.id.desc())).all())
    if not sets:
        raise AdaptNotFound("이 적응자료 버전에 들어간 변경 건이 없습니다.")
    by_id = {s.id: s for s in sets}
    rows = db.scalars(select(R).where(R.change_set_id.in_(list(by_id)), R.is_deleted.is_(False))
                      .order_by(R.change_set_id, R.sort_order, R.id).options(selectinload(R.files))).all()
    docs: dict[int, dict[str, list[int]]] = {i: {"원본": [], "결과문서": []} for i in by_id}
    for sid, td, role in db.execute(select(D.change_set_id, D.tech_doc_id, D.role)
                                    .where(D.change_set_id.in_(list(by_id)), D.role.in_(("원본", "결과문서")))
                                    .order_by(D.sort_order, D.id)).all():
        docs[sid][role].append(td)
    names = user_names(db, [r.created_by for r in rows] + [r.updated_by for r in rows])
    bases = sorted({s.base_version for s in sets if s.base_version})
    base = bases[0] if len(bases) == 1 else None
    vendors = vendor_info(db, sets)
    return {
        "adapt_version": adapt_version, "base_versions": bases,
        "base_batch_id": (vendors[0]["pr_batch_id"] if vendors and vendors[0]["pr_batch_id"] else None)
        or base_batch_id(db, base),
        "applied_dates": sorted({s.applied_date for s in sets if s.applied_date}),
        "base_changes": vendors,
        "sets": list_svc.summarize(db, sets),
        "rows": [{**row_dict(r, names),
                  "set": {"id": r.change_set_id, "source": by_id[r.change_set_id].source,
                          "doc_no": by_id[r.change_set_id].doc_no, "title": by_id[r.change_set_id].title,
                          "request_dept": by_id[r.change_set_id].request_dept,
                          "base_version": by_id[r.change_set_id].base_version},
                  "origin_doc_ids": docs[r.change_set_id]["원본"],
                  "result_doc_ids": docs[r.change_set_id]["결과문서"]} for r in rows],
    }
