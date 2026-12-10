"""적응자료 변경 건 공용 글 처리 — 대상 이름 정규화(normName)·HTML 글 뽑기·발췌.

normName 규칙은 화면(frontend/src/utils/targetName.ts)과 같아야 한다:
제어문자·BOM 제거 → 공백류를 빈칸 하나로 → 앞뒤 빈칸 제거 → 영문 소문자만 대문자로(한글·그 밖 글자는 그대로).
공백류·제어문자는 Python·JS 정규식의 공백 클래스 차이가 없도록 글자를 직접 적는다.
"""
import html
import re

_SPACES = re.compile(r"\s+")
_NAME_CTRL = re.compile(r"[\x00-\x08\x0e-\x1f\x7f-\x9f\ufeff]")
_NAME_SPACES = re.compile(r"[\t\n\v\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+")
_LOWER = re.compile(r"[a-z]+")
_TAGS = re.compile(r"<[^>]*>")
_BLOCK_END = re.compile(r"(?i)</(p|div|li|tr|h[1-6])>|<br\s*/?>")


def norm_name(value: str | None) -> str:
    """대상 이름 저장·비교 규칙. None 은 빈 문자열."""
    text = _NAME_SPACES.sub(" ", _NAME_CTRL.sub("", value or "")).strip(" ")
    return _LOWER.sub(lambda m: m.group(0).upper(), text)


def html_text(value: str | None) -> str:
    """HTML 에서 글만(태그 제거·엔티티 풀기·공백 하나로)."""
    if not value:
        return ""
    text = _BLOCK_END.sub(" ", value)
    return _SPACES.sub(" ", html.unescape(_TAGS.sub(" ", text))).strip()


def has_html_content(value: str | None) -> bool:
    """글이 있거나 그림·표가 있으면 내용 있음(빈 <p></p> 만이면 없음)."""
    if not value:
        return False
    return bool(html_text(value)) or bool(re.search(r"(?i)<(img|table)\b", value))


def search_terms(query: str | None, limit: int = 8) -> list[str]:
    """찾기 말: 띄어 쓴 말마다 하나(AND). 너무 많으면 앞 limit 개만."""
    return [t for t in _SPACES.split((query or "").strip()) if t][:limit]


def loose_pattern(terms: list[str]) -> re.Pattern | None:
    """띄어쓰기를 무시하고 찾는 정규식(글자 사이 공백 허용, 대소문자 무시). 말이 없으면 None."""
    parts = [r"\s*".join(re.escape(ch) for ch in t) for t in terms if t]
    return re.compile("|".join(parts), re.IGNORECASE) if parts else None


def excerpt(text: str, query: str | None, before: int = 24, after: int = 60) -> str | None:
    """가장 앞에 나온 찾은 말 앞 before 자 + 찾은 말 + 뒤 after 자. 띄어 쓴 말은 각각, 띄어쓰기 무시. 못 찾으면 None."""
    pattern = loose_pattern(search_terms(query))
    m = pattern.search(text) if text and pattern else None
    if m is None:
        return None
    start, end = max(0, m.start() - before), min(len(text), m.end() + after)
    return ("…" if start > 0 else "") + text[start:end] + ("…" if end < len(text) else "")


def first_line(value: str | None, limit: int = 80) -> str | None:
    """글(일반 글 또는 편집기 HTML)의 첫 줄 글자만 — 묶음 메모 읽기 표시(작업 036). 비면 None."""
    text = _BLOCK_END.sub("\n", value or "")
    for line in html.unescape(_TAGS.sub("", text)).splitlines():
        if (line := _SPACES.sub(" ", line).strip()):
            return line[:limit]
    return None
