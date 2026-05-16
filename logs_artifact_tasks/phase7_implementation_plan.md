# Phase 7 — Seed Realistic Mock Data

## Implementation Plan

---

### Objective

Create production-realistic seed data that makes the primary demo flow work flawlessly. When a user requests "Mujhe kal subah G-13 mein AC technician chahiye", the system must return **CoolTech AC Services** as the top-ranked provider with a trust score of 98, rating of 4.9, and available slots for tomorrow morning.

### Why This Matters

- Without realistic data, the ranking algorithm has nothing to rank
- The demo flow is the #1 success criterion (AGENTS.md Section 23)
- Seed data proves the schema works end-to-end
- Realistic coordinates enable actual distance calculations
- Diverse providers across areas enable meaningful provider discovery

---

### Data Volume

| Entity | Count | Details |
|--------|-------|---------|
| Service categories | 8 | AC tech, electrician, plumber, tutor, beautician, cleaner, carpenter, mechanic |
| Providers | 30+ | 3-5 per category, spread across 10 areas |
| Provider services | 60+ | 2-3 per provider |
| Availability slots | 200+ | 3-5 slots per provider × 7 days |

### Geographic Coverage

| Area | Lat/Lng (approx center) | Providers |
|------|------------------------|-----------|
| G-13 | 33.6300, 72.9700 | 4 (includes CoolTech) |
| G-11 | 33.6500, 73.0100 | 3 |
| F-10 | 33.6900, 73.0200 | 3 |
| F-11 | 33.6800, 73.0400 | 3 |
| I-8 | 33.6600, 73.0700 | 3 |
| Blue Area | 33.7100, 73.0600 | 3 |
| Bahria Town | 33.5200, 73.0900 | 3 |
| E-11 | 33.6900, 73.0000 | 3 |
| DHA | 33.5600, 73.0600 | 3 |
| Rawalpindi Saddar | 33.5900, 73.0500 | 2 |

### Demo-Critical Provider: CoolTech AC Services

| Field | Value | Why |
|-------|-------|-----|
| business_name | CoolTech AC Services | Memorable for demo |
| category | AC Technician | Primary demo category |
| area | G-13, Islamabad | Demo request area |
| rating | 4.9 | Highest in category |
| completed_jobs | 120 | High trust signal |
| verified | true | Verification bonus |
| trust_score | 98 | Near-perfect |
| status | available | Must be bookable |
| price_min | 1500 | Competitive |
| price_max | 5000 | Reasonable range |
| response_time | 15 min | Fast responder |
| Tomorrow slots | 9:00, 10:00, 11:00 AM | Exact demo match |

### Ranking Validation

For the demo query, CoolTech should score highest because:
```
rating_score       = 4.9/5 × 0.30 = 0.294
distance_score     = ~0.6km → high × 0.25 ≈ 0.245
availability_score = exact slot match × 0.25 = 0.250
completed_jobs     = 120 (top) × 0.10 = 0.100
verification_score = true × 0.10 = 0.100
─────────────────────────────────
Total ≈ 0.989 (highest possible)
```

---

### Deliverables

| # | File | Content |
|---|------|---------|
| 1 | `apps/supabase/seed/seed_data.sql` | Complete seed SQL |

### Dependencies

| Dependency | Source | Used For |
|------------|--------|----------|
| `001_create_tables.sql` | Phase 5 | Tables must exist |
| `002_enable_rls.sql` | Phase 6 | RLS must be enabled (seed runs as service role) |
| Ranking formula | AGENTS.md Section 10 | CoolTech must rank #1 |

### Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Coordinates inaccurate | Use verified Google Maps coordinates for each sector |
| Slots expire after 7 days | Use relative dates (`CURRENT_DATE + n`) not absolute dates |
| CoolTech doesn't rank #1 | Pre-calculate score; ensure no competitor has higher combined score |
| Too much data = slow seed | Keep to 30 providers; use batch INSERTs |

### Validation Criteria

- [ ] All 8 service categories inserted
- [ ] 30+ providers across 10 areas
- [ ] CoolTech AC Services has rating 4.9, trust 98, verified, 120 jobs
- [ ] CoolTech has slots for tomorrow at 9:00, 10:00, 11:00 AM
- [ ] Every provider has 2+ services
- [ ] Every provider has slots for next 7 days
- [ ] Coordinates are real Islamabad sector centers
- [ ] No provider outscores CoolTech for "AC technician in G-13 tomorrow morning"
- [ ] SQL uses relative dates (CURRENT_DATE + n) for slots
- [ ] Seed runs without errors on clean schema
