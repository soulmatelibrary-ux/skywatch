"""적응자료 변경 건 ↔ 관제시스템 문서 연결 — 추가·역할 변경·빼기, 문서별 묶인 건.
문서는 복사·이동하지 않고 연결만 한다. 빼기는 연결만 끊고 문서·첨부는 그대로 둔다."""
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeSet, AdaptChangeSetDoc
from app.models.tech_doc import TechDoc
from app.schemas.adapt_change import AdaptDocLinkIn, AdaptDocLinkUpdate
from app.services.adapt_change_common import AdaptInvalid, AdaptNotFound, REP_DATE, live_set
from app.services.adapt_change_list_service import summarize

D = AdaptChangeSetDoc


def check_tech_doc(db: Session, tech_doc_id: int) -> None:
    doc = db.get(TechDoc, tech_doc_id)
    if doc is None or doc.is_deleted:
        raise AdaptInvalid(f"관제시스템 문서 TD {tech_doc_id} 를 찾을 수 없습니다.")


def new_links(db: Session, set_id: int, links: list[AdaptDocLinkIn], user_id: int) -> int:
    """연결을 붙인다(커밋은 부르는 쪽). 이미 연결된 문서·같은 요청 안 중복은 건너뛴다."""
    have = set(db.scalars(select(D.tech_doc_id).where(D.change_set_id == set_id)))
    last = db.scalar(select(func.max(D.sort_order)).where(D.change_set_id == set_id)) or 0
    added = 0
    for link in links:
        if link.tech_doc_id in have:
            continue
        check_tech_doc(db, link.tech_doc_id)
        added += 1
        order = link.sort_order if link.sort_order is not None else last + added
        db.add(D(change_set_id=set_id, tech_doc_id=link.tech_doc_id, role=link.role,
                 sort_order=order, linked_by=user_id))
        have.add(link.tech_doc_id)
    return added


def add_link(db: Session, set_id: int, data: AdaptDocLinkIn, user_id: int) -> None:
    live_set(db, set_id, lock=True)
    if db.scalar(select(D.id).where(D.change_set_id == set_id, D.tech_doc_id == data.tech_doc_id)):
        raise AdaptInvalid("이미 이 건에 연결된 문서입니다. 역할을 바꾸려면 연결된 문서에서 고르세요.")
    new_links(db, set_id, [data], user_id)
    db.commit()


def _link(db: Session, set_id: int, tech_doc_id: int) -> AdaptChangeSetDoc:
    live_set(db, set_id)
    link = db.scalars(select(D).where(D.change_set_id == set_id, D.tech_doc_id == tech_doc_id)).first()
    if link is None:
        raise AdaptNotFound("이 건에 연결된 문서가 아닙니다.")
    return link


def update_link(db: Session, set_id: int, tech_doc_id: int, data: AdaptDocLinkUpdate) -> None:
    link = _link(db, set_id, tech_doc_id)
    if data.role is not None:
        link.role = data.role
    if data.sort_order is not None:
        link.sort_order = data.sort_order
    db.commit()


def remove_link(db: Session, set_id: int, tech_doc_id: int) -> None:
    db.delete(_link(db, set_id, tech_doc_id))
    db.commit()


def sets_of_doc(db: Session, tech_doc_id: int) -> list[dict]:
    """문서 상세 "묶인 변경 건" — 지운 건은 빼고 최신 순. 줄마다 이 문서의 역할 + 목록 줄 칸(단계 채움 등)."""
    rows = db.execute(
        select(AdaptChangeSet, D.role)
        .join(D, D.change_set_id == AdaptChangeSet.id)
        .where(D.tech_doc_id == tech_doc_id, AdaptChangeSet.is_deleted.is_(False))
        .order_by(REP_DATE.desc(), AdaptChangeSet.id.desc())
    ).all()
    return [{**item, "role": role} for item, (_, role) in zip(summarize(db, [s for s, _ in rows]), rows)]
