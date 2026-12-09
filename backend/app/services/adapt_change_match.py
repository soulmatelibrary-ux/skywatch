"""적응자료 변경 건 찾기 규칙(2-5·2-13 E) — 띄어 쓴 말은 모두 들어 있어야(AND) 하고, 띄어쓰기·대소문자는 무시한다.
LIKE 특수문자(% _ \\)는 글자 그대로 찾도록 이스케이프한다. 목록 q·찾기 API 공용."""
from sqlalchemy import and_, func, literal, or_

from app.utils.adapt_text import search_terms

ESCAPE = "\\"
# 지울 공백 글자(일반·탭·줄바꿈·폼피드·세로탭·NBSP·전각 공백). translate 가 regexp_replace 보다 빠르다(본문 수 MB)
_SPACES = " \t\n\r\f\v\u00a0\u3000"


def norm_col(col):
    """칸 값을 소문자로 바꾸고 공백을 모두 지운다(NULL 은 빈 글)."""
    return func.translate(func.lower(func.coalesce(col, "")), _SPACES, "")


# 흔한 HTML 엔티티 — 화면 발췌(html.unescape)와 같은 글로 찾도록 푼다. &amp; 는 마지막(두 번 풀리지 않게)
_ENTITIES = (("&nbsp;", " "), ("&#160;", " "), ("&lt;", "<"), ("&gt;", ">"), ("&quot;", '"'),
             ("&#39;", "'"), ("&amp;", "&"))
REGEX_TERM_MAX = 50  # 발췌 정규식에 넣는 말 하나의 글자 수 상한(PostgreSQL "too complex" 방지)


def html_text_col(col):
    """HTML 칸에서 태그를 지우고 흔한 엔티티를 푼 글(작업 내용·문서 본문 찾기용)."""
    text = func.regexp_replace(func.coalesce(col, ""), "<[^>]*>", " ", "g")
    for entity, char in _ENTITIES:
        text = func.replace(text, entity, char)
    return text


def escape_like(text: str) -> str:
    """LIKE 특수문자(% _ 이스케이프 글자)를 글자 그대로 찾게 한다(escape=ESCAPE 와 함께 쓴다)."""
    return text.replace(ESCAPE, ESCAPE * 2).replace("%", ESCAPE + "%").replace("_", ESCAPE + "_")


def like_term(term: str) -> str:
    """찾기 말 하나 → LIKE 무늬 %말% (특수문자 이스케이프, 소문자, 공백 없음)."""
    return f"%{escape_like(''.join(term.split()).lower())}%"


def term_hit(cols, term: str):
    """말 하나가 칸들 중 하나에 들어 있음."""
    p = like_term(term)
    return or_(*[norm_col(c).like(p, escape=ESCAPE) for c in cols])


def all_terms(term_cond, q: str | None):
    """모든 말이 걸려야 함. term_cond(말) → 그 말 하나의 조건. 말이 없으면 None."""
    terms = search_terms(q)
    return and_(*[term_cond(t) for t in terms]) if terms else None


def exact_name(col, q: str | None):
    """대상 이름이 찾는 말과 정확히 같음(띄어쓰기·대소문자 무시) — "이름 일치" 딱지."""
    return norm_col(col) == literal("".join((q or "").split()).lower())


_PG_SPECIAL = set(r"\.^$*+?()[]{}|-/")


def pg_loose_regex(terms: list[str]) -> str:
    """PostgreSQL 정규식: 말들 중 하나(글자 사이 공백 허용), 앞 40자·뒤 100자 붙여 발췌용."""
    parts = [r"\s*".join("\\" + ch if ch in _PG_SPECIAL else ch for ch in t[:REGEX_TERM_MAX]) for t in terms if t]
    return r"(?i).{0,40}(?:" + "|".join(parts) + r").{0,100}"
