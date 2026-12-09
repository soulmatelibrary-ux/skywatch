"""배포 묶음·심의 문서 올리기 API (작업 024) — 로그인한 근무자 누구나. 응답은 {"data": ...}.

GET    /api/adapt-deploys/year?year=              1년 보기(묶음 + 예전 기록 + 배포일 없음 + 2주 표시)
GET    /api/adapt-deploys/options                 배포일 고르기(최근 묶음)·장소 제안·PR 버전
POST   /api/adapt-deploys/files/read              파일 하나 미리 읽기(저장 없음)
POST   /api/adapt-deploys/files/commit            파일 하나 저장(관제문서 등록 + 건/묶음 연결), form: file, meta(JSON)
POST   /api/adapt-deploys                         묶음 만들기
GET    /api/adapt-deploys/{id}                    묶음 자세히
PATCH  /api/adapt-deploys/{id}                    고치기·취소(expected_updated_at 다르면 409)
DELETE /api/adapt-deploys/{id}                    삭제(소프트, 건·문서는 남음)
POST   /api/adapt-deploys/{id}/marks              문서 없이 완료 표시·되돌리기
POST   /api/adapt-deploys/{id}/items              심의 건 담기(여러 개)
DELETE /api/adapt-deploys/{id}/items/{set_id}     빼기(뺀 줄의 place·sort_order — 되돌리기용)
POST   /api/adapt-deploys/{id}/items/{set_id}/move   다른 묶음으로 옮기기
POST   /api/adapt-deploys/{id}/docs               문서 연결(역할)
DELETE /api/adapt-deploys/{id}/docs/{doc_id}      연결 빼기
POST   /api/adapt-deploys/change-sets/{set_id}/no-deploy     배포 없음 표시·되돌리기
POST   /api/adapt-deploys/change-sets/{set_id}/legacy-move   예전 기록을 묶음으로 옮기기
GET    /api/tech-docs/{doc_id}/adapt-deploys      문서가 연결된 묶음
"""
import logging

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.api.adapt_changes import _run
from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.adapt_deploy import (
    DeployDocIn, DeployItemsIn, DeployMarkIn, DeployMoveIn, DeploySetCreate, DeploySetUpdate, OnOffIn, UploadMeta,
)
from app.services import adapt_committee_upload_service as upload_svc
from app.services import adapt_deploy_detail_service as detail_svc
from app.services import adapt_deploy_doc_service as doc_svc
from app.services import adapt_deploy_item_service as item_svc
from app.services import adapt_deploy_legacy as legacy_svc
from app.services import adapt_deploy_service as deploy_svc
from app.services import adapt_deploy_year_service as year_svc
from app.services.adapt_committee_files import TOO_BIG
from app.services.attachment_service import MAX_FILE_SIZE
from app.services.tech_doc_vector_service import schedule_vectorize_tech_doc

router = APIRouter(prefix="/api/adapt-deploys", tags=["adapt-deploys"])
tech_doc_router = APIRouter(prefix="/api/tech-docs", tags=["adapt-deploys"])
logger = logging.getLogger(__name__)
Me = Depends(get_current_user)


@router.get("/year")
def year_view(year: int | None = Query(None, ge=1990, le=2100), db: Session = Depends(get_db), _: User = Me):
    return {"data": year_svc.year_view(db, year)}


@router.get("/options")
def options(db: Session = Depends(get_db), _: User = Me):
    return {"data": detail_svc.options(db)}


def _read(file: UploadFile) -> bytes:
    """014 와 같은 크기 제한(20MB). 크기를 모르면 한도 + 1 바이트까지만 읽어 본다."""
    if file.size is not None and file.size > MAX_FILE_SIZE:
        raise HTTPException(400, detail=TOO_BIG)
    data = file.file.read(MAX_FILE_SIZE + 1)
    if len(data) > MAX_FILE_SIZE:
        raise HTTPException(400, detail=TOO_BIG)
    return data


@router.post("/files/read")
def read_file(file: UploadFile = File(...), db: Session = Depends(get_db), _: User = Me):
    return {"data": _run(db, upload_svc.read_file, db, file.filename or "", _read(file))}


