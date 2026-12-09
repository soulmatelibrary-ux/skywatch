"""2026_047 적응자료 변경 건 표 4개 (작업 014)

skywatch_adapt_change_sets(변경 건) / _set_docs(건 ↔ 관제문서 연결) / _rows(변경 줄) / _row_files(변경 줄 그림·파일).
기존 표는 바꾸지 않는다. pg_trgm 은 034 에서 설치됨.
내부망은 patch/skywatch/db_patch/47_adapt_change_sets.sql 이 같은 작업을 한다(먼저 실행되면 여기는 건너뜀).

Revision ID: h3i4j5k6l7m8
Revises: g2h3i4j5k6l7
Create Date: 2026-12-08
"""
from alembic import op

revision = "h3i4j5k6l7m8"
down_revision = "g2h3i4j5k6l7"
branch_labels = None
depends_on = None

STATEMENTS = [
    """CREATE TABLE IF NOT EXISTS skywatch_adapt_change_sets (
        id serial PRIMARY KEY,
        source varchar(20) NOT NULL,
        doc_no varchar(100),
        title varchar(500) NOT NULL,
        change_type varchar(20),
        meeting_date date,
        review_result varchar(10),
        request_dept varchar(100),
        request_date date,
        reply varchar(500),
        proposer_id integer REFERENCES skywatch_users(id),
        review_note text,
        work_note text,
        worker_id integer REFERENCES skywatch_users(id),
        work_date date,
        base_version varchar(100),
        pr_batch_id integer REFERENCES skywatch_pr_batches(id) ON DELETE SET NULL,
        adapt_version varchar(100),
        applied_date date,
        created_by integer REFERENCES skywatch_users(id),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_by integer REFERENCES skywatch_users(id),
        updated_at timestamptz NOT NULL DEFAULT now(),
        is_deleted boolean NOT NULL DEFAULT false,
        deleted_by integer REFERENCES skywatch_users(id),
        deleted_at timestamptz
    )""",
    "CREATE INDEX IF NOT EXISTS ix_adapt_sets_adapt_version ON skywatch_adapt_change_sets (adapt_version)",
    "CREATE INDEX IF NOT EXISTS ix_adapt_sets_base_version ON skywatch_adapt_change_sets (base_version)",
    "CREATE INDEX IF NOT EXISTS ix_adapt_sets_source ON skywatch_adapt_change_sets (source)",
    "CREATE INDEX IF NOT EXISTS ix_adapt_sets_doc_no ON skywatch_adapt_change_sets (doc_no)",
    "CREATE INDEX IF NOT EXISTS ix_adapt_sets_title_trgm ON skywatch_adapt_change_sets USING gin (title gin_trgm_ops)",
    "CREATE INDEX IF NOT EXISTS ix_adapt_sets_work_note_trgm ON skywatch_adapt_change_sets USING gin (work_note gin_trgm_ops)",
    """CREATE TABLE IF NOT EXISTS skywatch_adapt_change_set_docs (
        id serial PRIMARY KEY,
        change_set_id integer NOT NULL REFERENCES skywatch_adapt_change_sets(id) ON DELETE CASCADE,
        tech_doc_id integer NOT NULL REFERENCES skywatch_tech_docs(id),
        role varchar(20) NOT NULL DEFAULT '기타',
        sort_order integer NOT NULL DEFAULT 0,
        linked_by integer REFERENCES skywatch_users(id),
        linked_at timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT uq_adapt_change_set_doc UNIQUE (change_set_id, tech_doc_id)
    )""",
    "CREATE INDEX IF NOT EXISTS ix_adapt_set_docs_tech_doc ON skywatch_adapt_change_set_docs (tech_doc_id)",
    """CREATE TABLE IF NOT EXISTS skywatch_adapt_change_rows (
        id serial PRIMARY KEY,
        change_set_id integer NOT NULL REFERENCES skywatch_adapt_change_sets(id) ON DELETE CASCADE,
        sort_order integer NOT NULL DEFAULT 0,
        target_kind varchar(50) NOT NULL DEFAULT '기타',
        action varchar(10) NOT NULL DEFAULT 'change',
        target_name varchar(200) NOT NULL,
        system varchar(20),
        val_before varchar(200),
        val_after varchar(200),
        unit varchar(30),
        def_before text,
        def_after text,
        reason text,
        created_by integer REFERENCES skywatch_users(id),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_by integer REFERENCES skywatch_users(id),
        updated_at timestamptz NOT NULL DEFAULT now(),
        is_deleted boolean NOT NULL DEFAULT false
    )""",
    "CREATE INDEX IF NOT EXISTS ix_adapt_rows_set ON skywatch_adapt_change_rows (change_set_id)",
    "CREATE INDEX IF NOT EXISTS ix_adapt_rows_target ON skywatch_adapt_change_rows (target_kind, target_name)",
    "CREATE INDEX IF NOT EXISTS ix_adapt_rows_name_trgm ON skywatch_adapt_change_rows USING gin (target_name gin_trgm_ops)",
    """CREATE TABLE IF NOT EXISTS skywatch_adapt_change_row_files (
        id serial PRIMARY KEY,
        change_row_id integer NOT NULL REFERENCES skywatch_adapt_change_rows(id) ON DELETE CASCADE,
        side varchar(6) NOT NULL,
        file_kind varchar(10) NOT NULL,
        original_name varchar(500) NOT NULL,
        stored_name varchar(500) NOT NULL,
        file_extension varchar(20),
        size_bytes integer,
        uploaded_by integer REFERENCES skywatch_users(id),
        created_at timestamptz NOT NULL DEFAULT now(),
        is_deleted boolean NOT NULL DEFAULT false
    )""",
    "CREATE INDEX IF NOT EXISTS ix_adapt_row_files_row ON skywatch_adapt_change_row_files (change_row_id)",
]


def upgrade():
    for sql in STATEMENTS:
        op.execute(sql)


def downgrade():
    op.execute("DROP TABLE IF EXISTS skywatch_adapt_change_row_files")
    op.execute("DROP TABLE IF EXISTS skywatch_adapt_change_rows")
    op.execute("DROP TABLE IF EXISTS skywatch_adapt_change_set_docs")
    op.execute("DROP TABLE IF EXISTS skywatch_adapt_change_sets")
