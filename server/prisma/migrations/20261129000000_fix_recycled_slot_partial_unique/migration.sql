-- Lab 6 DEF-02 (BR-06): Replace global unique constraint on appointments.time_slot_id
-- with a PostgreSQL partial unique index covering only active bookings
-- (PENDING_REVIEW, CONFIRMED), so cancelled/rejected slots can be re-booked cleanly
-- while still guaranteeing DB-level double-booking protection (BR-01).

DROP INDEX IF EXISTS "appointments_time_slot_id_key";

CREATE INDEX IF NOT EXISTS "appointments_time_slot_id_idx"
ON "appointments" ("time_slot_id");

CREATE UNIQUE INDEX "appointments_active_time_slot_id_key"
ON "appointments" ("time_slot_id")
WHERE "status" IN ('PENDING_REVIEW', 'CONFIRMED');
