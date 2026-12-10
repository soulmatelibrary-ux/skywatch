"""이미 올린 심의 결과 문서로 심의(변경) 건의 "심의 결과"(승인·반려·보류)를 채운다 (작업 035).

새로 올리는 문서는 올리기 화면이 채운다. 이 스크립트는 그 전에 올린 건만 한 번 채우는 용도다.
심의 결과가 비어 있는 건 중, "심의결과" 역할로 연결된 관제문서 첨부 본문(content_text)의 "의결 결과" 문장에서 짐작한다.
이미 값이 있는 건은 건드리지 않는다. 본문이 없는 첨부(개발 PC·본문 추출 전)는 건너뛴다.

사용법 (skywatch/backend 폴더에서, 루트 .venv):
    python scripts/fill_committee_review_results.py --dry-run   # 바뀔 건만 보기
    python scripts/fill_committee_review_results.py             # 저장
"""
from __future__ import annotations

import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import select  # noqa: E402

from app.db.session import SessionLocal  # noqa: E402
from app.models.adapt_change import AdaptChangeSet, AdaptChangeSetDoc  # noqa: E402
from app.models.tech_doc import TechDocAttachment  # noqa: E402
from app.services.adapt_committee_decision import find_result  # noqa: E402

S, D, A = AdaptChangeSet, AdaptChangeSetDoc, TechDocAttachment


def main() -> None:
    ap = argparse.ArgumentParser(description="심의 결과 문서로 심의 건의 심의 결과 채우기")
    ap.add_argument("--dry-run", action="store_true", help="저장하지 않고 바뀔 건만 보기")
    args = ap.parse_args()
    db = SessionLocal()
    try:
        rows = db.execute(
            select(S.id, S.doc_no, A.content_text)
            .join(D, D.change_set_id == S.id).join(A, A.tech_doc_id == D.tech_doc_id)
            .where(S.is_deleted.is_(False), S.review_result.is_(None), D.role == "심의결과",
                   A.is_deleted.is_(False), A.content_text.is_not(None))
            .order_by(S.id, A.id)
        ).all()
        found: dict[int, tuple[str, str, str | None]] = {}
        for sid, doc_no, body in rows:
            if sid in found:
                continue
            lines = [ln.strip() for ln in (body or "").splitlines() if ln.strip()]
            result, word = find_result(lines)
            if result:
                found[sid] = (result, word or "", doc_no)
        for sid, (result, word, doc_no) in found.items():
            print(f"건 {sid} {doc_no or ''}: {result} ('{word}')")
            if not args.dry_run:
                db.get(S, sid).review_result = result
        print(f"대상 {len({r[0] for r in rows})}건 중 {len(found)}건 {'바뀔 예정(--dry-run)' if args.dry_run else '저장'}")
        if not args.dry_run:
            db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    main()
