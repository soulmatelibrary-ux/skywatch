"""적응자료 변경 건 미리 채움 — 관제문서 제목·첨부 본문(content_text)에서 문서번호·제목 후보·회의일·유형을 찾는다.
틀린 값보다 빈 값이 낫다: 꼴이 다르거나 후보가 여럿이라 고를 수 없으면 비운다. 찾은 원문 한 줄을 같이 돌려준다."""
import re
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.tech_doc import TechDoc, TechDocAttachment
from app.services.adapt_change_common import AdaptNotFound
from app.services.adapt_committee_parse import parse as committee_parse

LINE_MAX = 200
_DOC_NO = re.compile(r"(?<!\d)(?:제\s*)?(\d{4})\s*[-－–]\s*(\d{1,3})\s*호")
_DATE = re.compile(r"(?<!\d)(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})(?!\d)")
_MEETING_HINT = re.compile(r"회의|개최|일\s*시|심의\s*일")
_TYPE = re.compile(r"(개선\s*요청|긴급\s*변경|정기\s*변경)")
_TYPE_MARKED = re.compile(r"[■☑▣●√✔✓]\s*(개선\s*요청|긴급\s*변경|정기\s*변경)")
_LEAD = " \t:：-－–·,.)]）"


def _lines(doc: TechDoc, texts: list[str]) -> list[str]:
    out = [doc.title.strip()] if doc.title and doc.title.strip() else []
    for text in texts:
        out += [ln.strip() for ln in text.splitlines() if ln.strip()]
    return out


def _cut(line: str) -> str:
    return line if len(line) <= LINE_MAX else line[:LINE_MAX] + "…"


def find_doc_no(lines: list[str]) -> tuple[str | None, str | None, str | None]:
    """(문서번호 'YYYY-NN호', 뒤에 붙은 제목 후보, 원문 줄)."""
    for line in lines:
        m = _DOC_NO.search(line)
        if m and 1990 <= int(m[1]) <= 2100 and int(m[2]) > 0:
            rest = line[m.end():].strip(_LEAD).strip()
            return f"{m[1]}-{m[2]}호", (rest[:500] or None), _cut(line)
    return None, None, None


def find_meeting_date(lines: list[str]) -> tuple[date | None, str | None]:
    for line in lines:
        if not _MEETING_HINT.search(line):
            continue
        m = _DATE.search(line)
        if m:
            try:
                return date(int(m[1]), int(m[2]), int(m[3])), _cut(line)
            except ValueError:
                return None, None   # 날짜 꼴이 틀리면 채우지 않는다
    return None, None


def find_change_type(lines: list[str]) -> tuple[str | None, str | None]:
    """유형 낱말이 한 종류만 나오면 그것. 여럿이면 표시(■ 등)가 붙은 한 종류만, 아니면 비움."""
    def norm(word: str) -> str:
        return re.sub(r"\s+", "", word)
    found: dict[str, str] = {}
    marked: dict[str, str] = {}
    for line in lines:
        for m in _TYPE.finditer(line):
            found.setdefault(norm(m[1]), _cut(line))
        for m in _TYPE_MARKED.finditer(line):
            marked.setdefault(norm(m[1]), _cut(line))
    pick = found if len(found) == 1 else marked if len(marked) == 1 else {}
    return next(iter(pick.items()), (None, None))


def prefill(db: Session, tech_doc_id: int) -> dict:
    doc = db.get(TechDoc, tech_doc_id)
    if doc is None or doc.is_deleted:
        raise AdaptNotFound("관제시스템 문서를 찾을 수 없습니다. 지워졌을 수 있습니다.")
    atts = db.execute(
        select(TechDocAttachment.original_name, TechDocAttachment.content_text)
        .where(TechDocAttachment.tech_doc_id == tech_doc_id, TechDocAttachment.is_deleted.is_(False))
        .order_by(TechDocAttachment.id)).all()
    texts = [t for _, t in atts if t and t.strip()]
    lines = _lines(doc, texts)
    doc_no, title, doc_no_line = find_doc_no(lines)
    meeting, meeting_line = find_meeting_date(lines)
    for name, text in atts:   # 작업 024: 파일 이름·줄로 갈라진 표(의안번호 다음 줄)에서 빈 칸만 보충
        p = committee_parse(name, text)
        if p["doc_no"] and (not doc_no or p["found"].get("doc_no") == "파일 이름에서"):
            doc_no, doc_no_line = p["doc_no"], doc_no_line or p["found"]["doc_no"]
            title = p["title"] or title
        meeting, meeting_line = (meeting, meeting_line) if meeting else (p["meeting_date"], p["found"].get("meeting_date"))
    change_type, type_line = find_change_type(lines)
    return {
        "tech_doc_id": doc.id, "tech_doc_title": doc.title, "record_date": doc.record_date,
        "category_code": doc.category_code, "text_available": bool(texts),
        "doc_no": doc_no, "title": title, "meeting_date": meeting, "change_type": change_type,
        "found_lines": {"doc_no": doc_no_line, "meeting_date": meeting_line, "change_type": type_line},
    }
