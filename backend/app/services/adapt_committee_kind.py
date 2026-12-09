"""심의·배포 문서 종류 짐작 (작업 024) — confirm(2주 확인) / applied(적용 결과) / plan(적용 계획) / result(심의 결과) / request(심의 요청).

파일 이름은 배포 단서를 먼저, 본문은 심의 단서를 먼저 본다(심의 본문에 "2주 시범 운영" 같은 말이 흔함).
"2주"는 원문에서 "2주 후/경과/확인" 꼴만 센다("붙임 2 주요" 같은 우연 일치 방지).
"""
import re

_TWO_WEEKS = re.compile(r"(?<!\d)2\s*주\s*(?:후|경과|확인)")
_CONFIRM = re.compile(r"이상\s*없음\s*확인|경과\s*확인")
_RESULT = re.compile(r"심의\s*결과|의\s*결")
_REQUEST = re.compile(r"개선\s*계획|요\s*청|안\s*건")


def _deploy(text: str) -> str | None:
    if _TWO_WEEKS.search(text) or _CONFIRM.search(text):
        return "confirm"
    t = re.sub(r"\s+", "", text)
    if "심의" in t:
        return None
    if "적용" in t and "결과" in t:
        return "applied"
    if "적용" in t and "계획" in t:
        return "plan"
    return None


def _committee(text: str) -> str | None:
    if _RESULT.search(text):
        return "result"
    if _REQUEST.search(text):
        return "request"
    return None


def guess_kind(stem: str, body: str) -> str:
    """파일 이름(배포 → 심의) → 본문(심의 → 배포) → 기본 심의 요청."""
    return _deploy(stem) or _committee(stem) or _committee(body) or _deploy(body) or "request"
