"""적응자료 변경 건 API (작업 014) — 로그인한 근무자 누구나(관리자 제한 없음). 응답은 {"data": ...}.

GET    /api/adapt-changes                      목록(거르기·찾기·페이지)
POST   /api/adapt-changes                      만들기(문서 연결·변경 줄 함께)
GET    /api/adapt-changes/suggestions          입력 제안값(요청 부서·적응자료 버전·베이스 버전)
GET    /api/adapt-changes/versions             버전별(베이스 > 적응자료 버전)
GET    /api/adapt-changes/targets              대상 자동완성 ?kind=&q=
GET    /api/adapt-changes/targets/history      대상 이력 ?kind=&name=
GET    /api/adapt-changes/prefill              미리 채움 ?tech_doc_id=
GET    /api/adapt-changes/search               찾기 ?q= (대상·변경 건·문서 본문 세 묶음)
GET    /api/adapt-changes/doc-text/{doc_id}    연결 문서 본문 미리보기(첨부별 꺼낸 글, 앞 2만 자)
GET    /api/adapt-changes/versions/summary     적응자료 버전 모아 보기 ?adapt_version=
GET    /api/adapt-changes/versions/summary/excel   〃 엑셀
GET    /api/adapt-changes/targets/history/excel    대상 이력 엑셀 ?kind=&name=
GET    /api/adapt-changes/{id}                 상세
PATCH  /api/adapt-changes/{id}                 수정(expected_updated_at 다르면 409)
DELETE /api/adapt-changes/{id}                 소프트 삭제(연결 문서·첨부는 그대로)
POST   /api/adapt-changes/{id}/docs            문서 연결
PATCH  /api/adapt-changes/{id}/docs/{doc_id}   역할·순서 변경
DELETE /api/adapt-changes/{id}/docs/{doc_id}   연결 빼기
POST   /api/adapt-changes/{id}/rows            변경 줄 여러 줄 추가
PATCH  /api/adapt-changes/rows/{row_id}        변경 줄 수정(409)
DELETE /api/adapt-changes/rows/{row_id}        변경 줄 삭제
GET    /api/tech-docs/{doc_id}/adapt-changes   문서에 묶인 건
"""
import io
import logging
from datetime import date
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.adapt_change import (
    AdaptDocLinkIn, AdaptDocLinkUpdate, AdaptRowsCreate, AdaptRowUpdate, AdaptSetCreate, AdaptSetUpdate,
)
from app.schemas.common import Pagination
from app.services import adapt_change_detail_service as detail_svc
from app.services import adapt_change_doc_service as doc_svc
from app.services import adapt_change_doc_text as doc_text_svc
from app.services import adapt_change_excel as excel_svc
from app.services import adapt_change_list_service as list_svc
from app.services import adapt_change_prefill as prefill_svc
from app.services import adapt_change_row_service as row_svc
from app.services import adapt_change_search_service as search_svc
from app.services import adapt_change_service as set_svc
from app.services import adapt_change_target_service as target_svc
from app.services import adapt_change_version_service as version_svc
from app.services import adapt_change_version_summary as summary_svc
from app.services.adapt_change_common import AdaptConflict, AdaptInvalid, AdaptNotFound

router = APIRouter(prefix="/api/adapt-changes", tags=["adapt-changes"])
tech_doc_router = APIRouter(prefix="/api/tech-docs", tags=["adapt-changes"])
logger = logging.getLogger(__name__)


def _run(db: Session, fn, *args):
    """서비스 예외를 HTTP 상태로 바꾼다(404·400·409). 실패하면 롤백."""
    try:
        return fn(*args)
    except AdaptNotFound as e:
        db.rollback()
        raise HTTPException(404, detail=str(e))
    except AdaptInvalid as e:
        db.rollback()
        raise HTTPException(400, detail=str(e))
    except AdaptConflict as e:
        db.rollback()
        raise HTTPException(409, detail=str(e))


def _xlsx(data: bytes, filename: str) -> StreamingResponse:
    return StreamingResponse(
        io.BytesIO(data), media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename, safe='')}"})


@router.get("")
def list_sets(
    source: list[str] | None = Query(None), change_type: list[str] | None = Query(None),
    review_result: str | None = None, system: list[str] | None = Query(None),
    target_kind: str | None = None, adapt_version: str | None = None, base_version: str | None = None,
    date_from: date | None = None, date_to: date | None = None, q: str | None = Query(None, max_length=200),
    page: int = Query(1, ge=1), per_page: int = Query(50, ge=1, le=200), undeployed: bool = False,
    db: Session = Depends(get_db), _: User = Depends(get_current_user),
):
    items, total = list_svc.list_sets(
        db, page=page, per_page=per_page, source=source, change_type=change_type, review_result=review_result,
        system=system, target_kind=target_kind, adapt_version=adapt_version, base_version=base_version,
        date_from=date_from, date_to=date_to, q=q, undeployed=undeployed)
    pages = (total + per_page - 1) // per_page
    return {"data": items, "pagination": Pagination(page=page, per_page=per_page, total=total, total_pages=pages)}


