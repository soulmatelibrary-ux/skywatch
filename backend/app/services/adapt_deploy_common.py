"""배포 묶음 공용 — 번호 찾기 키·묶음 상태 계산·살아 있는 묶음 읽기 (작업 024).

상태(저장하지 않고 계산): 취소 > 확인 완료(2주 확인 문서 또는 표시) > 적용(적용 결과 문서 또는 표시) > 계획.
2주 예정일 = 적용일 + 14 (스카이라인 배포 아님은 없음 — 적용이면 "na"). 화면 utils/deployStatus.ts 는 이 값으로 글자만 만든다.
"""
import re
from datetime import date, timedelta

from sqlalchemy import exists, or_, select
from sqlalchemy.orm import Session

from app.models.adapt_change import AdaptChangeSet
from app.models.adapt_deploy import AdaptDeploySet, AdaptDeploySetItem
from app.models.pr_batch import PrBatch
from app.services.adapt_change_common import AdaptInvalid, AdaptNotFound

KINDS = ("base", "adapt", "non_skyline")
KIND_LABEL = {"base": "베이스", "adapt": "적응자료", "non_skyline": "배포 아님"}
CHECK_DAYS = 14
SOON_DAYS = 7
_NO = re.compile(r"(?<!\d)(\d{4})\s*[-－–—]\s*0*(\d{1,3})(?!\d)")


def doc_no_key(doc_no: str | None) -> str | None:
    """번호 찾기 키 — 공백 제거·대시 통일·앞 "제"·뒤 "호" 제거·대시 뒤 0 제거·소문자 (마이그레이션 050 SQL 과 같은 규칙)."""
    if not doc_no:
        return None
    s = re.sub(r"\s+", "", doc_no)
    s = s.translate(str.maketrans("－–—", "---"))
    s = re.sub(r"^제", "", s)
    s = re.sub(r"호$", "", s)
    s = re.sub(r"-0+(\d)", r"-\1", s)
    return s.lower()[:50] or None


def looks_like_no(term: str) -> bool:
    """찾기 말이 심의 번호 꼴(2026-3, 제2026-3호)이면 True."""
    return bool(_NO.fullmatch(re.sub(r"^제|호$", "", re.sub(r"\s+", "", term))))


def status(ds: AdaptDeploySet, roles: set[str], today: date | None = None) -> dict:
    """{status, due_date, days_left}. status: cancelled/plan/applied/soon/late/done/na."""
    today = today or date.today()
    out = {"status": "plan", "due_date": None, "days_left": None}
    if ds.cancelled_at:
        return {**out, "status": "cancelled"}
    applied = "result" in roles or ds.applied_mark_at is not None
    confirmed = "confirm" in roles or ds.confirmed_mark_at is not None
    if ds.kind != "non_skyline" and ds.applied_date:
        out["due_date"] = ds.applied_date + timedelta(days=CHECK_DAYS)
    if confirmed and ds.kind != "non_skyline":
        return {**out, "status": "done"}
    if not applied:
        return out
    if ds.kind == "non_skyline":
        return {**out, "status": "na"}
    if out["due_date"] is None:
        return {**out, "status": "applied"}
    left = (out["due_date"] - today).days
    kind = "late" if left < 0 else "soon" if left <= SOON_DAYS else "applied"
    return {**out, "status": kind, "days_left": left}


def live_deploy(db: Session, deploy_id: int, lock: bool = False) -> AdaptDeploySet:
    q = select(AdaptDeploySet).where(AdaptDeploySet.id == deploy_id)
    obj = db.scalars(q.with_for_update() if lock else q).first()
    if obj is None or obj.is_deleted:
        raise AdaptNotFound("이 배포 묶음을 찾을 수 없습니다. 지워졌을 수 있습니다.")
    return obj


def batch_version(db: Session, batch_id: int | None) -> str | None:
    """베이스 묶음의 PR 버전 이름. 없거나 지운 버전이면 400."""
    if batch_id is None:
        return None
    batch = db.get(PrBatch, batch_id)
    if batch is None or batch.is_deleted:
        raise AdaptInvalid("고른 PR 버전을 찾을 수 없습니다. 지워졌을 수 있습니다.")
    return batch.sw_version


def deploy_name(ds: AdaptDeploySet) -> str:
    """묶음 이름: 베이스 = PR 버전, 그 밖 = 장소 → 적응자료 버전."""
    if ds.kind == "base":
        return ds.base_version or ds.place or ""
    return ds.place or ds.adapt_version or ""


def _in_live_deploy(*conds):
    """살아 있는(지우지·취소하지 않은) 배포 묶음에 든 건 — 취소된 묶음의 건은 배포일 없음으로 돌아온다."""
    S, DI, DS = AdaptChangeSet, AdaptDeploySetItem, AdaptDeploySet
    return exists().where(DI.change_set_id == S.id, DI.deploy_set_id == DS.id, DS.is_deleted.is_(False),
                          DS.cancelled_at.is_(None), *conds)


def undeployed_conds() -> tuple:
    """배포일 없음 규칙(1년 보기·건 목록 거르기 공용, 작업 033): 살아 있는 묶음 0개·배포 없음 표시 없음·
    예전 적용일 없음(묶음으로 옮긴 건은 예외). 출처는 가리지 않는다."""
    S = AdaptChangeSet
    return ~_in_live_deploy(), S.no_deploy_at.is_(None), S.applied_date.is_(None) | S.legacy_moved_at.is_not(None)


def adapt_version_cond(version: str):
    """적응자료 버전 거르기(작업 034): 건에 적은 버전(예전 값) 또는 들어간 살아 있는 묶음의 버전."""
    return or_(AdaptChangeSet.adapt_version == version, _in_live_deploy(AdaptDeploySet.adapt_version == version))
