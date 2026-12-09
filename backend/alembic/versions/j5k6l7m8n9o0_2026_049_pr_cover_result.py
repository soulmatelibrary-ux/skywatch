"""2026_049 시험 확인서 첫 장 검증결과 칸 (작업 025)

skywatch_pr_verifications 에 cover_result TEXT NULL 을 더한다. 비어 있으면 PDF 첫 장은 기존처럼 시험결과 요약을 쓴다.
기존 행·제약은 바꾸지 않는다.
내부망은 patch/skywatch/db_patch/49_pr_cover_result.sql 이 같은 작업을 한다(먼저 실행되면 여기는 건너뜀).

Revision ID: j5k6l7m8n9o0
Revises: i4j5k6l7m8n9
Create Date: 2026-12-09
"""
from alembic import op

revision = "j5k6l7m8n9o0"
down_revision = "i4j5k6l7m8n9"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("ALTER TABLE skywatch_pr_verifications ADD COLUMN IF NOT EXISTS cover_result text")


def downgrade():
    op.execute("ALTER TABLE skywatch_pr_verifications DROP COLUMN IF EXISTS cover_result")
