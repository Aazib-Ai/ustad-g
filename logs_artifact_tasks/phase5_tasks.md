# Phase 5 — Supabase Database Schema

## Task Breakdown

---

### Task 5.1: Enable Extensions & Create Trigger Function
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Enabled `pgcrypto` extension; created `update_updated_at_column()` trigger function |
| **Acceptance** | ✅ `gen_random_uuid()` available; ✅ trigger function created and reusable |

---

### Task 5.2: Create Foundation Tables (profiles, service_categories)
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Created `profiles` (→ auth.users) and `service_categories` (UNIQUE slug) |
| **Acceptance** | ✅ `profiles.id` references `auth.users(id)` ON DELETE CASCADE; ✅ `role` CHECK constraint; ✅ `slug` UNIQUE; ✅ `updated_at` trigger on profiles |

---

### Task 5.3: Create Provider Tables (providers, provider_services, availability_slots)
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Created 3 provider tables with rating CHECK (0-5), trust_score CHECK (0-100), status CHECK, unique slot constraint |
| **Acceptance** | ✅ FKs with CASCADE/SET NULL/RESTRICT; ✅ status CHECKs; ✅ `updated_at` trigger on providers; ✅ UNIQUE constraint on provider+date+time slots |

---

### Task 5.4: Create Transaction Tables (bookings, reminders, follow_ups)
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Created booking + post-booking tables with `booking_code` UNIQUE, status CHECKs, CASCADE deletes |
| **Acceptance** | ✅ `booking_code` UNIQUE; ✅ status CHECKs; ✅ CASCADE from bookings; ✅ `updated_at` trigger on bookings |

---

### Task 5.5: Create Audit Tables (agent_traces, reviews)
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Created trace logging (JSONB input/output) and reviews (rating 1-5, one per booking) |
| **Acceptance** | ✅ `input`/`output` are JSONB; ✅ `rating` CHECK 1-5; ✅ `booking_id` UNIQUE on reviews (one review per booking) |

---

### Task 5.6: Create Indexes
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Created 27 indexes including single-column and composite indexes |
| **Indexes Created** | providers (8 + 2 composite), availability_slots (3 + 1 composite), bookings (4 + 1 composite), agent_traces (4), reminders (2), follow_ups (2), reviews (2), provider_services (1) |
| **Acceptance** | ✅ All requested columns indexed; ✅ `idx_table_column` naming; ✅ composite indexes for common query patterns |

---

### Task 5.7: Add Table Comments
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Added `COMMENT ON TABLE` for all 10 tables, referencing AGENTS.md sections where relevant |
| **Acceptance** | ✅ All 10 tables have descriptive comments |

---

### Task 5.8: Verify Schema Matches TypeScript Types
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Description** | Updated `packages/shared/types/index.ts` to exactly match SQL schema — column names, types, nullability, and CHECK constraint unions |
| **Changes** | Updated Provider (added address, response_time_minutes, price_min/max, status, profile_image_url); Updated Booking (booking_code, service_category, user_request, location fields); Updated ProviderService (base_price instead of price_min/max); Updated AvailabilitySlot (slot_date, reserved status); Updated AgentTrace (input/output as Record, removed step_order/duration_ms); Updated Reminder/FollowUp (simplified fields) |
| **Acceptance** | ✅ Every SQL column has matching TypeScript property; ✅ types align (uuid→string, int→number, jsonb→Record, etc.) |

---

## Summary

| Metric | Value |
|--------|-------|
| Total tasks | 8 |
| Completed | 8 ✅ |
| Tables created | 10 |
| Indexes created | 27 |
| Triggers | 3 (profiles, providers, bookings) |
| CHECK constraints | 11 |
| UNIQUE constraints | 4 (slug, booking_code, booking_id on reviews, provider slot) |
| Migration file | `apps/supabase/migrations/001_create_tables.sql` (~300 lines) |
| Types updated | `packages/shared/types/index.ts` (~210 lines) |
| Status | **Phase 5 Complete** |
