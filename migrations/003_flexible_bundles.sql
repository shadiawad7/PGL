-- Existing bonos retain their five-session allowance.
BEGIN;
ALTER TABLE booking_bundle ADD COLUMN IF NOT EXISTS "totalSessions" integer NOT NULL DEFAULT 5 CHECK ("totalSessions" IN (5, 10));
ALTER TABLE booking_bundle ADD COLUMN IF NOT EXISTS "trainingTypeId" text REFERENCES training_type(id);
UPDATE booking_bundle p SET "trainingTypeId" = (
  SELECT s."trainingTypeId" FROM booking_bundle_member m JOIN booking b ON b.id = m."bookingId"
  JOIN time_slot s ON s.id = b."timeSlotId" WHERE m."bundleId" = p.id ORDER BY b."createdAt" LIMIT 1
) WHERE p."trainingTypeId" IS NULL;
COMMIT;
