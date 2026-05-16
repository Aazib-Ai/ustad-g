# Ustad G — Master Product & Engineering Plan

---

## 1. Product Overview

**Name:** Ustad G  
**Tagline:** Trusted Ustads For Every Home Need  
**Type:** Agentic AI Service Orchestration Platform  
**Market:** Informal economy — Pakistan (Islamabad/Rawalpindi first)

### Problem
Finding trusted local service providers relies on word-of-mouth with zero transparency, no verification, and no reliable booking.

### Solution
A mobile-first app where users describe needs in natural language (Roman Urdu/English). An agentic AI workflow autonomously handles intent → location → discovery → ranking → booking → follow-up with full trace visibility.

### Core Demo Flow
```
Input:  "Mujhe kal subah G-13 mein AC technician chahiye"
→ Service: AC Technician | Location: G-13 | Time: Tomorrow Morning
→ Provider: CoolTech AC Services (Trust: 98, 0.6km, 4.9★)
→ Booking: Confirmed 9:00 AM | Reminder: 8:30 AM | Trace: 6 steps
```

---

## 2. MVP Scope

| # | Feature | Description |
|---|---------|-------------|
| 1 | Auth | Email/password via Supabase Auth |
| 2 | Home | NL input bar + category grid |
| 3 | AI Chat | Text chat with workflow responses |
| 4 | Intent Parsing | Groq extracts service/location/time/language |
| 5 | Location Resolution | Google Geocoding |
| 6 | Provider Discovery | Supabase query by area + category |
| 7 | Distance Calc | Google Distance Matrix / Haversine fallback |
| 8 | Ranking | Deterministic scoring formula |
| 9 | Provider Matching | Ranked cards with trust scores |
| 10 | Booking | Create record, update slot, generate code |
| 11 | Confirmation | Success screen |
| 12 | Bookings List | Upcoming/completed/cancelled |
| 13 | Agent Trace | Timeline of workflow steps |
| 14 | Profile | Basic user profile |
| 15 | Seed Data | Pre-populated demo providers |

**MVP Exclusions:** Voice I/O, push notifications, payments, provider app, admin dashboard, multi-city.

---

## 3. Production Scope

**Phase 2 — Enhanced UX:** Voice input/output, NVIDIA NIM explanations, push reminders, reviews, saved locations, booking cancel/reschedule, multi-language toggle.

**Phase 3 — Provider Side:** Provider registration, dashboard, availability management, real-time notifications, earnings.

**Phase 4 — Platform Scale:** Admin dashboard, payments (JazzCash/Easypaisa), WhatsApp/SMS, multi-city, RAG Q&A, analytics, verification workflow, disputes, promotions.

---

## 4. User Roles

| Role | Permissions |
|------|-------------|
| **Customer** | Browse, search, book, review, view own bookings/traces |
| **Provider** | View assigned bookings, manage availability, update profile |
| **Admin** | Full CRUD on all tables |
| **Guest** | View home, browse categories (no booking) |

---

## 5. Main User Journeys

### Journey 1: Natural Language Booking (Primary)
```
Home → Type request → Edge Function → LangGraph workflow →
Intent Parse → Location Resolve → Provider Search → Distance Calc →
Rank → Matching Screen → Select Provider → Book → Confirmation → Trace
```

### Journey 2: Category Browse
```
Home → Tap category → Pre-filled request → AI workflow → Matching → Booking
```

### Journey 3: Chat Interaction
```
Chat tab → Multi-turn dialogue → Clarification if needed → Booking
```

### Journey 4: Booking Management
```
Bookings tab → View list → Tap booking → Details → View trace
```

---

## 6. Mobile Screen Map

| # | Screen | Purpose |
|---|--------|---------|
| 1 | Splash | Brand intro |
| 2 | Onboarding | 2-3 intro slides |
| 3 | Login / Register | Auth screens |
| 4 | **Home** (tab) | Request bar + categories + nearby providers |
| 5 | **Bookings** (tab) | Upcoming/Completed/Cancelled tabs |
| 6 | **Chat** (tab) | AI conversation |
| 7 | **Profile** (tab) | User info + settings |
| 8 | Request Summary | Parsed intent review |
| 9 | Provider Matching | Ranked provider cards |
| 10 | Provider Detail | Full profile + booking controls |
| 11 | Booking Confirmation | Success state |
| 12 | Agent Trace | Step-by-step timeline |
| 13 | Booking Detail | Single booking info |

