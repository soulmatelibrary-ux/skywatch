"""배포 묶음에 심의(변경) 건 담기·빼기·옮기기, 건의 "배포 없음" 표시 (작업 024).
한 건은 여러 묶음에 들어갈 수 있다(결정 1, UNIQUE(묶음, 건)). 같은 묶음에 다시 담으면 건너뛴다(동시에 담아
UNIQUE 에 걸려도 500 이 아니라 "이미 담김"으로 넘어간다). 담기 전 묶음은 부르는 쪽이 행 잠금(lock=True)으로 읽는다."""
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeSet
from app.models.adapt_deploy import AdaptDeploySetItem
from app.services.adapt_change_common import AdaptInvalid, AdaptNotFound, live_set
from app.services.adapt_deploy_common import live_deploy

DI = AdaptDeploySetItem


def _live_named(db: Session, sid: int):
    """담을 건 읽기 — 지워진 건이면 어느 건인지 이름을 붙여 알린다(여러 건 묶기에서 원인을 찾게, 033 리뷰)."""
    try:
        return live_set(db, sid)
    except AdaptNotFound:
        gone = db.get(AdaptChangeSet, sid)
        name = " ".join(x for x in (gone.doc_no, gone.title) if x)[:80] if gone else ""
        raise AdaptNotFound(f"지워진 변경 건이 있습니다{f' ({name})' if name else ''}. "
                            "지운 건은 담을 수 없으니 고른 건에서 빼고 다시 해 주세요.") from None


def add_items(db: Session, deploy_id: int, set_ids: list[int], place: str | None, user_id: int,
              sort_order: int | None = None) -> int:
    """담기(커밋은 부르는 쪽). 이미 담긴 건은 건너뛰고 담은 수를 돌려준다. 담으면 "배포 없음" 표시는 푼다.
    sort_order 를 주면 그 순서로(빼기 되돌리기 — 자리·장소 복원)."""
    have = set(db.scalars(select(DI.change_set_id).where(DI.deploy_set_id == deploy_id)))
    last = db.scalar(select(func.max(DI.sort_order)).where(DI.deploy_set_id == deploy_id)) or 0
    added = 0
    for sid in dict.fromkeys(set_ids):
        if sid in have:
            continue
        s = _live_named(db, sid)
        order = sort_order if sort_order is not None and len(set_ids) == 1 else last + added + 1
        try:
            with db.begin_nested():
                db.add(DI(deploy_set_id=deploy_id, change_set_id=sid, place=place, sort_order=order, added_by=user_id))
        except IntegrityError:
            continue   # 다른 근무자가 방금 담음 = 이미 담김
        s.no_deploy_at = None
        s.no_deploy_by = None
        added += 1
        have.add(sid)
    return added


def add(db: Session, deploy_id: int, set_ids: list[int], place: str | None, user_id: int,
        sort_order: int | None = None) -> int:
    live_deploy(db, deploy_id, lock=True)
    added = add_items(db, deploy_id, set_ids, place, user_id, sort_order)
    db.commit()
    return added


def _item(db: Session, deploy_id: int, set_id: int) -> AdaptDeploySetItem:
    live_deploy(db, deploy_id, lock=True)
    item = db.scalars(select(DI).where(DI.deploy_set_id == deploy_id, DI.change_set_id == set_id)).first()
    if item is None:
        raise AdaptNotFound("이 묶음에 담긴 건이 아닙니다. 이미 뺐을 수 있습니다.")
    return item


def remove(db: Session, deploy_id: int, set_id: int) -> dict:
    """빼기(확인창 없음). 되돌리기가 자리·장소를 복원하도록 뺀 줄의 place·sort_order 를 돌려준다."""
    item = _item(db, deploy_id, set_id)
    out = {"place": item.place, "sort_order": item.sort_order}
    db.delete(item)
    db.commit()
    return out


def move(db: Session, deploy_id: int, set_id: int, to_id: int, user_id: int) -> None:
    """다른 묶음으로 옮기기. 대상 묶음에 이미 있으면 여기서만 뺀다."""
    if to_id == deploy_id:
        raise AdaptInvalid("같은 묶음입니다. 다른 배포일을 고르세요.")
    for did in sorted((deploy_id, to_id)):   # 두 묶음을 늘 같은 순서로 잠근다(교차 옮기기 교착 방지)
        live_deploy(db, did, lock=True)
    item = _item(db, deploy_id, set_id)
    place = item.place
    db.delete(item)
    db.flush()
    add_items(db, to_id, [set_id], place, user_id)
    db.commit()


def set_no_deploy(db: Session, set_id: int, on: bool, user_id: int) -> None:
    """[배포 없음] 표시(되돌리기 알림). 배포일 없음 목록에서 빠진다."""
    s = live_set(db, set_id, lock=True)
    s.no_deploy_at = func.now() if on else None
    s.no_deploy_by = user_id if on else None
    db.commit()
