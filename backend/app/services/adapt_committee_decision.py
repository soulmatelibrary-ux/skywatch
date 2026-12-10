"""심의 결과 문서의 "의결 결과" 문장에서 장소별 적용 날짜 찾기 (작업 024 2-2 ③).

예: "제2026-3호는 인천ACC에 2026. 1. 15.(목) 24:00(KST) 이후 적용하고, 대구ACC에는 다음 Adaptaion 적용 시 별도 적용"
→ [{place 인천ACC, date 2026-01-15, next_day True}, {place 대구ACC, date None}].
제안만 한다 — 화면은 날짜를 칩으로 보여 주고 근무자가 눌러야 넣는다(24:00 이후는 기본 선택 없음, 결정 5).
"의결 결과" 머리가 없으면 아무것도 찾지 않는다(목차·안건 문장의 날짜를 잘못 읽지 않게).
find_result: 같은 문장에서 심의 결과(승인·반려·보류) 짐작(작업 035) — "…에 적용하고"처럼 가결 말 없이 적용만 쓰는 경우가 많다.
"""
import re
from datetime import date

_HEAD = re.compile(r"의\s*결\s*결\s*과")
_PLACE = re.compile(r"([A-Za-z가-힣]{1,10}ACC|[가-힣]{2,12}(?:관제소|관제탑|관제센터|공항))")
_DATE = re.compile(r"(?<!\d)(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})(?!\d)")
_MIDNIGHT = re.compile(r"24\s*[:시]\s*0{0,2}")
TEXT_MAX = 160
# 반려 → 보류 → 승인 순으로 본다("적용하지 않기로" 는 반려, "보류" 가 있으면 적용 말이 있어도 보류)
_RESULTS = (("반려", re.compile(r"부\s*결|반\s*려|불\s*승\s*인|미\s*적\s*용|적\s*용\s*불\s*가|(?:적용|반영|시행)\s*하\s*지\s*않")),
            ("보류", re.compile(r"보\s*류|재\s*심\s*의|재\s*상\s*정|재\s*검\s*토|계속\s*심\s*의|추후\s*(?:재\s*)?심\s*의")),
            ("승인", re.compile(r"가\s*결|승\s*인|의\s*결\s*함|적\s*용|반\s*영|시\s*행")))


def _date(m: re.Match) -> date | None:
    try:
        return date(int(m[1]), int(m[2]), int(m[3]))
    except ValueError:
        return None


def _result_body(lines: list[str]) -> str | None:
    """마지막 "의결 결과" 머리 아래 일곱 줄(머리가 없으면 None)."""
    heads = [i for i, ln in enumerate(lines) if _HEAD.search(ln) and len(ln) < 30]
    return " ".join(lines[heads[-1] + 1:heads[-1] + 8]) if heads else None


def find_result(lines: list[str]) -> tuple[str | None, str | None]:
    """(심의 결과, 근거 낱말). 의결 결과 머리 아래에 단서가 없으면 (None, None) — 틀린 값보다 빈 값."""
    body = _result_body(lines)
    for result, pat in _RESULTS if body else ():
        if (m := pat.search(body)):
            return result, re.sub(r"\s+", "", m[0])
    return None, None


def find_decisions(lines: list[str]) -> tuple[list[dict], str | None]:
    """(장소별 제안 목록, 근거 문장 앞부분). 마지막 "의결 결과" 머리 아래 글만 본다."""
    body = _result_body(lines)
    if not body:
        return [], None
    places = list(_PLACE.finditer(body))
    if not places:
        return [], None
    out: list[dict] = []
    seen: set[str] = set()
    for i, m in enumerate(places):
        place = m[1]
        if place in seen:
            continue
        seen.add(place)
        end = places[i + 1].start() if i + 1 < len(places) else len(body)
        seg = body[m.end():end]
        dm = _DATE.search(seg)
        when = _date(dm) if dm else None
        next_day = bool(when and _MIDNIGHT.search(seg[dm.end():dm.end() + 20]))
        out.append({"place": place, "date": when, "next_day": next_day, "text": (place + seg).strip()[:TEXT_MAX]})
    first = places[0].start()
    return out, body[max(0, first - 20):first + TEXT_MAX].strip()
