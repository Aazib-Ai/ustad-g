# Implement All 4 Edge Functions

Wire up the existing `packages/ai` infrastructure (LLM clients, tools, prompts, schemas) into working Supabase Edge Functions.

## Key Finding

Your `packages/ai` package is **~90% built**. The LLM clients, tools, Zod schemas, prompts, and mock fallbacks are all implemented. The Edge Functions just need to import and orchestrate them.

> [!IMPORTANT]
> **Deno runtime constraint:** Supabase Edge Functions run on Deno, not Node.js. We cannot use `npm` packages directly — we must use `npm:` specifiers (e.g., `import { z } from 'npm:zod'`) or inline the logic. The `packages/ai` files already use `Deno.env.get()`, so they're designed for this.

---

## Proposed Changes

### Component 1: Orchestrate Service Request (Main AI Workflow)

The core function — handles the full agentic pipeline from natural language input to ranked providers.

#### [MODIFY] [index.ts](file:///e:/Ustad%20g/apps/supabase/functions/orchestrate-service-request/index.ts)

Full implementation of the main Edge Function handler:

1. **Auth**: Extract JWT from `Authorization` header, verify user via Supabase client
2. **Input validation**: Parse `ServiceRequestInput` (rawInput, sessionId, location) — max 500 chars
3. **Intent parsing**: Call Groq via `createIntentParser()` + `intentPrompt` → parse with `IntentSchema`
4. **Clarification check**: If `missingFields.length > 0` → call Groq + `clarificationPrompt` → return `clarification_needed`
5. **Location resolution**: Call `geocode()` from `googleMapsTool` (Google API → local fallback)
6. **Provider discovery**: Call `searchProviders()` from `supabaseTool`
7. **Distance calculation**: Call `calculateDistances()` from `googleMapsTool` (Google API → Haversine fallback)
8. **Deterministic ranking**: Apply scoring formula from `RANKING_WEIGHTS` constant
9. **Slot checking**: Call `checkAvailableSlots()` for each ranked provider
10. **Trace logging**: Log each step via `createTraceEntry()` + `logTraces()`
11. **Response**: Return `ServiceRequestResponse` with ranked providers + traces
12. **Error handling**: 25s timeout, LLM fallback chain (Groq → Mock), CORS headers

**Fallback chain**: Groq → MockLlmClient deterministic parser

---

### Component 2: Google Maps

Server-side proxy for Google Maps APIs — keeps API keys server-side.

#### [MODIFY] [index.ts](file:///e:/Ustad%20g/apps/supabase/functions/google-maps/index.ts)

Three endpoints via action routing:

- `POST { action: "geocode", area, city }` → calls `geocode()` tool
- `POST { action: "reverse", lat, lng }` → calls Google Reverse Geocoding API
- `POST { action: "distance", originLat, originLng, destinations }` → calls `calculateDistances()` tool

All with JWT auth verification and CORS.

---

### Component 3: Booking Actions

Server-side booking mutations with full validation.

#### [MODIFY] [index.ts](file:///e:/Ustad%20g/apps/supabase/functions/booking-actions/index.ts)

Three actions:

- `POST { action: "create", providerId, slotId, serviceType, date, time, area }` → calls `createBooking()` tool + logs trace
- `POST { action: "cancel", bookingId }` → validates ownership → updates status → releases slot
- `POST { action: "complete", bookingId }` → validates ownership → updates status

All with JWT auth, double-booking prevention, booking code generation (`UG-YYYY-XXXXXX`).

---

### Component 4: Notifications

Reminder and follow-up scheduling.

#### [MODIFY] [index.ts](file:///e:/Ustad%20g/apps/supabase/functions/notifications/index.ts)

Three actions:

- `POST { action: "schedule-reminder", bookingId, reminderTime }` → inserts into `reminders` table
- `POST { action: "schedule-followup", bookingId, followUpTime }` → inserts into `follow_ups` table
- `POST { action: "check-due" }` → queries due reminders → marks as sent

MVP: In-app only (no external channels).

---

### Component 5: Shared CORS & Auth Helpers

#### [NEW] [cors.ts](file:///e:/Ustad%20g/apps/supabase/functions/_shared/cors.ts)

Shared CORS headers and OPTIONS handler used by all functions.

#### [NEW] [auth.ts](file:///e:/Ustad%20g/apps/supabase/functions/_shared/auth.ts)

Shared JWT verification helper — creates Supabase client from request auth header.

---

## Open Questions

> [!IMPORTANT]
> **Import strategy**: The `packages/ai` files use `import { ChatGroq } from '@langchain/groq'` and other npm packages. In Deno Edge Functions, these need `npm:` prefixes. I have two approaches:
> 1. **Inline the logic** directly in Edge Functions (copy the relevant code) — simpler, no import issues
> 2. **Use `npm:` specifiers** and import from `packages/ai` — cleaner but may have bundling issues
> 
> I'll go with **Option 1 (inline)** for reliability since these are Deno Edge Functions and cross-package imports from a monorepo can be fragile. The AI package serves as the reference implementation.

---

## Verification Plan

### Automated Tests
After deployment, test with:
```bash
# Test orchestrate-service-request
curl -X POST https://brutkiwckykdryidkcop.supabase.co/functions/v1/orchestrate-service-request \
  -H "Authorization: Bearer <user_jwt>" \
  -H "Content-Type: application/json" \
  -d '{"rawInput": "Mujhe kal subah G-13 mein AC technician chahiye"}'

# Test google-maps
curl -X POST https://brutkiwckykdryidkcop.supabase.co/functions/v1/google-maps \
  -H "Authorization: Bearer <user_jwt>" \
  -H "Content-Type: application/json" \
  -d '{"action": "geocode", "area": "G-13", "city": "Islamabad"}'

# Test booking-actions
curl -X POST https://brutkiwckykdryidkcop.supabase.co/functions/v1/booking-actions \
  -H "Authorization: Bearer <user_jwt>" \
  -H "Content-Type: application/json" \
  -d '{"action": "create", "providerId": "...", "slotId": "...", "serviceType": "AC Technician", "date": "2026-05-18", "time": "09:00", "area": "G-13"}'
```

### Manual Verification
- Verify agent traces appear in `agent_traces` table after orchestration
- Verify booking code format `UG-YYYY-XXXXXX`
- Verify slot status changes from `available` to `booked`
- Verify reminder/follow-up records are created
