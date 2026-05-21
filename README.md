# Ustad G 🇵🇰

> **Trusted Ustads For Every Home Need**

**Ustad G** is a premium, mobile-first, **agentic AI service orchestration platform** that connects users to trusted local service providers in Pakistan through intelligent, transparent, multi-step AI workflows.

Built with React Native (Expo) + Supabase + Google Gemini + Groq + NVIDIA NIM + Google Maps Platform.

---

## 📋 Table of Contents

- [Product Overview](#product-overview)
- [Core Demo Flow](#core-demo-flow)
- [Architecture Overview](#architecture-overview)
- [Agentic AI Workflow](#agentic-ai-workflow)
- [LLM Providers & Models](#llm-providers--models)
- [Agent Tools Implemented](#agent-tools-implemented)
- [Gemini Live Voice Agent](#gemini-live-voice-agent)
- [Google Maps Integration](#google-maps-integration)
- [Database Schema](#database-schema)
- [Security Model](#security-model)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Mobile App Screens](#mobile-app-screens)
- [Getting Started](#getting-started)
- [API Keys Reference](#api-keys-reference)
- [Known Limitations](#known-limitations)

---

## Product Overview

### Problem

Finding trusted local service providers in Pakistan relies entirely on word-of-mouth referrals — zero transparency, no verification, and no reliable booking system. Customers have no way to compare providers, see trust scores, or book with confidence.

### Solution

A mobile-first app where users describe their needs in **natural language (Roman Urdu, English, or Urdu)**. An agentic AI workflow autonomously handles the entire journey:

```
Natural Language Input
       ↓
  Intent Parsing (Groq / Gemini)
       ↓
  Location Resolution (Google Geocoding)
       ↓
  Provider Discovery (Supabase DB)
       ↓
  Distance Calculation (Google Distance Matrix / Haversine)
       ↓
  Deterministic Ranking (formula-based, no LLM hallucination)
       ↓
  Booking Creation (DB transaction, slot locking)
       ↓
  Follow-Up Scheduling (reminders + agent trace logging)
       ↓
  Full Transparency (6-step agent trace timeline)
```

### Key Differentiators

- **Multilingual**: Roman Urdu, English, mixed input — all handled natively.
- **Agentic**: Multi-step tool-calling loop, not a single prompt → response.
- **Transparent**: Every AI decision is logged and shown to the user as a trace timeline.
- **Trustworthy**: Deterministic ranking formula — LLM explains, never decides scores.
- **Voice-first**: Gemini Live bidirectional voice session for hands-free booking.

---

## Core Demo Flow

```
User types:  "Mujhe kal subah G-13 mein AC technician chahiye"
             (I need an AC technician tomorrow morning in G-13)

→ Parsed:    Service: AC Technician | Area: G-13 | Time: Tomorrow Morning | Lang: Roman Urdu
→ Geocoded:  G-13, Islamabad → (33.6310, 72.9635)
→ Found:     3 AC Technicians within 5km
→ Ranked:    CoolTech AC Services — Trust: 98/100 | 0.6km | 4.9★ | Verified
→ Booked:    Tomorrow 9:00 AM | Code: UG-2026-001234
→ Reminded:  8:30 AM tomorrow (in-app reminder)
→ Traced:    6-step agent trace timeline visible in app
```

---

## 🔴 Problem Statement

Finding trusted local service providers (electricians, plumbers, AC technicians, etc.) in Pakistan relies entirely on **word-of-mouth** with:
- Zero transparency in pricing or trust
- No verification of service providers
- No reliable booking or scheduling system
- Language barriers — most users communicate in Roman Urdu

---

## 🟢 Solution

**Ustad G** is a mobile-first app where users describe their needs in **natural language (Roman Urdu / English / Urdu)**. An **agentic AI workflow** autonomously handles the entire process:

```
┌─────────────────────────────────────────────────────────────────────┐
│                    Mobile App (React Native Expo)                    │
│                                                                     │
│  AIChatScreen  ─── orchestrateRequest() ──────────────────────────► │
│  GeminiVoice   ─── WebSocket (Direct) ───────────────────────────► │
│  HomeScreen    ─── Supabase RPC ─────────────────────────────────► │
│  BookingsScreen ── Supabase DB (RLS) ────────────────────────────► │
└──────────────────────────────┬──────────────────────────────────────┘
                               │ HTTPS / WSS
┌──────────────────────────────▼──────────────────────────────────────┐
│                    Supabase Platform                                 │
│                                                                     │
│  ┌──────────────────────────┐   ┌──────────────────────────────┐   │
│  │   Supabase Auth (JWT)    │   │   PostgreSQL + Row Level      │   │
│  │   • Email/Password       │   │   Security (RLS)              │   │
│  │   • Session Management   │   │   • 11 tables, all secured    │   │
│  └──────────────────────────┘   └──────────────────────────────┘   │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │           Edge Functions (Deno Runtime)                       │   │
│  │                                                              │   │
│  │  orchestrate-service-request ──► LLM Agent Loop             │   │
│  │  booking-actions             ──► CRUD bookings              │   │
│  │  google-maps                 ──► Geocoding, Distance Matrix  │   │
│  │  gemini-live-session         ──► Voice session management   │   │
│  │  notifications               ──► In-app reminders           │   │
│  │  speech-to-text              ──► Audio transcription        │   │
│  └──────────────────────────────────────────────────────────────┘   │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
        ┌──────────────────────┼──────────────────────┐
        ▼                      ▼                      ▼
┌──────────────┐    ┌──────────────────┐    ┌──────────────────────┐
│ Google Gemini │    │   Groq (Fast     │    │   Google Maps        │
│ (Primary LLM) │    │   Fallback LLM)  │    │   Platform           │
│               │    │                  │    │                      │
│ gemini-2.5-   │    │ llama-3.3-70b-   │    │ • Geocoding API      │
│ flash-lite    │    │ versatile        │    │ • Distance Matrix    │
│               │    │                  │    │ • Places Autocomplete│
└──────────────┘    └──────────────────┘    └──────────────────────┘
        │
        ▼
┌──────────────────┐
│   NVIDIA NIM     │
│   (Tertiary      │
│   Fallback)      │
│ llama-3.1-70b-   │
│ instruct         │
└──────────────────┘
```

---

## Agentic AI Workflow

The main orchestration happens in a **multi-turn LLM tool-calling loop** inside the `orchestrate-service-request` Edge Function.

### How It Works

```
User Message
     │
     ▼
System Prompt + Conversation History + User Message
     │
     ▼
LLM Call (Gemini / Groq / NVIDIA NIM — cascading fallback)
     │
     ├── LLM calls a tool? ──► Execute tool server-side ──► Feed result back to LLM
     │         └── Loop repeats up to 5 iterations (multi-step reasoning)
     │
     └── LLM produces final JSON response
               │
               ▼
          Parse & Validate
               │
               ▼
     Return structured response to mobile app:
     {
       message: string,            // LLM's conversational reply
       providers?: [...],          // Ranked provider cards
       bookingConfirm?: {...},     // Booking confirmation card
       booking?: {...},            // Booking success data
       suggestedActions?: [...],   // Quick reply chips
       agentSteps?: [...]          // Workflow progress steps
     }
```

### LangGraph Agent Nodes

The agent architecture is inspired by LangGraph's graph-based agent pattern. The following conceptual nodes are implemented in the Edge Function's tool-calling loop:

| Node | Implementation | Purpose |
|------|---------------|---------|
| `intentUnderstandingNode` | Gemini/Groq system prompt + tool definitions | Parse service, location, time, language from natural language |
| `clarificationNode` | LLM generates follow-up question | Ask for missing service type or location |
| `locationResolutionNode` | `geocode_location` tool | Convert area name to lat/lng via Google Geocoding |
| `providerDiscoveryNode` | `search_providers` tool | Query Supabase for matching providers |
| `distanceCalculationNode` | `search_providers` tool (embedded) | Google Distance Matrix or Haversine fallback |
| `rankingNode` | `_shared/ranking.ts` | Deterministic scoring formula (no LLM hallucination) |
| `bookingNode` | `create_booking` tool | Create booking record, update slot status, generate code |
| `followUpNode` | Post-booking trace logging | Create reminder + agent trace entries |
| `traceLoggerNode` | `agent_traces` table writes | Persist all decisions to DB |
| `failureNode` | LLM generates friendly error | Suggest alternatives when no providers found |

### Ranking Formula

Provider ranking is **100% deterministic** — the LLM only explains results, never invents scores:

```
Final Score =
  (rating / 5 × 100)        × 0.30   ←  30% weight
  + distance_score           × 0.25   ←  25% weight (closer = higher score)
  + availability_score       × 0.25   ←  25% weight (more slots = higher score)
  + (completed_jobs / 5)     × 0.10   ←  10% weight
  + (verified ? 100 : 0)     × 0.10   ←  10% weight

Same-area bonus: +10 to distance_score if provider is in user's exact area.
```

### Conversation Flow Intelligence

The agent handles multi-turn conversations with context enrichment:

- **Short replies** (≤5 words) are enriched with conversation context before sending to LLM.
- **Service confirmations** ("haan", "yes", "ji") are automatically mapped to the correct context.
- **Sub-service selection** chips are generated after `get_provider_services` tool call.
- **Direct booking confirmation** bypasses LLM entirely via structured `__CONFIRM_BOOKING__:` protocol.
- **Conversational messages** (greetings, small talk) are detected and skipped from enrichment.

---

## LLM Providers & Models

### Cascading Fallback Chain

The agent tries providers in this order, moving to the next if a call fails or times out (10s per call):

| Priority | Provider | Model | Purpose |
|----------|----------|-------|---------|
| 1 (Primary) | Google Gemini | `gemini-2.5-flash-lite` | Fast intent parsing, tool calling, conversation |
| 2 (Secondary) | Google Gemini | `gemini-3.1-flash-lite` | Secondary Gemini model fallback |
| 3 (Tertiary) | Google Gemini | `gemini-2.5-flash-lite` | Tertiary Gemini fallback |
| 4 | Groq | `llama-3.3-70b-versatile` | Fast fallback LLM with strong Roman Urdu support |
| 5 | NVIDIA NIM | `meta/llama-3.1-70b-instruct` | Advanced reasoning fallback |
| 6 | Deterministic | Template | Safe fallback if all LLMs fail |

### Real vs Mock APIs

| API | Status | Notes |
|-----|--------|-------|
| **Google Gemini** | **Real** | Primary LLM via OpenAI-compatible endpoint |
| **Groq** | **Real** | Fallback LLM, strong Roman Urdu support |
| **NVIDIA NIM** | **Real** | Tertiary fallback (meta/llama-3.1-70b) |
| **Supabase DB** | **Real** | Full PostgreSQL with seeded demo data |
| **Supabase Auth** | **Real** | Email/password authentication |
| **Google Geocoding** | **Real** | Server-side (Edge Function only) |
| **Google Distance Matrix** | **Real** | Server-side (Edge Function only) |
| **Google Places Autocomplete** | **Real** | Client-side (platform-restricted key) |
| **Gemini Live WebSocket** | **Real** | Bidirectional voice session |
| **Push Notifications** | **Mock** | In-app reminders only (MVP) |
| **Payments** | **Mock** | Price display only (Phase 4) |

---

## Agent Tools Implemented

All tools run **server-side** inside Supabase Edge Functions — never on the client.

### 1. `search_providers`
Searches for service providers by type and location.
- Queries Supabase for active providers matching the service category.
- Geocodes the user's area (Google Geocoding → local lookup table → default).
- Calculates distances to all providers (Google Distance Matrix → Haversine fallback).
- Applies the deterministic ranking formula.
- Returns up to 5 ranked providers with trust scores, distances, slots, and sub-services.
- Supports `sub_service` filtering — providers offering the specific sub-service are prioritized.

### 2. `get_provider_services`
Returns available sub-services for a category.
- Called when user says e.g. "Electrician chahiye" without specifying the problem.
- Queries `provider_services` table, deduplicates, calculates average prices.
- Returns sub-service names as suggested action chips in the UI.
- Example: Electrician → ["Switchboard Installation", "Wiring & Rewiring", "Fan Installation", ...]

### 3. `check_availability`
Checks available time slots for a specific provider.
- Filters out past slots automatically (Pakistan Standard Time aware).
- Groups slots by morning/afternoon/evening.
- Supports time preference filtering ("subah", "dopahar", "shaam").
- Returns slot IDs for booking creation.

### 4. `create_booking`
Creates a confirmed booking with full validation.
- Validates provider exists and is active.
- Validates slot exists, belongs to provider, and is still available (double-booking prevention).
- Creates booking record in `bookings` table with unique code `UG-YYYY-XXXXXX`.
- Updates slot status to `'booked'` atomically.
- Logs a trace entry in `agent_traces`.
- Returns booking code, provider name, date, time.

### 5. `get_user_bookings`
Fetches the user's booking history.
- Supports filtering by status (confirmed / completed / cancelled / all).
- Returns booking cards with provider details for the chat UI.

### 6. `cancel_booking`
Cancels a user's booking.
- Validates ownership (user can only cancel their own bookings).
- Prevents cancellation of completed bookings.
- Releases the slot back to `'available'`.
- Logs a cancellation trace.

### 7. `geocode_location`
Resolves an area/city name to coordinates.
- Tries Google Geocoding API first.
- Falls back to local Islamabad sector lookup table (50+ known areas).
- Falls back to city centroid if all else fails.

---

## Gemini Live Voice Agent

A **real-time bidirectional voice session** using the Gemini Live WebSocket API (`gemini-2.5-flash-native-audio-latest`).

### Architecture (Zero Edge Function Latency)

```
Mobile App (GeminiLiveSession)
    │
    ├── Opens WebSocket directly to Gemini Live API
    │   wss://generativelanguage.googleapis.com/ws/...
    │
    ├── Streams PCM audio (16kHz, 16-bit) from device mic → Gemini
    │
    ├── Receives audio response from Gemini → plays via expo-av
    │
    └── When Gemini calls a function tool:
        ├── Executes LOCALLY via direct Supabase client (no Edge Function)
        ├── Returns minimal result back to Gemini WebSocket
        └── Emits structured events to UI (providers, bookingSuccess, etc.)
```

### Voice Tools Available

| Tool | Description |
|------|-------------|
| `search_providers` | Find and rank providers — executes Haversine locally |
| `create_booking` | Create booking — validates slot, inserts DB record |

### Voice System Prompt Behavior

- **Greeting**: Assalam-u-Alaikum in Roman Urdu on connect.
- **Service detection**: Roman Urdu/English/mixed input → service type mapping.
- **Minimal turns**: Ideal flow is 5 turns (greet → need → search → confirm → book).
- **Time-awareness**: Late evening (after 8PM) → suggests tomorrow.
- **Booking confirmation**: Detects "haan/yes/confirm" → immediately calls `create_booking`.
- **Auto-end**: Conversation ends automatically 6 seconds after booking success.

---

## Google Maps Integration

| API | Called From | Key Type | Fallback |
|-----|------------|----------|---------|
| **Geocoding** | Edge Function (`_shared/geocode.ts`) | Server-restricted | Local area lookup table |
| **Distance Matrix** | Edge Function (`_shared/geocode.ts`) | Server-restricted | Haversine formula |
| **Places Autocomplete** | Mobile (`LocationPickerModal`) | Platform-restricted (Android) | Local area list dropdown |
| **Maps SDK** | Mobile (map display screens) | Platform-restricted (Android) | Text-only display |
| **Current Location** | Mobile (`expo-location`) | Device GPS | User-entered text |

### Local Area Lookup Table

The Edge Function and Gemini Live session both include a hardcoded lookup table for Islamabad sectors (G-13, F-10, I-8, etc.) to avoid API calls for common locations. This also serves as a fallback when the Geocoding API is unavailable.

### Haversine Fallback

When Google Distance Matrix is unavailable, distances are calculated using the Haversine formula (great-circle distance). This is implemented in both `_shared/geocode.ts` (Edge Function) and `services/geminiLive.ts` (voice session).

---

## Database Schema

### Tables

| Table | Purpose |
|-------|---------|
| `profiles` | User profiles (id → auth.users), role, location, avatar |
| `service_categories` | 9 categories: AC, Electrician, Plumber, Tutor, Beautician, Cleaner, Carpenter, Mechanic, Painter |
| `providers` | Service providers with trust scores, GPS, ratings |
| `provider_services` | Sub-services each provider offers with pricing |
| `availability_slots` | Provider time slots (available / booked / blocked) |
| `bookings` | All bookings with unique codes `UG-YYYY-XXXXXX` |
| `reminders` | In-app reminders tied to bookings |
| `follow_ups` | Post-booking follow-up records |
| `agent_traces` | Full audit trail of every AI agent decision |
| `reviews` | Customer reviews (1-5 stars) after completed bookings |
| `chat_messages` | Conversation history for multi-turn sessions |

### Entity Relationships

```
profiles ──1:N──► bookings (as customer)
profiles ──1:1──► providers (if user is a provider)
providers ──1:N──► provider_services ──N:1──► service_categories
providers ──1:N──► availability_slots
providers ──1:N──► bookings (as provider)
bookings ──1:N──► reminders
bookings ──1:N──► follow_ups
bookings ──1:N──► agent_traces
bookings ──1:1──► reviews
```

### Key Indexes

```sql
idx_providers_area_city         ON providers(area, city)
idx_availability_provider_date  ON availability_slots(provider_id, slot_date, status)
idx_bookings_customer           ON bookings(customer_id)
idx_bookings_provider           ON bookings(provider_id)
idx_traces_session              ON agent_traces(session_id)
```

---

## Security Model

### Defense in Depth

```
Mobile App
  └── Supabase Anon Key only (no server secrets)
  └── Input validation (max 500 chars, sanitized)
  └── HTTPS only

Supabase Auth
  └── JWT verification on every request
  └── Role embedded in JWT claims (customer / provider / admin)

Row Level Security (RLS)
  └── Enabled on ALL 11 tables
  └── Users can only read/write their own data
  └── No public write access on any table

Supabase Edge Functions
  └── JWT validated before any operation
  └── All LLM API calls (server-side keys only)
  └── All Google Maps server calls (server-side keys only)
  └── Rate limiting: 10 requests/min per user
  └── Input sanitization + length limits
```

### Environment Variable Segregation

**Mobile app** (`.env` — EXPO_PUBLIC_ prefix only):
```
EXPO_PUBLIC_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY
EXPO_PUBLIC_GOOGLE_MAPS_KEY    ← platform-restricted to app package
EXPO_PUBLIC_GEMINI_API_KEY     ← for Gemini Live voice (test mode)
EXPO_PUBLIC_APP_ENV
```

**Server secrets** (Supabase Edge Function secrets — never in client):
```
SUPABASE_SERVICE_ROLE_KEY
GEMINI_API_KEY
GEMINI_MODEL
GROQ_API_KEY
GROQ_MODEL
NVIDIA_NIM_API_KEY
NVIDIA_NIM_BASE_URL
NVIDIA_NIM_MODEL
GOOGLE_MAPS_SERVER_KEY
GOOGLE_GEOCODING_API_KEY
GOOGLE_DISTANCE_MATRIX_API_KEY
```

### Booking Security

- Double-booking prevention: slot status checked server-side before insert.
- Ownership validation: users can only cancel/view their own bookings.
- Provider validation: slot must belong to the selected provider.
- Booking code format: `UG-YYYY-XXXXXX` (6-digit random, generated server-side).
- Agent traces are sanitized — no secrets, tokens, or PII are logged.

---

## Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Mobile Framework** | React Native + Expo | SDK 54 |
| **Language** | TypeScript | ~5.9 |
| **Routing** | Expo Router (file-based) | ~6.0 |
| **State Management** | Zustand | ~4.5 |
| **Authentication** | Supabase Auth | — |
| **Database** | Supabase PostgreSQL + RLS | — |
| **Realtime** | Supabase Realtime | — |
| **Storage** | Supabase Storage | — |
| **Server Functions** | Supabase Edge Functions (Deno) | — |
| **Primary LLM** | Google Gemini (OpenAI-compatible) | gemini-2.5-flash-lite |
| **Fallback LLM** | Groq | llama-3.3-70b-versatile |
| **Tertiary LLM** | NVIDIA NIM | meta/llama-3.1-70b-instruct |
| **Voice AI** | Google Gemini Live WebSocket | gemini-2.5-flash-native-audio |
| **Maps/Geocoding** | Google Maps Platform | — |
| **Agent Orchestration** | LangGraph-inspired tool-calling loop | — |
| **Audio** | expo-av + react-native-live-audio-stream | — |
| **Icons** | Feather Icons (@expo/vector-icons) | — |
| **Fonts** | Inter (Google Fonts) | — |

---

## Project Structure

```
ustad-g/
├── apps/
│   ├── mobile/                    # React Native Expo app
│   │   ├── src/
│   │   │   ├── app/               # Expo Router screens (file-based routing)
│   │   │   │   ├── (tabs)/        # Main tab screens (home, bookings, chat, profile)
│   │   │   │   ├── (auth)/        # Auth screens (login, signup, onboarding)
│   │   │   │   └── *.tsx          # Stack screens (booking-detail, provider-detail, etc.)
│   │   │   ├── components/
│   │   │   │   ├── ui/            # Base components (Button, Card, Input, LogoImage)
│   │   │   │   └── features/      # Feature components (ChatProviderCard, BookingCard, etc.)
│   │   │   ├── screens/           # Full screen implementations (39 screens)
│   │   │   ├── services/          # API service layer
│   │   │   │   ├── agent.ts       # Orchestration Edge Function client
│   │   │   │   ├── geminiLive.ts  # Gemini Live WebSocket session manager
│   │   │   │   ├── auth.ts        # Supabase Auth service
│   │   │   │   ├── bookings.ts    # Booking CRUD service
│   │   │   │   ├── providers.ts   # Provider search service
│   │   │   │   └── ...
│   │   │   ├── store/             # Zustand stores (authStore, profileStore)
│   │   │   ├── hooks/             # Custom React hooks (useVoiceToText, etc.)
│   │   │   ├── theme/             # Design system (colors, typography, shadows)
│   │   │   ├── constants/         # App constants and config
│   │   │   ├── types/             # TypeScript type definitions
│   │   │   └── utils/             # Utility functions
│   │   ├── android/               # Android native project
│   │   ├── app.json               # Expo config
│   │   └── package.json
│   │
│   └── supabase/                  # Supabase local config (legacy)
│
├── supabase/
│   └── functions/
│       ├── _shared/               # Shared Edge Function utilities
│       │   ├── tools.ts           # All 7 agent tool implementations (1026 lines)
│       │   ├── geocode.ts         # Google Geocoding + Haversine fallback
│       │   ├── ranking.ts         # Deterministic provider ranking formula
│       │   ├── chat.ts            # LLM chat response generator
│       │   ├── intent.ts          # Intent parsing utilities
│       │   ├── auth.ts            # JWT validation helper
│       │   ├── cors.ts            # CORS handling
│       │   └── env.ts             # Environment variable management
│       │
│       ├── orchestrate-service-request/
│       │   └── index.ts           # Main AI agent (1143 lines) — LLM loop + tools
│       ├── booking-actions/       # Booking CRUD Edge Function
│       ├── google-maps/           # Maps API proxy Edge Function
│       ├── gemini-live-session/   # Voice session management
│       ├── notifications/         # In-app notification Edge Function
│       └── speech-to-text/        # Audio transcription Edge Function
│
├── packages/
│   ├── ai/
│   │   ├── langchain/             # LangChain prompt templates
│   │   ├── langgraph/             # LangGraph node definitions + state
│   │   ├── llms/                  # LLM client wrappers (Groq, NVIDIA NIM, mock)
│   │   ├── prompts/               # Structured prompt templates
│   │   ├── schemas/               # Zod schemas for LLM output validation
│   │   └── tools/                 # Tool wrappers (booking, maps, Supabase, trace)
│   └── shared/
│       └── types/                 # Shared TypeScript types
│
├── docs/                          # Additional documentation
├── AGENTS.md                      # Development rules (must-read for contributors)
├── IMPLEMENTATION_PLAN.md         # Full engineering plan
├── SECURITY.md                    # Security model details
├── design.md                      # UI design system specification
└── .env.example                   # Environment variable template
```

---

## Mobile App Screens

| Screen | Purpose |
|--------|---------|
| **Splash / Onboarding** | Brand intro, feature highlights |
| **Login / Signup** | Supabase Auth, email/password |
| **Role Selection** | Customer vs Provider onboarding |
| **Profile Setup** | Name, phone, city, area, avatar |
| **Home** | NL request bar, category grid, nearby providers |
| **AI Chat** | Full multi-turn agentic chat with rich cards |
| **Gemini Voice Overlay** | Real-time voice booking session |
| **Bookings** | Upcoming/Completed/Cancelled tabs |
| **Booking Detail** | Full booking info + agent trace |
| **Agent Trace** | 6-step workflow timeline |
| **Provider Matching** | Ranked provider cards with trust scores |
| **Provider Detail** | Full profile, services, booking controls |
| **Booking Confirmation** | Success state with booking code |
| **Service Browse** | Browse all categories |
| **Profile** | User info, settings, saved locations |
| **Provider Dashboard** | Provider-facing jobs and availability |
| **Admin Dashboard** | Admin CRUD interface |
| **Help & Support** | FAQ and contact |
| **Notifications** | In-app notification list |

---

## Getting Started

### Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 18+ | https://nodejs.org |
| npm | 9+ | Bundled with Node.js |
| Expo CLI | Latest | `npm install -g expo-cli` |

### 1 — Clone & Environment Setup

```bash
git clone https://github.com/your-org/ustad-g.git
cd ustad-g

# Copy environment file
copy .env.example apps\mobile\.env   # Windows
cp .env.example apps/mobile/.env     # Mac/Linux
```

Fill in `apps/mobile/.env` with your Supabase credentials:

Edit `apps/mobile/.env`:
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
EXPO_PUBLIC_GOOGLE_MAPS_KEY=AIzaSy_your_android_restricted_key
EXPO_PUBLIC_GEMINI_API_KEY=AIzaSy_your_gemini_key   # For voice mode
EXPO_PUBLIC_APP_ENV=development
```

### 2 — Install Dependencies

```bash
npm install --prefix apps/mobile
```

### 3 — Configure Supabase Backend

1. Create a free project at https://supabase.com
2. In **SQL Editor**, run migrations in order from `supabase/` directory
3. Set **Edge Function Secrets** in Supabase Dashboard → Settings → Edge Functions:

Set server secrets in Supabase Dashboard → Settings → Edge Functions → Secrets:
```
GEMINI_API_KEY           = AIzaSy_your_gemini_key
GEMINI_MODEL             = gemini-2.5-flash-lite
GROQ_API_KEY             = gsk_your_groq_key
GROQ_MODEL               = llama-3.3-70b-versatile
NVIDIA_NIM_API_KEY       = nvapi_your_nvidia_key
NVIDIA_NIM_BASE_URL      = https://integrate.api.nvidia.com/v1
NVIDIA_NIM_MODEL         = meta/llama-3.1-70b-instruct
GOOGLE_MAPS_API_KEY      = AIzaSy_your_maps_key
```

4. Deploy Edge Functions:

```bash
supabase login
supabase link --project-ref your-project-ref
supabase functions deploy orchestrate-service-request
supabase functions deploy booking-actions
supabase functions deploy google-maps
supabase functions deploy notifications
supabase functions deploy speech-to-text
```

### 4 — Run the App

2. **Multi-Step Orchestration**: A single user message triggers up to 9 autonomous agent steps (intent → geocode → discover → distance → rank → book → remind → follow-up → trace).

| Key | Action |
|-----|--------|
| `a` | Open Android Emulator |
| `i` | Open iOS Simulator (Mac only) |
| `w` | Open in Web Browser |
| Scan QR | Expo Go on physical device |

### Pre-built APKs

The repository includes pre-built Android binaries for quick testing:

| File | Type | Use |
|------|------|-----|
| `apps/mobile/ustad-g-debug.apk` | Debug APK | Development testing |
| `apps/mobile/ustad-g-beta.apk` | Release APK | Beta distribution |
| `apps/mobile/ustad-g-beta.aab` | Android App Bundle | Google Play upload |

---

## API Keys Reference

| Key | Used For | Restriction |
|-----|----------|-------------|
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase DB (RLS enforced) | Mobile only |
| `EXPO_PUBLIC_GOOGLE_MAPS_KEY` | Places Autocomplete, Maps SDK | Platform (Android package) |
| `EXPO_PUBLIC_GEMINI_API_KEY` | Gemini Live voice WebSocket | Client (test mode) |
| `GEMINI_API_KEY` (server) | Primary LLM for agent | Edge Function only |
| `GROQ_API_KEY` (server) | Fallback LLM | Edge Function only |
| `NVIDIA_NIM_API_KEY` (server) | Tertiary LLM | Edge Function only |
| `GOOGLE_MAPS_API_KEY` (server) | Geocoding + Distance Matrix | Edge Function only |
| `SUPABASE_SERVICE_ROLE_KEY` (server) | Admin DB operations | Edge Function only |

---

## Known Limitations

### MVP Scope (Intentional)

- **Voice mode key exposure**: Gemini Live API key is in the mobile app for demo purposes. Production would route through an Edge Function WebSocket proxy.
- **No push notifications**: In-app reminders only (WhatsApp/SMS planned for Phase 4).
- **No payments**: Price display only — JazzCash/Easypaisa integration is Phase 4.
- **No provider app**: Provider-facing features are accessible via the same app with role switching.
- **Islamabad-first**: Location data and seed providers are focused on Islamabad sectors. Multi-city is Phase 3.
- **No real-time updates**: Provider availability is not live-synced during booking flow.

### Technical Constraints

- LLM tool-calling loop is limited to 5 iterations per request to prevent runaway costs.
- Edge Function timeout is 25 seconds — complex requests may fail on slow connections.
- Conversation history is limited to last 6 messages for token efficiency on free-tier LLMs.
- Gemini Live WebSocket closes after ~30 seconds of silence (keepalive packet sent every 15s).

---

## Future Improvements (Roadmap)

| Phase | Features |
|-------|---------|
| **Phase 2** | Push notifications, voice input in text chat, NVIDIA NIM ranking explanations, reviews, multi-language toggle |
| **Phase 3** | Provider registration portal, real-time availability sync, earnings dashboard, multi-city |
| **Phase 4** | JazzCash/Easypaisa payments, WhatsApp/SMS reminders, admin portal, RAG-powered FAQ, promotions |

---

## License

MIT — see [LICENSE](LICENSE) file.

---

*Built with ❤️ for Pakistan's informal economy*
