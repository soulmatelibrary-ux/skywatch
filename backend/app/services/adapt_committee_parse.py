"""전산개발위원회 심의 문서 읽기 (작업 024) — 파일 이름·본문에서 번호·제목·심의일·제출 정보·문서 종류.

표 칸이 줄마다 갈라진 본문("의안번호" 다음 줄 "제2026-3호")도 읽는다. 틀린 값보다 빈 값이 낫다.
값마다 찾은 곳(found) — 화면은 값에 마우스를 올리면 보여 준다.
"""
import os
import re
from datetime import date

from app.services.adapt_committee_decision import find_decisions, find_result
from app.services.adapt_committee_kind import guess_kind

_NO = re.compile(r"(?<!\d)(?:제\s*)?(\d{4})\s*[-－–—]\s*0*(\d{1,3})\s*호")
_NAME_TITLE = re.compile(r"\(\s*(?:제\s*)?\d{4}\s*[-－–—]\s*\d{1,3}\s*호\s*([^()]+?)\s*\)")
_DATE = re.compile(r"(?<!\d)(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})(?!\d)")
_LABELS = {"no": ("의안번호", "안건번호"), "meeting": ("심의년월일", "심의일", "회의일", "개최일", "심의일자"),
           "dept": ("제출자",), "submit": ("제출연월일", "제출일")}
_AGENDA = ("의결요구안건",)
_STOP_DEPT = ("제출연월일", "제출일", "<요약>")
LINE_MAX = 200


def _key(line: str) -> str:
    return re.sub(r"\s+", "", line)


def _no(text: str | None) -> str | None:
    m = _NO.search(text or "")
    return f"{m[1]}-{int(m[2])}호" if m and int(m[2]) > 0 else None


def _date(text: str | None) -> date | None:
    m = _DATE.search(text or "")
    try:
        return date(int(m[1]), int(m[2]), int(m[3])) if m else None
    except ValueError:
        return None


def _after(lines: list[str], labels: tuple[str, ...]) -> tuple[int, str, str] | None:
    """라벨 줄(앞 번호·기호 4자 안) 다음 줄 — 같은 줄에 값이 붙어 있으면 그 값. (값 줄 번호, 값, 라벨 줄)."""
    for i, line in enumerate(lines):
        for label in labels:
            m = re.search(r"\s*".join(map(re.escape, label)), line)
            if not m or m.start() > 4:
                continue
            rest = line[m.end():].strip(" :：")
            if rest:
                return i, rest, line
            if i + 1 < len(lines):
                return i + 1, lines[i + 1], line
    return None


def _where(lines: list[str], hit: tuple[int, str, str]) -> str:
    same = lines[hit[0]] == hit[2]
    return f"본문 '{hit[2][:20]}'" + ("" if same else " 다음 줄")


def _dept(lines: list[str], hit: tuple[int, str, str]) -> str | None:
    """제출 부서: 라벨 같은 줄이면 그 값 + 다음 한 줄, 다음 줄이면 거기서 두 줄(제출 연월일 등에서 멈춤)."""
    same = lines[hit[0]] == hit[2]
    out = [hit[1]] if same else []
    start = hit[0] + 1 if same else hit[0]
    for line in lines[start:start + (1 if same else 2)]:
        if any(_key(line).startswith(s) for s in _STOP_DEPT):
            break
        out.append(line)
    return " ".join(out)[:100] or None


def parse(filename: str, text: str | None) -> dict:
    stem = os.path.splitext(os.path.basename(filename or ""))[0].strip()
    lines = [ln.strip() for ln in (text or "").splitlines() if ln.strip()]
    out: dict = {"doc_no": None, "title": None, "meeting_date": None, "submit_dept": None, "submit_date": None,
                 "kind": None, "found": {}, "text_available": bool(lines), "decisions": [], "decision_text": None,
                 "review_result": None}
    found = out["found"]
    if (no := _no(stem)):
        out["doc_no"], found["doc_no"] = no, "파일 이름에서"
    elif (hit := _after(lines, _LABELS["no"])) and (no := _no(hit[1])):
        out["doc_no"], found["doc_no"] = no, _where(lines, hit)
    if (m := _NAME_TITLE.search(stem)):
        out["title"], found["title"] = m[1].strip()[:500], "파일 이름에서"
    elif (hit := _after(lines, _AGENDA)):
        title = _NO.sub("", hit[1]).strip(" .:·-")
        if title:
            out["title"], found["title"] = title[:500], "본문 '의결 요구 안건' 다음 줄"
    for key, label in (("meeting_date", "meeting"), ("submit_date", "submit")):
        if (hit := _after(lines, _LABELS[label])) and (d := _date(hit[1])):
            out[key], found[key] = d, _where(lines, hit)
    if (hit := _after(lines, _LABELS["dept"])):
        out["submit_dept"] = _dept(lines, hit)
    out["kind"] = guess_kind(stem, "\n".join(lines[:80]))
    out["decisions"], out["decision_text"] = find_decisions(lines)
    # "의결 결과" 머리가 있을 때만 찾는다(작업 035). 종류 짐작과 무관하게 읽어 두고, 화면이 심의 결과 문서일 때만 보낸다
    if (res := find_result(lines))[0]:
        out["review_result"], found["review_result"] = res[0], f"본문 '의결 결과' 아래 '{res[1]}'"
    return out
