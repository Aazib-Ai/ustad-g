# Ustad G 🇵🇰

> Install dependencies:

```bash
npm install --prefix apps/mobile
```

Run the app:

```bash
npm start --prefix apps/mobile
```






**Agentic AI Service Orchestration Platform** — connects users to trusted local service providers through intelligent, transparent, multi-step AI workflows.

Built with React Native (Expo) + Supabase + LangGraph + Groq + NVIDIA NIM.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Prerequisites](#prerequisites)
- [1 — Clone & Environment Setup](#1--clone--environment-setup)
- [2 — Install All Dependencies (One Command)](#2--install-all-dependaencies-one-command)
- [3 — Configure Supabase (Backend)](#3--configure-supabase-backend)
- [4 — Run the App (One Command)](#4--run-the-app-one-command)
- [Project Structure](#project-structure)
- [API Keys Reference](#api-keys-reference)
- [Demo Flow](#demo-flow)

---

## Architecture Overview

```
Mobile App (React Native Expo)
    ↓ calls
Supabase Edge Functions (Deno)
    ↓ orchestrates
LangGraph Agent Workflow
    ├── Groq       — Fast intent parsing, Roman Urdu/English chat
    ├── NVIDIA NIM — Advanced reasoning, ranking explanations
    └── Google Maps — Geocoding, Distance Matrix, Places
    ↓ persists to
Supabase PostgreSQL (with RLS)
```

---

## Prerequisites

Install these tools before anything else:

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 18+ | https://nodejs.org |
| npm | 9+ | Bundled with Node.js |
| Supabase CLI | Latest | `npm install -g supabase` |
| Expo CLI | Latest | `npm install -g expo-cli` |
| Docker Desktop | Latest | https://www.docker.com/products/docker-desktop (required for local Supabase) |

> **Windows users:** Make sure Docker Desktop is running before starting Supabase locally.

---

## 1 — Clone & Environment Setup

```bash
# Clone the repo
git clone https://github.com/your-org/ustad-g.git
cd "ustad-g"

# Copy environment file
copy .env.example apps\mobile\.env
```

Then open `apps\mobile\.env` and fill in your real values:

```env
# REQUIRED — Get from your Supabase project dashboard
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Leave as-is for local development
EXPO_PUBLIC_APP_ENV=development
```

> **Server secrets** (Groq, NVIDIA NIM, Google Maps) are set separately via `supabase secrets set` — see [Step 3](#3--configure-supabase-backend).

---

## 2 — Install All Dependencies (One Command)

Run this single command from the project root to install mobile app dependencies:

```bash
npm install --prefix apps/mobile
```

**That's it.** The mobile app's `node_modules` will be installed at `apps/mobile/node_modules`.

> The `packages/ai` and `packages/shared` folders contain TypeScript source that is imported directly by Supabase Edge Functions at runtime via Deno — no npm install needed for them.

---

## 3 — Configure Supabase (Backend)

### Option A — Use Supabase Cloud (Recommended for Demo)

1. Create a free project at https://supabase.com
2. Copy your **Project URL** and **Anon Key** into `apps/mobile/.env`
3. Run migrations in the Supabase SQL Editor (paste each file in order):
   - `apps/supabase/migrations/001_create_tables.sql`
   - `apps/supabase/migrations/002_enable_rls.sql`
   - `apps/supabase/policies/rls_policies.sql`
4. Seed demo data (paste in SQL Editor):
   - `apps/supabase/seed/seed_data.sql`
   - `apps/supabase/seed/seed_services_slots.sql`
5. Set server secrets in your Supabase project → Settings → Edge Functions → Secrets:

```
GROQ_API_KEY           = gsk_your_groq_key
GROQ_MODEL             = llama-3.3-70b-versatile
NVIDIA_NIM_API_KEY     = nvapi-your_nvidia_key
NVIDIA_NIM_BASE_URL    = https://integrate.api.nvidia.com/v1
NVIDIA_NIM_MODEL       = meta/llama-3.1-70b-instruct
GOOGLE_MAPS_API_KEY    = AIzaSy_your_maps_key
GOOGLE_GEOCODING_API_KEY       = AIzaSy_your_geocoding_key
GOOGLE_DISTANCE_MATRIX_API_KEY = AIzaSy_your_distance_key
APP_ENV                = development
```

6. Deploy Edge Functions:

```bash
supabase login
supabase link --project-ref your-project-ref
supabase functions deploy orchestrate-service-request
supabase functions deploy booking-actions
supabase functions deploy google-maps
supabase functions deploy notifications
```

---



## 4 — Run the App (One Command)

```bash
npm start --prefix apps/mobile
```

This runs `npx expo start` inside `apps/mobile`.

**Then choose your target:**

| Key | Action |
|-----|--------|
| `i` | Open iOS Simulator (Mac only) |
| `a` | Open Android Emulator |
| `w` | Open in Web Browser |
| Scan QR | Open on physical device via **Expo Go** app |

> **Physical device:** Install [Expo Go](https://expo.dev/go) on your phone, scan the QR code printed in terminal.

---

