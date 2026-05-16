# Phase 6 — Supabase RLS Security Policies

## Implementation Plan

---

### Objective

Implement strict Row Level Security (RLS) policies on all 10 production tables, ensuring that every data access is governed by the user's role (customer, provider, admin). No public write access. No data leaks between users. Edge Functions using service role key bypass RLS for orchestration operations.

### Why This Matters

Without RLS:
- Any authenticated user can read ALL bookings, reviews, and traces
- Customers can modify other users' profiles
- Providers can see competitors' data
- Malicious users can delete records they don't own
- The anon key becomes a full-access pass

RLS is the **last line of defense**. Even if the mobile app has a bug, the database enforces access rules.

---

### Role Model

| Role | Determined By | Access Level |
|------|---------------|-------------|
| **Customer** | `profiles.role = 'customer'` | Own data only |
| **Provider** | `profiles.role = 'provider'` | Own data + assigned bookings |
| **Admin** | `profiles.role = 'admin'` | All data |
| **Service Role** | Edge Function using `SUPABASE_SERVICE_ROLE_KEY` | Bypasses RLS entirely |
| **Anonymous** | Not authenticated | No access (RLS blocks all) |

### How Roles Are Resolved

```sql
-- Current user ID (from JWT)
auth.uid()

-- Current user role (via helper function)
get_user_role(auth.uid())  →  'customer' | 'provider' | 'admin'

-- Provider ID for current user (via helper function)  
get_provider_id(auth.uid())  →  uuid | NULL
```

---

### Policy Matrix

| Table | SELECT | INSERT | UPDATE | DELETE |
|-------|--------|--------|--------|--------|
| **profiles** | Own + Admin | Auth (own) | Own only | Admin only |
| **service_categories** | Auth (active) | Admin | Admin | Admin |
| **providers** | Auth (active) | Admin/Service | Own only | Admin |
| **provider_services** | Auth | Provider (own) | Provider (own) | Provider (own) |
| **availability_slots** | Auth (available) | Provider (own) | Provider (own) | Provider (own) |
| **bookings** | Own/Assigned/Admin | Customer (own) | Provider (assigned status) | Admin |
| **reminders** | Own booking/Admin | Service role | Service role | Admin |
| **follow_ups** | Own booking/Admin | Service role | Service role | Admin |
| **agent_traces** | Own session/Admin | Service role | None | None |
| **reviews** | All/Provider/Admin | Customer (completed) | None | Admin |

> **Zero public write policies** — every INSERT requires authentication and role verification.

---

### Helper Functions

Two reusable SQL functions simplify policy expressions:

| Function | Purpose | Returns |
|----------|---------|---------|
| `get_user_role(user_id)` | Look up role from profiles table | `text` ('customer'/'provider'/'admin') |
| `get_provider_id(user_id)` | Find provider record for a user | `uuid` or `NULL` |

These are `SECURITY DEFINER` functions (run with elevated privileges) so they can read profiles even when RLS is active.

---

### Edge Function Bypass

Edge Functions using `SUPABASE_SERVICE_ROLE_KEY` bypass RLS entirely. This is intentional — the orchestration workflow needs to:
- Create bookings on behalf of users
- Insert agent traces
- Create reminders and follow-ups
- Update slot statuses

The service role key is never exposed to the mobile app (Phase 4 enforces this).

---

### Deliverables

| # | Deliverable | File |
|---|-------------|------|
| 1 | RLS policies SQL | `apps/supabase/policies/rls_policies.sql` |
| 2 | Migration for RLS | `apps/supabase/migrations/002_enable_rls.sql` |

---

### Dependencies

| Dependency | Source | Used For |
|------------|--------|----------|
| `001_create_tables.sql` | Phase 5 | Tables must exist before enabling RLS |
| `AGENTS.md` Section 8 | Phase 2 | RLS policy rules per table |
| `docs/security.md` | Phase 4 | RLS policy summary table (must match) |

---

### Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| RLS locks out Edge Functions | Service role key bypasses RLS |
| Helper functions cause performance issues | `SECURITY DEFINER` + `STABLE` hint + index on profiles.role |
| Policy too restrictive = broken features | Each policy has SQL comment explaining the rule |
| Policy too permissive = data leak | Zero public write; every policy has explicit role check |
| Admin role hardcoded = no flexibility | Admin check via `get_user_role()` function, easy to extend |

---

### Validation Criteria

- [ ] RLS enabled on ALL 10 tables
- [ ] No public INSERT/UPDATE/DELETE on any table
- [ ] Profiles: users can only read/update own data
- [ ] Providers: authenticated can read active; owner can update
- [ ] Bookings: customers see own; providers see assigned; admin sees all
- [ ] Reviews: only customer can create; only for completed bookings
- [ ] Agent traces: read-only for users; insert via service role only
- [ ] Helper functions created and SECURITY DEFINER
- [ ] Every policy has a descriptive SQL comment
- [ ] Policies follow `policy_table_action_role` naming convention
