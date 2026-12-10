"""배포 묶음 자세히 + 배포일 고르기 목록·장소 제안 (작업 024 2-2·2-4)."""
from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.adapt_deploy import AdaptDeploySet
from app.models.pr_batch import PrBatch
from app.services.adapt_change_common import user_names
from app.services.adapt_deploy_brief import brief, deploy_docs, items_of
from app.services.adapt_deploy_common import live_deploy, status
from app.utils.adapt_text import first_line

DS = AdaptDeploySet
OPTION_DAYS = 400
OPTION_LIMIT = 60


def detail(db: Session, deploy_id: int) -> dict:
    ds = live_deploy(db, deploy_id)
    docs = deploy_docs(db, [ds.id])[ds.id]
    names = user_names(db, [ds.created_by, ds.updated_by, ds.applied_mark_by, ds.confirmed_mark_by, ds.cancelled_by])
    return {
        **brief(ds, docs, names),
        "items": items_of(db, [ds.id])[ds.id],
        "created_by_name": names.get(ds.created_by), "created_at": ds.created_at,
        "updated_by_name": names.get(ds.updated_by),
        "cancelled_by_name": names.get(ds.cancelled_by),
    }


def options(db: Session) -> dict:
    """배포일 고르기: 최근(앞뒤 400일) 묶음·미정 묶음 + 전에 쓴 장소 + PR 버전 목록(베이스)."""
    since = date.today() - timedelta(days=OPTION_DAYS)
    sets = db.scalars(select(DS).where(DS.is_deleted.is_(False), DS.cancelled_at.is_(None),
                                       (DS.applied_date >= since) | DS.applied_date.is_(None))
                      .order_by(DS.applied_date.desc().nulls_first(), DS.id.desc()).limit(OPTION_LIMIT)).all()
    docs = deploy_docs(db, [s.id for s in sets])
    places = [p for (p,) in db.execute(
        select(DS.place).where(DS.is_deleted.is_(False), DS.place.is_not(None), DS.place != "")
        .group_by(DS.place).order_by(func.max(DS.updated_at).desc()).limit(30)).all()]
    batches = db.execute(select(PrBatch.id, PrBatch.sw_version, PrBatch.agreed_date)
                         .where(PrBatch.is_deleted.is_(False))
                         .order_by(PrBatch.agreed_date.desc(), PrBatch.id.desc()).limit(50)).all()
    return {
        "deploys": [{"id": s.id, "applied_date": s.applied_date, "kind": s.kind, "place": s.place,
                     "base_version": s.base_version, "adapt_version": s.adapt_version,
                     "memo": first_line(s.memo),   # 묶기 막대 읽기 표시(작업 033), 편집기 글이면 첫 줄 글자만(작업 036)
                     **status(s, {d["role"] for d in docs[s.id]})} for s in sets],
        "places": places,
        "batches": [{"id": b.id, "sw_version": b.sw_version, "agreed_date": b.agreed_date} for b in batches],
    }
