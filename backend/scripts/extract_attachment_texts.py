"""관제시스템 문서 첨부(hwp·hwpx·pdf·txt) 본문을 일괄로 꺼내 content_text 에 저장한다.

사용법 (skywatch/backend 폴더에서, 루트 .venv):
    python scripts/extract_attachment_texts.py                 # 비어 있는 첨부만 (기본)
    python scripts/extract_attachment_texts.py --dry-run --limit 20 --ext hwp
    python scripts/extract_attachment_texts.py --all           # 이미 있는 본문도 다시 꺼냄
    python scripts/extract_attachment_texts.py --reindex       # 첨부 본문이 있는 문서의 벡터 다시 만들기

--reindex 는 임베딩 모델을 올린다. 메모리 8GB PC 는 백엔드를 끄고 실행한다.
실패(암호·배포용·스캔·손상)는 건너뛰고 개수만 센다. 파일 내용·경로는 로그에 남기지 않는다.
"""
from __future__ import annotations

import argparse
import logging
import os
import sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import func, or_, select  # noqa: E402

from app.db.session import SessionLocal  # noqa: E402
from app.models.tech_doc import TechDocAttachment  # noqa: E402
from app.services import doc_text_extract as dx  # noqa: E402
from app.services.tech_doc_write_service import get_attachment_path  # noqa: E402

_LABELS = [
    (dx.OK, "성공"), (dx.EMPTY, "빈 본문"), (dx.PROTECTED, "배포용·암호"),
    (dx.SCANNED, "스캔 PDF(글자 없음)"), (dx.MISSING, "파일 없음"), (dx.ERROR, "오류"),
]


def _parse_args():
    ap = argparse.ArgumentParser(description="관제문서 첨부 본문 일괄 추출")
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--only-missing", dest="only_missing", action="store_true", default=True,
                      help="content_text 가 비어 있는 첨부만 (기본)")
    mode.add_argument("--all", dest="only_missing", action="store_false", help="본문이 있어도 다시 꺼냄")
    ap.add_argument("--ext", default=",".join(dx.SUPPORTED_EXTS), help="확장자 목록 (기본 hwp,hwpx,pdf,txt)")
    ap.add_argument("--limit", type=int, default=0, help="최대 처리 개수 (0=전부)")
    ap.add_argument("--dry-run", action="store_true", help="저장하지 않고 결과만 보여 줌")
    ap.add_argument("--batch", type=int, default=50, help="몇 개마다 저장(commit)할지 (기본 50)")
    ap.add_argument("--reindex", action="store_true", help="첨부 본문이 있는 문서의 벡터를 다시 만듦 (모델 사용, 백엔드를 끄고 실행)")
    return ap.parse_args()


def _exts(args) -> list[str]:
    return [e.strip().lower().lstrip(".") for e in args.ext.split(",") if e.strip()]


def _query(args):
    stmt = select(TechDocAttachment).where(
        TechDocAttachment.is_deleted.is_(False),
        func.lower(TechDocAttachment.file_extension).in_(_exts(args)),
    )
    if args.only_missing:
        stmt = stmt.where(or_(TechDocAttachment.content_text.is_(None), TechDocAttachment.content_text == ""))
    stmt = stmt.order_by(TechDocAttachment.id)
    return stmt.limit(args.limit) if args.limit > 0 else stmt


def _extract_one(db, att) -> tuple[str | None, str]:
    found = get_attachment_path(db, att.id)
    if not found:
        return None, dx.MISSING
    return dx.extract_text_detail(found[0], att.file_extension)


def _docs_with_text(args) -> set[int]:
    """선택한 확장자의 첨부 본문이 있는 문서 번호 (추출을 끝낸 뒤 따로 실행해도 되게)."""
    db = SessionLocal()
    try:
        return set(db.scalars(select(TechDocAttachment.tech_doc_id.distinct()).where(
            TechDocAttachment.is_deleted.is_(False),
            func.lower(TechDocAttachment.file_extension).in_(_exts(args)),
            func.length(func.coalesce(TechDocAttachment.content_text, "")) > 0,
        )).all())
    finally:
        db.close()


def _reindex(doc_ids: set[int]) -> None:
    from app.services.tech_doc_vector_service import vectorize_tech_doc

    print(f"\n벡터 다시 만들기: 문서 {len(doc_ids)}개 (모델을 올립니다 — 백엔드를 끄고 실행하세요)")
    db = SessionLocal()
    try:
        for i, doc_id in enumerate(sorted(doc_ids), 1):
            try:
                vectorize_tech_doc(doc_id, db, commit=True)
            except Exception as exc:  # noqa: BLE001
                db.rollback()
                print(f"  문서 {doc_id} 벡터 실패: {type(exc).__name__}")
            if i % 20 == 0:
                print(f"  {i}/{len(doc_ids)}")
    finally:
        db.close()


def _commit(db, label: str) -> None:
    """배치 저장. 실패하면 그 배치만 되돌리고 계속한다(--only-missing 으로 다시 돌리면 다시 시도)."""
    try:
        db.commit()
        print(f"  {label} 저장")
    except Exception as exc:  # noqa: BLE001
        db.rollback()
        print(f"  {label} 저장 실패, 이 배치는 건너뜀: {type(exc).__name__}")


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    logging.basicConfig(level=logging.WARNING, format="  %(message)s")
    logging.getLogger("pypdf").setLevel(logging.ERROR)
    logging.getLogger(dx.__name__).setLevel(logging.INFO)  # 건너뛴 파일 이름(저장 이름)을 보여 줌
    args = _parse_args()
    counts: Counter[str] = Counter()
    changed_docs: set[int] = set()
    db = SessionLocal()
    try:
        rows = db.scalars(_query(args)).all()
        print(f"대상 첨부 {len(rows)}개{' (저장 안 함)' if args.dry_run else ''}")
        for i, att in enumerate(rows, 1):
            text, status = _extract_one(db, att)
            counts[status] += 1
            if args.dry_run:
                head = (text or "")[:80].replace("\n", " / ")
                print(f"  #{att.id} {att.file_extension} {status} {len(text or '')}자 {head}")
            elif text:
                att.content_text = text
                changed_docs.add(att.tech_doc_id)
            if not args.dry_run and i % max(1, args.batch) == 0:
                _commit(db, f"{i}/{len(rows)}")
        if not args.dry_run:
            _commit(db, "마지막")
    finally:
        db.close()
    print("\n결과: " + ", ".join(f"{label} {counts[key]}" for key, label in _LABELS))
    if args.reindex and not args.dry_run:
        _reindex(_docs_with_text(args))
    elif changed_docs:
        print(f"본문이 들어간 문서 {len(changed_docs)}개. 벡터는 --reindex 로 따로 만든다(백엔드를 끄고 실행).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