@router.post("")
def create_set(body: AdaptSetCreate, db: Session = Depends(get_db), me: User = Depends(get_current_user)):
    set_id = _run(db, set_svc.create_set, db, body, me.id)
    logger.info("adapt change set created id=%s user_id=%s", set_id, me.id)
    return {"data": detail_svc.get_detail(db, set_id)}


@router.get("/suggestions")
def suggestions(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return {"data": version_svc.suggestions(db)}


@router.get("/versions")
def versions(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return {"data": version_svc.versions(db)}


@router.get("/targets")
def targets(kind: str | None = Query(None, max_length=50), q: str | None = Query(None, max_length=200),
            limit: int = Query(20, ge=1, le=100),
            db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return {"data": target_svc.autocomplete(db, kind, q, limit)}


@router.get("/targets/history")
def target_history(kind: str = Query(..., max_length=50), name: str = Query(..., min_length=1, max_length=200),
                   db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return {"data": target_svc.history(db, kind, name)}


@router.get("/prefill")
def prefill(tech_doc_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return {"data": _run(db, prefill_svc.prefill, db, tech_doc_id)}


@router.get("/search")
def search(q: str = Query(..., min_length=1, max_length=200),
           db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return {"data": search_svc.search(db, q)}


@router.get("/doc-text/{tech_doc_id}")
def doc_text(tech_doc_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return {"data": _run(db, doc_text_svc.doc_text, db, tech_doc_id)}


@router.get("/versions/summary")
def version_summary(adapt_version: str = Query(..., min_length=1, max_length=100),
                    db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return {"data": _run(db, summary_svc.summary, db, adapt_version)}


@router.get("/versions/summary/excel")
def version_excel(adapt_version: str = Query(..., min_length=1, max_length=100),
                  db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    data = _run(db, excel_svc.version_xlsx, db, adapt_version)
    return _xlsx(data, f"적응자료버전_{adapt_version}.xlsx")


@router.get("/targets/history/excel")
def target_history_excel(kind: str = Query(..., max_length=50), name: str = Query(..., min_length=1, max_length=200),
                         db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return _xlsx(excel_svc.history_xlsx(db, kind, name), f"대상이력_{kind}_{name}.xlsx")


@router.patch("/rows/{row_id}")
def update_row(row_id: int, body: AdaptRowUpdate, db: Session = Depends(get_db), me: User = Depends(get_current_user)):
    row = _run(db, row_svc.update_row, db, row_id, body, me.id)
    return {"data": row_svc.row_out(db, row)}


@router.delete("/rows/{row_id}")
def delete_row(row_id: int, db: Session = Depends(get_db), me: User = Depends(get_current_user)):
    _run(db, row_svc.delete_row, db, row_id, me.id)
    logger.info("adapt change row deleted id=%s user_id=%s", row_id, me.id)
    return {"data": True}


@router.get("/{set_id}")
def get_set(set_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return {"data": _run(db, detail_svc.get_detail, db, set_id)}


@router.patch("/{set_id}")
def update_set(set_id: int, body: AdaptSetUpdate, db: Session = Depends(get_db), me: User = Depends(get_current_user)):
    _run(db, set_svc.update_set, db, set_id, body, me.id)
    return {"data": detail_svc.get_detail(db, set_id)}


@router.delete("/{set_id}")
def delete_set(set_id: int, db: Session = Depends(get_db), me: User = Depends(get_current_user)):
    _run(db, set_svc.delete_set, db, set_id, me.id)
    logger.info("adapt change set deleted id=%s user_id=%s", set_id, me.id)
    return {"data": True}


@router.post("/{set_id}/docs")
def add_doc(set_id: int, body: AdaptDocLinkIn, db: Session = Depends(get_db), me: User = Depends(get_current_user)):
    _run(db, doc_svc.add_link, db, set_id, body, me.id)
    return {"data": detail_svc.get_detail(db, set_id)}


@router.patch("/{set_id}/docs/{tech_doc_id}")
def update_doc(set_id: int, tech_doc_id: int, body: AdaptDocLinkUpdate,
               db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    _run(db, doc_svc.update_link, db, set_id, tech_doc_id, body)
    return {"data": detail_svc.get_detail(db, set_id)}


@router.delete("/{set_id}/docs/{tech_doc_id}")
def remove_doc(set_id: int, tech_doc_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    _run(db, doc_svc.remove_link, db, set_id, tech_doc_id)
    return {"data": detail_svc.get_detail(db, set_id)}


@router.post("/{set_id}/rows")
def add_rows(set_id: int, body: AdaptRowsCreate, db: Session = Depends(get_db), me: User = Depends(get_current_user)):
    ids = _run(db, row_svc.add_rows, db, set_id, body.rows, me.id)
    return {"data": {"row_ids": ids, "change_set": detail_svc.get_detail(db, set_id)}}


@tech_doc_router.get("/{doc_id}/adapt-changes")
def sets_of_doc(doc_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return {"data": doc_svc.sets_of_doc(db, doc_id)}
