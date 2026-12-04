"""검증 보고서 PDF: 본문 span·mark·font 의 글자색·형광펜을 reportlab <font> 로 옮긴다.

흰 종이 기준 — docs/color-contrast-guide.md 의 라이트 규칙과 같다:
글자는 흰 바탕 대비 4.5 이상이 되도록 같은 색 계열로 진하게, 흰색에 가까운 글자·칠은 기본값으로 둔다.
"""
import colorsys
import re

_HEX = re.compile(r"^#([0-9a-f]{3}|[0-9a-f]{6})$", re.I)
_RGB = re.compile(r"^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)", re.I)
_NAMED = {"black": "#000000", "white": "#ffffff", "windowtext": "#000000"}
_MARK_DEFAULT = "#fef08a"


def _to_hex(value: str | None) -> str | None:
    v = (value or "").strip().lower().replace("!important", "").strip()
    v = _NAMED.get(v, v)
    if _HEX.match(v):
        h = v[1:]
        return "#" + ("".join(c * 2 for c in h) if len(h) == 3 else h)
    m = _RGB.match(v)
    if m:
        return "#" + "".join(f"{min(int(x), 255):02x}" for x in m.groups())
    return None  # inherit·currentColor·var() 등은 기본값


def _lum(hex_: str) -> float:
    def ch(i: int) -> float:
        c = int(hex_[i:i + 2], 16) / 255
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * ch(1) + 0.7152 * ch(3) + 0.0722 * ch(5)


def _fit_on_white(hex_: str, target: float = 4.5) -> str:
    """흰 바탕 대비가 target 이 될 때까지 색상·채도는 두고 명도만 낮춘다."""
    r, g, b = (int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5))
    h, light, s = colorsys.rgb_to_hls(r, g, b)
    while 1.05 / (_lum(hex_) + 0.05) < target and light > 0:
        light = max(light - 0.01, 0)
        hex_ = "#" + "".join(f"{round(x * 255):02x}" for x in colorsys.hls_to_rgb(h, light, s))
    return hex_


def _style(style: str, name: str) -> str | None:
    m = re.search(rf"(?:^|;)\s*{name}\s*:\s*([^;]+)", style or "", re.I)
    return m.group(1) if m else None


def font_open(tag: str, attrs: dict) -> str:
    """여는 <font ...> 문자열. 바꿀 색이 없으면 빈 문자열."""
    style = attrs.get("style") or ""
    fg = _to_hex(_style(style, "color") or (attrs.get("color") if tag == "font" else None))
    bg = _to_hex(_style(style, "background-color") or _style(style, "background")
                 or (attrs.get("data-color") if tag == "mark" else None))
    if bg and not 0.2 <= _lum(bg) <= 0.93:  # 흰 칠은 종이와 같고, 진한 칠은 글자를 가리므로 뺀다
        bg = None
    if tag == "mark" and not bg:
        bg = _MARK_DEFAULT
    if fg and (_lum(fg) > 0.85 or bg):  # 흰색에 가까운 글자·칠 위 글자는 기본(검정) 글자
        fg = None
    parts = []
    if fg:
        parts.append(f'color="{_fit_on_white(fg)}"')
    if bg:
        parts.append(f'backColor="{bg}"')
    return f"<font {' '.join(parts)}>" if parts else ""
