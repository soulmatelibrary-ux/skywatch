"""적응자료 변경 건(접수→검토→수정→결과배포 한 묶음) 모델 — 작업 014.

건은 관제시스템 문서를 연결만 한다(복사·이동 없음). 대상 목록·단계 상태·현재값은 저장하지 않고 변경 줄에서 계산한다.
"""
from sqlalchemy import (
    Boolean, Column, Date, DateTime, ForeignKey,
    Integer, String, Text, UniqueConstraint, func,
)
from sqlalchemy.orm import relationship

from app.db.database import Base


class AdaptChangeSet(Base):
    """변경 건. source: committee(전산개발위) / request(요청부서) / self(자체 수정) / vendor(제작사 수정본)."""
    __tablename__ = "skywatch_adapt_change_sets"

    id            = Column(Integer, primary_key=True)
    source        = Column(String(20), nullable=False)
    doc_no        = Column(String(100), nullable=True)   # 전산개발위 번호(2025-12호) 또는 요청 문서번호
    title         = Column(String(500), nullable=False)
    change_type   = Column(String(20), nullable=True)    # 개선요청 / 긴급변경 / 정기변경
    meeting_date  = Column(Date, nullable=True)
    review_result = Column(String(10), nullable=True)    # 승인 / 반려 / 보류
    request_dept  = Column(String(100), nullable=True)
    request_date  = Column(Date, nullable=True)
    reply         = Column(String(500), nullable=True)
    proposer_id   = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    review_note   = Column(Text, nullable=True)          # HTML
    work_note     = Column(Text, nullable=True)          # HTML (작업 내용 자유 작성)
    worker_id     = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    work_date     = Column(Date, nullable=True)
    base_version  = Column(String(100), nullable=True)
    pr_batch_id   = Column(Integer, ForeignKey("skywatch_pr_batches.id", ondelete="SET NULL"), nullable=True)
    adapt_version = Column(String(100), nullable=True)
    applied_date  = Column(Date, nullable=True)
    # 작업 024 — 번호 찾기 키("제"·공백·"호" 뺀 번호), 제출 정보, 배포 없음 표시, 예전 기록(applied_date 등)을 묶음으로 옮긴 표시
    doc_no_key      = Column(String(50), nullable=True)
    submit_dept     = Column(String(100), nullable=True)
    submit_date     = Column(Date, nullable=True)
    no_deploy_by    = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    no_deploy_at    = Column(DateTime(timezone=True), nullable=True)
    legacy_moved_by = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    legacy_moved_at = Column(DateTime(timezone=True), nullable=True)
    created_by    = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    created_at    = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_by    = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    updated_at    = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())
    is_deleted    = Column(Boolean, nullable=False, default=False, server_default="false")
    deleted_by    = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    deleted_at    = Column(DateTime(timezone=True), nullable=True)


class AdaptChangeSetDoc(Base):
    """건 ↔ 관제시스템 문서 연결. role: 원본 / 검토자료 / 수정내역 / 결과문서 / 기타."""
    __tablename__ = "skywatch_adapt_change_set_docs"
    __table_args__ = (UniqueConstraint("change_set_id", "tech_doc_id", name="uq_adapt_change_set_doc"),)

    id            = Column(Integer, primary_key=True)
    change_set_id = Column(Integer, ForeignKey("skywatch_adapt_change_sets.id", ondelete="CASCADE"), nullable=False)
    tech_doc_id   = Column(Integer, ForeignKey("skywatch_tech_docs.id"), nullable=False)
    role          = Column(String(20), nullable=False, default="기타", server_default="기타")
    sort_order    = Column(Integer, nullable=False, default=0, server_default="0")
    linked_by     = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    linked_at     = Column(DateTime(timezone=True), nullable=False, server_default=func.now())


class AdaptChangeRow(Base):
    """변경 줄 = 대상 종류 + 동작(add/change/delete) + 대상 이름(normName) + 전/후 내용."""
    __tablename__ = "skywatch_adapt_change_rows"

    id            = Column(Integer, primary_key=True)
    change_set_id = Column(Integer, ForeignKey("skywatch_adapt_change_sets.id", ondelete="CASCADE"), nullable=False)
    sort_order    = Column(Integer, nullable=False, default=0, server_default="0")
    target_kind   = Column(String(50), nullable=False, default="기타", server_default="기타")
    action        = Column(String(10), nullable=False, default="change", server_default="change")
    target_name   = Column(String(200), nullable=False)
    system        = Column(String(20), nullable=True)
    val_before    = Column(String(200), nullable=True)
    val_after     = Column(String(200), nullable=True)
    unit          = Column(String(30), nullable=True)
    def_before    = Column(Text, nullable=True)
    def_after     = Column(Text, nullable=True)
    reason        = Column(Text, nullable=True)
    created_by    = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    created_at    = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_by    = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    updated_at    = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())
    is_deleted    = Column(Boolean, nullable=False, default=False, server_default="false")

    files = relationship(
        "AdaptChangeRowFile",
        primaryjoin="and_(AdaptChangeRowFile.change_row_id==AdaptChangeRow.id, AdaptChangeRowFile.is_deleted==False)",
        order_by="AdaptChangeRowFile.id", viewonly=True,
    )


class AdaptChangeRowFile(Base):
    """변경 줄의 전/후 그림·파일. 저장 위치 uploads/adapt_changes/ (업로드 API 는 4단계)."""
    __tablename__ = "skywatch_adapt_change_row_files"

    id             = Column(Integer, primary_key=True)
    change_row_id  = Column(Integer, ForeignKey("skywatch_adapt_change_rows.id", ondelete="CASCADE"), nullable=False)
    side           = Column(String(6), nullable=False)       # before / after
    file_kind      = Column(String(10), nullable=False)      # image / file
    original_name  = Column(String(500), nullable=False)
    stored_name    = Column(String(500), nullable=False)
    file_extension = Column(String(20), nullable=True)
    size_bytes     = Column(Integer, nullable=True)
    uploaded_by    = Column(Integer, ForeignKey("skywatch_users.id"), nullable=True)
    created_at     = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    is_deleted     = Column(Boolean, nullable=False, default=False, server_default="false")
