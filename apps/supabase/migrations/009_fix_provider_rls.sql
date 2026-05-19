-- ══════════════════════════════════════════════════════════════════
-- Ustad G — Fix Provider RLS Policies
-- ══════════════════════════════════════════════════════════════════
--
-- Migration: 009_fix_provider_rls.sql
--
-- Fixes:
--   1. Providers can read their own record regardless of status
--      (so they can load their dashboard even when unavailable)
--   2. Providers can INSERT their own record during signup
--      (previously only admin could insert)
--   3. Providers can read their own record when status = 'unavailable'
--
-- Run this in Supabase SQL Editor.
-- ══════════════════════════════════════════════════════════════════

-- 1. Drop the old SELECT policy that blocks unavailable providers
--    from reading their own record
DROP POLICY IF EXISTS providers_select_active ON providers;

-- 2. Recreate: authenticated users can read available providers
CREATE POLICY providers_select_active ON providers
  FOR SELECT
  TO authenticated
  USING (
    status = 'available'
    OR user_id = auth.uid()  -- Provider can always read their own record
  );

-- 3. Allow providers to INSERT their own record during signup
--    (previously only admin could insert)
DROP POLICY IF EXISTS providers_insert_admin ON providers;
DROP POLICY IF EXISTS providers_insert_own ON providers;

-- Admin can still insert
CREATE POLICY providers_insert_admin ON providers
  FOR INSERT
  TO authenticated
  WITH CHECK (get_user_role(auth.uid()) = 'admin');

-- Provider can insert their own record (user_id must match auth.uid)
CREATE POLICY providers_insert_own ON providers
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());
