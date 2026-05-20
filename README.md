# Ustad G 🇵🇰

> **Trusted Ustads For Every Home Need**

**Agentic AI Service Orchestration Platform** — connects users to trusted local service providers through intelligent, transparent, multi-step AI workflows. Built for Pakistan's informal economy.

[![React Native](https://img.shields.io/badge/React_Native-Expo-blue)](https://expo.dev)
[![Supabase](https://img.shields.io/badge/Backend-Supabase-green)](https://supabase.com)
[![Groq](https://img.shields.io/badge/LLM-Groq-orange)](https://groq.com)
[![NVIDIA NIM](https://img.shields.io/badge/AI-NVIDIA_NIM-76b900)](https://build.nvidia.com)

---

## 📋 Table of Contents

- [Problem Statement](#-problem-statement)
- [Solution](#-solution)
- [Demo Flow](#-demo-flow)
- [Tech Stack](#-tech-stack)
- [System Architecture](#-system-architecture)
- [Agentic AI Workflow](#-agentic-ai-workflow)
- [Agents Developed](#-agents-developed)
- [APIs Used](#-apis-used)
- [Database Schema](#-database-schema)
- [Security Model](#-security-model)
- [Mobile App Screens](#-mobile-app-screens)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Edge Function Deployment](#-edge-function-deployment)
- [Innovation & Agency](#-innovation--agency)
- [Limitations & Future Work](#-limitations--future-work)
- [Team](#-team)
- [License](#-license)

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
User Request → Intent Understanding → Location Resolution → Provider Discovery →
Distance Calculation → Provider Ranking → Booking Creation → Follow-Up Scheduling →
Agent Trace Logging
```

Every step is **transparent** — users can view a full agent trace timeline showing exactly how decisions were made, what tools were used, and why a provider was recommended.

---

## 🎬 Demo Flow

```
Input:  "Mujhe kal subah G-13 mein AC technician chahiye"
         (I need an AC technician tomorrow morning in G-13)

→ Intent Parsed:    AC Technician | G-13, Islamabad | Tomorrow Morning | Roman Urdu
→ Location Resolved: 33.6461° N, 73.0207° E (via Google Geocoding)
→ Providers Found:   5 AC technicians in/near G-13
→ Distance Calc:     Via Google Distance Matrix API
→ Ranked:            CoolTech AC Services (Trust: 98/100, 0.6km, 4.9★)
→ Booking Created:   Tomorrow 9:00 AM | Code: UG-2026-001234
→ Reminder Set:      8:30 AM tomorrow
→ Trace Logged:      6-step agent trace timeline visible to user
```

---

## 🛠 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Mobile App** | React Native (Expo) + TypeScript | Cross-platform mobile UI |
| **Navigation** | Expo Router | File-based routing |
| **Authentication** | Supabase Auth | Email/password auth with JWT |
| **Database** | Supabase PostgreSQL | Relational data with RLS |
| **Server Functions** | Supabase Edge Functions (Deno) | Serverless API gateway |
| **Security** | Supabase Row Level Security | Database-level access control |
| **Fast LLM** | Groq (Llama 3.3 70B) | Intent parsing, chat, Roman Urdu NLU |
| **Advanced LLM** | NVIDIA NIM (Llama 3.1 70B) | Ranking explanations, reasoning |
| **Geocoding** | Google Geocoding API | Area name → lat/lng conversion |
| **Distance** | Google Distance Matrix API | Real driving distances |
| **Speech** | Groq Whisper (via Edge Function) | Voice-to-text in Urdu/English |
| **State Mgmt** | Zustand | Lightweight client state |
| **Realtime** | Supabase Realtime | Live booking/notification updates |

---

## 🏗 System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        MOBILE APP                               │
│  React Native Expo + TypeScript                                 │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐  │
│  │  Screens  │ │Components│ │  Hooks   │ │ Services (API)   │  │
│  └──────────┘ └──────────┘ └──────────┘ └────────┬─────────┘  │
│                                                    │            │
│  Allowed keys: SUPABASE_URL, ANON_KEY (RLS-safe)  │            │
└────────────────────────────────────────────────────┼────────────┘
                                                     │ HTTPS
┌────────────────────────────────────────────────────┼────────────┐
│                      SUPABASE                      │            │
│  ┌──────────┐  ┌──────────────┐  ┌─────────────┐  │            │
│  │   Auth   │  │  PostgreSQL  │  │Edge Functions│◄─┘            │
│  │  (JWT)   │  │  (with RLS)  │  │  (Deno)     │               │
│  └──────────┘  └──────────────┘  └──────┬──────┘               │
│                                          │                      │
│  Server secrets: SERVICE_ROLE_KEY,      │                      │
│  GROQ_API_KEY, NVIDIA_NIM_API_KEY,      │                      │
│  GOOGLE_MAPS_SERVER_KEY                  │                      │
└──────────────────────────────────────────┼──────────────────────┘
                                           │
                    ┌──────────────────────┼──────────────────┐
                    │            │         │         │        │
                    ▼            ▼         ▼         ▼        ▼
              ┌──────────┐ ┌─────────┐ ┌───────┐ ┌──────┐ ┌────────┐
              │  Groq    │ │ NVIDIA  │ │Google │ │Google│ │ Groq   │
              │  (Chat)  │ │  NIM    │ │Geocode│ │Dist. │ │Whisper │
              │          │ │ (LLM)   │ │       │ │Matrix│ │(Speech)│
              └──────────┘ └─────────┘ └───────┘ └──────┘ └────────┘
```

### Data Flow: Service Request

```
1. User types/speaks NL request in mobile app
2. Mobile calls Edge Function: orchestrate-service-request
3. Edge Function validates JWT + input (max 500 chars)
4. Agentic workflow starts:
   a. intentUnderstandingNode → Groq parses intent (service, location, time, language)
   b. locationResolutionNode → Google Geocoding resolves area to coordinates
   c. providerDiscoveryNode  → Supabase query for matching providers
   d. distanceCalculationNode → Google Distance Matrix calculates distances
   e. rankingNode            → Deterministic scoring formula
   f. Response with ranked providers + available slots
5. User selects provider → booking-actions Edge Function
   g. bookingNode           → Creates booking, updates slot, generates code
   h. followUpNode          → Creates reminder + follow-up records
   i. traceLoggerNode       → Persists all trace logs to database
6. Mobile displays results (matching, confirmation, trace timeline)
```

---

## 🤖 Agentic AI Workflow

The core innovation is a **LangGraph-inspired agentic pipeline** implemented in Supabase Edge Functions:

```
┌─────────────────────────────────────────────────────┐
│              UstadG Agent Graph                      │
│                                                     │
│  START                                              │
│    │                                                │
│    ▼                                                │
│  ┌──────────────────────┐                           │
│  │ intentUnderstandingNode│── Groq LLM              │
│  └──────────┬───────────┘                           │
│        ┌────┴────┐                                  │
│        │ missing? │                                 │
│        └────┬────┘                                  │
│         yes │    no                                 │
│    ┌────────┘    └─────────┐                        │
│    ▼                       ▼                        │
│  ┌─────────────┐   ┌───────────────────┐            │
│  │clarification│   │locationResolution │── Geocoding│
│  │    Node     │   └────────┬──────────┘            │
│  └─────────────┘            ▼                       │
│                      ┌──────────────────┐           │
│                      │providerDiscovery │── Supabase│
│                      └────────┬─────────┘           │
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

### Conditional Routing Logic

- **Missing service type** → Clarification via LLM (smart, contextual question)
- **Missing location** → Prompt with map selector suggestion
- **Missing time** → Suggest available time slots
- **No providers found** → Friendly message with alternative suggestions
- **Booking fails** → Safe fallback with retry

---

## 🧠 Agents Developed

| Agent/Node | LLM Used | Tools | Purpose |
|------------|----------|-------|---------|
| `intentUnderstandingNode` | Groq (Llama 3.3 70B) | — | Parse service type, location, time, language from natural language (Roman Urdu/English/Urdu) |
| `conversationNode` | Groq (Llama 3.3 70B) | — | General conversational AI responses with personality |
| `clarificationNode` | Groq (Llama 3.3 70B) | — | Generate contextual follow-up questions for missing fields |
| `locationResolutionNode` | — | Google Geocoding API | Convert area names to GPS coordinates with local fallback table |
| `providerDiscoveryNode` | — | Supabase PostgreSQL | Query providers by service category, area, availability |
| `distanceCalculationNode` | — | Google Distance Matrix | Calculate real driving distances; Haversine fallback |
| `rankingNode` | — | Deterministic Formula | Score providers: `rating×0.30 + distance×0.25 + availability×0.25 + jobs×0.10 + verified×0.10` |
| `bookingNode` | — | Supabase | Create booking record, update slot status, generate booking code |
| `followUpNode` | NVIDIA NIM | Supabase | Create reminders and follow-up messages |
| `traceLoggerNode` | — | Supabase | Persist all agent decision traces to database |
| `failureNode` | Groq | — | Generate friendly bilingual error messages with suggestions |
| `speechToTextAgent` | Groq Whisper | — | Convert voice input to text (Urdu/English) |

---

## 🔌 APIs Used

### Real APIs (Production)

| API | Type | Purpose | Called From |
|-----|------|---------|-------------|
| **Supabase Auth** | Real | User authentication (email/password, JWT) | Mobile App |
| **Supabase PostgreSQL** | Real | All data storage with RLS | Edge Functions + Mobile |
| **Supabase Realtime** | Real | Live booking status updates | Mobile App |
| **Groq API** | Real | Fast intent parsing, chat, clarification | Edge Functions |
| **NVIDIA NIM API** | Real | Advanced reasoning, ranking explanations | Edge Functions |
| **Google Geocoding API** | Real | Area name → coordinates | Edge Functions |
| **Google Distance Matrix API** | Real | Provider distance calculation | Edge Functions |
| **Groq Whisper API** | Real | Speech-to-text (voice input) | Edge Functions |

### Fallback Mechanisms

| Primary API | Fallback | Trigger |
|-------------|----------|---------|
| Google Geocoding | Local area→coords lookup table (Islamabad sectors) | API failure/timeout |
| Google Distance Matrix | Haversine formula calculation | API failure/timeout |
| Groq LLM | Deterministic template parser | API failure/timeout |
| NVIDIA NIM | Groq fallback → template | API failure/timeout |

---

## 🗄 Database Schema

### Entity-Relationship Overview

```
profiles ──1:N──▸ bookings (customer_id)
profiles ──1:1──▸ providers (user_id)
providers ──1:N──▸ provider_services ──N:1──▸ service_categories
providers ──1:N──▸ availability_slots
providers ──1:N──▸ bookings (provider_id)
bookings ──1:N──▸ reminders, follow_ups, agent_traces
bookings ──1:1──▸ reviews
```

### Core Tables

| Table | Key Columns | Purpose |
|-------|-------------|---------|
| `profiles` | id, email, full_name, role, phone, avatar_url, preferred_language | User accounts |
| `service_categories` | id, name, name_ur, slug, icon, is_active | Service types (AC, Plumber, etc.) |
| `providers` | id, user_id, business_name, area, city, lat/lng, rating, trust_score, verified | Service providers |
| `availability_slots` | id, provider_id, slot_date, start_time, end_time, status | Booking time slots |
| `bookings` | id, booking_code, customer_id, provider_id, category_id, scheduled_date/time, status | Confirmed bookings |
| `agent_traces` | id, session_id, user_id, node_name, action, input, output, decision_reason, status | AI workflow traces |
| `chat_messages` | id, session_id, user_id, role, content, metadata | Chat conversation history |
| `reminders` | id, booking_id, user_id, remind_at, channel, status | Booking reminders |
| `reviews` | id, booking_id, customer_id, provider_id, rating, comment | Post-service reviews |

---

## 🔒 Security Model

### Defense in Depth

1. **Mobile App** — Only exposes `SUPABASE_URL` + `ANON_KEY` (RLS-protected). No server secrets.
2. **Supabase Auth** — JWT verification, session management, role in claims.
3. **Row Level Security** — Every table has RLS enabled. Policies per role.
4. **Edge Functions** — All LLM/Maps calls proxied. JWT validated. Input sanitized. Rate limited.

### RLS Policy Summary

| Table | Customer | Provider | Admin |
|-------|----------|----------|-------|
| profiles | Own row R/W | Own row R/W | All R/W |
| providers | Read active | Own row R/W | All R/W |
| bookings | Own bookings | Assigned bookings | All R/W |
| agent_traces | Own traces | — | All R/W |

### Environment Variable Segregation

- **Mobile (safe):** `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- **Server-only:** `GROQ_API_KEY`, `NVIDIA_NIM_API_KEY`, `GOOGLE_MAPS_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`

---

## 📱 Mobile App Screens

| # | Screen | Purpose |
|---|--------|---------|
| 1 | Splash / Onboarding | Brand intro with 3 slides |
| 2 | Login / Register | Email/password auth |
| 3 | Role Selection | Customer / Provider role |
| 4 | Profile Setup | Complete user profile |
| 5 | **Home** (tab) | NL request bar + service categories + nearby providers |
| 6 | **Bookings** (tab) | Upcoming / Completed / Cancelled tabs |
| 7 | **AI Chat** (tab) | Conversational AI with task cards & agent trace |
| 8 | **Profile** (tab) | User info, settings, saved locations |
| 9 | Service Browse | Browse all service categories |
| 10 | Provider Matching | Ranked provider cards with trust scores |
| 11 | Provider Detail | Full profile + booking controls |
| 12 | Booking Confirmation | Success state with booking code |
| 13 | Booking Detail | Single booking info |
| 14 | Agent Trace | Step-by-step AI workflow timeline |
| 15 | Voice Agent | Voice input with waveform UI |
| 16 | Provider Dashboard | Provider's job management |
| 17 | Provider Availability | Manage time slots |
| 18 | Admin Dashboard | User management (block/unblock) |
| 19 | Chat Detail | Individual chat conversation |
| 20 | Settings screens | Language, privacy, saved locations, help |

---

## 📁 Project Structure

```
ustad-g/
├── apps/
│   ├── mobile/                    # React Native Expo app
│   │   ├── src/
│   │   │   ├── app/               # Expo Router screens
│   │   │   │   ├── (auth)/        # Login, Register, Forgot Password
│   │   │   │   ├── (tabs)/        # Home, Bookings, Chat, Profile
│   │   │   │   ├── (provider-tabs)/ # Provider dashboard tabs
│   │   │   │   └── (admin-tabs)/  # Admin dashboard
│   │   │   ├── screens/           # Screen components (36 screens)
│   │   │   ├── components/
│   │   │   │   ├── ui/            # Base components (Button, Card, Input)
│   │   │   │   └── features/      # Feature components (ProviderCard, etc.)
│   │   │   ├── services/          # API service layer
│   │   │   │   ├── agent.ts       # AI orchestration service
│   │   │   │   ├── agentBookingFlow.ts # Booking flow service
│   │   │   │   ├── auth.ts        # Authentication service
│   │   │   │   ├── bookings.ts    # Bookings CRUD
│   │   │   │   ├── providers.ts   # Provider queries
│   │   │   │   ├── speech.ts      # Voice-to-text service
│   │   │   │   └── ...
│   │   │   ├── hooks/             # Custom React hooks
│   │   │   ├── store/             # Zustand state management
│   │   │   ├── theme/             # Design system tokens
│   │   │   ├── types/             # TypeScript definitions
│   │   │   ├── constants/         # App constants
│   │   │   ├── utils/             # Utility functions
│   │   │   └── lib/               # Library configs (Supabase client)
│   │   ├── app.json               # Expo config
│   │   └── eas.json               # EAS Build config
│   │
│   └── supabase/                  # DB migrations & seeds (historical)
│
├── supabase/
│   ├── functions/
│   │   ├── orchestrate-service-request/  # Main AI orchestration
│   │   ├── booking-actions/              # Booking CRUD operations
│   │   ├── google-maps/                  # Maps proxy
│   │   ├── notifications/                # Notification service
│   │   ├── speech-to-text/               # Groq Whisper STT
│   │   └── _shared/                      # Shared modules
│   │       ├── auth.ts                   # JWT validation
│   │       ├── chat.ts                   # Groq conversational AI
│   │       ├── cors.ts                   # CORS handling
│   │       ├── geocode.ts               # Geocoding + Distance Matrix
│   │       ├── intent.ts                # Intent parsing (Groq)
│   │       └── ranking.ts              # Deterministic ranking formula
│   └── config.toml                      # Supabase local config
│
├── packages/
│   ├── ai/                        # AI module definitions
│   │   ├── langgraph/             # LangGraph workflow & nodes
│   │   ├── langchain/             # LangChain integration
│   │   ├── llms/                  # LLM provider configs
│   │   ├── prompts/               # Prompt templates
│   │   ├── schemas/               # Zod validation schemas
│   │   └── tools/                 # Tool definitions
│   └── shared/                    # Shared TypeScript types
│
├── docs/                          # Documentation
│   ├── architecture.md
│   ├── security.md
│   ├── deployment.md
│   └── testing.md
│
├── logs_artifact_tasks/           # Implementation plans & task lists
├── AGENTS.md                      # Development rules
├── IMPLEMENTATION_PLAN.md         # Full engineering plan
├── design.md                      # UI design system
└── .env.example                   # Environment template
```

---

## 🚀 Getting Started

### Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 18+ | https://nodejs.org |
| npm | 9+ | Bundled with Node.js |
| Expo CLI | Latest | `npm install -g expo-cli` |
| Supabase CLI | Latest | `npm install -g supabase` |

### 1. Clone & Setup

```bash
git clone https://github.com/Aazib-Ai/ustad-g.git
cd ustad-g

# Copy environment file
copy .env.example apps\mobile\.env
```

### 2. Configure Environment

Edit `apps/mobile/.env`:
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
EXPO_PUBLIC_APP_ENV=development
```

### 3. Install Dependencies

```bash
npm install --prefix apps/mobile
```

### 4. Configure Supabase Backend

Set server secrets in Supabase Dashboard → Settings → Edge Functions → Secrets:
```
GROQ_API_KEY           = gsk_your_groq_key
GROQ_MODEL             = llama-3.3-70b-versatile
NVIDIA_NIM_API_KEY     = nvapi-your_nvidia_key
NVIDIA_NIM_BASE_URL    = https://integrate.api.nvidia.com/v1
NVIDIA_NIM_MODEL       = meta/llama-3.1-70b-instruct
GOOGLE_MAPS_API_KEY    = AIzaSy_your_maps_key
GOOGLE_GEOCODING_API_KEY       = AIzaSy_your_geocoding_key
GOOGLE_DISTANCE_MATRIX_API_KEY = AIzaSy_your_distance_key
```

### 5. Run the App

```bash
npm start --prefix apps/mobile
```

Scan QR code with **Expo Go** app on your phone, or press `a` for Android emulator.

---

## ☁️ Edge Function Deployment

```bash
supabase login
supabase link --project-ref your-project-ref
supabase functions deploy orchestrate-service-request
supabase functions deploy booking-actions
supabase functions deploy google-maps
supabase functions deploy notifications
supabase functions deploy speech-to-text
```

---

## 💡 Innovation & Agency

### How Agency is Achieved

1. **Autonomous Decision-Making**: The agent independently decides whether to respond conversationally, ask for clarification, or trigger the full service workflow — no hardcoded IF/ELSE menu.

2. **Multi-Step Orchestration**: A single user message triggers up to 9 autonomous agent steps (intent → geocode → discover → distance → rank → book → remind → follow-up → trace).

3. **Bilingual NLU**: The agent understands Roman Urdu, Urdu, and English natively — parsing intent from informal language like "Mujhe kal subah G-13 mein AC technician chahiye".

4. **Transparent Trace**: Every agent decision is logged and visible to users — showing tool usage, decision reasons, and timing per step.

5. **Fallback Intelligence**: Multi-level fallback chains ensure the agent always provides a useful response, even when external APIs fail.

### What Makes It Innovative

- **Agentic, Not Menu-Based**: Unlike traditional service apps with dropdown menus, Ustad G uses AI to understand free-form requests.
- **Trust Score System**: Deterministic, explainable ranking formula — the LLM explains but never overrides scores.
- **Voice-First Design**: Supports voice input via Groq Whisper, critical for users who prefer speaking in Urdu.
- **Local Economy Focus**: Designed specifically for Pakistan's informal service sector with culturally appropriate UX.

---

## ⚠️ Limitations & Future Work

### Current Limitations
- Provider data is seeded (demo), not crowd-sourced
- No payment integration yet
- No push notifications (in-app reminders only)
- Single-city focus (Islamabad/Rawalpindi + Lahore)

### Future Roadmap
- **Phase 2**: Voice output (TTS), push notifications, reviews system
- **Phase 3**: Provider registration app, real-time earnings dashboard
- **Phase 4**: Payment integration (JazzCash/Easypaisa), WhatsApp notifications, multi-city expansion, RAG-based Q&A

---

## 👥 Team

| Member | Role |
|--------|------|
| **Aryan Mirza** | Mobile Development, AI Integration, UI/UX |
| **Aazib** | Backend (Supabase), Database, Edge Functions |

---

## 📄 License

This project is licensed under the MIT License — see [LICENSE](LICENSE) for details.

---

> **Ustad G** — *Connecting Pakistan to trusted local services through the power of Agentic AI* 🇵🇰
