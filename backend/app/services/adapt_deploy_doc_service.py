"""배포 묶음 ↔ 관제문서 연결 (적용 계획·적용 결과·2주 확인·기타) — 연결만, 복사·이동 없음 (작업 024).
문서를 놓으면 상태가 자동으로 바뀐다(계산). 빼기는 연결만 끊는다."""
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.adapt_deploy import AdaptDeploySet, AdaptDeploySetDoc
from app.services.adapt_change_common import AdaptNotFound
from app.services.adapt_change_doc_service import check_tech_doc
from app.services.adapt_deploy_common import KIND_LABEL, deploy_name, live_deploy

DD, DS = AdaptDeploySetDoc, AdaptDeploySet


def link(db: Session, deploy_id: int, tech_doc_id: int, role: str, user_id: int, update_role: bool = False) -> bool:
    """연결(커밋은 부르는 쪽). 새로 붙였으면 True. 이미 연결된 문서는 update_role 일 때만(근무자가 직접 고른 연결)
    역할을 바꾸고, 자동 경로(예전 기록 옮기기·같은 문서 재사용)에서는 기존 역할을 둔다."""
    check_tech_doc(db, tech_doc_id)
    have = db.scalars(select(DD).where(DD.deploy_set_id == deploy_id, DD.tech_doc_id == tech_doc_id)).first()
    if have is not None:
        if update_role:
            have.role = role
        return False
    last = db.scalar(select(func.max(DD.sort_order)).where(DD.deploy_set_id == deploy_id)) or 0
    db.add(DD(deploy_set_id=deploy_id, tech_doc_id=tech_doc_id, role=role, sort_order=last + 1, linked_by=user_id))
    return True


def add_link(db: Session, deploy_id: int, tech_doc_id: int, role: str, user_id: int) -> None:
    live_deploy(db, deploy_id, lock=True)
    link(db, deploy_id, tech_doc_id, role, user_id, update_role=True)
    db.commit()


def remove_link(db: Session, deploy_id: int, tech_doc_id: int) -> None:
    live_deploy(db, deploy_id)
    obj = db.scalars(select(DD).where(DD.deploy_set_id == deploy_id, DD.tech_doc_id == tech_doc_id)).first()
    if obj is None:
        raise AdaptNotFound("이 묶음에 연결된 문서가 아닙니다.")
    db.delete(obj)
    db.commit()


def deploys_of_doc(db: Session, tech_doc_id: int) -> list[dict]:
    """문서 상세 "묶인 변경 건" 아래 배포 묶음 줄("적용 결과 · 01-16 인천ACC 배포")."""
    rows = db.execute(select(DD.role, DS).join(DS, DS.id == DD.deploy_set_id)
                      .where(DD.tech_doc_id == tech_doc_id, DS.is_deleted.is_(False))
                      .order_by(DS.applied_date.desc().nulls_first(), DS.id.desc())).all()
    return [{"id": ds.id, "role": role, "applied_date": ds.applied_date, "kind": ds.kind,
             "kind_label": KIND_LABEL.get(ds.kind, ds.kind), "name": deploy_name(ds)} for role, ds in rows]
