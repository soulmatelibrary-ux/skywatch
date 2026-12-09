"""적응자료 변경 줄 그림·파일 API (작업 014 4단계) — 로그인한 근무자 누구나. 응답은 {"data": ...}.

POST   /api/adapt-changes/rows/{row_id}/files      올리기(form: side before/after, file_kind image/file, file)
                                                  같은 줄·쪽·종류의 이전 것은 소프트 삭제. 응답 = 고친 줄
DELETE /api/adapt-changes/row-files/{file_id}       빼기(소프트 삭제). 응답 = 고친 줄
GET    /api/adapt-changes/row-files/{file_id}       보기/내려받기(?download=1). 그림(png·jpg·gif·webp·bmp)만 바로 열림
GET    /api/adapt-changes/row-files/{file_id}/text  텍스트 파일 본문(바뀐 줄 비교용, 200KB 미만, utf-8 → cp949)
"""
import logging
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.api.adapt_changes import _run
from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.services import adapt_change_file_read as read_svc
from app.services import adapt_change_file_service as file_svc
from app.services import adapt_change_row_service as row_svc

router = APIRouter(prefix="/api/adapt-changes", tags=["adapt-changes"])
logger = logging.getLogger(__name__)


@router.post("/rows/{row_id}/files")
async def upload_row_file(
    row_id: int, side: str = Form(...), file_kind: str = Form(...), file: UploadFile = File(...),
    db: Session = Depends(get_db), me: User = Depends(get_current_user),
):
    if file.size is not None and file.size > file_svc.MAX_FILE_SIZE:
        raise HTTPException(400, detail="파일 크기가 20MB를 초과할 수 없습니다.")
    data = await file.read()  # 본문만 await 로 읽고, DB·파일 쓰기는 일꾼 스레드에서(이벤트 루프를 막지 않게)
    out = await run_in_threadpool(_save_row_file, db, row_id, side, file_kind, file.filename, data, me.id)
    logger.info("adapt row file uploaded row_id=%s side=%s kind=%s user_id=%s", row_id, side, file_kind, me.id)
    return {"data": out}


def _save_row_file(db: Session, row_id: int, side: str, kind: str, name: str | None, data: bytes, user_id: int):
    row = _run(db, file_svc.add_file, db, row_id, side, kind, name, data, user_id)
    return row_svc.row_out(db, row)


@router.delete("/row-files/{file_id}")
def remove_row_file(file_id: int, db: Session = Depends(get_db), me: User = Depends(get_current_user)):
    row = _run(db, file_svc.remove_file, db, file_id, me.id)
    return {"data": row_svc.row_out(db, row)}


@router.get("/row-files/{file_id}")
def download_row_file(file_id: int, download: bool = Query(False),
                      db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    path, name, inline_mime = _run(db, read_svc.file_for_download, db, file_id)
    disp = "inline" if inline_mime and not download else "attachment"
    return FileResponse(path, media_type=inline_mime or "application/octet-stream", headers={
        "Content-Disposition": f"{disp}; filename*=UTF-8''{quote(name, safe='')}",
        "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=86400"})


@router.get("/row-files/{file_id}/text")
def row_file_text(file_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return {"data": _run(db, read_svc.file_text, db, file_id)}
