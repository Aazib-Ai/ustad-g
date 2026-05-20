-- ══════════════════════════════════════════════════════════════════
-- Ustad G — Fix get_provider_id function + provider policies
-- ══════════════════════════════════════════════════════════════════
--
-- Migration: 014_fix_provider_id_rls.sql
--
-- The function get_provider_id(user_id UUID) has a parameter/column
-- name collision. DROP CASCADE removes all 12 dependent policies,
-- then we recreate the function + all policies.
-- ══════════════════════════════════════════════════════════════════


-- ─── STEP 1: Drop the broken function + all dependent policies ───
DROP FUNCTION IF EXISTS get_provider_id(UUID) CASCADE;


-- ─── STEP 2: Recreate function with fixed parameter name ─────────
CREATE OR REPLACE FUNCTION get_provider_id(p_user_id UUID)
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT id FROM providers WHERE providers.user_id = p_user_id LIMIT 1;
$$;

COMMENT ON FUNCTION get_provider_id IS
  'Returns provider.id for a user. Fixed: parameter renamed to p_user_id to avoid column collision.';


-- ─── STEP 3: Recreate all 12 dropped policies ───────────────────

-- 3a. provider_services policies (3 policies)
CREATE POLICY provider_services_insert_own ON provider_services
  FOR INSERT TO authenticated
  WITH CHECK (provider_id = get_provider_id(auth.uid()));

CREATE POLICY provider_services_update_own ON provider_services
  FOR UPDATE TO authenticated
  USING (provider_id = get_provider_id(auth.uid()))
  WITH CHECK (provider_id = get_provider_id(auth.uid()));

CREATE POLICY provider_services_delete_own ON provider_services
  FOR DELETE TO authenticated
  USING (provider_id = get_provider_id(auth.uid()));

-- 3b. availability_slots policies (4 policies)
CREATE POLICY slots_select_own ON availability_slots
  FOR SELECT TO authenticated
  USING (provider_id = get_provider_id(auth.uid()));

CREATE POLICY slots_insert_own ON availability_slots
  FOR INSERT TO authenticated
  WITH CHECK (provider_id = get_provider_id(auth.uid()));

CREATE POLICY slots_update_own ON availability_slots
  FOR UPDATE TO authenticated
  USING (provider_id = get_provider_id(auth.uid()))
  WITH CHECK (provider_id = get_provider_id(auth.uid()));

CREATE POLICY slots_delete_own ON availability_slots
  FOR DELETE TO authenticated
  USING (provider_id = get_provider_id(auth.uid()));

-- 3c. bookings policies (2 policies)
CREATE POLICY bookings_select_provider ON bookings
  FOR SELECT TO authenticated
  USING (provider_id = get_provider_id(auth.uid()));

CREATE POLICY bookings_update_provider ON bookings
  FOR UPDATE TO authenticated
  USING (
    provider_id = get_provider_id(auth.uid())
    AND get_user_role(auth.uid()) = 'provider'
  );

-- 3d. reminders policy (1 policy)
CREATE POLICY reminders_select_provider ON reminders
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM bookings
      WHERE bookings.id = reminders.booking_id
      AND bookings.provider_id = get_provider_id(auth.uid())
    )
  );

-- 3e. follow_ups policy (1 policy)
CREATE POLICY follow_ups_select_provider ON follow_ups
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM bookings
      WHERE bookings.id = follow_ups.booking_id
      AND bookings.provider_id = get_provider_id(auth.uid())
    )
  );

-- 3f. agent_traces policy (1 policy)
CREATE POLICY traces_select_provider ON agent_traces
  FOR SELECT TO authenticated
  USING (
    booking_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM bookings
      WHERE bookings.id = agent_traces.booking_id
      AND bookings.provider_id = get_provider_id(auth.uid())
    )
  );


-- ─── STEP 4: Add missing provider policies ──────────────────────

-- Allow providers to insert their own provider row
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'providers' AND policyname = 'providers_insert_own'
  ) THEN
    EXECUTE 'CREATE POLICY providers_insert_own ON providers
      FOR INSERT TO authenticated
      WITH CHECK (user_id = auth.uid())';
  END IF;
END$$;

-- Allow providers to see their own row even if offline
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'providers' AND policyname = 'providers_select_own'
  ) THEN
    EXECUTE 'CREATE POLICY providers_select_own ON providers
      FOR SELECT TO authenticated
      USING (user_id = auth.uid())';
  END IF;
END$$;


-- ══════════════════════════════════════════════════════════════════
-- DONE. All 12 dropped policies recreated + 2 new policies added.
-- Total: 14 policies restored/created.
-- ══════════════════════════════════════════════════════════════════
