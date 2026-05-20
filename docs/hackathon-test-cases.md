# Ustad G Hackathon Test Cases and Audit

Date: 2026-05-20
Scope: Major test coverage only, mapped from `docs/Ai service hackathon.pdf` Phase 36, Phase 40, Phase 41, and the final demo-readiness checklist.
Constraint followed: no product source, Edge Function, migration, package, or app behavior changes were made by this report.

## 1. Verification Commands Run

| Check | Command | Result | Notes |
|---|---|---:|---|
| Mobile TypeScript | `cd apps/mobile && npm run typecheck` | Pass | `tsc --noEmit` completed successfully. |
| Mobile lint | `cd apps/mobile && npm run lint` | Blocked | Script exists, but `eslint` is not installed. |
| Mobile test script | `cd apps/mobile && npm test` | Blocked | `package.json` has no `test` script. |
| Dependency audit | `cd apps/mobile && npm audit --audit-level=high` | Pass with warning | No high/critical findings. Four moderate `postcss` findings via Expo toolchain. |
| Expo Doctor | `cd apps/mobile && npx expo-doctor` | Fail | Direct packages: `@types/react-native`, `expo-modules-core`. Version mismatches: `react-native-webview`, React Navigation packages. |
| Expo dependency check | `cd apps/mobile && npx expo install --check` | Fail | Same package version mismatches as Expo Doctor. |
| Web bundle smoke | `cd apps/mobile && npx expo export --platform web --output-dir %TEMP%/ustadg-web-export` | Pass | Metro bundled 989 modules and exported web assets. |
| Supabase CLI checks | `supabase --version` | Blocked | Supabase CLI is not installed locally. |
| Deno Edge Function checks | `deno --version` | Blocked | Deno is not installed locally. |
| Secret file tracking | `git ls-files ".env*"` | Pass | Only `.env.example` is tracked. `.env` is ignored by `.gitignore`. |

## 2. Executable Logic Probes Run

These were run without creating project test files. They imported current TypeScript modules directly with Node and mocked missing Edge Function environment values.

| Probe | Expected | Result | Current finding |
|---|---|---:|---|
| Demo fallback parses AC service | `AC Technician` | Pass | Service is detected. |
| Demo fallback detects Roman Urdu | `roman_urdu` | Pass | Language is detected. |
| Demo fallback parses tomorrow morning | `tomorrow`, `morning` | Pass | Date and time are detected. |
| Demo fallback parses `G-13` area | `G-13` | Fail | Current deterministic parser returns `null`. |
| Demo fallback defaults demo city to Islamabad | `Islamabad` | Fail | Current deterministic parser returns `Lahore`. |
| English fallback parses plumber DHA evening | `Plumber`, `DHA Phase 5`, `evening` | Pass | English fallback works for this case. |
| Fallback geocode resolves `G-13, Islamabad` latitude | about `33.64` | Fail | Current local fallback returns Lahore latitude `31.5204`. |
| Fallback geocode resolves `G-13, Islamabad` longitude | about `72.96` | Fail | Current local fallback returns Lahore longitude `74.3587`. |
| Fallback geocode resolves `Gulberg, Lahore` | about `31.52` | Pass | Lahore local fallback works. |
| Haversine fallback returns short same-sector distance | under `0.3 km` | Pass | Distance fallback works. |
| Ranking places CoolTech first in demo scenario | `cooltech` first | Pass | Deterministic ranker works for supplied demo data. |
| Booking code regex accepts sample | `UG-2026-001234` | Pass | Shared regex accepts required format. |

## 3. Hackathon Requirement Audit

