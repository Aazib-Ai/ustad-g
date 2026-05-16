# Ustad G — Testing

> For the complete testing strategy, see [docs/testing.md](docs/testing.md).

## Quick Commands

```bash
# Unit tests
cd apps/mobile && npm test

# AI package tests
cd packages/ai && npm test

# Integration tests
cd apps/supabase && npm test
```

## Test Coverage Areas

- Intent parsing (Roman Urdu, English, Urdu)
- Ranking formula
- Booking creation + double-booking prevention
- RLS policy enforcement
- LLM fallback chains
- Google Maps fallbacks
- Full demo flow E2E
