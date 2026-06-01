-- ═══════════════════════════════════════════════════════════════════════════
-- Migration 002: Time Slot & Booking Enhancements
-- 
-- Adds:
--   1. New columns to availability_slots for manual/offline booking support
--   2. slot_id and booking_source to bookings table
--   3. Unique constraint to prevent duplicate time slots
--   4. Auto-update trigger for updated_at on availability_slots
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── 1. Add new columns to availability_slots ─────────────────────────────

-- Booking source: tracks how the slot was booked (app / manual / offline)
ALTER TABLE availability_slots 
  ADD COLUMN IF NOT EXISTS booking_source text DEFAULT NULL
  CHECK (booking_source IS NULL OR booking_source IN ('app', 'manual', 'offline'));

-- User ID if booked through the app
ALTER TABLE availability_slots 
  ADD COLUMN IF NOT EXISTS booked_by_user_id uuid DEFAULT NULL
  REFERENCES profiles(id) ON DELETE SET NULL;

-- Manual/offline booking customer info
ALTER TABLE availability_slots 
  ADD COLUMN IF NOT EXISTS manual_customer_name text DEFAULT NULL;

ALTER TABLE availability_slots 
  ADD COLUMN IF NOT EXISTS manual_customer_phone text DEFAULT NULL;

-- Notes / reason for manual bookings
ALTER TABLE availability_slots 
  ADD COLUMN IF NOT EXISTS notes text DEFAULT NULL;

-- Updated timestamp
ALTER TABLE availability_slots 
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- Add cancellation/unavailable statuses for provider-side blocking and clean-up
ALTER TABLE availability_slots DROP CONSTRAINT IF EXISTS availability_slots_status_check;
ALTER TABLE availability_slots ADD CONSTRAINT availability_slots_status_check 
  CHECK (status IN ('available', 'reserved', 'booked', 'cancelled', 'unavailable'));

-- ─── 2. Add slot_id and booking_source to bookings ────────────────────────

-- Link booking to the specific availability slot
ALTER TABLE bookings 
  ADD COLUMN IF NOT EXISTS slot_id uuid DEFAULT NULL
  REFERENCES availability_slots(id) ON DELETE SET NULL;

-- Booking source: tracks how the booking was created
ALTER TABLE bookings 
  ADD COLUMN IF NOT EXISTS booking_source text DEFAULT 'app'
  CHECK (booking_source IN ('app', 'manual', 'offline'));

-- ─── 3. Unique constraint: prevent duplicate slots ────────────────────────

-- A provider cannot have two slots starting at the same time on the same date
-- This prevents double-creation of slots
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_slot_provider_date_time 
  ON availability_slots(provider_id, slot_date, start_time)
  WHERE status NOT IN ('cancelled', 'unavailable');

-- ─── 4. Auto-update trigger for availability_slots.updated_at ─────────────

CREATE OR REPLACE FUNCTION update_availability_slots_updated_at()
RETURNS TRIGGER AS $$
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

-- ─── 5. Index for efficient slot queries ──────────────────────────────────

-- Index for provider + date + status queries (used heavily by check_availability tool)
CREATE INDEX IF NOT EXISTS idx_availability_provider_date_status 
  ON availability_slots(provider_id, slot_date, status);

-- Index for booking slot lookups
CREATE INDEX IF NOT EXISTS idx_bookings_slot_id 
  ON bookings(slot_id) WHERE slot_id IS NOT NULL;

-- ─── 6. RLS Policies for new columns ──────────────────────────────────────

-- Providers can update their own slots (including manual booking)
-- This should already be covered by existing RLS, but ensure provider can update
-- booking_source, manual_customer_name, etc.

-- No additional RLS changes needed if existing policies allow providers to 
-- UPDATE their own availability_slots rows.
