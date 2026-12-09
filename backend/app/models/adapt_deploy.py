"""배포(적용) 묶음 모델 — 작업 024.

실제로 적용한 날 하나 = 묶음 하나. 심의(변경) 건 여러 개를 담고(한 건이 여러 묶음 가능 — 인천·대구 따로 적용),
적용 계획·적용 결과·2주 확인 문서를 관제문서 연결로 가진다(복사·이동 없음). 상태·2주 예정일은 저장하지 않고 계산한다.
"""
from sqlalchemy import (
    Boolean, Column, Date, DateTime, ForeignKey,
    Integer, String, Text, UniqueConstraint, func,
)

from app.db.database import Base


class AdaptDeploySet(Base):
    """배포 묶음. kind: base(베이스 버전) / adapt(적응자료·프로그램) / non_skyline(스카이라인 배포 아님)."""
    __tablename__ = "skywatch_adapt_deploy_sets"

    id                = Column(Integer, primary_key=True)
    applied_date      = Column(Date, nullable=True)          # 비면 미정
    kind              = Column(String(20), nullable=False, default="adapt", server_default="adapt")
    pr_batch_id       = Column(Integer, ForeignKey("skywatch_pr_batches.id", ondelete="SET NULL"), nullable=True)
    base_version      = Column(String(100), nullable=True)   # PR 버전 이름 복사
    adapt_version     = Column(String(100), nullable=True)
    place             = Column(String(100), nullable=True)
    memo              = Column(Text, nullable=True)
    applied_mark_by   = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)   # 결과 "문서 없이 완료"
    applied_mark_at   = Column(DateTime(timezone=True), nullable=True)
    confirmed_mark_by = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)   # 2주 "문서 없이 완료"
    confirmed_mark_at = Column(DateTime(timezone=True), nullable=True)
    cancelled_by      = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    cancelled_at      = Column(DateTime(timezone=True), nullable=True)
    created_by        = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    created_at        = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_by        = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    updated_at        = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())
    is_deleted        = Column(Boolean, nullable=False, default=False, server_default="false")
    deleted_by        = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    deleted_at        = Column(DateTime(timezone=True), nullable=True)


class AdaptDeploySetItem(Base):
    """묶음 ↔ 심의(변경) 건. place = 이 건만 다른 적용 장소(비면 묶음 장소)."""
    __tablename__ = "skywatch_adapt_deploy_set_items"
    __table_args__ = (UniqueConstraint("deploy_set_id", "change_set_id", name="uq_adapt_deploy_set_item"),)

    id            = Column(Integer, primary_key=True)
    deploy_set_id = Column(Integer, ForeignKey("skywatch_adapt_deploy_sets.id", ondelete="CASCADE"), nullable=False)
    change_set_id = Column(Integer, ForeignKey("skywatch_adapt_change_sets.id", ondelete="CASCADE"), nullable=False)
    place         = Column(String(100), nullable=True)
    sort_order    = Column(Integer, nullable=False, default=0, server_default="0")
    added_by      = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    added_at      = Column(DateTime(timezone=True), nullable=False, server_default=func.now())


class AdaptDeploySetDoc(Base):
    """묶음 ↔ 관제문서. role: plan(적용 계획) / result(적용 결과) / confirm(2주 확인) / other."""
    __tablename__ = "skywatch_adapt_deploy_set_docs"
    __table_args__ = (UniqueConstraint("deploy_set_id", "tech_doc_id", name="uq_adapt_deploy_set_doc"),)

    id            = Column(Integer, primary_key=True)
    deploy_set_id = Column(Integer, ForeignKey("skywatch_adapt_deploy_sets.id", ondelete="CASCADE"), nullable=False)
    tech_doc_id   = Column(Integer, ForeignKey("skywatch_tech_docs.id"), nullable=False)
    role          = Column(String(10), nullable=False, default="other", server_default="other")
    sort_order    = Column(Integer, nullable=False, default=0, server_default="0")
    linked_by     = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    linked_at     = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
