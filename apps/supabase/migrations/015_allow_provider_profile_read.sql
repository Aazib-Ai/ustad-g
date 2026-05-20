-- ══════════════════════════════════════════════════════════════════
-- Ustad G — Allow Authenticated Users to Read Provider Profiles
-- ══════════════════════════════════════════════════════════════════
--
-- Migration: 015_allow_provider_profile_read.sql
-- Description: Adds an RLS policy so any authenticated user can read
--              basic profile info (full_name, phone) for users who
--              are providers. This is needed for the Call/Chat buttons
--              on the Provider Detail screen — the Supabase join
--              `profiles:user_id(phone, full_name)` was returning NULL
--              because the old RLS only allowed reading your own profile.
--
-- Depends on: 002_enable_rls.sql
-- ══════════════════════════════════════════════════════════════════

-- Allow any authenticated user to read profiles of users who are providers.
-- This enables the `profiles:user_id(phone, full_name)` join in provider queries.
CREATE POLICY profiles_select_provider_public ON profiles
  FOR SELECT
  TO authenticated
  USING (role = 'provider');

COMMENT ON POLICY profiles_select_provider_public ON profiles IS
  'Allows authenticated users to read profile data for providers. Required for Call/Chat on Provider Detail screen to access phone number.';
