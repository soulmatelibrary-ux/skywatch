"""적응자료 변경 줄 그림·파일 읽기 (작업 014 4단계) — 내려받기·보기 경로, 바뀐 줄 비교용 본문.

텍스트 파일(.dat .txt .cfg .ini .csv .xml, 200KB 미만)만 본문을 준다(utf-8 → cp949 순으로 읽음).
"""
from pathlib import Path

from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeRow, AdaptChangeRowFile
from app.services.adapt_change_common import AdaptInvalid, AdaptNotFound, live_set
from app.services.adapt_change_file_service import IMAGE_EXTS, ROW_FILE_DIR

TEXT_EXTS = {"dat", "txt", "cfg", "ini", "csv", "xml"}
TEXT_MAX = 200 * 1024
# 브라우저에서 바로 열어도 안전한 그림 형식만 inline (svg 등 스크립트가 도는 형식은 받지 않음)
INLINE_MIME = {"png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "gif": "image/gif",
               "webp": "image/webp", "bmp": "image/bmp"}


def _live_file(db: Session, file_id: int) -> AdaptChangeRowFile:
    f = db.get(AdaptChangeRowFile, file_id)
    row = db.get(AdaptChangeRow, f.change_row_id) if f else None
    if f is None or f.is_deleted or row is None or row.is_deleted:
        raise AdaptNotFound("이 그림·파일을 찾을 수 없습니다. 뺐거나 줄이 지워졌을 수 있습니다.")
    live_set(db, row.change_set_id)
    return f


def file_for_download(db: Session, file_id: int) -> tuple[Path, str, str | None]:
    """(경로, 원래 이름, 바로 열어도 되는 MIME 또는 None). 서버에 파일이 없으면 404."""
    f = _live_file(db, file_id)
    path = ROW_FILE_DIR / f.stored_name
    if not path.is_file():
        raise AdaptNotFound("파일이 서버에 없습니다. 다시 올려 주세요.")
    ext = (f.file_extension or "").lower()
    inline = INLINE_MIME.get(ext) if f.file_kind == "image" and ext in IMAGE_EXTS else None
    return path, f.original_name, inline


def is_text_file(f: AdaptChangeRowFile) -> bool:
    return (f.file_extension or "").lower() in TEXT_EXTS and (f.size_bytes or 0) < TEXT_MAX


def file_text(db: Session, file_id: int) -> dict:
    f = _live_file(db, file_id)
    if f.file_kind != "file" or not is_text_file(f):
        raise AdaptInvalid("바뀐 줄 보기는 200KB 미만 텍스트 파일(.dat .txt .cfg .ini .csv .xml)만 됩니다.")
    path = ROW_FILE_DIR / f.stored_name
    if not path.is_file():
        raise AdaptNotFound("파일이 서버에 없습니다. 다시 올려 주세요.")
    data = path.read_bytes()
    for enc in ("utf-8-sig", "cp949"):
        try:
            return {"id": f.id, "encoding": "utf-8" if enc == "utf-8-sig" else enc, "text": data.decode(enc)}
        except UnicodeDecodeError:
            continue
    raise AdaptInvalid("글자 형식(utf-8·cp949)을 읽을 수 없는 파일입니다. 내려받아 확인하세요.")
