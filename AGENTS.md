# Ustad G — AGENTS.md

> This file governs all development decisions for the Ustad G project.
> Every contributor and AI agent must follow these rules without exception.

---

## 1. Product Identity

Build Ustad G as an **agentic AI service orchestration platform**, not a simple listing app.

Every user request must trigger a real multi-step AI workflow:

```
User Request → Intent Understanding → Location Resolution → Provider Discovery →
Distance Calculation → Provider Ranking → Booking Creation → Follow-Up Scheduling →
Agent Trace Logging
```

If the app does not orchestrate this workflow end-to-end, it is incomplete.

---

## 2. Tech Stack

Use only this stack unless there is a strong, documented reason to deviate.

| Layer | Technology |
|-------|-----------|
| Mobile App | React Native Expo + TypeScript |
| Auth | Supabase Auth |
| Database | Supabase PostgreSQL |
| Storage | Supabase Storage |
| Realtime | Supabase Realtime |
| Server Functions | Supabase Edge Functions (Deno) |
| Security | Supabase Row Level Security |
| LLM Calls & Tools | LangChain |
| Agent Orchestration | LangGraph |
| Fast Intent & Chat | Groq |
| Advanced Reasoning | NVIDIA NIM |
| Location & Maps | Google Maps Platform |

---

## 3. LLM Provider Rules

**Groq** is used for:
- Fast intent parsing from Roman Urdu, Urdu, and English
- Chat interaction and low-latency responses
- Clarification question generation

**NVIDIA NIM** is used for:
- Recommendation explanation and ranking reasoning
- Follow-up message generation
- Advanced multi-step reasoning
- Future RAG compatibility

**Fallback order:**
- NVIDIA NIM → Groq → deterministic template
- Groq → deterministic parser
- If all LLMs fail, the app must still return a safe, usable response using fallback logic.

---

## 4. LangChain Rules

Use LangChain for:
- Prompt templates
- LLM calls (Groq and NVIDIA NIM)
- Structured output parsing (Zod schemas)
- Tool wrappers for Google Maps, Supabase, and ranking
- Input validation before LLM calls
- Output validation after LLM calls

**Never return raw, unvalidated LLM output to the mobile app.**

All LLM outputs must be parsed, validated, sanitized, and converted into structured data before reaching the client.

---

## 5. LangGraph Rules

Use LangGraph for agentic workflow orchestration.

### Required Nodes

| Node | Purpose |
|------|---------|
| `intentUnderstandingNode` | Parse service, location, time, language via Groq |
| `locationResolutionNode` | Resolve area to coordinates via Google Geocoding |
| `providerDiscoveryNode` | Query Supabase for matching providers |
| `distanceCalculationNode` | Calculate distances via Google Distance Matrix |
| `rankingNode` | Deterministic scoring formula |
| `bookingNode` | Create booking, update slot, generate booking code |
| `followUpNode` | Create reminder and follow-up records |
| `traceLoggerNode` | Persist all trace logs to database |
| `clarificationNode` | Ask follow-up questions for missing fields |
| `failureNode` | Generate friendly error with suggestions |

### Graph State

The graph state must include at minimum:
```
userId, sessionId, rawInput, language, serviceType, locationText,
city, area, latitude, longitude, requestedDate, requestedTime,
normalizedSlot, urgency, missingFields, providers, rankedProviders,
selectedProvider, booking, followUp, traceLogs, status,
clarificationQuestion, errors
```

### Conditional Routing

- Missing service type → clarification
- Missing location → clarification
- Missing time → suggest available slots
- Providers found → continue to ranking
- No providers found → suggest alternative area, time, or service
- Booking fails → show safe fallback
- Every step must be logged regardless of outcome

---

## 6. Google Maps Integration

Use Google Maps Platform for:
- Places Autocomplete (location search)
- Geocoding (area name → lat/lng)
- Reverse Geocoding (lat/lng → address)
- Distance Matrix (provider distances)
- Maps SDK (map display)
- Current Location (via expo-location)

