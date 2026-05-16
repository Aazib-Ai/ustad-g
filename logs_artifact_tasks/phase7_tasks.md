# Phase 7 — Seed Realistic Mock Data

## Task Breakdown

---

### Task 7.1: Insert Service Categories
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Categories** | AC Technician, Electrician, Plumber, Tutor, Beautician, Cleaner, Carpenter, Mechanic |
| **Fixed UUIDs** | `a0..01` through `a0..08` for referential integrity |
| **Acceptance** | ✅ 8 rows; ✅ slugs URL-safe; ✅ emoji icons; ✅ all active |

---

### Task 7.2: Insert Demo Provider — CoolTech AC Services
**Status:** ✅ Complete

| Field | Value |
|-------|-------|
| ID | `b0..01` |
| Rating | 4.90 |
| Trust Score | 98 |
| Completed Jobs | 120 |
| Verified | true |
| Status | available |
| Area | G-13 (33.6312, 72.9715) |
| Response Time | 15 min |
| Price | PKR 1,500 – 5,000 |
| Services | AC Installation, AC Repair, AC Gas Refill |
| Tomorrow Slots | 9:00-10:00, 10:00-11:00, 11:00-12:00, 14:00-15:00, 15:00-16:00 |
| **Acceptance** | ✅ All stats match spec; ✅ 3 services; ✅ 5 tomorrow slots (3 morning) |

---

### Task 7.3: Insert AC Technician & Electrician Providers
**Status:** ✅ Complete

| Category | Providers | Areas |
|----------|-----------|-------|
| AC Technician (3 more) | Frosty Cool (G-11), Arctic Breeze (F-10), CoolAir (Bahria Town) |
| Electrician (4) | PowerFix (F-11), BrightWire (I-8), VoltMaster (Blue Area), SparkPro (E-11) |

**Acceptance:** ✅ None outscore CoolTech (max rating 4.70, max trust 88)

---

### Task 7.4: Insert Plumber, Tutor, Beautician, Cleaner Providers
**Status:** ✅ Complete

| Category | Count | Areas |
|----------|-------|-------|
| Plumber | 4 | G-13, F-10, DHA, I-8 |
| Tutor | 4 | G-11, F-11, E-11, G-13 |
| Beautician | 4 | F-10, Blue Area, DHA, Bahria Town |
| Cleaner | 3 | G-11, F-11, E-11 |

---

### Task 7.5: Insert Carpenter & Mechanic + All Provider Services
**Status:** ✅ Complete

| Category | Count | Areas |
|----------|-------|-------|
| Carpenter | 3 | I-8, G-13, Rawalpindi Saddar |
| Mechanic | 4 | I-8, DHA, Rawalpindi Saddar, Bahria Town |
| **Services** | **70 total** | 2-3 per provider with realistic names and pricing |

---

### Task 7.6: Generate 7-Day Availability Slots + Validate Demo
**Status:** ✅ Complete

| Field | Detail |
|-------|--------|
| **Method** | PL/pgSQL DO block loops providers × 7 days |
| **Slots per day** | 3-5 (randomized) from 6 time patterns |
| **CoolTech override** | Explicit tomorrow slots inserted separately (not randomized) |
| **Total slots** | 600+ (30 providers × ~4 avg × 7 days) |
| **Demo verification** | SQL query included — CoolTech ranks #1 for "AC tech G-13 tomorrow morning" |

---

## Summary

| Metric | Value |
|--------|-------|
| Total tasks | 6 |
| Completed | 6 ✅ |
| Categories | 8 |
| Providers | 30 |
| Services | 70 |
| Availability slots | 600+ |
| Areas covered | 10 |
| Demo provider | CoolTech AC Services (trust 98, rating 4.9) |
| Files | `seed_data.sql`, `seed_services_slots.sql` |
| Status | **Phase 7 Complete** |
