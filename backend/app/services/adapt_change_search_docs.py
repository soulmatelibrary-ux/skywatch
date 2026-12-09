"""적응자료 변경 건 찾기의 "문서 본문" 묶음 — 관제시스템 문서 제목·본문·첨부 본문(hwp·pdf 에서 꺼낸 글).
발췌는 본문 → 첨부 순으로 처음 찾은 곳. 문서마다 묶인 변경 건(역할)도 함께."""
import re

from sqlalchemy import exists, func, or_, select
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeSet, AdaptChangeSetDoc
from app.models.tech_doc import TechDoc, TechDocAttachment
from app.services.adapt_change_match import all_terms, html_text_col, pg_loose_regex, term_hit
from app.utils.adapt_text import excerpt, html_text, search_terms

S, D, T, A = AdaptChangeSet, AdaptChangeSetDoc, TechDoc, TechDocAttachment
DOC_LIMIT = 50
_SPACES = re.compile(r"\s+")


def _doc_term(term: str):
    att_hit = exists().where(A.tech_doc_id == T.id, A.is_deleted.is_(False), term_hit([A.content_text], term))
    return or_(term_hit([T.title, html_text_col(T.content)], term), att_hit)


def _attachment_excerpts(db: Session, doc_ids: list[int], q: str) -> dict[int, tuple[str, str]]:
    """문서별 첫 첨부 발췌 (첨부 이름, 발췌). 정규식 발췌는 DB 에서 — 큰 첨부 글을 가져오지 않는다."""
    pattern = pg_loose_regex(search_terms(q))
    out: dict[int, tuple[str, str]] = {}
    for doc_id, name, piece in db.execute(
        select(A.tech_doc_id, A.original_name, func.substring(A.content_text, pattern))
        .where(A.tech_doc_id.in_(doc_ids), A.is_deleted.is_(False), A.content_text.is_not(None))
        .order_by(A.tech_doc_id, A.id)
    ).all():
        if piece and doc_id not in out:
            out[doc_id] = (name, "…" + _SPACES.sub(" ", piece).strip() + "…")
    return out


def _linked_sets(db: Session, doc_ids: list[int]) -> dict[int, list[dict]]:
    out: dict[int, list[dict]] = {i: [] for i in doc_ids}
    for doc_id, role, s in db.execute(
        select(D.tech_doc_id, D.role, S).join(S, S.id == D.change_set_id)
        .where(D.tech_doc_id.in_(doc_ids), S.is_deleted.is_(False)).order_by(S.id.desc())
    ).all():
        out[doc_id].append({"id": s.id, "role": role, "source": s.source, "doc_no": s.doc_no, "title": s.title,
                            "request_dept": s.request_dept, "base_version": s.base_version})
    return out


def search_docs(db: Session, q: str) -> tuple[list[dict], int]:
    cond = all_terms(_doc_term, q)
    if cond is None:
        return [], 0
    # 본문을 한 번만 훑도록 맞는 번호를 모두 받고(수 세기 겸) 앞 DOC_LIMIT 개만 자세히 읽는다
    all_ids = db.scalars(select(T.id).where(T.is_deleted.is_(False), cond)
                         .order_by(T.record_date.desc().nulls_last(), T.id.desc())).all()
    ids = list(all_ids[:DOC_LIMIT])
    if not ids:
        return [], 0
    by_id = {d.id: d for d in db.scalars(select(T).where(T.id.in_(ids))).all()}
    docs = [by_id[i] for i in ids]
    total = len(all_ids)
    from_att = _attachment_excerpts(db, ids, q)
    linked = _linked_sets(db, ids)
    items = []
    for d in docs:
        body = excerpt(html_text(d.content), q, 40, 100)
        where, text = ("본문", body) if body else from_att.get(d.id, (None, None))
        items.append({
            "tech_doc_id": d.id, "title": d.title, "record_date": d.record_date,
            "category_code": d.category_code, "excerpt": text, "excerpt_from": where,
            "linked_sets": linked[d.id],
        })
    return items, total
