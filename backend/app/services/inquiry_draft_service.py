"""근무일지·업무일지 카드 작성 화면에서 채운 칸으로 문의사항을 카드와 함께 만든다 (작업 038).

자동 등록(inquiry_auto_service.on_cards_done)과 달리 실패를 삼키지 않는다 — 문의사항을 못 만들면
카드 저장도 함께 실패해 근무자가 다시 시도할 수 있게 한다. 커밋은 호출자가 한다.
"""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.inquiry import Inquiry
from app.models.log import CardCategory, LogCard
from app.schemas.inquiry import CardInquiryDraft
from app.services import inquiry_auto_service as auto
from app.services.roster_service import kst_today

_FIELDS = ("occurred_time", "controller_sector", "sw_version", "category", "pr_no", "note")


def _clean(value: str | None) -> str | None:
    return (value or "").strip() or None


def from_draft(db: Session, card: LogCard, log_date, user_id: int, draft: CardInquiryDraft) -> list[str]:
    """문의 분류 카드면 문의사항 한 건을 만들고 번호 목록을 돌려준다.
    체크를 껐거나, 문의 분류가 아니거나, 이미 이 카드로 만든 문의사항이 있으면 []."""
    if not draft.enabled or card.category_id is None:
        return []
    name = db.scalar(select(CardCategory.name).where(CardCategory.id == card.category_id)) or ""
    if auto.INQUIRY_WORD not in name:
        return []
    db.flush()
    if db.scalar(select(Inquiry.id).where(Inquiry.card_id == card.id, Inquiry.is_deleted.is_(False)).limit(1)):
        return []
    over = {f: v for f in _FIELDS if (v := _clean(getattr(draft, f))) is not None}
    done = card.status == "done"  # 이어지는 일로 저장한 카드는 진행중 문의사항
    over.update(status="completed" if done else "in_progress", completed_date=kst_today() if done else None)
    inq = auto._create(db, card, log_date, user_id, **over)
    auto._vectorize_after_commit(db, [inq.id])
    return [inq.inquiry_no]
