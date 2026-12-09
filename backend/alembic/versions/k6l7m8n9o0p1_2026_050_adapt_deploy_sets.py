"""2026_050 배포 묶음 표 3개 + 변경 건 칸 추가 (작업 024)

skywatch_adapt_deploy_sets(배포 묶음) / _set_items(묶음 ↔ 심의(변경) 건, 한 건이 여러 묶음 가능) /
_set_docs(묶음 ↔ 관제문서: plan·result·confirm·other).
skywatch_adapt_change_sets 에는 칸만 더한다(doc_no_key·submit_dept·submit_date·no_deploy_*·legacy_moved_*).
기존 칸(applied_date·adapt_version 등)은 그대로 두고 "예전 기록"으로 읽기만 한다. 기존 표·행은 바꾸지 않는다
(doc_no_key 만 기존 번호에서 계산해 채운다).
내부망은 patch/skywatch/db_patch/50_adapt_deploy_sets.sql 이 같은 작업을 한다(먼저 실행되면 여기는 건너뜀).

Revision ID: k6l7m8n9o0p1
Revises: j5k6l7m8n9o0
Create Date: 2026-12-09
"""
from alembic import op

revision = "k6l7m8n9o0p1"
down_revision = "j5k6l7m8n9o0"
branch_labels = None
depends_on = None

# 번호 찾기 키: 공백 제거 → 대시 통일 → 앞 "제"·뒤 "호" 제거 → 대시 뒤 앞자리 0 제거 → 소문자
# (app/services/adapt_deploy_common.doc_no_key 와 같은 규칙)
DOC_NO_KEY_SQL = (
    "lower(regexp_replace(regexp_replace(regexp_replace("
    "translate(regexp_replace(doc_no, '\\s+', '', 'g'), '－–—', '---'),"
    " '^제', ''), '호$', ''), '-0+([0-9])', '-\\1', 'g'))"
)

STATEMENTS = [
    """CREATE TABLE IF NOT EXISTS skywatch_adapt_deploy_sets (
        id serial PRIMARY KEY,
        applied_date date,
        kind varchar(20) NOT NULL DEFAULT 'adapt',
        pr_batch_id integer REFERENCES skywatch_pr_batches(id) ON DELETE SET NULL,
        base_version varchar(100),
        adapt_version varchar(100),
        place varchar(100),
        memo text,
        applied_mark_by integer REFERENCES skywatch_users(id),
        applied_mark_at timestamptz,
        confirmed_mark_by integer REFERENCES skywatch_users(id),
        confirmed_mark_at timestamptz,
        cancelled_by integer REFERENCES skywatch_users(id),
        cancelled_at timestamptz,
        created_by integer REFERENCES skywatch_users(id),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_by integer REFERENCES skywatch_users(id),
        updated_at timestamptz NOT NULL DEFAULT now(),
        is_deleted boolean NOT NULL DEFAULT false,
        deleted_by integer REFERENCES skywatch_users(id),
        deleted_at timestamptz
    )""",
    "CREATE INDEX IF NOT EXISTS ix_adapt_deploy_sets_date ON skywatch_adapt_deploy_sets (applied_date DESC)",
    "CREATE INDEX IF NOT EXISTS ix_adapt_deploy_sets_kind ON skywatch_adapt_deploy_sets (kind)",
    "CREATE INDEX IF NOT EXISTS ix_adapt_deploy_sets_batch ON skywatch_adapt_deploy_sets (pr_batch_id)",
    """CREATE TABLE IF NOT EXISTS skywatch_adapt_deploy_set_items (
        id serial PRIMARY KEY,
        deploy_set_id integer NOT NULL REFERENCES skywatch_adapt_deploy_sets(id) ON DELETE CASCADE,
        change_set_id integer NOT NULL REFERENCES skywatch_adapt_change_sets(id) ON DELETE CASCADE,
        place varchar(100),
        sort_order integer NOT NULL DEFAULT 0,
        added_by integer REFERENCES skywatch_users(id),
        added_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_adapt_deploy_set_item UNIQUE (deploy_set_id, change_set_id)
    )""",
    "CREATE INDEX IF NOT EXISTS ix_adapt_deploy_items_set ON skywatch_adapt_deploy_set_items (change_set_id)",
    """CREATE TABLE IF NOT EXISTS skywatch_adapt_deploy_set_docs (
        id serial PRIMARY KEY,
        deploy_set_id integer NOT NULL REFERENCES skywatch_adapt_deploy_sets(id) ON DELETE CASCADE,
        tech_doc_id integer NOT NULL REFERENCES skywatch_tech_docs(id),
        role varchar(10) NOT NULL DEFAULT 'other',
        sort_order integer NOT NULL DEFAULT 0,
        linked_by integer REFERENCES skywatch_users(id),
        linked_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_adapt_deploy_set_doc UNIQUE (deploy_set_id, tech_doc_id)
    )""",
    "CREATE INDEX IF NOT EXISTS ix_adapt_deploy_docs_tech_doc ON skywatch_adapt_deploy_set_docs (tech_doc_id)",
    "ALTER TABLE skywatch_adapt_change_sets ADD COLUMN IF NOT EXISTS doc_no_key varchar(50)",
    "ALTER TABLE skywatch_adapt_change_sets ADD COLUMN IF NOT EXISTS submit_dept varchar(100)",
    "ALTER TABLE skywatch_adapt_change_sets ADD COLUMN IF NOT EXISTS submit_date date",
    "ALTER TABLE skywatch_adapt_change_sets ADD COLUMN IF NOT EXISTS no_deploy_by integer REFERENCES skywatch_users(id)",
    "ALTER TABLE skywatch_adapt_change_sets ADD COLUMN IF NOT EXISTS no_deploy_at timestamptz",
    "ALTER TABLE skywatch_adapt_change_sets ADD COLUMN IF NOT EXISTS legacy_moved_by integer REFERENCES skywatch_users(id)",
    "ALTER TABLE skywatch_adapt_change_sets ADD COLUMN IF NOT EXISTS legacy_moved_at timestamptz",
    "CREATE INDEX IF NOT EXISTS ix_adapt_sets_doc_no_key ON skywatch_adapt_change_sets (doc_no_key)",
    # 빈 키는 NULL(Python doc_no_key 가 빈 글이면 None 인 것과 같게)
    f"UPDATE skywatch_adapt_change_sets SET doc_no_key = nullif(left({DOC_NO_KEY_SQL}, 50), '') "
    "WHERE doc_no IS NOT NULL AND btrim(doc_no) <> '' AND doc_no_key IS NULL",
]


def upgrade():
    for sql in STATEMENTS:
        op.execute(sql)


def downgrade():
    op.execute("DROP INDEX IF EXISTS ix_adapt_sets_doc_no_key")
    for col in ("legacy_moved_at", "legacy_moved_by", "no_deploy_at", "no_deploy_by",
                "submit_date", "submit_dept", "doc_no_key"):
        op.execute(f"ALTER TABLE skywatch_adapt_change_sets DROP COLUMN IF EXISTS {col}")
    op.execute("DROP TABLE IF EXISTS skywatch_adapt_deploy_set_docs")
    op.execute("DROP TABLE IF EXISTS skywatch_adapt_deploy_set_items")
    op.execute("DROP TABLE IF EXISTS skywatch_adapt_deploy_sets")
