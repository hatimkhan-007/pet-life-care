"""Booking integrity and audit immutability.

Executes alembic/sql/0002_booking_integrity_and_audit_immutability.sql: CHECK constraints, the
btree_gist EXCLUDE constraint that forbids overlapping active appointments, and triggers that make
"AuditLog" append-only. Needs permission to CREATE EXTENSION btree_gist (or pre-create it).

Revision ID: 0002_booking_integrity
Revises: 0001_init
"""
from pathlib import Path

from alembic import op

revision = "0002_booking_integrity"
down_revision = "0001_init"
branch_labels = None
depends_on = None

SQL = Path(__file__).resolve().parent.parent / "sql" / "0002_booking_integrity_and_audit_immutability.sql"


def upgrade() -> None:
    op.get_bind().exec_driver_sql(SQL.read_text(encoding="utf-8"))


def downgrade() -> None:
    bind = op.get_bind()
    for stmt in (
        'DROP TRIGGER IF EXISTS "AuditLog_no_truncate" ON "AuditLog"',
        'DROP TRIGGER IF EXISTS "AuditLog_no_delete" ON "AuditLog"',
        'DROP TRIGGER IF EXISTS "AuditLog_no_update" ON "AuditLog"',
        "DROP FUNCTION IF EXISTS audit_log_block_mutation()",
        'ALTER TABLE "Appointment" DROP CONSTRAINT IF EXISTS "Appointment_no_overlap_excl"',
        'ALTER TABLE "ClinicLocation" DROP CONSTRAINT IF EXISTS "ClinicLocation_lng_chk"',
        'ALTER TABLE "ClinicLocation" DROP CONSTRAINT IF EXISTS "ClinicLocation_lat_chk"',
        'ALTER TABLE "OpeningHours" DROP CONSTRAINT IF EXISTS "OpeningHours_dow_chk"',
        'ALTER TABLE "Service" DROP CONSTRAINT IF EXISTS "Service_price_chk"',
        'ALTER TABLE "Service" DROP CONSTRAINT IF EXISTS "Service_duration_chk"',
        'ALTER TABLE "Review" DROP CONSTRAINT IF EXISTS "Review_rating_chk"',
        'ALTER TABLE "Appointment" DROP CONSTRAINT IF EXISTS "Appointment_time_order_chk"',
    ):
        bind.exec_driver_sql(stmt)
