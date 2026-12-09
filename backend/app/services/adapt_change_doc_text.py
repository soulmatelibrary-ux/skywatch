"""연결 문서 본문 미리보기 — 관제시스템 문서 본문(태그 제거)과 첨부마다 꺼낸 글(hwp·pdf). 길면 앞부분만."""
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.tech_doc import TechDoc, TechDocAttachment
from app.services.adapt_change_common import AdaptNotFound
from app.utils.adapt_text import html_text

TEXT_LIMIT = 20000
A = TechDocAttachment


def doc_text(db: Session, tech_doc_id: int) -> dict:
    doc = db.get(TechDoc, tech_doc_id)
    if doc is None or doc.is_deleted:
        raise AdaptNotFound("문서를 찾을 수 없습니다. 지워졌을 수 있습니다.")
    body = html_text(doc.content)
    atts = db.execute(
        select(A.id, A.original_name, func.left(A.content_text, TEXT_LIMIT), func.length(A.content_text))
        .where(A.tech_doc_id == tech_doc_id, A.is_deleted.is_(False)).order_by(A.id)
    ).all()
    return {
        "tech_doc_id": doc.id, "title": doc.title,
        "content_text": body[:TEXT_LIMIT] or None, "content_truncated": len(body) > TEXT_LIMIT,
        "attachments": [{
            "id": a_id, "original_name": name, "has_text": bool((text or "").strip()),
            "text": text if (text or "").strip() else None, "truncated": (length or 0) > TEXT_LIMIT,
        } for a_id, name, text, length in atts],
    }
