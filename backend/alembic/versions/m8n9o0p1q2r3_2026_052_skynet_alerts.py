"""2026_052 SkyNet 키워드 알림 표 2개 (작업 040)

skywatch_skynet_alerts(수집 한 번 = 알림 한 건: 종류 docs/board·수집 끝난 시각·건수·항목 JSON) /
skywatch_skynet_alert_keys(이미 알린 문서·게시글 키 — 다음 수집에서 다시 잡혀도 두 번 알리지 않음).
종 알림은 기존 skywatch_notifications 에 type='skynet', ref_type='skynet_docs'|'skynet_board', ref_id=알림 번호로 들어간다.
새 표만 만든다(기존 표·행은 그대로).
내부망은 patch/skywatch/db_patch/52_skynet_alerts.sql 이 같은 작업을 한다(먼저 실행되면 여기는 건너뜀).

Revision ID: m8n9o0p1q2r3
Revises: l7m8n9o0p1q2
Create Date: 2026-12-11
"""
from alembic import op

revision = "m8n9o0p1q2r3"
down_revision = "l7m8n9o0p1q2"
branch_labels = None
depends_on = None

STATEMENTS = [
    """CREATE TABLE IF NOT EXISTS skywatch_skynet_alerts (
        id serial PRIMARY KEY,
        kind varchar(10) NOT NULL,
        finished_at timestamptz NOT NULL,
        total integer NOT NULL DEFAULT 0,
        items jsonb NOT NULL DEFAULT '[]'::jsonb,
        board_url varchar(1000),
        created_at timestamptz NOT NULL DEFAULT now()
    )""",
    "CREATE INDEX IF NOT EXISTS ix_sw_skynet_alerts_created ON skywatch_skynet_alerts (created_at DESC)",
    """CREATE TABLE IF NOT EXISTS skywatch_skynet_alert_keys (
        item_key varchar(120) PRIMARY KEY,
        alert_id integer NOT NULL REFERENCES skywatch_skynet_alerts(id) ON DELETE CASCADE
    )""",
    "CREATE INDEX IF NOT EXISTS ix_sw_skynet_alert_keys_alert ON skywatch_skynet_alert_keys (alert_id)",
]


def upgrade():
    for sql in STATEMENTS:
        op.execute(sql)


def downgrade():
    op.execute("DROP TABLE IF EXISTS skywatch_skynet_alert_keys")
    op.execute("DROP TABLE IF EXISTS skywatch_skynet_alerts")
