-- Migration 016: Provider time slot management enhancements
--
-- Adds source-aware slot booking, manual/offline blocking fields, an explicit
-- booking-to-slot link, safer slot statuses, and indexes for availability checks.

ALTER TABLE availability_slots
  ADD COLUMN IF NOT EXISTS booking_source text DEFAULT NULL
  CHECK (booking_source IS NULL OR booking_source IN ('app', 'manual', 'offline'));

ALTER TABLE availability_slots
  ADD COLUMN IF NOT EXISTS booked_by_user_id uuid DEFAULT NULL
  REFERENCES profiles(id) ON DELETE SET NULL;

ALTER TABLE availability_slots
  ADD COLUMN IF NOT EXISTS manual_customer_name text DEFAULT NULL;

ALTER TABLE availability_slots
  ADD COLUMN IF NOT EXISTS manual_customer_phone text DEFAULT NULL;

ALTER TABLE availability_slots
  ADD COLUMN IF NOT EXISTS notes text DEFAULT NULL;

ALTER TABLE availability_slots
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

ALTER TABLE availability_slots DROP CONSTRAINT IF EXISTS availability_slots_status_check;
ALTER TABLE availability_slots ADD CONSTRAINT availability_slots_status_check
  CHECK (status IN ('available', 'reserved', 'booked', 'cancelled', 'unavailable'));

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS slot_id uuid DEFAULT NULL
  REFERENCES availability_slots(id) ON DELETE SET NULL;

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS booking_source text DEFAULT 'app'
  CHECK (booking_source IN ('app', 'manual', 'offline'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_slot_provider_date_time
  ON availability_slots(provider_id, slot_date, start_time)
  WHERE status NOT IN ('cancelled', 'unavailable');

CREATE OR REPLACE FUNCTION update_availability_slots_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_availability_slots_updated_at ON availability_slots;
CREATE TRIGGER trg_availability_slots_updated_at
  BEFORE UPDATE ON availability_slots
  FOR EACH ROW
  EXECUTE FUNCTION update_availability_slots_updated_at();

CREATE INDEX IF NOT EXISTS idx_availability_provider_date_status
  ON availability_slots(provider_id, slot_date, status);

CREATE INDEX IF NOT EXISTS idx_bookings_slot_id
  ON bookings(slot_id) WHERE slot_id IS NOT NULL;
