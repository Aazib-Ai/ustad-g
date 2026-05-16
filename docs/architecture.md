# Ustad G — System Architecture

> Detailed system architecture and data flow documentation.

---

## Overview

Ustad G follows a three-tier architecture: **Mobile App → Supabase (BaaS) → External Services**.

All sensitive operations (LLM calls, server-side Google APIs, database mutations beyond RLS) run inside Supabase Edge Functions. The mobile app never directly accesses Groq, NVIDIA NIM, or server-restricted Google APIs.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        MOBILE APP                               │
│  React Native Expo + TypeScript                                 │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐  │
│  │  Screens  │ │Components│ │  Hooks   │ │ Services (API)   │  │
│  └──────────┘ └──────────┘ └──────────┘ └────────┬─────────┘  │
│                                                    │            │
│  Allowed: EXPO_PUBLIC_SUPABASE_URL, ANON_KEY,     │            │
│           EXPO_PUBLIC_GOOGLE_MAPS_KEY (restricted)  │            │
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
              ┌──────────┐ ┌─────────┐ ┌───────┐ ┌──────┐ ┌──────┐
              │  Groq    │ │ NVIDIA  │ │Google │ │Google│ │Google│
              │  (LLM)   │ │  NIM    │ │Geocode│ │Dist. │ │Places│
              │          │ │ (LLM)   │ │       │ │Matrix│ │      │
              └──────────┘ └─────────┘ └───────┘ └──────┘ └──────┘
```

## Data Flow: Service Request

```
1. User types NL request in mobile app
2. Mobile calls Edge Function: orchestrate-service-request
3. Edge Function validates JWT + input
4. LangGraph workflow starts:
   a. intentUnderstandingNode → Groq parses intent
   b. locationResolutionNode → Google Geocoding resolves area
   c. providerDiscoveryNode → Supabase query for providers
   d. distanceCalculationNode → Google Distance Matrix
   e. rankingNode → Deterministic scoring
   f. bookingNode → DB insert (booking + slot update)
   g. followUpNode → DB insert (reminder + follow-up)
   h. traceLoggerNode → DB insert (agent traces)
5. Edge Function returns structured response to mobile
6. Mobile displays results (matching, confirmation, trace)
```

## Key Design Decisions

- **Edge Functions as gateway**: All LLM and server API calls are proxied through Edge Functions for security.
- **Deterministic ranking**: LLM explains but never computes scores — formula is hardcoded.
- **RLS everywhere**: Every table has Row Level Security; the mobile app uses anon key only.
- **Fallback chains**: Every external dependency has a fallback (Groq→template, Google→Haversine, etc.).

---

*See AGENTS.md for full development rules.*
*See IMPLEMENTATION_PLAN.md for database schema and workflow details.*
