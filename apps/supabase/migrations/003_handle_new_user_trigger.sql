-- ══════════════════════════════════════════════════════════════════
-- Ustad G — Auto-Create Profile on Signup
-- ══════════════════════════════════════════════════════════════════
--
-- Migration: 003_handle_new_user_trigger.sql
-- Description: Creates a trigger on auth.users that automatically
--              inserts a profiles row when a new user signs up.
--              This ensures RLS policies (which depend on
--              profiles.role) work immediately after registration.
--
-- Depends on: 001_create_tables.sql (profiles table)
-- See AGENTS.md Sections 8, 16 for auth/profile requirements.
-- ══════════════════════════════════════════════════════════════════


-- ──────────────────────────────────────────────────────────────────
-- FUNCTION: handle_new_user()
-- ──────────────────────────────────────────────────────────────────
-- Runs AFTER INSERT on auth.users.
-- Extracts full_name from user metadata (set during signup).
-- Defaults role to 'customer' for all new signups.
-- SECURITY DEFINER so it can write to profiles even with RLS active.
-- ──────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, role, city, area)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    COALESCE(NEW.raw_user_meta_data->>'phone', NEW.phone),
    COALESCE(NEW.raw_user_meta_data->>'role', 'customer'),
    COALESCE(NEW.raw_user_meta_data->>'city', NULL),
    COALESCE(NEW.raw_user_meta_data->>'area', NULL)
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION handle_new_user IS
  'Auto-creates a profiles row when a new user signs up via Supabase Auth. Extracts metadata (full_name, phone, role, city, area) from signup data. SECURITY DEFINER to bypass RLS.';


-- ──────────────────────────────────────────────────────────────────
-- TRIGGER: on_auth_user_created
-- ──────────────────────────────────────────────────────────────────
-- Fires AFTER INSERT on auth.users (every new signup).
-- ──────────────────────────────────────────────────────────────────

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

COMMENT ON TRIGGER on_auth_user_created ON auth.users IS
  'Triggers handle_new_user() after every new signup to auto-create a profiles row.';


-- ══════════════════════════════════════════════════════════════════
-- MIGRATION COMPLETE
-- ══════════════════════════════════════════════════════════════════
-- New function: handle_new_user()
-- New trigger: on_auth_user_created (on auth.users)
-- Effect: Every new signup → automatic profiles row
-- ══════════════════════════════════════════════════════════════════
