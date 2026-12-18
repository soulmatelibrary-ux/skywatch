"""기본기능·수정사항 연동 공통 검증: 근무자가 만든 결과서 PDF 를 그대로 올린다.

근무자·항목당 기록 하나(PrVerification)에 올린 PDF 를 보고서로 연결한다. 일괄 PDF 받기(merge_reports)에
그대로 묶이며, 화면 입력·엑셀로 만든 PDF 와 같은 자리를 쓴다(나중에 올린 것이 남는다).
"""
import io
import uuid
from datetime import datetime, timezone

from fastapi import UploadFile
from pypdf import PdfReader
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.pr_batch import PrVerification
from app.models.user import User
from app.services.pr_verification_service import UPLOAD_PREFIX, remove_files, report_root
from app.services.pr_workbook_import_service import _check_batch, _Items
from app.services.pr_workbook_parser import COMMON_TESTS

KINDS = {"basic": "기본기능", "integration": "수정사항 연동"}
MAX_SIZE = 30 * 1024 * 1024


def _check_pdf(name: str, content: bytes) -> None:
    if not name.lower().endswith(".pdf"):
        raise ValueError("PDF 파일만 올릴 수 있습니다.")
    if not content:
        raise ValueError("빈 파일입니다.")
    if len(content) > MAX_SIZE:
        raise ValueError("PDF 파일은 30MB를 초과할 수 없습니다.")
    try:
        reader = PdfReader(io.BytesIO(content))
        if reader.is_encrypted:
            raise ValueError("암호가 걸린 PDF는 묶어 받을 수 없습니다. 암호를 풀고 다시 올려 주세요.")
        if not reader.pages:
            raise ValueError("쪽이 없는 PDF입니다.")
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError("PDF 파일을 읽지 못했습니다. 파일이 손상되지 않았는지 확인해 주세요.") from exc


async def upload_common_report(db: Session, batch_id: int, kind_key: str, actor: User, file: UploadFile) -> dict:
    kind = KINDS.get(kind_key)
    if kind is None:
        raise ValueError("공통 검증 종류는 basic(기본기능) 또는 integration(수정사항 연동)이어야 합니다.")
    name = (file.filename or "결과서.pdf").replace("\\", "/").rsplit("/", 1)[-1][:200]
    content = await file.read()
    _check_pdf(name, content)
    _check_batch(db, batch_id)  # 같은 버전 동시 반영 순서 잠금
    item = _Items(db, batch_id, can_create=False).ensure(COMMON_TESTS[kind], kind, kind)
    if item is None:
        raise ValueError("공통 검증 항목을 만들지 못했습니다.")
    v = db.scalar(select(PrVerification).where(
        PrVerification.item_id == item.id, PrVerification.user_id == actor.id,
        PrVerification.is_deleted.is_(False),
    ).order_by(PrVerification.round_no.desc()).limit(1))
    if v is None:
        v = PrVerification(item_id=item.id, user_id=actor.id, round_no=1, created_by=actor.id, result="미판정")
        db.add(v)
    root = report_root()
    root.mkdir(parents=True, exist_ok=True)
    old = root / v.report_stored_name if v.report_stored_name else None
    stored = f"{UPLOAD_PREFIX}{uuid.uuid4().hex}.pdf"
    (root / stored).write_bytes(content)
    now = datetime.now(timezone.utc)
    v.report_stored_name, v.report_original_name = stored, name
    v.report_file_size, v.report_uploaded_at = len(content), now
    v.test_case_code = COMMON_TESTS[kind]
    v.source_import_id = None
    v.submitted_by, v.submitted_at = actor.id, now
    try:
        db.commit()
    except Exception:
        db.rollback()
        remove_files([root / stored])
        raise
    remove_files([old])
    return {"id": v.id, "item_id": item.id, "kind": kind, "filename": name}
