"""적응자료 변경 건 상세 — 건 + 연결 문서(제목·날짜·첨부 본문 추출 여부) + 변경 줄(+파일)
+ 같은 대상을 바꾼 다른 건 + PR 수정본 실시간 요약."""
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.adapt_change import AdaptChangeRow, AdaptChangeSetDoc
from app.models.tech_doc import TechDoc, TechDocAttachment
from app.services.adapt_change_common import live_set, set_brief, stages, user_names
from app.services.adapt_change_related import pr_summary, same_target_sets
from app.services.adapt_change_row_service import row_dict
from app.services.adapt_deploy_of_set import deploy_info

D, R = AdaptChangeSetDoc, AdaptChangeRow


def _docs(db: Session, set_id: int) -> list[dict]:
    links = db.execute(
        select(D, TechDoc).join(TechDoc, TechDoc.id == D.tech_doc_id)
        .where(D.change_set_id == set_id).order_by(D.sort_order, D.id)
    ).all()
    doc_ids = [doc.id for _, doc in links]
    atts: dict[int, list[dict]] = {i: [] for i in doc_ids}
    if doc_ids:
        A = TechDocAttachment
        # 본문 글 전체는 읽지 않고 "공백 아닌 글이 있는지"만 DB 에서 계산한다
        has_text = func.coalesce(A.content_text.op("~")(r"\S"), False)
        for a in db.execute(select(A.id, A.tech_doc_id, A.original_name, A.file_extension, has_text.label("has_text"))
                            .where(A.tech_doc_id.in_(doc_ids), A.is_deleted.is_(False)).order_by(A.id)):
            atts[a.tech_doc_id].append({
                "id": a.id, "original_name": a.original_name, "file_extension": a.file_extension,
                "has_text": bool(a.has_text),
            })
    return [{
        "link_id": link.id, "tech_doc_id": doc.id, "role": link.role, "sort_order": link.sort_order,
        "linked_by": link.linked_by, "linked_at": link.linked_at,
        "title": doc.title, "record_date": doc.record_date, "project_code": doc.project_code,
        "category_code": doc.category_code, "doc_deleted": bool(doc.is_deleted),
        "attachments": atts[doc.id],
    } for link, doc in links]


def get_detail(db: Session, set_id: int) -> dict:
    s = live_set(db, set_id)
    rows = db.scalars(select(R).where(R.change_set_id == set_id, R.is_deleted.is_(False))
                      .order_by(R.sort_order, R.id).options(selectinload(R.files))).all()  # 줄마다 파일 조회 X
    docs = _docs(db, set_id)
    names = user_names(db, [s.created_by, s.updated_by, s.proposer_id, s.worker_id]
                       + [r.created_by for r in rows] + [r.updated_by for r in rows])
    return {
        **set_brief(s),
        "request_date": s.request_date, "reply": s.reply,
        "review_note": s.review_note, "work_note": s.work_note,
        "proposer_id": s.proposer_id, "proposer_name": names.get(s.proposer_id),
        "worker_id": s.worker_id, "worker_name": names.get(s.worker_id),
        "created_by": s.created_by, "created_by_name": names.get(s.created_by), "created_at": s.created_at,
        "updated_by": s.updated_by, "updated_by_name": names.get(s.updated_by),
        "stages": stages(s, {d["role"] for d in docs}, len(rows)),
        "docs": docs,
        "rows": [row_dict(r, names) for r in rows],
        "same_target_sets": same_target_sets(db, s, list(rows)),
        "pr_summary": pr_summary(db, s.pr_batch_id),
        **deploy_info(db, s),   # 작업 024 배포 절
    }
