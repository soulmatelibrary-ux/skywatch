"""올린 심의 문서가 붙을 심의(변경) 건 찾기·만들기 (작업 024). 번호는 doc_no_key("제"·공백·"호" 뺀 번호)로 찾는다.
같은 번호 동시 올리기는 번호 키 잠금(pg_advisory_xact_lock)으로 한 줄씩. 기존 건은 빈 칸만 채운다(덮어쓰지 않음)."""
import os

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeSet
from app.schemas.adapt_deploy import UploadMeta
from app.services.adapt_change_common import live_set
from app.services.adapt_deploy_common import doc_no_key

S = AdaptChangeSet
FILL = ("doc_no", "meeting_date", "submit_dept", "submit_date", "review_result")


def find_set(db: Session, doc_no: str | None) -> AdaptChangeSet | None:
    key = doc_no_key(doc_no)
    if not key:
        return None
    return db.scalars(select(S).where(S.is_deleted.is_(False), S.doc_no_key == key)
                      .order_by((S.source == "committee").desc(), S.id.desc()).limit(1)).first()


def committee_set(db: Session, meta: UploadMeta, filename: str, user_id: int) -> tuple[AdaptChangeSet, bool]:
    """(건, 새로 만들었는지). 제목이 없으면 파일 이름."""
    if (key := doc_no_key(meta.doc_no)) and not meta.change_set_id:
        db.execute(select(func.pg_advisory_xact_lock(func.hashtext(f"adapt-no:{key}"))))
    s = live_set(db, meta.change_set_id, lock=True) if meta.change_set_id else find_set(db, meta.doc_no)
    created = s is None
    if created:
        s = S(source="committee", created_by=user_id,
              title=(meta.title or os.path.splitext(os.path.basename(filename))[0].strip() or filename)[:500])
        db.add(s)
    for key in FILL:
        if key == "review_result" and meta.kind != "result":   # 심의 결과 문서일 때만(작업 035)
            continue
        if getattr(s, key) in (None, "") and getattr(meta, key) is not None:
            setattr(s, key, getattr(meta, key))
    s.doc_no_key = doc_no_key(s.doc_no)
    s.updated_by = user_id
    db.flush()
    return s, created
