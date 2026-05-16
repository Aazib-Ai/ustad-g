# Ustad G — Testing Strategy

> Test strategy, test types, commands, and coverage targets.

---

## Test Pyramid

```
         ╱  E2E Tests  ╲         ← 10% — Full demo flow
        ╱────────────────╲
       ╱ Integration Tests╲      ← 30% — Edge Function + DB + LLM
      ╱────────────────────╲
     ╱    Unit Tests        ╲    ← 60% — Parsing, ranking, utils
    ╱────────────────────────╲
```

## Unit Tests (Jest)

- Intent parsing (Roman Urdu, English, Urdu)
- Ranking formula correctness
- Booking code generation/validation
- Time normalization
- Haversine distance calculation
- Input validation functions

## Integration Tests

- LangGraph workflow (happy path, clarification, failure)
- Supabase queries (provider discovery, slot check)
- RLS policy enforcement per role
- LLM fallback chains
- Google Maps fallback to local lookup

## E2E Tests (Manual / Detox)

- Full demo flow (NL request → booking → trace)
- Auth flow (register → login → logout)
- Booking management (view, cancel)
- Error state rendering

## Running Tests

```bash
# Unit tests
cd apps/mobile && npm test

# Integration tests
cd apps/supabase && npm test

# AI package tests
cd packages/ai && npm test
```

---

*See AGENTS.md Section 20 for full test requirements.*
