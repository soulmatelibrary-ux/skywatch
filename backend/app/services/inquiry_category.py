"""문의사항 카테고리 묶기 (작업 042).

카테고리는 자유 입력이라 대소문자·띄어쓰기만 다른 값이 많다(correlation / Correlation, 이중항적 / 이중 항적).
저장 값은 그대로 두고, 목록·거르기에서만 '소문자 + 공백 제거' 키로 하나로 본다.
"""
import re

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.inquiry import Inquiry


def norm(text: str) -> str:
    return re.sub(r"\s+", "", text or "").lower()


def norm_expr():
    return func.lower(func.regexp_replace(Inquiry.category, r"\s+", "", "g"))


def matches(category: str):
    """거르기 조건 — 같은 키의 모든 표기."""
    return norm_expr() == norm(category)


def grouped_categories(db: Session) -> list[str]:
    """키마다 가장 많이 쓴 표기 하나, 많이 쓴 묶음 순."""
    rows = db.execute(
        select(Inquiry.category, func.count())
        .where(Inquiry.is_deleted.is_(False), Inquiry.category.isnot(None), func.trim(Inquiry.category) != "")
        .group_by(Inquiry.category)
    ).all()
    groups: dict[str, dict] = {}
    for label, count in rows:
        key = norm(label)
        g = groups.setdefault(key, {"total": 0, "best": (0, label)})
        g["total"] += count
        if count > g["best"][0] or (count == g["best"][0] and label < g["best"][1]):
            g["best"] = (count, label)
    ordered = sorted(groups.values(), key=lambda g: (-g["total"], g["best"][1].lower()))
    return [g["best"][1].strip() for g in ordered]
