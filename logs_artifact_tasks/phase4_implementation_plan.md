# Phase 4 — Environment Variables & Secret Strategy

## Implementation Plan

---

### Objective

Establish a bulletproof environment variable strategy that enforces strict separation between mobile-safe and server-only secrets. No sensitive key should ever be accessible from the mobile app — all LLM calls, server Google APIs, and admin operations must flow through Supabase Edge Functions.

### Why This Matters

A single leaked API key can:
- Drain Groq/NVIDIA NIM billing in hours
- Expose user data via Supabase service role key
- Allow unrestricted Google API abuse
- Compromise the entire platform

This phase makes it **architecturally impossible** for the mobile app to access server secrets.

---

### Core Rules (from user requirements)

| # | Rule |
|---|------|
| 1 | Mobile app must never access service role key |
| 2 | Mobile app must never directly call Groq or NVIDIA NIM |
| 3 | Mobile app must never expose unrestricted Google API keys |
| 4 | All sensitive calls must happen inside Supabase Edge Functions |
| 5 | Add clear comments in `.env.example` |
| 6 | Add docs explaining which variables are mobile-safe vs server-only |
| 7 | Add runtime checks for missing required environment variables |

---

### Variable Classification

#### Mobile-Safe (`EXPO_PUBLIC_*` prefix)

| Variable | Purpose | Risk if Leaked |
|----------|---------|----------------|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project URL | Low — public, protected by RLS |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous key | Low — RLS-restricted, no admin access |
| `EXPO_PUBLIC_APP_ENV` | App environment flag | None — informational |

> These are embedded in the mobile bundle. They are public by design. Security is enforced by RLS policies, not by hiding these keys.

#### Server-Only (Edge Function secrets)

| Variable | Purpose | Risk if Leaked |
|----------|---------|----------------|
| `SUPABASE_SERVICE_ROLE_KEY` | Bypasses RLS — full DB access | **CRITICAL** — full data access |
| `GROQ_API_KEY` | Groq LLM API access | **HIGH** — billing abuse |
| `GROQ_MODEL` | Groq model name | Low — informational |
| `NVIDIA_NIM_API_KEY` | NVIDIA NIM API access | **HIGH** — billing abuse |
| `NVIDIA_NIM_BASE_URL` | NVIDIA NIM endpoint | Low — informational |
| `NVIDIA_NIM_MODEL` | NVIDIA NIM model name | Low — informational |
| `GOOGLE_MAPS_API_KEY` | Server-restricted Maps key | **HIGH** — billing abuse |
| `GOOGLE_PLACES_API_KEY` | Places API (server) | **HIGH** — billing abuse |
| `GOOGLE_GEOCODING_API_KEY` | Geocoding API | **HIGH** — billing abuse |
| `GOOGLE_DISTANCE_MATRIX_API_KEY` | Distance Matrix API | **HIGH** — billing abuse |
| `JWT_SECRET` | JWT signing secret | **CRITICAL** — auth bypass |
| `APP_ENV` | Server environment flag | Low — informational |

---

### Architecture

```
┌────────────────────────────────────┐
│         MOBILE APP BUNDLE          │
│                                    │
│  ✅ EXPO_PUBLIC_SUPABASE_URL       │
│  ✅ EXPO_PUBLIC_SUPABASE_ANON_KEY  │
│  ✅ EXPO_PUBLIC_APP_ENV            │
│                                    │
│  ❌ No GROQ_API_KEY               │
│  ❌ No NVIDIA_NIM_API_KEY         │
│  ❌ No SERVICE_ROLE_KEY           │
│  ❌ No GOOGLE server keys         │
│  ❌ No JWT_SECRET                 │
│                                    │
│  Mobile → Supabase Auth (anon key)│
│  Mobile → Supabase DB (RLS only)  │
│  Mobile → Edge Functions (HTTPS)  │
└──────────────┬─────────────────────┘
               │ HTTPS calls
┌──────────────▼─────────────────────┐
│      SUPABASE EDGE FUNCTIONS       │
│                                    │
│  ✅ All server secrets available   │
│  ✅ JWT validation                 │
│  ✅ Groq/NVIDIA calls happen here  │
│  ✅ Google server API calls here   │
│  ✅ Service role DB access here    │
│                                    │
│  Runtime validation on startup:    │
│  → Missing key = function fails    │
│  → Clear error message logged      │
└────────────────────────────────────┘
```

---

### Deliverables

| # | Deliverable | File(s) |
|---|-------------|---------|
| 1 | Updated `.env.example` | `.env.example` — with all vars, comments, sections |
| 2 | Mobile env config | `apps/mobile/src/lib/env.ts` — typed env access + validation |
| 3 | Server env config | `apps/supabase/functions/_shared/env.ts` — server env validation |
| 4 | Runtime validation | `packages/shared/validation/env.validation.ts` — validators |
| 5 | Security docs update | `docs/security.md` — env var section expanded |

---

### Dependencies

| Dependency | Source | Used For |
|------------|--------|----------|
| `AGENTS.md` Section 7 | Phase 2 | Canonical env var list |
| `.env.example` | Phase 3 | Existing file to update |
| `docs/security.md` | Phase 3 | Existing file to expand |
| `apps/mobile/src/lib/supabase.ts` | Phase 3 | References env vars |

---

### Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Dev accidentally adds server key to mobile | Expo only bundles `EXPO_PUBLIC_*`; runtime check warns if non-public var accessed |
| Missing env var causes silent failure | Runtime validation throws clear error on startup |
| `.env` committed to git | `.gitignore` already covers it; add pre-commit hook recommendation |
| Dev uses wrong Google key type | Comments in `.env.example` specify restriction type per key |

---

### Validation Criteria

- [ ] `.env.example` has clear section headers and comments per variable
- [ ] All 3 mobile vars + 12 server vars present
- [ ] Mobile env config only accesses `EXPO_PUBLIC_*` vars
- [ ] Server env config validates all required secrets on startup
- [ ] Runtime checks throw descriptive errors for missing vars
- [ ] `docs/security.md` documents mobile-safe vs server-only classification
- [ ] No server secret name appears in any mobile-side file (except `.env.example`)
