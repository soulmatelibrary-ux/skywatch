"""배포 묶음 요약 칸 — 묶음 줄(상태·근거 문서)·심의 건 칩(요청·결과 근거)·건별 묶음 목록 (작업 024).
1년 보기·묶음 자세히·건 자세히·찾기 결과가 같이 쓴다."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeSet, AdaptChangeSetDoc
from app.models.adapt_deploy import AdaptDeploySet, AdaptDeploySetDoc, AdaptDeploySetItem
from app.models.tech_doc import TechDoc
from app.services.adapt_change_common import user_names
from app.services.adapt_deploy_common import deploy_name, status

DS, DD, DI = AdaptDeploySet, AdaptDeploySetDoc, AdaptDeploySetItem
S, SD = AdaptChangeSet, AdaptChangeSetDoc
# 심의 근거 칩: 요청 = 심의요청, 결과 = 심의결과·원본(014 에서 "원본"으로 연결한 심의결과)·결과문서
REQUEST_ROLES = ("심의요청",)
RESULT_ROLES = ("심의결과", "원본", "결과문서")


def deploy_docs(db: Session, ids: list[int]) -> dict[int, list[dict]]:
    out: dict[int, list[dict]] = {i: [] for i in ids}
    if not ids:
        return out
    for link, doc in db.execute(select(DD, TechDoc).join(TechDoc, TechDoc.id == DD.tech_doc_id)
                                .where(DD.deploy_set_id.in_(ids)).order_by(DD.sort_order, DD.id)).all():
        out[link.deploy_set_id].append({"tech_doc_id": doc.id, "role": link.role, "title": doc.title,
                                        "doc_deleted": bool(doc.is_deleted), "linked_at": link.linked_at})
    return out


def brief(ds: AdaptDeploySet, docs: list[dict], names: dict[int, str] | None = None) -> dict:
    names = names or {}
    return {
        "id": ds.id, "applied_date": ds.applied_date, "kind": ds.kind, "place": ds.place, "name": deploy_name(ds),
        "base_version": ds.base_version, "adapt_version": ds.adapt_version, "pr_batch_id": ds.pr_batch_id,
        "memo": ds.memo, "legacy": False,
        **status(ds, {d["role"] for d in docs if not d["doc_deleted"]}),
        "applied_mark_at": ds.applied_mark_at, "applied_mark_name": names.get(ds.applied_mark_by),
        "confirmed_mark_at": ds.confirmed_mark_at, "confirmed_mark_name": names.get(ds.confirmed_mark_by),
        "cancelled_at": ds.cancelled_at, "updated_at": ds.updated_at, "docs": docs,
    }


def briefs(db: Session, sets: list[AdaptDeploySet]) -> list[dict]:
    docs = deploy_docs(db, [s.id for s in sets])
    names = user_names(db, [s.applied_mark_by for s in sets] + [s.confirmed_mark_by for s in sets])
    return [brief(s, docs[s.id], names) for s in sets]


def set_chips(db: Session, sets: list[AdaptChangeSet]) -> dict[int, dict]:
    """심의 건 칩: 번호·제목 + 요청/결과 근거 문서(지운 문서 제외)."""
    out = {s.id: {"id": s.id, "source": s.source, "doc_no": s.doc_no, "title": s.title,
                  "meeting_date": s.meeting_date, "request_docs": [], "result_docs": []} for s in sets}
    if not out:
        return out
    for sid, role, doc_id, title in db.execute(
        select(SD.change_set_id, SD.role, TechDoc.id, TechDoc.title).join(TechDoc, TechDoc.id == SD.tech_doc_id)
        .where(SD.change_set_id.in_(list(out)), TechDoc.is_deleted.is_(False)).order_by(SD.sort_order, SD.id)
    ).all():
        key = "request_docs" if role in REQUEST_ROLES else "result_docs" if role in RESULT_ROLES else None
        if key:
            out[sid][key].append({"tech_doc_id": doc_id, "title": title, "role": role})
    return out


def items_of(db: Session, deploy_ids: list[int]) -> dict[int, list[dict]]:
    """묶음별 담긴 심의 건 칩(담은 순). 지운 건은 뺀다."""
    out: dict[int, list[dict]] = {i: [] for i in deploy_ids}
    if not deploy_ids:
        return out
    rows = db.execute(select(DI, S).join(S, S.id == DI.change_set_id)
                      .where(DI.deploy_set_id.in_(deploy_ids), S.is_deleted.is_(False))
                      .order_by(DI.sort_order, DI.id)).all()
    chips = set_chips(db, [s for _, s in rows])
    for item, s in rows:
        out[item.deploy_set_id].append({**chips[s.id], "item_place": item.place})
    return out


def deploys_of_sets(db: Session, set_ids: list[int]) -> dict[int, list[dict]]:
    """건별로 담긴 묶음(적용일 최신 순) — 건 자세히 배포 절·목록·찾기 결과."""
    out: dict[int, list[dict]] = {i: [] for i in set_ids}
    if not set_ids:
        return out
    rows = db.execute(select(DI.change_set_id, DI.place, DS).join(DS, DS.id == DI.deploy_set_id)
                      .where(DI.change_set_id.in_(set_ids), DS.is_deleted.is_(False))
                      .order_by(DS.applied_date.desc().nulls_first(), DS.id.desc())).all()
    by_id = {b["id"]: b for b in briefs(db, list({ds.id: ds for _, _, ds in rows}.values()))}
    for sid, place, ds in rows:
        out[sid].append({**by_id[ds.id], "item_place": place})
    return out
