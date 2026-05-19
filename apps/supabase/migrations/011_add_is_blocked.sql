-- ══════════════════════════════════════════════════════════════════
-- Migration 011: Add is_blocked column to profiles
-- ══════════════════════════════════════════════════════════════════

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN profiles.is_blocked IS 'If true, user is blocked by admin and cannot use the app.';
