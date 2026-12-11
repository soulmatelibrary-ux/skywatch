"""SkyNet 키워드 알림 항목 다듬기 (작업 040) — 길이 자르기, http(s) 주소만, 같은 문서·게시글 판단 키.

같은 문서 키는 SkyNet 문서 번호(id)가 아니라 SkyNet 이 같은 문서로 보는 기준(수집 부서 + 문서번호,
skynet/database.py upsert_document)으로 만든다 — 더 이른 등록일 문서로 바뀌어 새 id 로 다시 저장돼도 다시 알리지 않는다.
문서번호가 비어 있으면 id 로 대신한다. 게시글은 atcl_id.
"""
from app.schemas.skynet_alert import SkynetAlertIn

_LIMITS = {"keyword": 200, "title": 500, "dept": 200, "dept_name": 200, "reg_date": 40, "detail_url": 1000,
           "doc_number": 200, "atcl_id": 100, "brd_name": 200, "reg_dt": 40}


def clip(v: str | None, n: int) -> str | None:
    v = (v or "").strip()
    return v[:n] or None


def http_only(url: str | None, n: int = 1000) -> str | None:
    """http:// 나 https:// 로 시작하는 주소만 남긴다(javascript: 등은 버림)."""
    url = clip(url, n)
    return url if url and url.lower().startswith(("http://", "https://")) else None


def doc_key(it: dict, doc_id: int) -> str:
    if it.get("doc_number"):
        return f"docno:{it.get('dept_name') or ''}:{it['doc_number']}"[:120]
    return f"doc:{doc_id}"


def clean(data: SkynetAlertIn) -> list[tuple[str, dict]]:
    """(중복 방지 키, 저장할 항목) — 키 없는 항목·같은 키는 뺀다. 등록일 최신 먼저."""
    out: dict[str, dict] = {}
    for raw in data.items:
        it = {k: clip(getattr(raw, k), n) for k, n in _LIMITS.items()}
        it["detail_url"] = http_only(it["detail_url"])
        if data.kind == "docs":
            if raw.id is None:
                continue
            it["id"] = raw.id
            key = doc_key(it, raw.id)
        else:
            if not it["atcl_id"]:
                continue
            key = f"board:{it['atcl_id']}"[:120]
        out.setdefault(key, {k: v for k, v in it.items() if v is not None})
    return sorted(out.items(), key=lambda r: r[1].get("reg_date") or r[1].get("reg_dt") or "", reverse=True)
