"""적응자료 변경 줄 엑셀 내려받기 — 대상 이력(2-13 D 열)·적응자료 버전 모아 보기(2-6 열)."""
import io

from openpyxl import Workbook
from openpyxl.cell.cell import ILLEGAL_CHARACTERS_RE
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from sqlalchemy.orm import Session

from app.services import adapt_change_target_service as target_svc
from app.services import adapt_change_version_summary as summary_svc

ACTION = {"add": "추가", "change": "변경", "delete": "삭제"}
HISTORY_HEAD = ["날짜", "종류", "동작", "이름", "시스템", "전", "후", "단위", "정의 전", "정의 후", "그림·파일 이름",
                "적응자료 버전", "베이스", "건", "사유", "근거 TD"]
VERSION_HEAD = ["건", "제목", "종류", "동작", "이름", "시스템", "전", "후", "단위", "정의 전", "정의 후",
                "그림·파일 이름", "사유", "원본 TD", "결과문서 TD"]
WIDTH = {"날짜": 12, "이름": 22, "제목": 36, "정의 전": 36, "정의 후": 36, "사유": 36, "건": 18, "그림·파일 이름": 24}


def set_label(s: dict) -> str:
    """번호 대신 이름(화면 setLabel 과 같은 규칙, 발의자 이름은 생략)."""
    no, src = s.get("doc_no"), s.get("source")
    if src == "request":
        return f"요청 {no}" if no else f"요청 · {s.get('request_dept') or ''}".rstrip(" ·")
    if src == "self":
        return no or "자체 수정"
    if src == "vendor":
        return no or f"제작사 수정본 {s.get('base_version') or ''}".strip()
    return no or "번호 없음"


def _files(r: dict) -> str:
    return ", ".join(f"{'전' if f['side'] == 'before' else '후'} {f['original_name']}" for f in r.get("files") or [])


def _tds(ids: list[int]) -> str:
    return ", ".join(f"TD {i}" for i in ids)


def _cell(v):
    """빈 값은 빈 칸, 글은 엑셀이 못 담는 제어문자를 지운다(저장 오류 방지)."""
    if v is None:
        return ""
    return ILLEGAL_CHARACTERS_RE.sub("", v) if isinstance(v, str) else v


def _book(title: str, head: list[str], rows: list[list]) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = title[:31]
    ws.append(head)
    for cell in ws[1]:
        cell.font = Font(bold=True)
        cell.fill = PatternFill("solid", fgColor="E2E8F0")
    for row in rows:
        ws.append([_cell(v) for v in row])
    for i, name in enumerate(head, 1):
        ws.column_dimensions[get_column_letter(i)].width = WIDTH.get(name, 12)
    for row in ws.iter_rows(min_row=2):
        for cell in row:
            if isinstance(cell.value, str) and cell.value.startswith("="):
                cell.data_type = "s"  # 근무자가 적은 글이 수식으로 실행되지 않게
            cell.alignment = Alignment(vertical="top", wrap_text=True)
    ws.freeze_panes = "A2"
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def history_xlsx(db: Session, kind: str, name: str) -> bytes:
    h = target_svc.history(db, kind, name)
    rows = [[str(r["date"] or ""), r["target_kind"], ACTION.get(r["action"], r["action"]), r["target_name"],
             r["system"], r["val_before"], r["val_after"], r["unit"], r["def_before"], r["def_after"], _files(r),
             r["set"]["adapt_version"], r["set"]["base_version"], set_label(r["set"]), r["reason"],
             _tds(r["origin_doc_ids"] + r["result_doc_ids"])] for r in h["rows"]]
    return _book("대상 이력", HISTORY_HEAD, rows)


def version_xlsx(db: Session, adapt_version: str) -> bytes:
    v = summary_svc.summary(db, adapt_version)
    titles = {s["id"]: s["title"] for s in v["sets"]}
    rows = [[set_label(r["set"]), titles.get(r["set"]["id"]), r["target_kind"], ACTION.get(r["action"], r["action"]),
             r["target_name"], r["system"], r["val_before"], r["val_after"], r["unit"], r["def_before"],
             r["def_after"], _files(r), r["reason"], _tds(r["origin_doc_ids"]), _tds(r["result_doc_ids"])]
            for r in v["rows"]]
    return _book("적응자료 버전", VERSION_HEAD, rows)
