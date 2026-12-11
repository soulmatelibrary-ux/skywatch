"""통합검색 키워드 조건 중 인덱스를 타게 하는 부분 (작업 039 3차). 결과는 예전 조건과 같다.

- has_text: 맞는지(양성)만 보는 자리에서는 coalesce(칸, '') 없이 비교한다. 빈 칸(NULL)은
  '%검색어%' 와 맞지 않는 것과 같아(WHERE·CASE·EXISTS 안) 결과가 같고, 칸의 트라이그램 인덱스를 쓴다.
  NOT 안(제외어)에서는 NULL 이 결과를 바꾸므로 쓰지 않는다.
- 낱말 여러 개(동의어)를 한 조건에 OR 로 묶으면 플래너가 인덱스 대신 카드 전체를 훑으며 낱말마다
  ILIKE 를 돌린다(개발 DB 1.7초). 칸·낱말마다 따로 고른 id 를 UNION 해 `id IN (...)` 로 쓰면
  갈래마다 트라이그램 인덱스를 써서 수십 ms 다.
- card_candidates: 카드 검색의 필요조건(제목·본문·일지/카드 첨부 이름 중 하나에 낱말). 본 조건은 첨부를
  OR 조인한 줄마다 따지므로 카드 전체를 점수·정렬한 뒤에야 걸렀다 — 카드 칸만으로 먼저 걸러 후보를 줄인다.
"""
from sqlalchemy import func, or_, select, union
from sqlalchemy.orm import aliased

from app.models.log import LogCard
from app.models.schedule import Attachment
from app.services.search_query_service import contains


def has_text(column, term: str):
    # '%' 만으로 된 낱말(빈 낱말 포함)은 빈 문자열에도 맞으므로 NULL 과 '' 가 다르다 → 예전 식 그대로
    if not term.replace("%", ""):
        return contains(func.coalesce(column, ""), term)
    return contains(column, term)


def card_text_ids(terms: list[str], key: str = "id"):
    """terms 중 하나가 제목 또는 본문에 있는 (삭제 안 된) 카드의 id(key="log_id" 면 일지 id) — UNION."""
    c = aliased(LogCard)
    parts = [select(getattr(c, key)).where(c.is_deleted.is_(False), has_text(col, t)).correlate(None)
             for t in terms for col in (c.title, c.content)]
    return union(*parts) if len(parts) > 1 else parts[0]


def _attach_owner_ids(owner_type: str, terms: list[str]):
    # 본 조건의 첨부 조인은 삭제 여부를 거르지 않으므로 여기서도 거르지 않는다(필요조건 유지)
    return select(Attachment.owner_id).where(
        Attachment.owner_type == owner_type, or_(*[contains(Attachment.original_name, t) for t in terms])
    ).correlate(None)


def card_candidates(groups: list[list[str]], with_attach: bool = True) -> list:
    """그룹마다 하나: 그룹 낱말이 카드 제목·본문(·첨부 이름)에 있는 카드."""
    conds = []
    for group in groups:
        terms = group[:6]  # 본 조건과 같은 수 제한
        parts = [LogCard.id.in_(card_text_ids(terms))]
        if with_attach:
            parts += [LogCard.id.in_(_attach_owner_ids("card", terms)),
                      LogCard.log_id.in_(_attach_owner_ids("log", terms))]
        conds.append(or_(*parts))
    return conds
