-- A bono is one reservation containing five scheduled sessions.
-- Additive migration: existing reservations and schedules remain unchanged.
BEGIN;
CREATE TABLE IF NOT EXISTS booking_bundle (
  id text PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  "createdAt" timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS booking_bundle_member (
  "bookingId" text PRIMARY KEY REFERENCES booking(id) ON DELETE CASCADE,
  "bundleId" text NOT NULL REFERENCES booking_bundle(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS booking_bundle_user_idx ON booking_bundle ("userId");
CREATE INDEX IF NOT EXISTS booking_bundle_member_bundle_idx ON booking_bundle_member ("bundleId");
COMMIT;
