-- ══════════════════════════════════════════════════════════════════
-- Migration 013: Add UNIQUE constraint to providers(user_id)
-- ══════════════════════════════════════════════════════════════════
-- Prevents duplicate provider records from being created for the same user.
-- ══════════════════════════════════════════════════════════════════

-- 1. Clean up any remaining duplicates (keep only the first one per user_id)
DELETE FROM providers a USING providers b
WHERE a.id > b.id 
  AND a.user_id = b.user_id 
  AND a.user_id IS NOT NULL;

-- 2. Add the unique constraint to user_id
ALTER TABLE providers ADD CONSTRAINT providers_user_id_unique UNIQUE (user_id);
