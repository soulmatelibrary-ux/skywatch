"""한글 문서(hwpx, zip+xml) 본문 글자 꺼내기. 표준 라이브러리만 쓴다."""
from __future__ import annotations

import re
import zipfile
import xml.etree.ElementTree as ET

MAX_SECTION_BYTES = 64 * 1024 * 1024
MAX_SECTIONS = 1000


def _local(tag) -> str:
    return tag.rsplit("}", 1)[-1] if isinstance(tag, str) else ""


def _collect(el, buf: list[str], lines: list[str]) -> None:
    """hp:p 마다 한 줄. 표 안 문단(중첩 p)은 따로 줄을 만든다."""
    for child in el:
        name = _local(child.tag)
        if name == "p":
            if buf:  # 표 앞까지의 글자를 먼저 한 줄로 (순서 유지)
                lines.append("".join(buf))
                buf.clear()
            sub: list[str] = []
            _collect(child, sub, lines)
            lines.append("".join(sub))
        elif name == "t":
            buf.append("".join(child.itertext()))
        else:
            _collect(child, buf, lines)


def extract_hwpx(path: str, max_chars: int | None = None) -> str:
    """max_chars 를 주면 모은 글자가 그보다 많아지는 즉시(섹션 단위) 멈춘다."""
    lines: list[str] = []
    total = 0
    with zipfile.ZipFile(path) as zf:
        names = [n for n in zf.namelist() if re.fullmatch(r"Contents/section\d+\.xml", n, re.I)]
        names.sort(key=lambda n: int(re.search(r"(\d+)", n.rsplit("/", 1)[-1]).group(1)))
        for name in names[:MAX_SECTIONS]:
            if zf.getinfo(name).file_size > MAX_SECTION_BYTES:  # 압축 폭탄 대비
                continue
            root = ET.fromstring(zf.read(name))
            top: list[str] = []
            start = len(lines)
            _collect(root, top, lines)
            if top:
                lines.append("".join(top))
            total += sum(len(line) + 1 for line in lines[start:])
            if max_chars is not None and total > max_chars:
                break
    return "\n".join(lines)
