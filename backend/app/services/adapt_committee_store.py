"""심의·배포 문서 파일 저장 (작업 024) — 같은 내용 문서 찾기와 커밋하지 않는 첨부 저장.

같은 문서 = 같은 (project_code, category_code) 분류 안에서 첨부 이름·크기·sha256 이 모두 같은 것(리뷰 S1).
이름만 같고 내용이 다르면 새로 등록한다. 저장은 파일 쓰기 → flush 만 하고, 커밋은 부르는 쪽이 한 번 한다.
실패하면 remove_files 로 쓴 파일(원본·미러)을 지운다(고아 관제문서·파일 방지, 리뷰 S3).
"""
import hashlib
import os
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.tech_doc import TechDoc, TechDocAttachment
from app.services import tech_doc_write_service as write_svc
from app.services.doc_text_extract import extract_text
from app.services.file_mirror import DOWNLOAD_MIRROR_ROOT, mirror_file

A = TechDocAttachment


def _sha(path: str) -> str | None:
    h = hashlib.sha256()
    try:
        with open(path, "rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                h.update(chunk)
    except OSError:
        return None
    return h.hexdigest()


def same_doc(db: Session, filename: str, cat: tuple[str, str], data: bytes) -> TechDoc | None:
    """같은 분류 안에 이름·크기·내용이 같은 첨부를 가진 살아 있는 관제문서(최근 먼저)."""
    digest = hashlib.sha256(data).hexdigest()
    rows = db.execute(
        select(A.id, TechDoc).join(TechDoc, TechDoc.id == A.tech_doc_id)
        .where(A.original_name == filename, A.is_deleted.is_(False), TechDoc.is_deleted.is_(False),
               TechDoc.project_code == cat[0], TechDoc.category_code == cat[1])
        .order_by(TechDoc.id.desc()).limit(20)).all()
    for att_id, doc in rows:
        found = write_svc.get_attachment_path(db, att_id)
        if found and os.path.getsize(found[0]) == len(data) and _sha(found[0]) == digest:
            return doc
    return None


def save_file(db: Session, doc_id: int, filename: str, ext: str, data: bytes, user_id: int,
              written: list[str]) -> TechDocAttachment:
    """첨부 저장(커밋 없음, flush). 쓴 파일 경로를 written 에 더한다. 본문 추출은 015 경로."""
    stored = f"{uuid.uuid4().hex}.{ext}"
    dest = os.path.join(write_svc._UPLOAD_DIR, stored)
    with open(dest, "wb") as f:
        f.write(data)
    written.append(dest)
    mirror_file(dest, stored)
    written.append(str(DOWNLOAD_MIRROR_ROOT / stored))
    att = A(tech_doc_id=doc_id, original_name=filename, stored_name=stored, file_extension=ext,
            content_text=extract_text(dest, ext), uploaded_by=user_id)
    db.add(att)
    db.flush()
    return att


def remove_files(paths: list[str]) -> None:
    for p in paths:
        try:
            os.remove(p)
        except OSError:
            pass
