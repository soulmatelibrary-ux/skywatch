"""예전 기록(014 건의 적용일·버전)을 배포 묶음으로 옮기기 — 누를 때만 (작업 024 2-5).

대상 묶음은 1년 보기 "예전 기록" 줄과 같은 기준(적용일 · 적응자료 버전 · 베이스 버전)으로 찾되, 근무자가 만든 묶음에
섞이지 않게 장소 없음·취소 안 됨·같은 종류·같은 PR 버전 연결인 것만 재사용하고, 아니면 새로 만든다(리뷰 S2).
건의 원래 값은 지우지 않고 legacy_moved_at 만 남긴다. 건의 결과문서는 묶음 "적용 결과"로 연결만(기존 역할 유지).
"""
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeSet, AdaptChangeSetDoc
from app.models.adapt_deploy import AdaptDeploySet
from app.models.tech_doc import TechDoc
from app.services.adapt_change_common import AdaptInvalid, live_set
from app.services.adapt_deploy_doc_service import link
from app.services.adapt_deploy_item_service import add_items

DS, SD = AdaptDeploySet, AdaptChangeSetDoc


def legacy_kind(s: AdaptChangeSet) -> str:
    """예전 기록 줄 종류: 적응자료 버전이 있거나 베이스 버전이 없으면 adapt, 베이스만 있으면 base."""
    return "adapt" if s.adapt_version or not s.base_version else "base"


def legacy_move(db: Session, set_id: int, user_id: int) -> int:
    s: AdaptChangeSet = live_set(db, set_id, lock=True)
    if s.applied_date is None:
        raise AdaptInvalid("이 건에는 예전 적용일 기록이 없습니다.")
    kind = legacy_kind(s)
    batch = s.pr_batch_id if kind == "base" else None
    target = db.scalars(
        select(DS).where(DS.is_deleted.is_(False), DS.cancelled_at.is_(None), DS.place.is_(None),
                         DS.applied_date == s.applied_date, DS.kind == kind,
                         func.coalesce(DS.adapt_version, "") == (s.adapt_version or ""),
                         func.coalesce(DS.base_version, "") == (s.base_version or ""),
                         DS.pr_batch_id.is_not_distinct_from(batch))
        .order_by(DS.id).with_for_update()).first()
    if target is None:
        target = DS(applied_date=s.applied_date, kind=kind, adapt_version=s.adapt_version, base_version=s.base_version,
                    pr_batch_id=batch, created_by=user_id, updated_by=user_id)
        db.add(target)
        db.flush()
    add_items(db, target.id, [set_id], None, user_id)
    for doc_id in db.scalars(select(SD.tech_doc_id).join(TechDoc, TechDoc.id == SD.tech_doc_id).where(
            SD.change_set_id == set_id, SD.role == "결과문서", TechDoc.is_deleted.is_(False))).all():
        link(db, target.id, doc_id, "result", user_id)
    s.legacy_moved_at = func.now()
    s.legacy_moved_by = user_id
    db.commit()
    return target.id
