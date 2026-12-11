"""일지 조회, 상태 변경, 삭제 서비스."""
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.log import Log
# 목록 조회는 log_list_service 로 옮겼다 (기존 import 경로 호환용 재노출).
from app.services.log_list_service import _base_stmt, _row_to_out, get_logs  # noqa: F401


class LogNotFoundError(Exception):
    """일지를 찾을 수 없음."""
    pass


def get_log_by_id(db: Session, log_id: int) -> Log:
    """
    일지를 ID로 조회합니다 (삭제되지 않은 일지만).

    Args:
        db: SQLAlchemy 세션
        log_id: 조회할 일지 ID

    Returns:
        Log 객체

    Raises:
        LogNotFoundError: 일지를 찾을 수 없음
    """
    log = db.query(Log).filter(
        Log.id == log_id,
        Log.is_deleted.is_(False)
    ).first()

    if not log:
        raise LogNotFoundError(f"일지 {log_id}를 찾을 수 없습니다")

    return log


def soft_delete_log(db: Session, log_id: int, deleted_by: int) -> Log:
    """
    일지를 소프트 삭제합니다 (커밋하지 않음).

    Args:
        db: SQLAlchemy 세션
        log_id: 삭제할 일지 ID
        deleted_by: 삭제 수행자 ID

    Returns:
        삭제된 Log 객체

    Raises:
        LogNotFoundError: 일지를 찾을 수 없음

    Note:
        호출자가 db.commit()을 호출해야 합니다.
    """
    log = get_log_by_id(db, log_id)

    log.is_deleted = True
    log.deleted_by = deleted_by
    log.deleted_at = datetime.now(timezone.utc)

    return log