### Expo Router Structure
```
app/
├── _layout.tsx
├── index.tsx (splash)
├── onboarding.tsx
├── (auth)/ { login, register }
├── (tabs)/ { home, bookings, chat, profile }
├── request-summary.tsx
├── provider-matching.tsx
├── provider-detail.tsx
├── booking-confirmation.tsx
├── booking-detail.tsx
├── agent-trace.tsx
└── settings.tsx
```

---

## 7. Supabase Database Plan

### Tables & Key Columns

**profiles** — id (PK→auth.users), email, full_name, phone, role, avatar_url, preferred_language, default_location (jsonb)

**service_categories** — id, name, name_ur, slug (unique), icon, description, is_active, display_order

**providers** — id, user_id (FK→profiles), business_name, owner_name, phone, area, city, latitude, longitude, rating, total_reviews, completed_jobs, is_verified, trust_score, bio

**provider_services** — id, provider_id (FK), category_id (FK), service_name, price_min, price_max, duration_minutes

**availability_slots** — id, provider_id (FK), date, start_time, end_time, status ('available'/'booked'/'blocked')

**bookings** — id, booking_code (UG-YYYY-XXXXXX), customer_id (FK), provider_id (FK), category_id (FK), service_name, slot_id (FK), scheduled_date, scheduled_time, location_text, location_lat/lng, estimated_price, status, session_id

**reminders** — id, booking_id (FK), user_id (FK), remind_at, channel ('in_app'), status, message

**follow_ups** — id, booking_id (FK), type, scheduled_at, status, message

**agent_traces** — id, session_id, booking_id (FK), user_id (FK), agent_name, node_name, step_order, action, input_summary, output_summary, decision_reason, tool_used, status, duration_ms

**reviews** — id, booking_id (FK unique), customer_id, provider_id, rating (1-5), comment

**chat_messages** — id, session_id, user_id (FK), role, content, metadata (jsonb)

### Key Indexes
```sql
idx_providers_area_city ON providers(area, city)
idx_availability_provider_date ON availability_slots(provider_id, date, status)
idx_bookings_customer ON bookings(customer_id)
idx_bookings_provider ON bookings(provider_id)
idx_traces_session ON agent_traces(session_id)
idx_chat_session ON chat_messages(session_id)
```

### ER Summary
```
profiles ──1:N──▸ bookings (customer_id)
profiles ──1:1──▸ providers (user_id)
providers ──1:N──▸ provider_services ──N:1──▸ service_categories
providers ──1:N──▸ availability_slots
providers ──1:N──▸ bookings (provider_id)
bookings ──1:N──▸ reminders, follow_ups, agent_traces
bookings ──1:1──▸ reviews
```

---

## 8. LangGraph Agent Workflow

### Graph Architecture

```
┌─────────────────────────────────────────────────────┐
│                  UstadG Agent Graph                  │
│                                                     │
│  START                                              │
│    │                                                │
│    ▼                                                │
│  ┌──────────────────────┐                           │
│  │ intentUnderstandingNode │──── Groq LLM           │
│  └──────────┬───────────┘                           │
│             │                                       │
│        ┌────┴────┐                                  │
│        │ missing? │                                 │
│        └────┬────┘                                  │
│         yes │    no                                 │
│    ┌────────┘    └─────────┐                        │
│    ▼                       ▼                        │
│  ┌─────────────┐   ┌───────────────────┐            │
│  │clarification│   │locationResolution │── Geocoding│
│  │    Node     │   └────────┬──────────┘            │
│  └──────┬──────┘            ▼                       │
│         │            ┌──────────────────┐           │
│     (back to         │providerDiscovery │── Supabase│
│      START)          └────────┬─────────┘           │
│                          ┌────┴────┐                │
│                          │ found?  │                │
│                          └────┬────┘                │
│                       no  │      yes                │
│                    ┌──────┘      └──────┐           │
│                    ▼                    ▼            │
│              ┌───────────┐  ┌────────────────────┐  │
│              │failureNode│  │distanceCalculation │  │
│              └───────────┘  └────────┬───────────┘  │
│                                      ▼              │
│                              ┌─────────────┐       │
│                              │ rankingNode  │       │
│                              └──────┬──────┘       │
│                                     ▼              │
│                              ┌─────────────┐       │
│                              │ bookingNode  │       │
│                              └──────┬──────┘       │
│                                     ▼              │
│                              ┌──────────────┐      │
│                              │ followUpNode  │      │
│                              └──────┬───────┘      │
│                                     ▼              │
│                              ┌────────────────┐    │
│                              │traceLoggerNode │    │
│                              └──────┬─────────┘   │
│                                     ▼              │
│                                    END             │
└─────────────────────────────────────────────────────┘
```