### Rules

- Server-side calls (Geocoding, Distance Matrix) use server-restricted API keys inside Edge Functions only.
- Mobile-side calls (Places Autocomplete, Maps SDK) use platform-restricted keys only.
- Never expose unrestricted Google API keys.
- If Geocoding fails → use local area lookup table for known Islamabad sectors.
- If Distance Matrix fails → use Haversine distance calculation.
- If Places Autocomplete fails → show local area list dropdown.

---

## 7. Security — API Keys & Secrets

### Never expose secret keys in the mobile app.

**Allowed in mobile app (EXPO_PUBLIC_ prefix only):**
```
EXPO_PUBLIC_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY
EXPO_PUBLIC_GOOGLE_MAPS_KEY (platform-restricted)
EXPO_PUBLIC_APP_ENV
```

**Server-only (Supabase Edge Function secrets):**
```
SUPABASE_SERVICE_ROLE_KEY
GROQ_API_KEY
GROQ_MODEL
NVIDIA_NIM_API_KEY
NVIDIA_NIM_BASE_URL
NVIDIA_NIM_MODEL
GOOGLE_MAPS_SERVER_KEY
GOOGLE_GEOCODING_API_KEY
GOOGLE_DISTANCE_MATRIX_API_KEY
```

### Enforcement

- Never hardcode secrets in source code.
- Never commit `.env` files. Always use `.env.example`.
- Never expose service role key, Groq key, NVIDIA key, or Google server key in the mobile app.
- All sensitive operations must run inside Supabase Edge Functions.
- The mobile app may only call: Supabase Auth, Supabase DB (with RLS), and Supabase Edge Functions.

---

## 8. Security — Row Level Security

**Enable Row Level Security on every production table.**

### Required Tables with RLS

```
profiles, service_categories, providers, provider_services,
availability_slots, bookings, reminders, follow_ups,
agent_traces, reviews, chat_messages
```

### Policy Rules

| Rule | Enforcement |
|------|------------|
| Users can only read/update their own profile | RLS on `profiles` |
| Customers can only view their own bookings | RLS on `bookings` |
| Providers can only view bookings assigned to them | RLS on `bookings` |
| Providers can only update their own availability | RLS on `availability_slots` |
| Admin can manage all records | RLS with admin role check |
| Public write access is forbidden on all tables | No INSERT without auth |
| Agent traces visible only to relevant users | RLS on `agent_traces` |
| Reviews only created by customers after completed bookings | RLS + status check on `reviews` |

**Never rely solely on frontend checks. Security must be enforced at the database level.**

---

## 9. Security — Data Privacy

- Do not store unnecessary personal data.
- Never log: API keys, access tokens, refresh tokens, full phone numbers (if not needed), private auth session data.
- Agent trace logs must be sanitized before saving.
- Traces may store: parsed service type, general location area, selected provider, tool used, decision reason, status, timestamp.
- Traces must not store: secrets, raw auth tokens, private credentials, sensitive personal details.

---

## 10. Provider Ranking

Ranking must be **deterministic**. The LLM does not decide scores.

### Scoring Formula

```
Final Score =
  rating_score       × 0.30 +
  distance_score     × 0.25 +
  availability_score × 0.25 +
  completed_jobs     × 0.10 +
  verification_score × 0.10
```

### Rules

- Available providers rank above unavailable ones.
- Same-area providers get a distance advantage.
- Exact slot match gets an availability advantage.
- Verified providers get a bonus.
- More completed jobs improve trust.
- Higher rating improves score.
- The LLM may explain the ranking result, but must never invent or override scores.

---

## 11. Booking Rules

**Every booking must create a real database state change.**

### Booking Creation Must

1. Validate authenticated user
2. Validate provider exists and is active
3. Validate requested slot is available
4. Prevent double booking (check slot status)
5. Create booking record in `bookings` table
6. Update slot status to `'booked'` in `availability_slots`
7. Generate booking code (format: `UG-YYYY-XXXXXX`)
8. Create confirmation message
9. Log booking trace in `agent_traces`

