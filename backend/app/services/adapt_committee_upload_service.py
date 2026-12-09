"""심의·배포 문서 올리기 (작업 024 2-2) — ① 미리 읽기(저장 없음) ② 한 파일씩 저장(커밋 한 번, 실패하면 롤백·쓴 파일 삭제).
심의 문서: 관제문서(같은 분류·이름·내용이면 재사용) → 같은 번호 건에 붙임/새 심의 건(빈 칸만 채움) → 고른 묶음에 담기.
배포 문서: 관제문서 → 고른 묶음에 역할로 연결. 같은 번호 동시 올리기는 번호 키 잠금, 묶음은 행 잠금."""
from datetime import date

from sqlalchemy.orm import Session

from app.schemas.adapt_change import AdaptDocLinkIn
from app.schemas.adapt_deploy import UploadMeta
from app.services import adapt_committee_files as files
from app.services import adapt_committee_store as store
from app.services.adapt_change_common import AdaptInvalid
from app.services.adapt_change_doc_service import new_links
from app.services.adapt_committee_parse import parse
from app.services.adapt_committee_set import committee_set, find_set
from app.services.adapt_deploy_common import live_deploy
from app.services.adapt_deploy_doc_service import link
from app.services.adapt_deploy_item_service import add_items

COMMITTEE_KINDS = {"request": "심의요청", "result": "심의결과"}
DEPLOY_ROLES = {"plan": "plan", "applied": "result", "confirm": "confirm"}


def read_file(db: Session, name: str, data: bytes) -> dict:
    files.check_size(data)
    out = parse(name, files.read_text(name, data))
    hit = find_set(db, out["doc_no"])
    out["match"] = {"id": hit.id, "doc_no": hit.doc_no, "title": hit.title} if hit else None
    cat = files.DEPLOY_CAT if out["kind"] in DEPLOY_ROLES else files.COMMITTEE_CAT
    doc = store.same_doc(db, name, cat, data)
    out["existing_doc"] = {"tech_doc_id": doc.id, "title": doc.title} if doc else None
    out["filename"] = name
    return out


def _commit(db: Session, name: str, data: bytes, meta: UploadMeta, user_id: int, written: list[str]) -> dict:
    ext = files.ext_of(name)
    files.check_size(data)
    deploy = meta.kind in DEPLOY_ROLES
    if deploy and not meta.deploy_set_ids:
        raise AdaptInvalid("배포 문서는 배포일이 있어야 붙습니다. 배포일을 고르세요.")
    for did in sorted(set(meta.deploy_set_ids)):
        live_deploy(db, did, lock=True)
    cat = files.DEPLOY_CAT if deploy else files.COMMITTEE_CAT
    doc = store.same_doc(db, name, cat, data)
    reused, warning = doc is not None, None
    if doc is None:
        warning = files.category_warning(db, cat)
        doc = files.new_doc(db, name, cat, meta.meeting_date if not deploy else date.today(), user_id)
        store.save_file(db, doc.id, name, ext, data, user_id, written)
    out = {"tech_doc_id": doc.id, "reused_doc": reused, "change_set_id": None, "created_set": False, "warning": warning,
           "new_doc": not reused}
    if deploy:
        for did in meta.deploy_set_ids:
            link(db, did, doc.id, DEPLOY_ROLES[meta.kind], user_id, update_role=not reused)
    else:
        s, created = committee_set(db, meta, name, user_id)
        new_links(db, s.id, [AdaptDocLinkIn(tech_doc_id=doc.id, role=COMMITTEE_KINDS[meta.kind])], user_id)
        for did in meta.deploy_set_ids:
            add_items(db, did, [s.id], None, user_id)
        out.update(change_set_id=s.id, created_set=created)
    return out


def commit_file(db: Session, name: str, data: bytes, meta: UploadMeta, user_id: int) -> dict:
    name = (name or "")[:files.NAME_MAX]
    written: list[str] = []
    try:
        out = _commit(db, name, data, meta, user_id, written)
        db.commit()
        return out
    except Exception:
        db.rollback()
        store.remove_files(written)
        raise