### Graph State Shape (TypeScript)
```typescript
interface AgentState {
  userId: string;
  sessionId: string;
  rawInput: string;
  language: 'en' | 'ur' | 'roman_urdu';
  serviceType: string | null;
  locationText: string | null;
  city: string | null;
  area: string | null;
  latitude: number | null;
  longitude: number | null;
  requestedDate: string | null;
  requestedTime: string | null;
  normalizedSlot: string | null;
  urgency: 'low' | 'normal' | 'urgent';
  missingFields: string[];
  providers: Provider[];
  rankedProviders: RankedProvider[];
  selectedProvider: RankedProvider | null;
  booking: Booking | null;
  followUp: FollowUp | null;
  traceLogs: TraceLog[];
  status: 'processing' | 'clarification_needed' | 'completed' | 'failed';
  clarificationQuestion: string | null;
  errors: string[];
}
```

### Node Descriptions

| Node | LLM | Tool | Purpose |
|------|-----|------|---------|
| intentUnderstanding | Groq | — | Parse service, location, time, language from NL input |
| clarification | Groq | — | Generate follow-up question for missing fields |
| locationResolution | — | Google Geocoding | Convert area name to lat/lng |
| providerDiscovery | — | Supabase | Query providers by category + area |
| distanceCalculation | — | Google Distance Matrix | Calculate distances user↔providers |
| ranking | — | Deterministic | Score: rating×0.30 + distance×0.25 + availability×0.25 + jobs×0.10 + verified×0.10 |
| booking | — | Supabase | Create booking, update slot, generate code |
| followUp | NVIDIA NIM | Supabase | Create reminder + follow-up records |
| traceLogger | — | Supabase | Persist all trace logs |
| failure | Groq | — | Generate friendly error + suggestions |

### Conditional Routing Logic
```
After intentUnderstanding:
  → missingFields.length > 0 ? clarificationNode : locationResolutionNode

After providerDiscovery:
  → providers.length === 0 ? failureNode : distanceCalculationNode

After booking:
  → booking failed ? failureNode : followUpNode
```

---

## 9. Google Maps Integration Plan

### APIs Used

| API | Purpose | Called From |
|-----|---------|-------------|
| Places Autocomplete | Location search suggestions | Mobile (restricted key) |
| Geocoding | Area name → lat/lng | Edge Function (server key) |
| Reverse Geocoding | lat/lng → readable address | Edge Function |
| Distance Matrix | Calculate provider distances | Edge Function |
| Maps SDK | Display map on screens | Mobile (restricted key) |
| Current Location | Get user's GPS position | Mobile (expo-location) |

### Integration Architecture
```
Mobile App                        Edge Function
─────────                         ─────────────
Places Autocomplete ◄── restricted key
Maps SDK display    ◄── restricted key
expo-location       ◄── device GPS
                                  Geocoding      ◄── server key
                                  Distance Matrix◄── server key
                                  Reverse Geocode◄── server key
```

### Key Restrictions
- Mobile key: restricted to Android app package + iOS bundle ID
- Server key: restricted to Supabase Edge Function IPs
- Billing alerts configured at $50/month threshold

### Fallback Strategy
| Failure | Fallback |
|---------|----------|
| Geocoding fails | Lookup from local area→coords table for known Islamabad sectors |
| Distance Matrix fails | Haversine formula calculation |
| Places Autocomplete fails | Local area list dropdown |
| Maps SDK fails | Text-only location display |

---

## 10. Security Architecture

### Principle: Defense in Depth

```
┌─────────────────────────────────┐
│          Mobile App             │
│  • Supabase Anon Key only      │
│  • No server secrets           │
│  • Input validation            │
│  • Secure token storage        │
└────────────┬────────────────────┘
             │ HTTPS
┌────────────▼────────────────────┐
│       Supabase Auth             │
│  • JWT verification             │
│  • Session management           │
│  • Role in JWT claims           │
└────────────┬────────────────────┘
             │
┌────────────▼────────────────────┐
│    Row Level Security (RLS)     │
│  • Every table has RLS enabled  │
│  • Policies per role            │
│  • No public write access       │
└────────────┬────────────────────┘
             │
┌────────────▼────────────────────┐
│     Supabase Edge Functions     │
│  • Validate JWT                 │
│  • Rate limiting                │
│  • Input sanitization           │
│  • All LLM calls here           │
│  • All Maps server calls here   │
│  • Service role key server-only │
└─────────────────────────────────┘
```

### RLS Policy Summary

| Table | Customer | Provider | Admin |
|-------|----------|----------|-------|
| profiles | Own row R/W | Own row R/W | All R/W |
| providers | Read active | Own row R/W | All R/W |
| service_categories | Read all | Read all | All R/W |
| bookings | Own bookings R | Assigned bookings R | All R/W |
| availability_slots | Read available | Own slots R/W | All R/W |
| agent_traces | Own traces R | — | All R/W |
| reviews | Create after booking | Read own reviews | All R/W |

