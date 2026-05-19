-- ══════════════════════════════════════════════════════════════════
-- Migration: 007_add_saved_locations.sql
-- Description: Adds saved_locations JSONB column to profiles table
--              for persisting user's saved addresses (home, work, etc.)
-- ══════════════════════════════════════════════════════════════════

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS saved_locations JSONB DEFAULT '[]'::jsonb;

COMMENT ON COLUMN profiles.saved_locations IS 'JSON array of saved locations [{id, label, address, icon, isDefault, latitude, longitude}]';
