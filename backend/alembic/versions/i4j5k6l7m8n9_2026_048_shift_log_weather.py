"""2026_048 근무 일지 날씨 기록 (작업 018)

skywatch_logs 에 weather JSONB NOT NULL DEFAULT '[]' 를 더한다. 값은 [{code, at, by, by_name}] (최대 3개).
기존 행·제약은 바꾸지 않는다.
내부망은 patch/skywatch/db_patch/48_shift_log_weather.sql 이 같은 작업을 한다(먼저 실행되면 여기는 건너뜀).

Revision ID: i4j5k6l7m8n9
Revises: h3i4j5k6l7m8
Create Date: 2026-12-08
"""
from alembic import op

revision = "i4j5k6l7m8n9"
down_revision = "h3i4j5k6l7m8"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("ALTER TABLE skywatch_logs ADD COLUMN IF NOT EXISTS weather jsonb NOT NULL DEFAULT '[]'::jsonb")


def downgrade():
    op.execute("ALTER TABLE skywatch_logs DROP COLUMN IF EXISTS weather")
