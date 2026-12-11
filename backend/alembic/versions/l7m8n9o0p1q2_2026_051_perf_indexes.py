"""2026_051 조회 성능 인덱스 (작업 039)

코드는 삭제 여부를 `is_deleted IS false` 로 거르는데, 기존 부분 인덱스는 `WHERE is_deleted = false`
라 PostgreSQL 이 같은 조건으로 보지 못해 한 번도 쓰이지 않았다(첨부·카드 상태). 조건 없는 일반
인덱스를 더하고, 자주 거르는 칸(일지 날짜, 카드 분류, 댓글·알림·문의·근무자 연결)에 인덱스를 더한다.
기존 인덱스·표는 그대로 둔다(일지 날짜·근무 고유 인덱스는 중복 방지용).
내부망은 patch/skywatch/db_patch/51_perf_indexes.sql 이 같은 작업을 한다(먼저 실행되면 여기는 건너뜀).

Revision ID: l7m8n9o0p1q2
Revises: k6l7m8n9o0p1
Create Date: 2026-12-11
"""
from alembic import op

revision = "l7m8n9o0p1q2"
down_revision = "k6l7m8n9o0p1"
branch_labels = None
depends_on = None

INDEXES = [
    ("ix_sw_logs_date_shift", "skywatch_logs (date, shift_type)"),
    ("ix_sw_attachments_owner_all", "skywatch_attachments (owner_type, owner_id)"),
    ("ix_sw_log_cards_status_all", "skywatch_log_cards (status)"),
    ("ix_sw_log_cards_category", "skywatch_log_cards (category_id)"),
    ("ix_sw_comments_log", "skywatch_comments (log_id)"),
    ("ix_sw_notifications_user", "skywatch_notifications (user_id, created_at DESC)"),
    ("ix_sw_inquiries_card", "skywatch_inquiries (card_id)"),
    ("ix_sw_log_participants_user", "skywatch_log_participants (user_id)"),
]


def upgrade():
    for name, target in INDEXES:
        op.execute(f"CREATE INDEX IF NOT EXISTS {name} ON {target}")
    for table in sorted({t.split(" ")[0] for _, t in INDEXES}):
        op.execute(f"ANALYZE {table}")


def downgrade():
    for name, _ in reversed(INDEXES):
        op.execute(f"DROP INDEX IF EXISTS {name}")