**Never trust client-provided provider or slot data. Always verify server-side.**

---

## 12. Follow-Up & Reminder Rules

After booking confirmation, create:
- Reminder record in `reminders` table
- Follow-up record in `follow_ups` table
- Agent trace log entry

**MVP:** In-app reminder only.

**Production adapters (future):** Push notification, WhatsApp, SMS, Email.

Do not send real external messages unless explicitly configured.

---

## 13. Agent Trace Rules

**Every agent decision must be logged.**

### Required Trace Fields

```
session_id, booking_id, user_id, agent_name, node_name,
step_order, action, input_summary, output_summary,
decision_reason, tool_used, status, duration_ms, created_at
```

### Trace Requirements

- Human-readable
- Structured JSON
- Sanitized (no secrets or PII)
- Useful for demo presentation
- Useful for debugging

### Trace Timeline (visible on Agent Trace screen)

```
1. Intent Parsed
2. Location Resolved
3. Providers Found
4. Ranked Options
5. Booking Created
6. Reminder Scheduled
```

---

## 14. Input Validation

Validate all user input at every layer:

- **Mobile app:** Basic validation before sending (length, empty check)
- **Edge Function:** Full validation (type, length, format, sanitization)
- **Database:** Constraints, NOT NULL, CHECK, UNIQUE where applicable

### Specific Rules

- Natural language input: max 500 characters
- Names: max 100 characters
- Phone: validated format
- Location text: max 200 characters
- Rating: integer 1-5
- Booking code: validated format `UG-YYYY-XXXXXX`
- Reject any input containing potential injection patterns

---

## 15. UI Design Rules

### Style

- Apple-style, modern, minimal, premium
- Warm cream backgrounds (`#F7F4EC`)
- White rounded cards (`#FFFFFF`)
- Black primary text and CTAs (`#0B0B0B`)
- Parrot-yellow accents (`#DFFF00`)
- Clean typography (Inter or Plus Jakarta Sans)
- Generous spacing, large touch targets (44px+)
- Rounded corners (16-22px for cards)

### Avoid

- Blue AI theme
- Neon or sci-fi visuals
- Harsh gradients
- Complex dashboards
- Cluttered screens
- Generic SaaS templates
- Too much text on one screen

### AI should feel quietly integrated — through chat, smart booking, trust scores, and trace timeline — not through flashy AI visuals.

---

## 16. Mobile App Architecture

### Folder Structure

```
app/                    # Expo Router screens
components/             # Reusable UI components
  ui/                   # Base components (Button, Card, Input)
  features/             # Feature components (ProviderCard, BookingCard)
hooks/                  # Custom React hooks
services/               # API service layer (Supabase, Edge Function calls)
stores/                 # State management (Zustand or Context)
utils/                  # Utility functions
types/                  # TypeScript type definitions
constants/              # App constants, theme, config
assets/                 # Images, fonts, icons
```

### Rules

- Use TypeScript strictly. No `any` types without justification.
- Use reusable components. Do not duplicate UI logic across screens.
- Keep screens thin — business logic in hooks and services.
- Use clean imports with path aliases (`@/components`, `@/services`).

---

## 17. State Management

### Required States for Every Screen

| State | Implementation |
|-------|---------------|
| **Loading** | Skeleton screens or spinners while data loads |
| **Error** | Friendly message + suggested action + retry button |
| **Empty** | Illustration + helpful text when no data exists |
| **Success** | Confirmation with clear next action |
| **Retry** | Retry button on recoverable errors |

### Rules

- Never show raw error messages or stack traces to users.
- Always show a loading state during API calls.
- Always handle network errors gracefully.
- Use optimistic UI updates where appropriate.
- Memoize expensive components (provider cards, booking lists).

---

## 18. Error Handling

Handle these cases explicitly:

