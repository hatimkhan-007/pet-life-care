"""Baseline schema (tables, enums, indexes, foreign keys).

Executes alembic/sql/0001_init.sql, the exact SQL of the former Prisma baseline migration, so databases
created by the old stack and by this one are identical.

Revision ID: 0001_init
Revises:
"""
from pathlib import Path

from alembic import op

revision = "0001_init"
down_revision = None
branch_labels = None
depends_on = None

SQL = Path(__file__).resolve().parent.parent / "sql" / "0001_init.sql"


def upgrade() -> None:
    op.get_bind().exec_driver_sql(SQL.read_text(encoding="utf-8"))


def downgrade() -> None:
    # The baseline owns every table and type, so reverting it means emptying the public schema.
    # This DESTROYS ALL DATA; only use it on a scratch/development database.
    bind = op.get_bind()
    bind.exec_driver_sql("DROP SCHEMA public CASCADE")
    bind.exec_driver_sql("CREATE SCHEMA public")
