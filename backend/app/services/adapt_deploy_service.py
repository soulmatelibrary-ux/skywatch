"""배포 묶음 만들기·고치기(409)·소프트 삭제·문서 없이 완료 표시 (작업 024).
삭제해도 심의 건·관제문서는 남고, 건은 "배포일 없음"으로 돌아간다(지운 묶음은 어디서도 세지 않는다 — 담긴 줄은 그대로 둔다)."""
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.adapt_deploy import AdaptDeploySet
from app.schemas.adapt_deploy import DeployMarkIn, DeploySetCreate, DeploySetUpdate
from app.services.adapt_change_common import check_expected
from app.services.adapt_deploy_common import batch_version, live_deploy
from app.services.adapt_deploy_item_service import add_items

FIELDS = ("applied_date", "kind", "pr_batch_id", "adapt_version", "place", "memo")


def _sync_base(db: Session, obj: AdaptDeploySet) -> None:
    """베이스 묶음은 PR 버전 이름을 복사해 둔다(PR 버전을 지워도 이름은 남게). 베이스가 아니면 연결을 푼다."""
    if obj.kind != "base":
        obj.pr_batch_id = None
        obj.base_version = None
        return
    with db.no_autoflush:
        obj.base_version = batch_version(db, obj.pr_batch_id)


def create_deploy(db: Session, data: DeploySetCreate, user_id: int, commit: bool = True) -> AdaptDeploySet:
    obj = AdaptDeploySet(created_by=user_id, updated_by=user_id, **{k: getattr(data, k) for k in FIELDS})
    _sync_base(db, obj)
    db.add(obj)
    db.flush()
    if data.change_set_ids:
        add_items(db, obj.id, data.change_set_ids, None, user_id)
    if commit:
        db.commit()
    return obj


def update_deploy(db: Session, deploy_id: int, data: DeploySetUpdate, user_id: int) -> None:
    obj = live_deploy(db, deploy_id, lock=True)
    check_expected(db, obj, data.expected_updated_at, user_id, "배포 묶음")
    for key in data.model_fields_set & set(FIELDS):
        value = getattr(data, key)
        if key == "kind" and value is None:
            continue
        setattr(obj, key, value)
    if {"kind", "pr_batch_id"} & data.model_fields_set:
        _sync_base(db, obj)
    if data.cancelled is not None:
        obj.cancelled_at = func.now() if data.cancelled else None
        obj.cancelled_by = user_id if data.cancelled else None
    obj.updated_by = user_id
    db.commit()


def mark(db: Session, deploy_id: int, data: DeployMarkIn, user_id: int) -> None:
    """[문서 없이 완료] 바로 표시(확인창 없음, 결정 7) / [되돌리기]. 누가·언제 남긴다."""
    obj = live_deploy(db, deploy_id, lock=True)
    prefix = "applied_mark" if data.mark == "applied" else "confirmed_mark"
    setattr(obj, f"{prefix}_at", func.now() if data.on else None)
    setattr(obj, f"{prefix}_by", user_id if data.on else None)
    obj.updated_by = user_id
    db.commit()


def delete_deploy(db: Session, deploy_id: int, user_id: int) -> None:
    obj = live_deploy(db, deploy_id, lock=True)
    obj.is_deleted = True
    obj.deleted_by = user_id
    obj.deleted_at = func.now()
    obj.updated_by = user_id
    db.commit()
