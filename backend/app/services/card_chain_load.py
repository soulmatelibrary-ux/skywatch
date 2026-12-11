"""카드 연결(#카드 링크) 중 필요한 부분만 읽기.

예전에는 skywatch_card_links 전체를 읽어 파이썬에서 걸렀다(일지 열기·카드 완료마다).
여기서는 주어진 카드에 닿는 연결, 또는 한 카드가 속한 묶음(연결 요소)의 연결만 읽는다.
정렬은 card_chain_utils.load_ordered_links 와 같다(만든 시각, id).
"""
from __future__ import annotations

from sqlalchemy import case, literal, or_, select
from sqlalchemy.orm import Session, aliased

from app.models.log import CardLink
from app.services.card_chain_utils import link_sort_key


def load_links_touching(db: Session, card_ids: set[int]) -> list[CardLink]:
    """card_ids 중 하나가 출발 또는 도착인 연결 (만든 순서)."""
    if not card_ids:
        return []
    links = list(db.scalars(select(CardLink).where(
        or_(CardLink.source_card_id.in_(card_ids), CardLink.target_card_id.in_(card_ids)))).all())
    links.sort(key=link_sort_key)
    return links


def load_component_links(db: Session, card_id: int) -> list[CardLink]:
    """card_id 와 연결로 이어진 모든 카드 사이의 연결 (만든 순서). 연결이 없으면 빈 목록.

    묶음의 연결은 양 끝이 모두 묶음 안이므로, 전체 연결에서 묶음 것만 고른 것과 같다.
    """
    # 재귀 쿼리 한 번: card_id 에서 연결을 양방향으로 따라간 카드 집합 (UNION 이라 순환해도 끝난다)
    comp = select(literal(card_id).label("id")).cte("comp", recursive=True)
    link = aliased(CardLink)
    comp = comp.union(
        select(case((link.source_card_id == comp.c.id, link.target_card_id), else_=link.source_card_id))
        .select_from(link)
        .join(comp, or_(link.source_card_id == comp.c.id, link.target_card_id == comp.c.id))
    )
    links = list(db.scalars(select(CardLink).where(CardLink.source_card_id.in_(select(comp.c.id)))).all())
    links.sort(key=link_sort_key)
    return links