| Requirement area | Status | Evidence or blocker |
|---|---:|---|
| React Native Expo mobile app | Pass | `apps/mobile` app compiles and web export succeeds. |
| TypeScript strict mode | Pass | `apps/mobile/tsconfig.json` has `strict: true`; typecheck passes. |
| Supabase Auth and client | Partial | Mobile client exists and uses public env only; live auth flow was not run because no deployed/local Supabase target was verified here. |
| Supabase schema | Pass static | Core migrations exist for profiles, categories, providers, slots, bookings, reminders, follow-ups, traces, reviews. |
| RLS policies | Pass static | RLS enabled and forced for the required core tables; SQL policy execution not run because Supabase CLI is missing. |
| LangGraph orchestration package | Fail static | `packages/ai/langgraph/*` files are TODO placeholders. Edge Function has procedural orchestration, not real LangGraph graph compilation. |
| LangChain structured parsing | Partial | Zod parser files exist, but active `orchestrate-service-request` uses direct Groq fetch and manual normalization, not LangChain parser flow. |
| Groq intent parsing | Partial | Active Edge Function calls Groq when configured and has fallback. Fallback fails the exact `G-13, Islamabad` demo location. |
| NVIDIA NIM reasoning | Partial static | Client exists in `packages/ai`, but active orchestration/ranking response does not call NVIDIA NIM for explanation. |
| Google Maps geocoding/distance | Partial | Active Edge Function calls Google APIs if keys exist and has fallback. Fallback does not include Islamabad sectors. |
| Deterministic ranking | Pass | `rankProviders` uses fixed weights and test probe places CoolTech first with demo data. |
| Booking creates DB state | Partial | `booking-actions` inserts booking and updates slot. It does not create reminder/follow-up records in the same booking flow. |
| Double booking prevention | Partial | Slot status is checked before insert, then slot is updated after booking insert. Needs transaction/RPC or conditional update for full race safety. |
| Reminder and follow-up records | Partial | `notifications` Edge Function can create them, but mobile booking flow does not call it after booking. |
| Agent trace logging | Partial | Orchestration logs intent/location/discovery/distance/ranking; booking logs `bookingNode`; follow-up trace exists only if notifications function is called. DB schema lacks required `step_order`, `input_summary`, `output_summary`, `tool_used`, `duration_ms` columns. |
| Main demo provider seed | Partial | Seed comments expect CoolTech, but slot comments also mention "Lahore AC Masters"; static verification only. Live DB query not run. |
| AI Chat triggers workflow | Partial | `AIChatScreen` calls `orchestrate-service-request`; live Edge Function not run. |
| Voice Agent simulation | Static pass | Voice screen exists; live flow was not run. |
| No secret keys in mobile source | Pass static | Mobile env module accesses `EXPO_PUBLIC_*`; secret scan found server-only key names only in server/shared code and `.env.example` placeholders. |
| Loading/error/empty states | Partial | Common components and several screen states exist; full screen-by-screen UI pass not run. |
| Documentation | Partial | Required root docs exist, but `ARCHITECTURE.md` and `DEMO_SCRIPT.md` are not present at root. `docs/architecture.md` exists. |

## 4. Major Test Cases

### AI and Orchestration

| ID | Test case | Steps | Expected result | Status |
|---|---|---|---|---:|
| AI-01 | Demo Roman Urdu intent | Submit `Mujhe kal subah G-13 mein AC technician chahiye` through fallback/no-key mode. | Service `AC Technician`, area `G-13`, city `Islamabad`, date `tomorrow`, time `morning`, language `roman_urdu`. | Fail |
| AI-02 | Demo Groq intent | Submit same input with `GROQ_API_KEY` configured. | Same structured intent as AI-01, validated before client response. | Not run |
| AI-03 | English intent | Submit `Need a plumber in DHA tomorrow evening`. | Service, area, date/time, language are detected. | Pass probe |
| AI-04 | Urdu script intent | Submit an Urdu-script service request. | Language `ur`, required fields extracted or clarification returned. | Not run |
| AI-05 | Missing service clarification | Submit `Kal subah G-13 mein chahiye`. | Status `clarification_needed`, asks which service. | Not run |
| AI-06 | Missing location clarification | Submit `Mujhe kal subah AC technician chahiye`. | Status `clarification_needed`, asks area/location. | Not run |
| AI-07 | Missing time clarification | Submit `Mujhe G-13 mein AC technician chahiye`. | Status `clarification_needed` or slot suggestions. | Not run |
| AI-08 | Conversational message | Submit greeting or non-service message. | Status `conversation`, no provider booking mutation. | Not run |
| AI-09 | Provider discovery | Run orchestration for known service/area/date. | Supabase returns matching active providers only. | Not run |
| AI-10 | No providers found | Run orchestration for unavailable service/area. | Friendly failure with suggestions, no raw error. | Not run |
| AI-11 | Google geocode fallback | Disable Google key and resolve `G-13, Islamabad`. | Local Islamabad sector coordinates returned. | Fail |
| AI-12 | Distance Matrix fallback | Disable Google key and calculate distance. | Haversine distance returned with source `haversine`. | Pass probe |
| AI-13 | Deterministic ranking weights | Rank providers with varied rating/distance/slots/jobs/verified. | Final scores follow required weighted formula; LLM does not set score. | Pass probe |
| AI-14 | CoolTech top match | Run demo data through ranking. | CoolTech AC Services is rank 1. | Pass probe |
| AI-15 | Trace persistence | Run complete orchestration. | Trace rows are saved for each node and visible by session ID. | Not run |

### Booking, Reminder, and Trace

| ID | Test case | Steps | Expected result | Status |
|---|---|---|---|---:|
| BK-01 | Auth required | Call `booking-actions` with no auth. | 401 `AUTH_REQUIRED`. | Static only |
| BK-02 | Provider exists | Create booking with invalid provider. | 404 `PROVIDER_NOT_FOUND`. | Static only |
| BK-03 | Slot exists | Create booking with invalid slot. | 404 `SLOT_NOT_FOUND`. | Static only |
| BK-04 | Slot unavailable | Create booking for booked slot. | 409 `SLOT_TAKEN`. | Static only |
| BK-05 | Successful booking | Book available CoolTech 9:00 slot. | Booking row inserted, slot set to `booked`, code `UG-YYYY-XXXXXX`. | Not run |
| BK-06 | Double booking race | Two clients book same slot simultaneously. | Only one booking succeeds. | Not run |
| BK-07 | Booking trace | After booking, fetch traces by booking ID. | `bookingNode` trace is present. | Static only |
| BK-08 | Reminder after booking | Complete booking flow. | Reminder row created automatically. | Fail static |
| BK-09 | Follow-up after booking | Complete booking flow. | Follow-up row created automatically. | Fail static |
| BK-10 | Cancel booking | Customer cancels own booking. | Booking status becomes `cancelled`; slot is released correctly. | Not run |
| BK-11 | Unauthorized cancel | User cancels another customer's booking. | 403 access denied. | Static only |
| BK-12 | Provider completion flow | Provider marks assigned job complete. | Only assigned provider can update status. | Not run |

