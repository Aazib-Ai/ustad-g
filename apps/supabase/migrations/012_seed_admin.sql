-- ══════════════════════════════════════════════════════════════════
-- Migration 012: Seed admin account
-- ══════════════════════════════════════════════════════════════════
-- The admin logs in using normal Supabase Auth with these credentials:
--   Email:    admin@ustadg.com
--   Password: Admin@123
--
-- To create the admin:
--   1. Sign up via the app or Supabase dashboard with the above email/password
--   2. Then run this SQL to set the role to 'admin':
--
-- UPDATE profiles SET role = 'admin' WHERE id = (
--   SELECT id FROM auth.users WHERE email = 'admin@ustadg.com'
-- );
--
-- Or simply update any existing user's role to 'admin' via Supabase dashboard.
-- ══════════════════════════════════════════════════════════════════

-- Ensure 'admin' is a valid role value (it's already in the CHECK constraint from migration 001)
-- The CHECK is: role IN ('customer', 'provider', 'admin')
-- So 'admin' is already supported.

-- If the admin user already exists in auth, set their role:
DO $$
BEGIN
  UPDATE profiles SET role = 'admin'
  WHERE id IN (
    SELECT id FROM auth.users WHERE email = 'admin@ustadg.com'
  )
  AND role != 'admin';
END $$;
