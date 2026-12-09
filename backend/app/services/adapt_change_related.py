"""적응자료 변경 건 상세의 곁가지 — "같은 대상을 바꾼 다른 건"·PR 수정본 실시간 요약."""
import logging

from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeRow, AdaptChangeSet
from app.services import pr_batch_list_service
from app.services.adapt_change_common import rep_date

logger = logging.getLogger(__name__)
S, R = AdaptChangeSet, AdaptChangeRow


def same_target_sets(db: Session, s: AdaptChangeSet, rows: list[AdaptChangeRow]) -> list[dict]:
    """이 건의 줄과 종류+이름이 정확히 같은 다른 건의 줄. (날짜, 번호)가 이 건보다 앞이면 before, 아니면 after."""
    keys = {(r.target_kind, r.target_name) for r in rows}
    if not keys:
        return []
    found = db.execute(
        select(R, S).join(S, S.id == R.change_set_id)
        .where(S.id != s.id, S.is_deleted.is_(False), R.is_deleted.is_(False),
               or_(*[and_(R.target_kind == k, R.target_name == n) for k, n in keys]))
    ).all()
    mine = rep_date(s)
    out = []
    for row, other in found:
        when = rep_date(other)
        out.append({
            "change_set_id": other.id, "source": other.source, "doc_no": other.doc_no, "title": other.title,
            "date": when, "position": "before" if (when, other.id) < (mine, s.id) else "after",
            "row_id": row.id, "target_kind": row.target_kind, "target_name": row.target_name,
            "action": row.action, "val_before": row.val_before, "val_after": row.val_after, "unit": row.unit,
            "adapt_version": other.adapt_version,
        })
    out.sort(key=lambda x: (str(x["date"] or ""), x["change_set_id"]), reverse=True)
    return out


def pr_summary(db: Session, pr_batch_id: int | None) -> dict | None:
    """베이스 변경 건(PR 버전 연결)의 PR 수·검증 완료 수. 저장하지 않고 열 때마다 읽는다.
    검증 완료 = 시험 확인서가 1건 이상 있는 PR(PR 버전 목록의 verified_item_count 와 같은 기준).
    읽다가 실패해도 상세는 나와야 하므로 SAVEPOINT 안에서 읽고 {"error": ...} 로 돌려준다."""
    if not pr_batch_id:
        return None
    try:
        with db.begin_nested():
            batch = pr_batch_list_service.get_batch(db, pr_batch_id)
    except Exception:
        logger.exception("adapt change pr summary failed batch_id=%s", pr_batch_id)
        return {"batch_id": pr_batch_id, "error": "PR 검증 현황을 불러오지 못했습니다."}
    if batch is None:
        return {"batch_id": pr_batch_id, "error": "연결된 PR 버전을 찾을 수 없습니다. 지워졌을 수 있습니다."}
    pr_count = len(batch["items"])
    verified = len({v["item_id"] for v in batch["verifications"] if v.get("report_original_name")})
    return {
        "batch_id": batch["id"], "batch_no": batch["batch_no"], "sw_version": batch["sw_version"],
        "previous_version": batch["previous_version"], "pr_count": pr_count,
        "verified_count": verified, "remaining_count": max(pr_count - verified, 0), "error": None,
    }