### Supabase and Security

| ID | Test case | Steps | Expected result | Status |
|---|---|---|---|---:|
| SEC-01 | RLS enabled | Inspect/apply migrations. | RLS enabled and forced on required tables. | Pass static |
| SEC-02 | No public writes | Inspect policies for anon/public write access. | No anonymous write policy. | Pass static |
| SEC-03 | Profile isolation | Customer A reads/updates Customer B profile. | Denied by RLS. | Not run |
| SEC-04 | Customer booking isolation | Customer A reads Customer B bookings. | Denied by RLS. | Not run |
| SEC-05 | Provider booking access | Provider reads only assigned bookings. | Assigned allowed, unrelated denied. | Not run |
| SEC-06 | Provider slot ownership | Provider updates another provider's slot. | Denied by RLS. | Not run |
| SEC-07 | Agent trace privacy | Customer/provider reads unrelated trace. | Denied by RLS. | Not run |
| SEC-08 | Review constraint | Customer reviews incomplete booking. | Denied. | Static only |
| SEC-09 | Mobile secret exposure | Search mobile source for server-only env access. | No service role, Groq, NVIDIA, or Google server key in mobile runtime. | Pass static |
| SEC-10 | Input length | Send natural language input over 500 chars. | Edge Function rejects safely. | Static only |

### Mobile User Flows

| ID | Test case | Steps | Expected result | Status |
|---|---|---|---|---:|
| MOB-01 | App bundle smoke | Export web bundle. | Bundle completes without compile error. | Pass |
| MOB-02 | Auth flow | Register, login, logout. | Profile created; auth gate routes correctly. | Not run |
| MOB-03 | Guest request gate | Submit request as guest. | Auth gate appears, no Edge Function call. | Static only |
| MOB-04 | Home demo request | Auth user submits demo input from Home. | Chat/workflow starts with initial text. | Not run |
| MOB-05 | AI Chat workflow | Send demo input in chat. | Task progress appears; providers returned. | Not run |
| MOB-06 | Provider matching render | Open matching screen with ranked providers. | Top provider highlighted with score/trust/distance. | Static only |
| MOB-07 | Provider detail booking | Select 9:00 slot and tap book. | Calls `booking-actions`, navigates to confirmation. | Static only |
| MOB-08 | Booking confirmation | Open after successful booking. | Booking code, provider, date/time, reminder shown. | Static only |
| MOB-09 | Agent trace screen | Open trace by session/booking ID. | Timeline shows intent, location, discovery, distance, ranking, booking, reminder. | Static only |
| MOB-10 | Bookings tabs | Open bookings tab. | Upcoming/completed/cancelled states render. | Static only |
| MOB-11 | Voice agent simulation | Run voice demo transcript. | Converts final transcript to service request and shows trace link. | Not run |
| MOB-12 | Error state UX | Force network/Edge Function error. | Friendly retryable message, no stack trace. | Not run |

## 5. Fast Demo Checklist for Tonight

| Step | Expected result | Current risk |
|---|---|---|
| 1. Sign in as customer | Authenticated mobile session exists. | Not verified live. |
| 2. Submit `Mujhe kal subah G-13 mein AC technician chahiye` | Intent extracts AC, G-13, Islamabad, tomorrow morning. | Fallback fails location/city unless Groq returns perfect JSON. |
| 3. Resolve location | G-13 Islamabad coordinates. | Fallback returns Lahore coordinates unless Google key works. |
| 4. Provider discovery | AC providers found from Supabase. | Live DB not verified locally. |
| 5. Ranking | CoolTech first. | Ranking logic passes with demo mock data. |
| 6. Book 9:00 AM | Booking row created; slot booked. | Booking action exists; live DB not verified. |
| 7. Reminder/follow-up | Reminder and follow-up rows created. | Not wired into mobile booking flow. |
| 8. Agent trace | Complete timeline visible. | Orchestration trace exists; booking trace exists; follow-up trace depends on missing notification call. |

## 6. Minimal Must-Pass Gate

For the hackathon demo to be credibly ready, these must pass in the target environment:

1. `npm run typecheck`
2. Expo app starts on the target device/emulator.
3. Supabase migrations and seed data are applied.
4. Demo input returns `AC Technician`, `G-13`, `Islamabad`, `tomorrow morning`.
5. CoolTech AC Services appears first with available 9:00 AM slot.
6. Booking creates a real `bookings` row and changes the slot to `booked`.
7. Reminder and follow-up rows exist after booking.
8. Agent trace screen shows intent, location, discovery, distance, ranking, booking, reminder.
9. No server secrets are bundled in mobile.

