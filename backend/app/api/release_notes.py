"""변경 내역(패치 공지) API (작업 020) — 로그인한 누구나 읽기만.

GET /api/release-notes          → [{date, title}] 날짜 내림차순
GET /api/release-notes/{date}   → {date, title, sections: [{heading, items}]}
"""
from fastapi import APIRouter, Depends, HTTPException, Response

from app.api.deps import get_current_user
from app.models.user import User
from app.services import release_note_service as svc

router = APIRouter(prefix="/api/release-notes", tags=["release-notes"])


@router.get("")
def list_release_notes(response: Response, _: User = Depends(get_current_user)):
    response.headers["Cache-Control"] = "no-store"
    return svc.list_notes()


@router.get("/{note_date}")
def get_release_note(note_date: str, response: Response, _: User = Depends(get_current_user)):
    response.headers["Cache-Control"] = "no-store"
    try:
        note = svc.get_note(note_date)
    except svc.NoteDateInvalid as e:
        raise HTTPException(400, detail=str(e))
    if note is None:
        raise HTTPException(404, detail="그 날짜의 변경 내역이 없습니다.")
    return note
