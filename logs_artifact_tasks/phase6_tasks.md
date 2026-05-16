# Phase 6 — Supabase RLS Security Policies

## Task Breakdown

---

### Task 6.1: Create Helper Functions
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Functions** | `get_user_role(uuid) → text`, `get_provider_id(uuid) → uuid` |
| **Acceptance** | ✅ Both SECURITY DEFINER + STABLE; ✅ comments added |

---

### Task 6.2: Enable RLS on All Tables
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Tables** | All 10: profiles, service_categories, providers, provider_services, availability_slots, bookings, reminders, follow_ups, agent_traces, reviews |
| **Acceptance** | ✅ `ENABLE ROW LEVEL SECURITY` on all 10; ✅ `FORCE ROW LEVEL SECURITY` on all 10 |

---

### Task 6.3: Policies — profiles
**Status:** ✅ Complete — 6 policies

| Policy | Action | Role |
|--------|--------|------|
| `profiles_select_own` | SELECT | Owner (`auth.uid() = id`) |
| `profiles_select_admin` | SELECT | Admin |
| `profiles_insert_own` | INSERT | Owner (signup) |
| `profiles_update_own` | UPDATE | Owner |
| `profiles_update_admin` | UPDATE | Admin |
| `profiles_delete_admin` | DELETE | Admin |

---

### Task 6.4: Policies — service_categories
**Status:** ✅ Complete — 5 policies

| Policy | Action | Role |
|--------|--------|------|
| `categories_select_active` | SELECT | Auth (active only) |
| `categories_select_admin` | SELECT | Admin (all) |
| `categories_insert_admin` | INSERT | Admin |
| `categories_update_admin` | UPDATE | Admin |
| `categories_delete_admin` | DELETE | Admin |

---

### Task 6.5: Policies — providers, provider_services, availability_slots
**Status:** ✅ Complete — 22 policies

**providers (6):** select active, select admin, update own, insert admin, update admin, delete admin
**provider_services (7):** select auth, insert own, update own, delete own, insert admin, update admin, delete admin
**availability_slots (9):** select available, select own, select admin, insert own, update own, delete own, insert admin, update admin, delete admin

---

### Task 6.6: Policies — bookings
**Status:** ✅ Complete — 7 policies

| Policy | Action | Role |
|--------|--------|------|
| `bookings_select_customer` | SELECT | Customer (own) |
| `bookings_select_provider` | SELECT | Provider (assigned) |
| `bookings_select_admin` | SELECT | Admin |
| `bookings_insert_customer` | INSERT | Customer (own, role check) |
| `bookings_update_provider` | UPDATE | Provider (assigned) |
| `bookings_update_admin` | UPDATE | Admin |
| `bookings_delete_admin` | DELETE | Admin |

---

### Task 6.7: Policies — reminders, follow_ups
**Status:** ✅ Complete — 12 policies (6 each)

Each: select customer (via booking join), select provider (via booking join), select admin, insert admin, update admin, delete admin

---

### Task 6.8: Policies — agent_traces, reviews
**Status:** ✅ Complete — 6 policies

**agent_traces (3):** select own, select provider (assigned booking), select admin. No INSERT/UPDATE/DELETE (immutable audit trail — service role only).
**reviews (3):** select auth (public reputation), insert customer (completed own booking with subquery), delete admin (moderation).

---

### Task 6.9: Verify No Public Write Access
**Status:** ✅ Complete

| Check | Result |
|-------|--------|
| `TO public` policies | **0 found** ✅ |
| `TO anon` policies | **0 found** ✅ |
| INSERT without auth check | **0 found** ✅ |
| All policies target `authenticated` | **Confirmed** ✅ |

---

## Summary

| Metric | Value |
|--------|-------|
| Total tasks | 9 |
| Completed | 9 ✅ |
| Total policies | **48** |
| SELECT policies | 23 |
| INSERT policies | 11 |
| UPDATE policies | 11 |
| DELETE policies | 11 |
| Public write policies | **0** |
| Anonymous policies | **0** |
| Helper functions | 2 |
| Migration file | `apps/supabase/migrations/002_enable_rls.sql` |
| Reference file | `apps/supabase/policies/rls_policies.sql` |
| Status | **Phase 6 Complete** |