### Environment Variable Segregation

**Mobile (.env — EXPO_PUBLIC_ prefix):**
```
EXPO_PUBLIC_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY
EXPO_PUBLIC_GOOGLE_MAPS_KEY (restricted)
```

**Server (Supabase Edge Function secrets):**
```
SUPABASE_SERVICE_ROLE_KEY
GROQ_API_KEY
NVIDIA_NIM_API_KEY
GOOGLE_MAPS_SERVER_KEY
```

### Additional Security Measures
- Double-booking prevention via DB constraints + slot status check
- Agent trace sanitization — no secrets, tokens, or PII in logs
- Rate limiting on Edge Functions (10 requests/min per user)
- Input length limits (500 chars max for NL input)
- CORS configuration on Edge Functions

---

## 11. Scalability Architecture

### Current Architecture (MVP)
```
Mobile App → Supabase (Auth + DB + Edge Functions) → Groq/NVIDIA/Google
```

### Scaling Strategy

| Layer | MVP | Scale |
|-------|-----|-------|
| Database | Single Supabase project | Read replicas, connection pooling |
| Edge Functions | Per-request cold start | Warm instances, regional deploy |
| LLM Calls | Direct API | Queue-based with retry, caching common intents |
| Search | SQL WHERE queries | PostGIS spatial queries, full-text search |
| Caching | None | Redis for categories, popular areas, provider lists |
| CDN | Supabase Storage | CDN for static assets + images |
| Monitoring | Console logs | Structured logging, Sentry, uptime alerts |

### Performance Targets

| Metric | MVP Target | Production Target |
|--------|-----------|------------------|
| Intent parse | < 2s | < 1s |
| Full workflow | < 8s | < 5s |
| Screen load | < 1s | < 500ms |
| API response | < 3s | < 1.5s |

### Scaling Triggers
- **100+ daily users** → Add connection pooling, query optimization
- **1000+ providers** → Add PostGIS, spatial indexes
- **Multi-city** → Regional Edge Function deployment
- **10K+ daily requests** → LLM response caching, queue system

---

## 12. Testing Strategy

### Test Pyramid

```
         ╱  E2E Tests  ╲         ← 10% — Full demo flow
        ╱────────────────╲
       ╱ Integration Tests╲      ← 30% — Edge Function + DB + LLM
      ╱────────────────────╲
     ╱    Unit Tests        ╲    ← 60% — Parsing, ranking, utils
    ╱────────────────────────╲
```

### Unit Tests (Jest)

| Area | Test Cases |
|------|-----------|
| Intent Parsing | Roman Urdu input, English input, Urdu input, missing service, missing location, missing time, ambiguous input |
| Ranking Logic | Score calculation, tie-breaking, verified bonus, distance advantage, availability match |
| Booking Code | Format validation (UG-YYYY-XXXXXX), uniqueness |
| Time Normalization | "kal subah" → tomorrow 9:00, "aaj sham" → today 17:00 |
| Haversine | Distance calculation accuracy |

### Integration Tests

| Area | Test Cases |
|------|-----------|
| LangGraph Flow | Complete happy path, clarification loop, no-provider fallback |
| Supabase Queries | Provider discovery by area, slot availability check, booking creation |
| RLS Policies | Customer cannot access other's bookings, provider cannot access other's slots |
| LLM Fallback | Groq unavailable → deterministic parser, NVIDIA unavailable → Groq |
| Google Maps Fallback | API unavailable → local lookup table → Haversine |

### E2E Tests (Detox or Manual)

| # | Test | Steps |
|---|------|-------|
| 1 | Demo Flow | Type Roman Urdu request → See matching → Book → Confirm → Trace |
| 2 | Auth Flow | Register → Login → Access home → Logout |
| 3 | Category Flow | Tap category → See providers → Book |
| 4 | Chat Flow | Open chat → Type request → Receive response → Book |
| 5 | Booking Management | View bookings → Tap detail → View trace |
| 6 | Error States | No providers → See friendly message + suggestions |

### Mobile Test Checklist
- [ ] Auth: login, register, logout
- [ ] Home: request bar, categories, nearby providers
- [ ] Chat: send message, receive response, task cards
- [ ] Provider Matching: cards render, scores visible
- [ ] Booking: creation, confirmation screen, booking code
- [ ] Bookings List: tabs work, cards render
- [ ] Agent Trace: timeline renders, steps expandable
- [ ] Profile: info displays, settings accessible
- [ ] Error states: network, no providers, auth expired
- [ ] Loading states: skeleton screens show
- [ ] Safe area: no content under notch/nav bar

