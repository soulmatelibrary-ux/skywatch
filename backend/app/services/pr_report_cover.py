"""시험 확인서 첫 장 '시험항목 및 결과' 표의 결과 칸 내용 (작업 025)."""
import re
from html import escape

from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph

from app.models.pr_batch import PrVerification
from app.services.pr_report_html import html_to_flowables, html_to_text

COVER_CELL_WIDTH = 401 - 16  # 결과 칸 폭 - 좌우 여백 (표가 칸 테두리 밖으로 나가지 않게)
_TOO_BIG = "(그림·표가 너무 커서 글자만 표시했습니다. 원본은 화면에서 확인하세요.)"


def is_filled(content: str | None) -> bool:
    """편집기의 빈 문단(<p></p>, &nbsp;)만 있으면 빈 것으로 본다."""
    if not content:
        return False
    if re.search(r"<img\b", content, re.I):
        return True
    return bool(re.sub(r"<[^>]+>|&nbsp;|&#160;|\s", "", content))


def cover_cell(v: PrVerification, style: ParagraphStyle, text_only: bool) -> list:
    """첫 장 검증결과(cover_result)가 있으면 표·문단 그대로, 없으면 지금처럼 뒷장 시험결과 요약."""
    if is_filled(v.cover_result):
        if not text_only:
            return html_to_flowables(v.cover_result, style, COVER_CELL_WIDTH)
        text, rich = html_to_text(v.cover_result)
        note = _TOO_BIG if rich else ""
    else:
        text, rich = html_to_text(v.result_summary)
        note = "(그림·표는 뒷장 시험결과 참조)" if rich else ""
    text = f"{text}\n{note}".strip() or "-"
    return [Paragraph(escape(text, quote=False).replace("\n", "<br/>"), style)]
