"""적응자료 변경 줄 그림·파일 올리기·빼기 (작업 014 4단계).

같은 줄·같은 쪽(before/after)·같은 종류(image/file)는 하나만 — 새로 올리면 이전 것은 소프트 삭제.
저장 위치 uploads/adapt_changes/, 저장 이름 확장자는 영문·숫자만. 그림은 png·jpg·gif·webp·bmp 이고
파일 머리(서명)도 그 형식이어야 그림으로 받는다. 크기 제한은 기존 첨부와 같은 20MB.
"""
import re
import uuid
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeRow, AdaptChangeRowFile
from app.services.adapt_change_common import AdaptInvalid, AdaptNotFound, live_set
from app.services.attachment_service import MAX_FILE_SIZE, UPLOAD_ROOT

ROW_FILE_DIR = UPLOAD_ROOT / "adapt_changes"
IMAGE_EXTS = {"png", "jpg", "jpeg", "gif", "webp", "bmp"}
SIDES = ("before", "after")
KINDS = ("image", "file")


def safe_ext(name: str | None) -> str:
    return re.sub(r"[^A-Za-z0-9]", "", Path(name or "").suffix)[:10].lower()


def _is_image_bytes(data: bytes) -> bool:
    return (data.startswith(b"\x89PNG\r\n\x1a\n") or data.startswith(b"\xff\xd8\xff")
            or data[:6] in (b"GIF87a", b"GIF89a") or (data[:4] == b"RIFF" and data[8:12] == b"WEBP")
            or data[:2] == b"BM")


def _live_row(db: Session, row_id: int) -> AdaptChangeRow:
    row = db.scalars(select(AdaptChangeRow).where(AdaptChangeRow.id == row_id).with_for_update()).first()
    if row is None or row.is_deleted:
        raise AdaptNotFound("이 변경 줄을 찾을 수 없습니다. 지워졌을 수 있습니다.")
    live_set(db, row.change_set_id)
    return row


def _touch(row: AdaptChangeRow, user_id: int) -> None:
    row.updated_by = user_id
    row.updated_at = func.now()


def add_file(db: Session, row_id: int, side: str, kind: str, name: str | None, data: bytes, user_id: int) -> AdaptChangeRow:
    if side not in SIDES or kind not in KINDS:
        raise AdaptInvalid("쪽(before/after)과 종류(image/file)를 확인해 주세요.")
    row = _live_row(db, row_id)
    if (row.action == "add" and side == "before") or (row.action == "delete" and side == "after"):
        raise AdaptInvalid("추가 줄에는 전, 삭제 줄에는 후 그림·파일을 넣을 수 없습니다.")
    if not data:
        raise AdaptInvalid("빈 파일은 올릴 수 없습니다.")
    if len(data) > MAX_FILE_SIZE:
        raise AdaptInvalid("파일 크기가 20MB를 초과할 수 없습니다.")
    ext = safe_ext(name)
    if kind == "image" and (ext not in IMAGE_EXTS or not _is_image_bytes(data)):
        raise AdaptInvalid("그림은 png·jpg·gif·webp·bmp 만 넣을 수 있습니다.")
    ROW_FILE_DIR.mkdir(parents=True, exist_ok=True)
    stored = f"{uuid.uuid4().hex}.{ext}" if ext else uuid.uuid4().hex
    path = ROW_FILE_DIR / stored
    path.write_bytes(data)
    try:
        for old in db.scalars(select(AdaptChangeRowFile).where(
                AdaptChangeRowFile.change_row_id == row_id, AdaptChangeRowFile.side == side,
                AdaptChangeRowFile.file_kind == kind, AdaptChangeRowFile.is_deleted.is_(False))):
            old.is_deleted = True
        db.add(AdaptChangeRowFile(
            change_row_id=row_id, side=side, file_kind=kind, original_name=(Path(name or "").name or stored)[:500],
            stored_name=stored, file_extension=ext or None, size_bytes=len(data), uploaded_by=user_id))
        _touch(row, user_id)
        db.commit()
    except Exception:
        db.rollback()
        path.unlink(missing_ok=True)
        raise
    db.refresh(row)
    return row


def remove_file(db: Session, file_id: int, user_id: int) -> AdaptChangeRow:
    """빼기 — 소프트 삭제(저장한 파일은 남긴다)."""
    f = db.get(AdaptChangeRowFile, file_id)
    if f is None or f.is_deleted:
        raise AdaptNotFound("이 그림·파일을 찾을 수 없습니다. 이미 뺐을 수 있습니다.")
    row = _live_row(db, f.change_row_id)
    f.is_deleted = True
    _touch(row, user_id)
    db.commit()
    db.refresh(row)
    return row
