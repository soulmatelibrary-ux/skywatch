"""적응자료 버전별 모아 보기(베이스 > 적응자료 버전 > 건 수·변경 줄 수)와 입력 제안값."""
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeRow, AdaptChangeSet
from app.models.adapt_deploy import AdaptDeploySet
from app.models.pr_batch import PrBatch
from app.services.adapt_change_common import rep_date
from app.services.adapt_change_version_summary import base_batch_id, vendor_info

S, R = AdaptChangeSet, AdaptChangeRow
SUGGEST_LIMIT = 50


def _group(sets: list[AdaptChangeSet], counts: dict[int, int]) -> dict:
    first = min(s.applied_date or rep_date(s) for s in sets)
    return {"set_count": len(sets), "row_count": sum(counts.get(s.id, 0) for s in sets),
            "first_date": first, "last_date": max(s.applied_date or rep_date(s) for s in sets)}


def versions(db: Session) -> dict:
    """베이스 순서 = 첫 적용일 최신 순(베이스 미기록은 뒤). 적응자료·베이스 둘 다 빈 건은 "버전 미기록".
    베이스마다 베이스 변경 건(제작사 수정본, 이전 버전·PR 수)과 같은 이름의 PR 버전 id."""
    sets = db.scalars(select(S).where(S.is_deleted.is_(False))).all()
    counts = dict(db.execute(select(R.change_set_id, func.count()).where(R.is_deleted.is_(False))
                             .group_by(R.change_set_id)).all())
    by_base: dict[str | None, list[AdaptChangeSet]] = {}
    unrecorded = []
    for s in sets:
        if not s.base_version and not s.adapt_version:
            unrecorded.append(s)
        else:
            by_base.setdefault(s.base_version, []).append(s)
    bases = []
    for base, items in by_base.items():
        by_adapt: dict[str | None, list[AdaptChangeSet]] = {}
        for s in items:
            by_adapt.setdefault(s.adapt_version, []).append(s)
        adapts = [{"adapt_version": a, **_group(g, counts)} for a, g in by_adapt.items()]
        adapts.sort(key=lambda x: (x["adapt_version"] is not None, x["first_date"]), reverse=True)
        vendor = vendor_info(db, items)
        bases.append({"base_version": base, **_group(items, counts), "vendor_sets": vendor,
                      "base_batch_id": base_batch_id(db, base), "adapt_versions": adapts})
    bases.sort(key=lambda x: (x["base_version"] is not None, x["first_date"]), reverse=True)
    return {"bases": bases,
            "unrecorded": {"set_count": len(unrecorded), "row_count": sum(counts.get(s.id, 0) for s in unrecorded)}}


def _recent_values(db: Session, column, model=S, *conds) -> list[tuple]:
    return db.execute(
        select(column, func.max(model.updated_at).label("t"))
        .where(model.is_deleted.is_(False), column.is_not(None), column != "", *conds)
        .group_by(column).order_by(func.max(model.updated_at).desc()).limit(SUGGEST_LIMIT)
    ).all()


def _adapt_versions(db: Session) -> list[str]:
    """건에 적은 버전 + 살아 있는 배포 묶음의 버전(작업 034), 최근 순 하나씩."""
    DS = AdaptDeploySet
    rows = _recent_values(db, S.adapt_version) + _recent_values(db, DS.adapt_version, DS, DS.cancelled_at.is_(None))
    latest: dict[str, object] = {}
    for v, t in rows:
        if v not in latest or t > latest[v]:
            latest[v] = t
    return sorted(latest, key=lambda v: latest[v], reverse=True)[:SUGGEST_LIMIT]


def suggestions(db: Session) -> dict:
    """요청 부서·적응자료 버전은 이전 입력값(최근 순), 베이스 버전은 PR 버전 검증의 버전 목록."""
    batches = db.execute(
        select(PrBatch.id, PrBatch.batch_no, PrBatch.sw_version, PrBatch.previous_version, PrBatch.agreed_date)
        .where(PrBatch.is_deleted.is_(False)).order_by(PrBatch.agreed_date.desc(), PrBatch.id.desc())
        .limit(SUGGEST_LIMIT)
    ).all()
    return {
        "request_depts": [r[0] for r in _recent_values(db, S.request_dept)],
        "adapt_versions": _adapt_versions(db),
        "base_versions": [{"sw_version": b.sw_version, "batch_id": b.id, "batch_no": b.batch_no,
                           "previous_version": b.previous_version, "agreed_date": b.agreed_date}
                          for b in batches],
        # 건이 하나라도 있는 출처(작업 036) — 거르기에서 "제작사 수정본"처럼 건이 없는 예전 출처는 숨긴다
        "sources": list(db.scalars(select(S.source).where(S.is_deleted.is_(False)).distinct()).all()),
    }
