# Connect All Screens to Real Supabase Database

Replace all hardcoded/placeholder data in the mobile app with live Supabase queries and Edge Function calls.

## Current State

Every screen uses hardcoded `const` arrays (`DEMO_PROVIDERS`, `DEMO_BOOKINGS`, `CATEGORIES`, `TRACE_STEPS`, etc.) instead of real database queries. The backend is fully built:
- **Database**: 10 tables with schema, RLS, indexes, seed data (30 providers, 70 services, 600+ slots, 8 categories)
- **Edge Functions**: `orchestrate-service-request` (AI pipeline) and `booking-actions` (create/cancel/complete) are implemented
- **Auth + Profile**: Already wired to Supabase (`authStore.ts`, `auth.ts`, `profile.ts`)

## Summary of Changes

| Screen | Current | After |
|--------|---------|-------|
| **HomeScreen** | Hardcoded 8 categories + 3 demo providers | Fetch `service_categories` + top providers from DB |
| **BookingsScreen** | Hardcoded 3 demo bookings | Fetch user's bookings with provider join |
| **RequestSummaryScreen** | Hardcoded categories, no Edge Function call | Fetch categories from DB, call `orchestrate-service-request` |
| **AIChatScreen** | `setTimeout` fake AI response | Call `orchestrate-service-request` Edge Function |
| **ProviderMatchingScreen** | Hardcoded 3 providers | Receive ranked providers from AI pipeline via nav params |
| **ProviderDetailScreen** | Hardcoded CoolTech data | Fetch provider + services + slots from DB |
| **BookingConfirmationScreen** | Hardcoded booking code | Receive real booking data from `booking-actions` call |
| **BookingDetailScreen** | Hardcoded CoolTech data | Fetch booking by ID with provider join |
| **AgentTraceScreen** | Hardcoded 6 trace steps | Fetch `agent_traces` by session_id from DB |
| **ProviderPortalScreen** | Hardcoded stats | Fetch provider stats + bookings from DB |
| **ProfileScreen** | Already connected ✅ | No change needed |

---

## Proposed Changes

### Service Layer (New Files)

These are the missing services from `services/index.ts` TODOs.

#### [NEW] [categories.ts](file:///e:/Ustad%20g/apps/mobile/src/services/categories.ts)
- `getCategories()` → `supabase.from('service_categories').select('*').eq('is_active', true)`
- Cache results locally (categories rarely change)

#### [NEW] [providers.ts](file:///e:/Ustad%20g/apps/mobile/src/services/providers.ts)
- `getTopProviders(limit)` → top providers ordered by `trust_score DESC`
- `getProviderById(id)` → single provider with services + slots joins
- `getProviderServices(providerId)` → `provider_services` for a provider
- `getProviderSlots(providerId, date)` → available slots for a date

#### [NEW] [bookings.ts](file:///e:/Ustad%20g/apps/mobile/src/services/bookings.ts)
- `getUserBookings(userId, status?)` → bookings with provider name join
- `getBookingById(bookingId)` → single booking with provider join
- `createBooking(params)` → call `booking-actions` Edge Function (`action: 'create'`)
- `cancelBooking(bookingId)` → call `booking-actions` Edge Function (`action: 'cancel'`)

#### [NEW] [agent.ts](file:///e:/Ustad%20g/apps/mobile/src/services/agent.ts)
- `orchestrateRequest(rawInput, location?)` → call `orchestrate-service-request` Edge Function
- `getAgentTraces(sessionId)` → fetch from `agent_traces` table by session_id

#### [MODIFY] [index.ts](file:///e:/Ustad%20g/apps/mobile/src/services/index.ts)
- Export all new services

---

### Screen Changes

#### [MODIFY] [HomeScreen.tsx](file:///e:/Ustad%20g/apps/mobile/src/screens/HomeScreen.tsx)
- Replace `CATEGORIES` const with `useEffect` → `getCategories()`
- Replace `DEMO_PROVIDERS` const with `useEffect` → `getTopProviders(5)`
- Add loading skeleton states
- Pass provider ID to `ProviderDetailScreen` via router params

#### [MODIFY] [BookingsScreen.tsx](file:///e:/Ustad%20g/apps/mobile/src/screens/BookingsScreen.tsx)
- Replace `DEMO_BOOKINGS` with `useEffect` → `getUserBookings(userId)`
- Filter by tab (confirmed/completed/cancelled) client-side or server-side
- Pass booking ID to detail screen via router params

