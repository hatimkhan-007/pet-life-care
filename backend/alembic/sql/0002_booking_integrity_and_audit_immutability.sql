-- Additive migration: constraints Prisma cannot express.

-- 1) Data-integrity CHECK constraints
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_time_order_chk" CHECK ("endsAt" > "startsAt");
ALTER TABLE "Review" ADD CONSTRAINT "Review_rating_chk" CHECK ("rating" BETWEEN 1 AND 5);
ALTER TABLE "Service" ADD CONSTRAINT "Service_duration_chk" CHECK ("durationMinutes" BETWEEN 5 AND 480);
ALTER TABLE "Service" ADD CONSTRAINT "Service_price_chk" CHECK ("price" IS NULL OR "price" >= 0);
ALTER TABLE "OpeningHours" ADD CONSTRAINT "OpeningHours_dow_chk" CHECK ("dayOfWeek" BETWEEN 0 AND 6);
ALTER TABLE "ClinicLocation" ADD CONSTRAINT "ClinicLocation_lat_chk" CHECK ("latitude" BETWEEN -90 AND 90);
ALTER TABLE "ClinicLocation" ADD CONSTRAINT "ClinicLocation_lng_chk" CHECK ("longitude" BETWEEN -180 AND 180);

-- 2) Double-booking prevention (single-clinic, single-vet schedule):
--    two PENDING/CONFIRMED appointments may never overlap in time.
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_no_overlap_excl"
  EXCLUDE USING gist (tstzrange("startsAt","endsAt",'[)') WITH &&)
  WHERE ("status" IN ('PENDING','CONFIRMED'));

-- 3) Append-only audit log
CREATE OR REPLACE FUNCTION audit_log_block_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'AuditLog is append-only (%% blocked)', TG_OP USING ERRCODE = 'restrict_violation';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "AuditLog_no_update" BEFORE UPDATE ON "AuditLog"
  FOR EACH ROW EXECUTE FUNCTION audit_log_block_mutation();
CREATE TRIGGER "AuditLog_no_delete" BEFORE DELETE ON "AuditLog"
  FOR EACH ROW EXECUTE FUNCTION audit_log_block_mutation();
CREATE TRIGGER "AuditLog_no_truncate" BEFORE TRUNCATE ON "AuditLog"
  FOR EACH STATEMENT EXECUTE FUNCTION audit_log_block_mutation();
