"""배포 1년 보기 (작업 024 2-1) — 그해 묶음 + 예전 기록 줄(014 건의 적용일, 옮기지 않은 것) + 배포일 없음 + 2주 표시.
예전 기록은 데이터를 옮기거나 지우지 않고 계산해서 보여 준다(같은 적용일·버전끼리 한 줄)."""
from datetime import date, timedelta

from sqlalchemy import exists, extract, func, select, union
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeSet
from app.models.adapt_deploy import AdaptDeploySet, AdaptDeploySetItem
from app.services.adapt_deploy_brief import briefs, items_of, set_chips
from app.services.adapt_deploy_legacy import legacy_kind

DS, DI, S = AdaptDeploySet, AdaptDeploySetItem, AdaptChangeSet
DUE_LOOKBACK_DAYS = 400
_LEGACY = (S.is_deleted.is_(False), S.applied_date.is_not(None), S.legacy_moved_at.is_(None))


def _years(db: Session, this_year: int) -> list[int]:
    q = union(select(extract("year", DS.applied_date)).where(DS.is_deleted.is_(False), DS.applied_date.is_not(None)),
              select(extract("year", S.applied_date)).where(*_LEGACY))
    years = {int(y) for (y,) in db.execute(q).all() if y is not None} | {this_year}
    return sorted(years, reverse=True)


def _legacy_rows(db: Session, year: int) -> list[dict]:
    """예전 기록: 묶음으로 옮기지 않은 건의 적용일(+버전)별 한 줄. 배포 근거 = 그 건들의 결과문서."""
    sets = db.scalars(select(S).where(*_LEGACY, extract("year", S.applied_date) == year)
                      .order_by(S.applied_date.desc(), S.id)).all()
    chips = set_chips(db, list(sets))
    groups: dict[tuple, dict] = {}
    for s in sets:
        key = (s.applied_date, s.adapt_version, s.base_version)
        row = groups.setdefault(key, {
            "id": None, "legacy_key": f"{s.applied_date}|{s.adapt_version or ''}|{s.base_version or ''}",
            "applied_date": s.applied_date, "kind": legacy_kind(s),
            "name": " · ".join(v for v in (s.adapt_version, s.base_version) if v), "place": None,
            "base_version": s.base_version, "adapt_version": s.adapt_version, "pr_batch_id": s.pr_batch_id,
            "legacy": True, "status": "legacy", "due_date": None, "days_left": None, "docs": [], "items": []})
        row["items"].append({**chips[s.id], "item_place": None})
        row["docs"] += [{"tech_doc_id": d["tech_doc_id"], "role": "result", "title": d["title"], "doc_deleted": False}
                        for d in chips[s.id]["result_docs"] if d["role"] == "결과문서"]
    return list(groups.values())


def _pending(db: Session) -> list[dict]:
    """배포일 없음: 전산개발위 건 중 묶음 0개·배포 없음 표시 없음·예전 적용일도 없는 것(최근 먼저)."""
    in_any = exists().where(DI.change_set_id == S.id, DI.deploy_set_id == DS.id, DS.is_deleted.is_(False),
                            DS.cancelled_at.is_(None))   # 취소된 묶음의 건은 배포일 없음으로 돌아온다
    sets = db.scalars(select(S).where(S.is_deleted.is_(False), S.source == "committee", ~in_any,
                                      S.no_deploy_at.is_(None),
                                      (S.applied_date.is_(None)) | (S.legacy_moved_at.is_not(None)))
                      .order_by(func.coalesce(S.meeting_date, func.date(S.created_at)).desc(), S.id.desc())).all()
    chips = set_chips(db, list(sets))
    return [chips[s.id] for s in sets]


def _due(db: Session, today: date) -> dict:
    """2주 표시(화면 안만, 결정 3): 지난 묶음·이번 주(7일 안) 확인 예정 묶음 번호."""
    sets = db.scalars(select(DS).where(DS.is_deleted.is_(False), DS.kind != "non_skyline",
                                       DS.applied_date >= today - timedelta(days=DUE_LOOKBACK_DAYS))).all()
    out = {"late": [], "soon": []}
    for b in briefs(db, list(sets)):
        if b["status"] in out:
            out[b["status"]].append({"id": b["id"], "applied_date": b["applied_date"], "days_left": b["days_left"]})
    return out


def year_view(db: Session, year: int | None = None) -> dict:
    today = date.today()
    year = year or today.year
    sets = db.scalars(select(DS).where(DS.is_deleted.is_(False), extract("year", DS.applied_date) == year)
                      .order_by(DS.applied_date.desc(), DS.id.desc())).all()
    rows = briefs(db, list(sets))
    items = items_of(db, [r["id"] for r in rows])
    for r in rows:
        r["items"] = items[r["id"]]
    rows += _legacy_rows(db, year)
    rows.sort(key=lambda r: (r["applied_date"], r["id"] or 0), reverse=True)
    undated: list[dict] = []
    pending: list[dict] = []
    if year == today.year:
        nodate = db.scalars(select(DS).where(DS.is_deleted.is_(False), DS.applied_date.is_(None))
                            .order_by(DS.id.desc())).all()
        undated = briefs(db, list(nodate))
        nd_items = items_of(db, [r["id"] for r in undated])
        for r in undated:
            r["items"] = nd_items[r["id"]]
        pending = _pending(db)
    return {"year": year, "today": today, "years": _years(db, today.year), "rows": rows,
            "undated": undated, "pending": pending, "due": _due(db, today)}
