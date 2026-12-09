"""적응자료 변경 줄 — 여러 줄 한 번에 추가(엑셀 붙여넣기)·수정(409)·삭제(소프트)."""
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeRow, AdaptChangeRowFile as F
from app.schemas.adapt_change import AdaptRowIn, AdaptRowUpdate
from app.services.adapt_change_common import AdaptInvalid, AdaptNotFound, check_expected, live_set, user_names
from app.utils.adapt_text import norm_name

DEFAULT_KIND = "기타"
_ROW_FIELDS = ("target_kind", "action", "target_name", "system", "val_before", "val_after",
               "unit", "def_before", "def_after", "reason")


def apply_rules(row: AdaptChangeRow) -> None:
    """종류 비면 '기타', 이름은 normName, 추가면 전 내용·삭제면 후 내용을 버린다."""
    row.target_kind = (row.target_kind or "").strip() or DEFAULT_KIND
    row.target_name = norm_name(row.target_name)
    if not row.target_name:
        raise AdaptInvalid("대상 이름을 입력해 주세요.")
    if row.action == "add":
        row.val_before = row.def_before = None
    elif row.action == "delete":
        row.val_after = row.def_after = None


def new_rows(db: Session, set_id: int, rows: list[AdaptRowIn], user_id: int) -> list[AdaptChangeRow]:
    """건에 줄을 뒤에 붙인다(커밋은 부르는 쪽). 잘못된 줄은 몇 번째인지 알려 준다."""
    last = db.scalar(select(func.max(AdaptChangeRow.sort_order))
                     .where(AdaptChangeRow.change_set_id == set_id)) or 0
    out = []
    for i, data in enumerate(rows, start=1):
        row = AdaptChangeRow(change_set_id=set_id, sort_order=last + i, created_by=user_id, updated_by=user_id,
                             **{k: getattr(data, k) for k in _ROW_FIELDS})
        try:
            apply_rules(row)
        except AdaptInvalid as exc:
            raise AdaptInvalid(f"{i}번째 줄: {exc}") from None
        db.add(row)
        out.append(row)
    return out


def add_rows(db: Session, set_id: int, rows: list[AdaptRowIn], user_id: int) -> list[int]:
    live_set(db, set_id, lock=True)
    created = new_rows(db, set_id, rows, user_id)
    db.flush()  # 커밋 전에 id 를 모아 둔다(커밋 뒤 줄마다 다시 읽지 않게)
    ids = [r.id for r in created]
    db.commit()
    return ids


def _live_row(db: Session, row_id: int) -> AdaptChangeRow:
    row = db.scalars(select(AdaptChangeRow).where(AdaptChangeRow.id == row_id).with_for_update()).first()
    if row is None or row.is_deleted:
        raise AdaptNotFound("이 변경 줄을 찾을 수 없습니다. 지워졌을 수 있습니다.")
    live_set(db, row.change_set_id)
    return row


def update_row(db: Session, row_id: int, data: AdaptRowUpdate, user_id: int) -> AdaptChangeRow:
    row = _live_row(db, row_id)
    check_expected(db, row, data.expected_updated_at, user_id, "변경 줄")
    for key in data.model_fields_set & set(_ROW_FIELDS):
        if not (key == "action" and data.action is None):
            setattr(row, key, getattr(data, key))
    apply_rules(row)
    side = {"add": "before", "delete": "after"}.get(row.action)  # 추가면 전 쪽·삭제면 후 쪽 그림·파일도 뺀다(소프트)
    if side:
        db.execute(update(F).where(F.change_row_id == row.id, F.side == side, F.is_deleted.is_(False))
                   .values(is_deleted=True))
    row.updated_by = user_id
    db.commit()
    db.refresh(row)
    return row


def delete_row(db: Session, row_id: int, user_id: int) -> None:
    """소프트 삭제 — 대상 이력에서도 빠진다. 줄의 그림·파일 기록은 남긴다."""
    row = _live_row(db, row_id)
    row.is_deleted = True
    row.updated_by = user_id
    db.commit()


def row_dict(row: AdaptChangeRow, names: dict[int, str]) -> dict:
    return {
        **{k: getattr(row, k) for k in _ROW_FIELDS},
        "id": row.id, "change_set_id": row.change_set_id, "sort_order": row.sort_order,
        "created_by": row.created_by, "created_by_name": names.get(row.created_by),
        "updated_by": row.updated_by, "updated_by_name": names.get(row.updated_by),
        "created_at": row.created_at, "updated_at": row.updated_at,
        "files": [{"id": f.id, "side": f.side, "file_kind": f.file_kind, "original_name": f.original_name,
                   "stored_name": f.stored_name, "file_extension": f.file_extension,
                   "size_bytes": f.size_bytes} for f in row.files],
    }


def row_out(db: Session, row: AdaptChangeRow) -> dict:
    return row_dict(row, user_names(db, [row.created_by, row.updated_by]))