@router.post("/files/commit")
def commit_file(file: UploadFile = File(...), meta: str = Form("{}"), db: Session = Depends(get_db), me: User = Me):
    try:
        data = UploadMeta.model_validate_json(meta)
    except ValidationError as e:
        raise HTTPException(422, detail=e.errors(include_url=False, include_context=False))
    out = _run(db, upload_svc.commit_file, db, file.filename or "", _read(file), data, me.id)
    if out["new_doc"]:
        schedule_vectorize_tech_doc(out["tech_doc_id"])
    logger.info("committee file committed doc=%s set=%s user_id=%s", out["tech_doc_id"], out["change_set_id"], me.id)
    return {"data": out}


@router.post("")
def create(body: DeploySetCreate, db: Session = Depends(get_db), me: User = Me):
    obj = _run(db, deploy_svc.create_deploy, db, body, me.id)
    logger.info("deploy set created id=%s user_id=%s", obj.id, me.id)
    return {"data": detail_svc.detail(db, obj.id)}


@router.get("/{deploy_id}")
def get(deploy_id: int, db: Session = Depends(get_db), _: User = Me):
    return {"data": _run(db, detail_svc.detail, db, deploy_id)}


@router.patch("/{deploy_id}")
def update(deploy_id: int, body: DeploySetUpdate, db: Session = Depends(get_db), me: User = Me):
    _run(db, deploy_svc.update_deploy, db, deploy_id, body, me.id)
    return {"data": detail_svc.detail(db, deploy_id)}


@router.delete("/{deploy_id}")
def remove(deploy_id: int, db: Session = Depends(get_db), me: User = Me):
    _run(db, deploy_svc.delete_deploy, db, deploy_id, me.id)
    logger.info("deploy set deleted id=%s user_id=%s", deploy_id, me.id)
    return {"data": True}


@router.post("/{deploy_id}/marks")
def mark(deploy_id: int, body: DeployMarkIn, db: Session = Depends(get_db), me: User = Me):
    _run(db, deploy_svc.mark, db, deploy_id, body, me.id)
    return {"data": detail_svc.detail(db, deploy_id)}


@router.post("/{deploy_id}/items")
def add_items(deploy_id: int, body: DeployItemsIn, db: Session = Depends(get_db), me: User = Me):
    added = _run(db, item_svc.add, db, deploy_id, body.change_set_ids, body.place, me.id, body.sort_order)
    return {"data": {"added": added, "deploy": detail_svc.detail(db, deploy_id)}}


@router.delete("/{deploy_id}/items/{set_id}")
def remove_item(deploy_id: int, set_id: int, db: Session = Depends(get_db), _: User = Me):
    return {"data": _run(db, item_svc.remove, db, deploy_id, set_id)}


@router.post("/{deploy_id}/items/{set_id}/move")
def move_item(deploy_id: int, set_id: int, body: DeployMoveIn, db: Session = Depends(get_db), me: User = Me):
    _run(db, item_svc.move, db, deploy_id, set_id, body.to_deploy_set_id, me.id)
    return {"data": True}


@router.post("/{deploy_id}/docs")
def add_doc(deploy_id: int, body: DeployDocIn, db: Session = Depends(get_db), me: User = Me):
    _run(db, doc_svc.add_link, db, deploy_id, body.tech_doc_id, body.role, me.id)
    return {"data": detail_svc.detail(db, deploy_id)}


@router.delete("/{deploy_id}/docs/{tech_doc_id}")
def remove_doc(deploy_id: int, tech_doc_id: int, db: Session = Depends(get_db), _: User = Me):
    _run(db, doc_svc.remove_link, db, deploy_id, tech_doc_id)
    return {"data": detail_svc.detail(db, deploy_id)}


@router.post("/change-sets/{set_id}/no-deploy")
def no_deploy(set_id: int, body: OnOffIn, db: Session = Depends(get_db), me: User = Me):
    _run(db, item_svc.set_no_deploy, db, set_id, body.on, me.id)
    return {"data": True}


@router.post("/change-sets/{set_id}/legacy-move")
def legacy_move(set_id: int, db: Session = Depends(get_db), me: User = Me):
    return {"data": {"deploy_set_id": _run(db, legacy_svc.legacy_move, db, set_id, me.id)}}


@tech_doc_router.get("/{doc_id}/adapt-deploys")
def deploys_of_doc(doc_id: int, db: Session = Depends(get_db), _: User = Me):
    return {"data": doc_svc.deploys_of_doc(db, doc_id)}
