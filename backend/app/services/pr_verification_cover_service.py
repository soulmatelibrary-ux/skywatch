"""검증 기록의 첫 장 검증결과(cover_result)만 고치고 보고서 PDF 를 다시 만든다 (작업 025).

엑셀로 올린 기록도 다른 칸(시험방법·시험결과)을 건드리지 않고 이 칸만 고칠 수 있게 한다.
"""
from sqlalchemy.orm import Session

from app.models.pr_batch import PrBatchItem, PrVerification
from app.models.user import User
from app.services.pr_verification_service import MAX_BODY_CHARS, _write_pdf, is_uploaded_pdf, remove_files, report_root


def set_cover_result(db: Session, verification_id: int, actor: User, html: str | None) -> None:
    v = db.get(PrVerification, verification_id)
    if v is None or v.is_deleted:
        raise LookupError("검증 기록을 찾을 수 없습니다.")
    others = sum(len(getattr(v, k) or "") for k in ("verify_method", "result_summary", "notes"))
    if len(html or "") + others > MAX_BODY_CHARS:  # 저장 화면과 같은 기준(본문 칸 합계)
        raise ValueError("본문이 너무 큽니다. 붙여넣은 이미지 수나 크기를 줄여 주세요.")
    if v.user_id != actor.id and actor.role != "admin":
        raise PermissionError("본인 검증 기록만 고칠 수 있습니다.")
    if is_uploaded_pdf(v):
        raise ValueError("직접 올린 결과서 PDF는 고칠 수 없습니다. 고친 PDF를 다시 올려 주세요.")
    item = db.get(PrBatchItem, v.item_id)
    if item is None:
        raise LookupError("PR 항목을 찾을 수 없습니다.")
    v.cover_result = (html or "").strip() or None
    owner = db.get(User, v.user_id)
    old = _write_pdf(v, item, owner.name if owner else "근무자")
    new = report_root() / v.report_stored_name
    try:
        db.commit()
    except Exception:
        db.rollback()
        remove_files([new])  # 이전 PDF는 DB가 다시 가리키므로 그대로 둔다
        raise
    remove_files([old])
