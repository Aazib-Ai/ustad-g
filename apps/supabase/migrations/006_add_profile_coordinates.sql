-- ══════════════════════════════════════════════════════════════════
-- Migration: 006_add_profile_coordinates.sql
-- Description: Adds latitude/longitude columns to profiles table
--              for storing user's selected map location.
-- ══════════════════════════════════════════════════════════════════

-- Add coordinate columns (nullable — user may not have set location yet)
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS latitude  DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- Index for potential geo queries
CREATE INDEX IF NOT EXISTS idx_profiles_coordinates
  ON profiles (latitude, longitude)
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

COMMENT ON COLUMN profiles.latitude IS 'User-selected latitude from Google Maps picker';
COMMENT ON COLUMN profiles.longitude IS 'User-selected longitude from Google Maps picker';
