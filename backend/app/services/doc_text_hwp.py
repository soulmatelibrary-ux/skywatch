"""한글 문서(hwp, HWP 5.0 OLE) 본문 글자 꺼내기. 인터넷·외부 프로그램 없이 olefile 만 쓴다."""
from __future__ import annotations

import struct
import sys
import zlib
from array import array


class DocProtected(Exception):
    """암호·배포용 문서라 본문을 읽을 수 없음."""


_TAG_PARA_TEXT = 67  # HWPTAG_BEGIN(16) + 51
MAX_SECTION_BYTES = 64 * 1024 * 1024
MAX_RECORD_BYTES = 1024 * 1024  # 문단 글 레코드 하나가 이보다 크면 손상·악성으로 보고 건너뛴다
MAX_SECTIONS = 1000
_FLAG_COMPRESSED, _FLAG_PASSWORD, _FLAG_DISTRIBUTE = 0x01, 0x02, 0x04
_EXTENDED = frozenset({1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23})


def _para_text(data) -> str:
    """PARA_TEXT 레코드 → 글자. 확장·인라인 제어(8 wchar)와 문자 제어(1 wchar)를 건너뛴다(큰 튜플 없이 array)."""
    raw = bytes(data[: len(data) // 2 * 2])
    codes = array("H")
    codes.frombytes(raw)
    if sys.byteorder != "little":
        codes.byteswap()
    out: list[bytes] = []  # 보통 글자 구간은 원래 바이트 조각째 모은다
    i, n, start = 0, len(codes), 0
    while i < n:
        c = codes[i]
        if c >= 32:
            i += 1
            continue
        if start < i:
            out.append(raw[start * 2:i * 2])
        if c in _EXTENDED:
            if c == 9:
                out.append(b"\t\x00")  # 탭
            i += 8
        else:
            if c == 10:
                out.append(b"\n\x00")
            elif c in (30, 31):
                out.append(b" \x00")  # 묶음·고정폭 빈칸
            i += 1  # 13(문단 끝)·24~29 등은 버린다
        start = i
    if start < n:
        out.append(raw[start * 2:n * 2])
    return b"".join(out).decode("utf-16le", errors="replace")


def _records(data: bytes):
    view = memoryview(data)
    pos, n = 0, len(data)
    while pos + 4 <= n:
        (head,) = struct.unpack_from("<I", data, pos)
        pos += 4
        tag, size = head & 0x3FF, (head >> 20) & 0xFFF
        if size == 0xFFF:
            if pos + 4 > n:
                return
            (size,) = struct.unpack_from("<I", data, pos)
            pos += 4
        if size <= MAX_RECORD_BYTES:
            yield tag, view[pos:pos + size]
        pos += size


def extract_hwp(path: str, max_chars: int | None = None) -> str:
    """max_chars 를 주면 모은 글자가 그보다 많아지는 즉시 멈춘다."""
    import olefile

    with olefile.OleFileIO(path) as ole:
        header = ole.openstream("FileHeader").read()
        (flags,) = struct.unpack_from("<I", header, 36)
        if flags & (_FLAG_PASSWORD | _FLAG_DISTRIBUTE):
            raise DocProtected("암호 문서" if flags & _FLAG_PASSWORD else "배포용 문서")
        sections = []
        for entry in ole.listdir():
            if len(entry) == 2 and entry[0] == "BodyText" and entry[1].startswith("Section"):
                num = entry[1][7:]
                if num.isdigit():
                    sections.append((int(num), "/".join(entry)))
        paras: list[str] = []
        total = 0
        for _, name in sorted(sections)[:MAX_SECTIONS]:
            data = ole.openstream(name).read()
            if flags & _FLAG_COMPRESSED:
                # 압축 폭탄 대비: 섹션당 풀린 크기 상한, 넘으면 앞부분만 쓴다
                data = zlib.decompressobj(-15).decompress(data, MAX_SECTION_BYTES)
            for body in (b for tag, b in _records(data) if tag == _TAG_PARA_TEXT):
                text = _para_text(body)
                paras.append(text)
                total += len(text) + 1
                if max_chars is not None and total > max_chars:
                    return "\n".join(paras)
    return "\n".join(paras)