| Error | Response |
|-------|----------|
| Missing service type | Clarification question |
| Missing location | Clarification question |
| Missing time | Suggest available slots |
| Unknown area | Suggest known areas |
| No providers found | Suggest alternative service/area/time |
| Provider unavailable | Show next best option |
| Slot already booked | Show alternative slots |
| Network error | Retry button + offline message |
| Auth expired | Redirect to login |
| Groq unavailable | Use deterministic parser fallback |
| NVIDIA NIM unavailable | Use Groq fallback |
| Google Maps unavailable | Use local lookup + Haversine |
| Booking creation fails | Show error + retry |
| RLS permission error | Show access denied message |

---

## 19. Performance Rules

### Mobile

- Avoid unnecessary re-renders.
- Memoize provider and booking cards.
- Lazy-load heavy screens.
- Use pagination for lists.
- Use skeleton loading screens.
- Never block UI during AI workflow calls.

### Supabase

- Select only required columns in queries.
- Use database indexes on frequently queried columns.
- Paginate provider and booking queries.
- Avoid unnecessary Realtime subscriptions.
- Cache service categories locally.

### Edge Functions

- Add timeout handling (max 25s per function).
- Add fallback behavior for every external call.
- Log performance timing per LangGraph node.
- Return partial safe results when possible.

---

## 20. Testing Rules

### Required Tests

**Backend / Logic:**
- Intent parsing: Roman Urdu, English, Urdu
- Missing field detection (service, location, time)
- Provider discovery query
- Ranking formula correctness
- Booking creation + double booking prevention
- Follow-up and reminder creation
- Agent trace logging
- LLM fallback chains

**Database:**
- RLS policy enforcement per role
- Constraint validation (unique booking code, valid rating range)

**Mobile / User Flows:**
- Auth flow (login, register, logout)
- Home request flow
- AI chat flow
- Provider matching display
- Booking confirmation
- Agent trace timeline
- Bookings list (tabs)
- Profile screen
- Error states render correctly
- Loading states render correctly

---

## 21. Documentation Rules

### Required Documentation Files

| File | Purpose |
|------|---------|
| `README.md` | Project overview, setup, architecture, demo flow |
| `AGENTS.md` | Development rules (this file) |
| `IMPLEMENTATION_PLAN.md` | Product and engineering plan |
| `SECURITY.md` | Security model, RLS, key management |
| `DEPLOYMENT.md` | Deployment guide for all environments |
| `TESTING.md` | Test strategy, commands, coverage |
| `ARCHITECTURE.md` | System architecture and data flow |
| `DEMO_SCRIPT.md` | Step-by-step demo walkthrough |
| `design.md` | UI design system and specifications |
| `rules.md` | Detailed development rules |

---

## 22. Git & Code Quality

- Use meaningful commit messages.
- Never commit `.env`, `node_modules`, or build artifacts.
- Keep `.env.example` updated with all required variables.
- Use ESLint and Prettier for consistent code style.
- Use TypeScript strict mode.
- Review all Edge Function code for secret exposure before committing.

---

## 23. Demo Readiness

The primary demo flow must work flawlessly before adding any new features:

```
User enters:  "Mujhe kal subah G-13 mein AC technician chahiye"
App extracts: AC Technician | G-13, Islamabad | Tomorrow Morning | Roman Urdu
App matches:  CoolTech AC Services (Trust: 98/100, 0.6km, 4.9★)
App books:    Tomorrow 9:00 AM (Code: UG-2026-001234)
App reminds:  8:30 AM tomorrow
App shows:    6-step agent trace timeline
```

**Do not add new features until this flow is stable and demo-ready.**

---

## 24. Final Principle

> **Ustad G is a premium, mobile-first, agentic AI service orchestration app for trusted local services.**

It must never be reduced to:
- A simple provider listing app
- A generic chatbot
- A complex admin dashboard
- A futuristic AI toy

Every feature, every screen, and every line of code must serve the goal of connecting users to trusted local service providers through intelligent, transparent, agentic AI.
