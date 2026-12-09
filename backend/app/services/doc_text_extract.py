"""첨부파일 본문 글자 꺼내기 (hwp·hwpx·pdf·txt). 실패해도 예외를 내지 않고 None."""
from __future__ import annotations

import codecs
import logging
import os
import re

from app.services.doc_text_hwp import DocProtected, extract_hwp
from app.services.doc_text_hwpx import extract_hwpx

logger = logging.getLogger(__name__)

MAX_CHARS = 500_000
MAX_PDF_PAGES = 300
SUPPORTED_EXTS = ("hwp", "hwpx", "pdf", "txt")
_SCAN_MIN_CHARS_PER_PAGE = 10
_SURROGATES = re.compile(r"[\ud800-\udfff]")

# 결과 구분 (일괄 스크립트 요약용)
OK, EMPTY, PROTECTED, SCANNED, MISSING, ERROR, UNSUPPORTED = (
    "ok", "empty", "protected", "scanned", "missing", "error", "unsupported",
)


class _Scanned(Exception):
    pass


def _extract_pdf(path: str) -> str:
    from pypdf import PdfReader

    reader = PdfReader(path)
    if reader.is_encrypted and not reader.decrypt(""):
        raise DocProtected("암호 PDF")
    # 업로드 요청 안에서 돌므로 앞 MAX_PDF_PAGES 쪽·MAX_CHARS 자까지만 읽는다
    pages: list[str] = []
    total = 0
    for page in reader.pages[:MAX_PDF_PAGES]:
        text = page.extract_text() or ""
        pages.append(text)
        total += len(text)
        if total >= MAX_CHARS:
            break
    visible = sum(len(re.sub(r"\s", "", t)) for t in pages)
    if visible < _SCAN_MIN_CHARS_PER_PAGE * max(1, len(pages)):
        raise _Scanned()
    return "\n".join(pages)


def _extract_txt(path: str) -> str:
    with open(path, "rb") as f:
        raw = f.read(MAX_CHARS * 4)
    for enc in ("utf-8-sig", "cp949"):
        try:
            # 잘라 읽은 끝의 반쪽 글자는 버린다(final=False)
            return codecs.getincrementaldecoder(enc)().decode(raw, final=False)
        except UnicodeDecodeError:
            continue
    raise ValueError("utf-8·cp949 로 읽을 수 없음")


_READERS = {"hwp": lambda p: extract_hwp(p, MAX_CHARS), "hwpx": lambda p: extract_hwpx(p, MAX_CHARS),
            "pdf": _extract_pdf, "txt": _extract_txt}

def clean_text(text: str) -> str:
    # 짝 없는 서로게이트(pypdf surrogatepass 등)는 DB 저장 때 utf-8 인코딩 오류를 내므로 지운다
    text = _SURROGATES.sub("", text)
    text = text.replace("\x00", "").replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t 　]+", " ", text)
    text = "\n".join(line.strip() for line in text.split("\n"))
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    return text[:MAX_CHARS]


def extract_text_detail(path: str, ext: str | None) -> tuple[str | None, str]:
    """(본문 또는 None, 결과 구분). 로그에는 파일 이름만 남긴다."""
    ext = (ext or "").lower().lstrip(".")
    name = os.path.basename(path)
    reader = _READERS.get(ext)
    if reader is None:
        return None, UNSUPPORTED
    if not os.path.isfile(path):
        return None, MISSING
    try:
        text = clean_text(reader(path))
    except DocProtected as exc:
        logger.info("첨부 본문 건너뜀(%s): %s", exc, name)
        return None, PROTECTED
    except _Scanned:
        logger.info("첨부 본문 건너뜀(스캔 PDF, 글자 없음): %s", name)
        return None, SCANNED
    except Exception as exc:  # noqa: BLE001 — 손상·구형 파일 등은 기록만 하고 넘어간다
        logger.warning("첨부 본문 추출 실패(%s): %s", type(exc).__name__, name)
        return None, ERROR
    return (text, OK) if text else (None, EMPTY)


def extract_text(path: str, ext: str | None) -> str | None:
    return extract_text_detail(path, ext)[0]
