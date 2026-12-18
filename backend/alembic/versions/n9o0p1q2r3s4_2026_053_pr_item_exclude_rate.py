"""2026_053 PR 항목 검증률 제외 플래그 (운영검증 전환 등)

PrBatchItem 에 exclude_from_rate(boolean, 기본 false)·exclude_reason(varchar 200) 추가.
검증 불가 항목을 제외해 검증률 100 %를 맞출 수 있게 한다.
내부망은 patch/skywatch/db_patch/53_pr_item_exclude_rate.sql.

Revision ID: n9o0p1q2r3s4
Revises: m8n9o0p1q2r3
Create Date: 2026-12-18
"""
import sqlalchemy as sa
from alembic import op

revision = "n9o0p1q2r3s4"
down_revision = "m8n9o0p1q2r3"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("skywatch_pr_batch_items", sa.Column("exclude_from_rate", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column("skywatch_pr_batch_items", sa.Column("exclude_reason", sa.String(200), nullable=True))


def downgrade() -> None:
    op.drop_column("skywatch_pr_batch_items", "exclude_reason")
    op.drop_column("skywatch_pr_batch_items", "exclude_from_rate")
