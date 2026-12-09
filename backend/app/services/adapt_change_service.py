"""적응자료 변경 건 — 만들기(문서 연결·변경 줄 함께)·수정(409)·소프트 삭제."""
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeSet
from app.models.pr_batch import PrBatch
from app.models.user import User
from app.schemas.adapt_change import AdaptSetCreate, AdaptSetUpdate
from app.services import adapt_change_doc_service as doc_svc
from app.services import adapt_change_row_service as row_svc
from app.services.adapt_change_common import AdaptInvalid, check_expected, live_set
from app.services.adapt_deploy_common import doc_no_key

SET_FIELDS = ("source", "doc_no", "title", "change_type", "meeting_date", "review_result",
              "request_dept", "request_date", "reply", "proposer_id", "review_note", "work_note",
              "worker_id", "work_date", "base_version", "pr_batch_id", "adapt_version", "applied_date")


def _check_refs(db: Session, obj: AdaptChangeSet, keys: set[str] | None = None) -> None:
    """사람·PR 버전 번호가 실제로 있는지 확인한다. keys 를 주면 그 칸만(수정 때 = 바꾼 칸만 —
    지워진 PR 버전에 연결된 건도 다른 칸은 고칠 수 있게)."""
    with db.no_autoflush:  # 고친 값을 조회 전에 DB 로 보내면 없는 번호가 FK 오류(500)가 된다
        for key, label in (("proposer_id", "발의자"), ("worker_id", "수정자")):
            uid = getattr(obj, key)
            if (keys is None or key in keys) and uid is not None and db.get(User, uid) is None:
                raise AdaptInvalid(f"{label}를 찾을 수 없습니다. 다시 골라 주세요.")
        if (keys is None or "pr_batch_id" in keys) and obj.pr_batch_id is not None:
            batch = db.get(PrBatch, obj.pr_batch_id)
            if batch is None or batch.is_deleted:
                raise AdaptInvalid("연결할 PR 버전을 찾을 수 없습니다. 지워졌을 수 있습니다.")


def _clean_title(title: str | None) -> str:
    title = (title or "").strip()
    if not title:
        raise AdaptInvalid("제목을 입력해 주세요.")
    return title


def create_set(db: Session, data: AdaptSetCreate, user_id: int) -> int:
    obj = AdaptChangeSet(created_by=user_id, updated_by=user_id,
                         **{k: getattr(data, k) for k in SET_FIELDS})
    obj.title = _clean_title(obj.title)
    if obj.source == "self" and obj.proposer_id is None:
        obj.proposer_id = user_id   # 자체 수정 발의자 기본값 = 로그인 근무자
    _check_refs(db, obj)
    obj.doc_no_key = doc_no_key(obj.doc_no)
    db.add(obj)
    db.flush()
    doc_svc.new_links(db, obj.id, data.docs, user_id)
    row_svc.new_rows(db, obj.id, data.rows, user_id)
    db.commit()
    return obj.id


def update_set(db: Session, set_id: int, data: AdaptSetUpdate, user_id: int) -> None:
    obj = live_set(db, set_id, lock=True)
    check_expected(db, obj, data.expected_updated_at, user_id, "변경 건")
    changed: set[str] = set()
    for key in data.model_fields_set & set(SET_FIELDS):
        value = getattr(data, key)
        if key == "source" and value is None:
            continue
        if getattr(obj, key) != value:
            changed.add(key)
        setattr(obj, key, _clean_title(value) if key == "title" else value)
    _check_refs(db, obj, changed)
    obj.doc_no_key = doc_no_key(obj.doc_no)
    obj.updated_by = user_id
    db.commit()


def delete_set(db: Session, set_id: int, user_id: int) -> None:
    """건만 지운다(소프트). 연결된 관제문서·첨부는 그대로, 변경 줄은 건과 함께 이력에서 빠진다."""
    obj = live_set(db, set_id, lock=True)
    obj.is_deleted = True
    obj.deleted_by = user_id
    obj.deleted_at = func.now()
    obj.updated_by = user_id
    db.commit()
