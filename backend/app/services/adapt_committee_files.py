"""심의·배포 문서 파일 → 관제문서 자동 등록 도움 (작업 024, 결정 2).

파일 하나 = 관제문서 하나. 심의 문서 → (SKYLINE-1, SKY11 전산개발심의), 배포 문서 → (SKYLINE, SKY17 적용자료).
분류는 (project_code, category_code) 쌍으로 찾는다(코드가 프로젝트마다 겹침). 분류가 DB 에 없어도 그 코드로 등록하고
경고를 돌려준다(문서는 1년 보기·찾기에서 열리고, 관리에서 분류를 만들면 문서 보기 트리에도 보인다).
같은 문서 재사용 규칙은 adapt_committee_store.same_doc(같은 분류·이름·크기·내용).
"""
import os
import tempfile
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.tech_doc import TechDoc, TechDocCategory
from app.services.adapt_change_common import AdaptInvalid
from app.services.attachment_service import MAX_FILE_SIZE
from app.services.doc_text_extract import SUPPORTED_EXTS, extract_text

COMMITTEE_CAT = ("SKYLINE-1", "SKY11")
DEPLOY_CAT = ("SKYLINE", "SKY17")
NAME_MAX = 500
TOO_BIG = "파일 크기가 20MB를 초과할 수 없습니다."


def ext_of(filename: str | None) -> str:
    ext = os.path.splitext(filename or "")[1].lower().lstrip(".")
    if ext not in SUPPORTED_EXTS:
        raise AdaptInvalid("올릴 수 없는 형식입니다. hwpx·hwp·pdf·txt 만 올릴 수 있습니다.")
    return ext


def check_size(data: bytes) -> None:
    if len(data) > MAX_FILE_SIZE:
        raise AdaptInvalid(TOO_BIG)


def read_text(filename: str, data: bytes) -> str | None:
    """임시 파일에 써서 본문만 꺼내고 지운다(저장하지 않음). 못 읽으면 None."""
    ext = ext_of(filename)
    fd, path = tempfile.mkstemp(suffix=f".{ext}")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        return extract_text(path, ext)
    finally:
        try:
            os.remove(path)
        except OSError:
            pass


def category_warning(db: Session, cat: tuple[str, str]) -> str | None:
    found = db.scalars(select(TechDocCategory).where(TechDocCategory.project_code == cat[0],
                                                     TechDocCategory.category_code == cat[1])).first()
    if found is None:
        return f"관제문서 분류({cat[0]} / {cat[1]})가 없어 그 코드로 등록했습니다. 관리에서 분류를 만들면 문서 보기에도 보입니다."
    return None


def new_doc(db: Session, filename: str, cat: tuple[str, str], record_date: date | None, user_id: int) -> TechDoc:
    """관제문서 한 건 만들기(커밋 없음, flush). 제목 = 확장자 뺀 파일 이름."""
    title = os.path.splitext(os.path.basename(filename))[0].strip()[:NAME_MAX] or filename[:NAME_MAX]
    doc = TechDoc(project_code=cat[0], category_code=cat[1], title=title, record_date=record_date or date.today(),
                  author_id=user_id, created_by=user_id)
    db.add(doc)
    db.flush()
    return doc