#### [MODIFY] [RequestSummaryScreen.tsx](file:///e:/Ustad%20g/apps/mobile/src/screens/RequestSummaryScreen.tsx)
- Fetch categories from DB instead of hardcoded array
- On "Find Providers" press: call `orchestrateRequest()` Edge Function
- Navigate to `ProviderMatchingScreen` with result data (ranked providers, session ID)
- Add loading state during API call

#### [MODIFY] [AIChatScreen.tsx](file:///e:/Ustad%20g/apps/mobile/src/screens/AIChatScreen.tsx)
- Replace `setTimeout` fake response with real `orchestrateRequest()` call
- Parse response status: `completed` → show providers, `clarification_needed` → show question
- Navigate to `ProviderMatchingScreen` when providers found

#### [MODIFY] [ProviderMatchingScreen.tsx](file:///e:/Ustad%20g/apps/mobile/src/screens/ProviderMatchingScreen.tsx)
- Receive ranked providers from route params (passed from AI chat or request summary)
- Pass selected provider ID to `ProviderDetailScreen`

#### [MODIFY] [ProviderDetailScreen.tsx](file:///e:/Ustad%20g/apps/mobile/src/screens/ProviderDetailScreen.tsx)
- Receive provider ID from route params
- Fetch provider details, services, and available slots from DB
- On "Book" press: call `createBooking()` Edge Function
- Navigate to `BookingConfirmationScreen` with real booking data

#### [MODIFY] [BookingConfirmationScreen.tsx](file:///e:/Ustad%20g/apps/mobile/src/screens/BookingConfirmationScreen.tsx)
- Receive booking data from route params (booking code, provider name, date, time, etc.)
- Display real confirmation data instead of hardcoded values

#### [MODIFY] [BookingDetailScreen.tsx](file:///e:/Ustad%20g/apps/mobile/src/screens/BookingDetailScreen.tsx)
- Receive booking ID from route params
- Fetch booking details with provider join from DB
- Wire "Cancel Booking" to real `cancelBooking()` call

#### [MODIFY] [AgentTraceScreen.tsx](file:///e:/Ustad%20g/apps/mobile/src/screens/AgentTraceScreen.tsx)
- Receive session ID from route params
- Fetch traces from `agent_traces` table by session_id
- Display real trace timeline instead of hardcoded steps

#### [MODIFY] [ProviderPortalScreen.tsx](file:///e:/Ustad%20g/apps/mobile/src/screens/ProviderPortalScreen.tsx)
- Fetch provider record linked to current user (`providers.user_id = auth.uid()`)
- Fetch upcoming bookings assigned to the provider
- Display real stats (rating, trust score, completed jobs)

---

### Navigation / Routing

#### [MODIFY] Route files in `app/`
- Add route param support to modal screens (`provider-detail.tsx`, `booking-detail.tsx`, `agent-trace.tsx`, `booking-confirmation.tsx`, `provider-matching.tsx`)
- Use `useLocalSearchParams()` to receive IDs and data

---

### Data Seeding

> [!IMPORTANT]  
> Before testing, we need to ensure the seed data is loaded in the remote Supabase database. I will run the seed SQL against the remote DB using Supabase CLI or the SQL Editor.

---

## Open Questions

> [!IMPORTANT]
> **Has the seed data (categories, providers, services, slots) been loaded into your remote Supabase database?** If not, I'll run the seed SQL files (`seed_data.sql` + `seed_services_slots.sql`) against the remote DB. This is required for all screens to show real data.

> [!NOTE]
> The Edge Functions (`orchestrate-service-request`, `booking-actions`) — are these deployed to Supabase already? The AI chat and booking flow depend on them being live. If not deployed, the chat screen will fallback to a graceful error message.

---

## Verification Plan

### Automated Tests
- Run `npx expo start` and verify each screen loads real data
- Navigate through the full demo flow: Home → Request → AI Chat → Provider Matching → Provider Detail → Book → Confirmation → Agent Trace

### Manual Verification
1. **Home Screen**: Shows categories + top providers from DB
2. **Bookings Screen**: Shows user's actual bookings (or empty state for new users)
3. **AI Chat**: Sends request to Edge Function, receives ranked providers
4. **Provider Detail**: Shows real provider info, services, slots
5. **Booking Flow**: Creates real booking in DB, shows real confirmation code
6. **Agent Trace**: Shows real AI pipeline trace steps from DB
7. **Profile Screen**: Already connected ✅
