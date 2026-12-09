"""변경 내역(패치 공지) — backend/release_notes/YYYY-MM-DD.json 파일을 읽는다 (작업 020, DB 없음).

하루 한 파일. 같은 날 다시 배포하면 그 파일에 항목을 덧붙인다. 깨진 파일은 목록에서 빼고 로그만 남긴다.
"""
import json
import logging
import re
from datetime import date
from pathlib import Path

NOTES_DIR = Path(__file__).resolve().parents[2] / "release_notes"
MAX_BYTES = 256 * 1024
_FILE_NAME = re.compile(r"^(\d{4}-\d{2}-\d{2})\.json$")
_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

logger = logging.getLogger(__name__)


class NoteDateInvalid(ValueError):
    """날짜 형식이 아니다 (경로 조작 포함)."""


def _is_date(text: str) -> bool:
    if not _DATE.fullmatch(text):
        return False
    try:
        date.fromisoformat(text)
    except ValueError:
        return False
    return True


def _clean_sections(raw) -> list[dict]:
    if not isinstance(raw, list):
        raise ValueError("sections 가 목록이 아님")
    out = []
    for sec in raw:
        if not isinstance(sec, dict) or not isinstance(sec.get("heading"), str):
            raise ValueError("섹션 형식 오류")
        items = sec.get("items")
        if not isinstance(items, list) or not all(isinstance(i, str) for i in items):
            raise ValueError("items 형식 오류")
        items = [i.strip() for i in items if i.strip()]
        if items:
            out.append({"heading": sec["heading"].strip(), "items": items})
    return out


def _load(path: Path, note_date: str) -> dict | None:
    """파일 하나를 읽어 {date,title,sections}. 읽지 못하면 None + 로그(파일 이름만)."""
    try:
        if path.stat().st_size > MAX_BYTES:
            raise ValueError("파일이 너무 큼")
        raw = json.loads(path.read_text(encoding="utf-8-sig"))
        if not isinstance(raw, dict):
            raise ValueError("객체가 아님")
        title = raw.get("title")
        if not isinstance(title, str) or not title.strip():
            raise ValueError("title 없음")
        return {"date": note_date, "title": title.strip(), "sections": _clean_sections(raw.get("sections", []))}
    except (OSError, ValueError, RecursionError) as e:  # JSON·글자 인코딩 오류도 ValueError, 깊은 중첩은 RecursionError
        logger.warning("변경 내역 파일 건너뜀: %s (%s)", path.name, e)
        return None


def list_notes() -> list[dict]:
    """날짜 내림차순 [{date, title}]. 폴더가 없으면 빈 목록."""
    if not NOTES_DIR.is_dir():
        return []
    out = []
    for path in NOTES_DIR.iterdir():
        m = _FILE_NAME.fullmatch(path.name)
        if not m or not _is_date(m.group(1)) or not path.is_file():
            continue
        note = _load(path, m.group(1))
        if note:
            out.append({"date": note["date"], "title": note["title"]})
    out.sort(key=lambda n: n["date"], reverse=True)
    return out


def get_note(note_date: str) -> dict | None:
    """그날 공지 본문. 형식이 틀리면 NoteDateInvalid, 없거나 깨졌으면 None."""
    if not _is_date(note_date):
        raise NoteDateInvalid("날짜 형식은 YYYY-MM-DD 입니다.")
    path = NOTES_DIR / f"{note_date}.json"
    if not path.is_file():
        return None
    return _load(path, note_date)
