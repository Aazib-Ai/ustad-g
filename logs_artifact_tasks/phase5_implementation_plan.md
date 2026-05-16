# Phase 5 — Supabase Database Schema

## Implementation Plan

---

### Objective

Design and implement the complete PostgreSQL database schema for Ustad G. This includes 10 production tables with proper constraints, indexes, triggers, and documentation. The schema must support the entire agentic workflow: from user profiles through provider discovery, booking creation, follow-up scheduling, to agent trace logging.

### Why This Matters

The database is the **backbone** of every feature. A poorly designed schema leads to:
- Slow provider queries during matching
- Double-booking race conditions
- Missing audit trail for agent decisions
- Impossible-to-enforce security policies (RLS depends on schema)
- Data integrity issues requiring expensive migrations later

Getting it right now prevents costly redesigns during implementation.

---

### Entity Relationships

```
profiles (users)
  │
  ├── 1:1 ──→ providers (if role = 'provider')
  │              │
  │              ├── 1:N ──→ provider_services
  │              ├── 1:N ──→ availability_slots
  │              └── 1:N ──→ reviews (as provider)
  │
  ├── 1:N ──→ bookings (as customer)
  │              │
  │              ├── 1:N ──→ reminders
  │              ├── 1:N ──→ follow_ups
  │              └── 1:1 ──→ reviews (per booking)
  │
  └── 1:N ──→ agent_traces

service_categories
  └── 1:N ──→ providers (via category_id)
```

---

### Tables Overview

| # | Table | Purpose | Rows (est. MVP) |
|---|-------|---------|-----------------|
| 1 | `profiles` | User accounts (customers + providers + admin) | ~50 |
| 2 | `service_categories` | AC tech, plumber, electrician, etc. | ~10 |
| 3 | `providers` | Service provider profiles with location + rating | ~30 |
| 4 | `provider_services` | Specific services offered by each provider | ~60 |
| 5 | `availability_slots` | Time slots per provider per day | ~200 |
| 6 | `bookings` | Service bookings (core transaction table) | ~100 |
| 7 | `reminders` | Scheduled reminders for bookings | ~100 |
| 8 | `follow_ups` | Post-booking follow-up records | ~100 |
| 9 | `agent_traces` | AI agent decision audit trail | ~500 |
| 10 | `reviews` | Customer reviews for completed bookings | ~50 |

---

### Schema Design Decisions

#### UUID Primary Keys
All tables use `gen_random_uuid()` for primary keys. This allows:
- Client-side ID generation (offline-first future)
- No sequential ID guessing attacks
- Safe for distributed systems

#### CHECK Constraints
Enum-like columns use `CHECK` constraints instead of PostgreSQL ENUMs because:
- Easier to add new values without migrations
- Better compatibility with Supabase tooling
- Clearer error messages on invalid data

#### Timestamps
- `created_at` on every table — defaults to `now()`
- `updated_at` on mutable tables — auto-updated via trigger
- All timestamps use `TIMESTAMPTZ` (timezone-aware)

#### Indexes
Strategic indexes on:
- Foreign keys (automatic in some DBs, explicit in PostgreSQL)
- Frequently filtered columns (status, city, area, rating)
- Unique constraints (booking_code, slug)
- Composite indexes for common query patterns

#### Trigger: Auto-update `updated_at`
A shared trigger function `update_updated_at_column()` automatically sets `updated_at = NOW()` before any UPDATE. Applied to: `profiles`, `providers`, `bookings`.

---

### Deliverables

| # | Deliverable | File |
|---|-------------|------|
| 1 | Main schema migration | `apps/supabase/migrations/001_create_tables.sql` |
| 2 | Indexes migration | `apps/supabase/migrations/002_create_indexes.sql` |
| 3 | Triggers migration | `apps/supabase/migrations/003_create_triggers.sql` |

> All in a single migration file for MVP simplicity, split logically with clear section comments.

---

### Dependencies

| Dependency | Source | Used For |
|------------|--------|----------|
| `AGENTS.md` Sections 8, 11 | Phase 2 | RLS table list, booking rules |
| `IMPLEMENTATION_PLAN.md` Section 4 | Phase 1 | Original schema design |
| `packages/shared/types/index.ts` | Phase 3 | TypeScript interfaces (must match schema) |
| Supabase `auth.users` | Supabase Auth | `profiles.id` references `auth.users(id)` |

---

### Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Schema changes needed later | Use `ALTER TABLE` migrations; avoid destructive changes |
| Missing indexes = slow queries | Add indexes for all filterable columns now |
| Double-booking race condition | `availability_slots.status` CHECK + unique constraint on provider+date+time |
| Large agent_traces table | Index on `session_id` and `created_at`; future: partitioning |
| TypeScript types drift from schema | After migration, verify shared types match 1:1 |

---

### Validation Criteria

- [ ] All 10 tables created with correct columns and types
- [ ] Primary keys use `uuid` with `gen_random_uuid()`
- [ ] Foreign keys reference correct parent tables with `ON DELETE CASCADE` where appropriate
- [ ] CHECK constraints on all status/role columns
- [ ] `booking_code` has UNIQUE constraint
- [ ] `service_categories.slug` has UNIQUE constraint
- [ ] `created_at` defaults to `now()` on all tables
- [ ] `updated_at` trigger applied to `profiles`, `providers`, `bookings`
- [ ] Indexes on: `category_id`, `city`, `area`, `status`, `rating`, `trust_score`, `customer_id`, `provider_id`, `booking_code`, `session_id`
- [ ] Table comments explain purpose
- [ ] SQL is valid PostgreSQL (Supabase compatible)
- [ ] Column types match `packages/shared/types/index.ts` interfaces