---

## 13. Deployment Strategy

### Environments

| Environment | Purpose | URL/Config |
|-------------|---------|-----------|
| Development | Local dev + testing | Local Expo Dev Server + Supabase local |
| Staging | Pre-release testing | Supabase staging project + Expo preview |
| Production | Live users | Supabase production + Expo/EAS Build |

### Deployment Pipeline

```
Code Push → GitHub → CI/CD (GitHub Actions)
                        │
           ┌────────────┼────────────┐
           ▼            ▼            ▼
       Lint/Type    Unit Tests   Integration Tests
           │            │            │
           └────────────┼────────────┘
                        ▼
                  Build Check (EAS)
                        │
              ┌─────────┼─────────┐
              ▼                   ▼
         Staging Deploy      Supabase Migrations
              │                   │
              ▼                   ▼
         Manual QA          Edge Function Deploy
              │
              ▼
       Production Release (EAS Submit)
```

### Mobile Build (EAS Build)

| Platform | Build Type | Distribution |
|----------|-----------|-------------|
| Android | APK / AAB | Google Play / Direct APK |
| iOS | IPA | TestFlight / App Store |

### Supabase Deployment
- **Database migrations** via `supabase db push` or migration files
- **Edge Functions** via `supabase functions deploy`
- **Seed data** via migration SQL files
- **RLS policies** versioned in migration files

### CI/CD Steps (GitHub Actions)
```yaml
1. Checkout code
2. Install dependencies
3. Run TypeScript checks
4. Run ESLint
5. Run unit tests
6. Run integration tests (against Supabase staging)
7. Build Expo app (EAS Build)
8. Deploy Edge Functions to staging
9. Run E2E smoke test
10. Manual approval gate
11. Deploy to production
```

### Rollback Strategy
- **Mobile:** OTA updates via EAS Update for JS changes; full rebuild for native changes
- **Edge Functions:** Redeploy previous version from git
- **Database:** Rollback migration scripts maintained

---

## 14. README Outline

```markdown
# Ustad G — Trusted Ustads For Every Home Need

## Overview
## Problem Statement
## Solution
## Demo
  - Main demo input + expected output
  - Screenshots / GIF

## Tech Stack
  - React Native Expo + TypeScript
  - Supabase (Auth, DB, Storage, Realtime, Edge Functions, RLS)
  - LangChain + LangGraph
  - Groq + NVIDIA NIM
  - Google Maps Platform

## Architecture
  - System diagram
  - Mobile → Supabase → Edge Functions → LLM/Maps

## Agentic Workflow
  - LangGraph pipeline diagram
  - Node descriptions
  - Ranking formula

## Database Schema
  - ER diagram
  - Table descriptions

## Security Model
  - RLS overview
  - Environment variable segregation
  - API key restrictions

## Getting Started
  ### Prerequisites
  ### Environment Variables
  ### Install Dependencies
  ### Run Locally
  ### Seed Database

## Project Structure
  - Folder tree

## Testing
  - Unit tests
  - Integration tests
  - E2E tests
  - Run commands

## Deployment
  - Supabase setup
  - EAS Build
  - Edge Function deployment

## Demo Script
  - Step-by-step demo walkthrough

## Limitations
  - MVP constraints
  - Known limitations

## Future Improvements
  - Voice, payments, multi-city, provider app

## Team
## License
```

---

## Implementation Order

> [!IMPORTANT]
> **Recommended build sequence for MVP:**

| Phase | Tasks | Duration |
|-------|-------|----------|
| **P0: Foundation** | Expo project init, folder structure, Supabase project, DB schema + migrations, RLS policies, seed data | 2-3 days |
| **P1: Auth + Navigation** | Supabase Auth, login/register screens, tab navigator, profile screen | 1-2 days |
| **P2: Home + Categories** | Home screen UI, category grid, request input bar, location selector | 1-2 days |
| **P3: Agent Workflow** | Edge Function skeleton, LangGraph graph, intent node (Groq), location node (Geocoding), discovery node (Supabase), distance node, ranking node | 3-4 days |
| **P4: Booking Flow** | Booking node, provider matching screen, provider detail, booking creation, confirmation screen | 2-3 days |
| **P5: Trace + Chat** | Agent trace screen, trace logging, AI chat screen, chat messages | 2-3 days |
| **P6: Polish** | Loading/error/empty states, animations, design system alignment, testing, seed data refinement | 2-3 days |

**Total estimated MVP timeline: 13-20 days**
