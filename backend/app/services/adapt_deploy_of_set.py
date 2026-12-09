"""심의(변경) 건 자세히의 "배포" 절 칸 (작업 024 2-5) — 담긴 묶음들, 예전 기록(014 적용일·버전, 읽기만),
의결 문장에서 찾았는데 아직 묶음 없는 장소, 배포 없음 표시."""
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeSet, AdaptChangeSetDoc
from app.models.tech_doc import TechDoc, TechDocAttachment
from app.services.adapt_change_common import user_names
from app.services.adapt_committee_decision import find_decisions
from app.services.adapt_deploy_brief import RESULT_ROLES, deploys_of_sets

A, SD = TechDocAttachment, AdaptChangeSetDoc
TEXT_READ_MAX = 300_000


def _decision_places(db: Session, set_id: int) -> list[dict]:
    """심의 결과 문서 첨부 본문의 "의결 결과" 문장에서 장소별 날짜(제안)."""
    for (text,) in db.execute(   # 지운 문서 제외, 본문은 앞부분만 DB 에서 잘라 읽는다
        select(func.substr(A.content_text, 1, TEXT_READ_MAX)).join(SD, SD.tech_doc_id == A.tech_doc_id)
        .join(TechDoc, TechDoc.id == A.tech_doc_id)
        .where(SD.change_set_id == set_id, SD.role.in_(RESULT_ROLES), A.is_deleted.is_(False),
               TechDoc.is_deleted.is_(False), A.content_text.is_not(None)).order_by(SD.sort_order, A.id)
    ).all():
        lines = [ln.strip() for ln in (text or "").splitlines() if ln.strip()]
        found, _ = find_decisions(lines)
        if found:
            return found
    return []


def deploy_info(db: Session, s: AdaptChangeSet) -> dict:
    deploys = deploys_of_sets(db, [s.id])[s.id]
    used = {(d["item_place"] or d["place"] or "") for d in deploys}
    places = [p for p in _decision_places(db, s.id) if p["place"] not in used] if s.source == "committee" else []
    legacy = None
    if s.applied_date or s.adapt_version or s.base_version:
        legacy = {"applied_date": s.applied_date, "adapt_version": s.adapt_version, "base_version": s.base_version,
                  "pr_batch_id": s.pr_batch_id, "moved_at": s.legacy_moved_at}
    names = user_names(db, [s.no_deploy_by])
    return {
        "deploys": deploys, "legacy": legacy, "decision_places": places,
        "no_deploy_at": s.no_deploy_at, "no_deploy_name": names.get(s.no_deploy_by),
        "submit_dept": s.submit_dept, "submit_date": s.submit_date,
    }
