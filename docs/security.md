# Ustad G — Security Model

> Security architecture, RLS policies, API key management, and data privacy.

---

## Principles

1. **Defense in depth** — security at every layer (mobile, auth, RLS, Edge Functions)
2. **Least privilege** — mobile app gets anon key only; server functions get service role
3. **Never trust the client** — all mutations validated server-side
4. **Sanitize everything** — no secrets or PII in logs or traces

---

## Environment Variable Classification

### Mobile-Safe Variables (`EXPO_PUBLIC_*`)

These are embedded in the mobile app bundle. **They are public by design.**
Security is enforced by Supabase RLS, not by hiding these values.

| Variable | Purpose | Risk if Leaked |
|----------|---------|----------------|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project URL | 🟢 Low — public, protected by RLS |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Anonymous/public key | 🟢 Low — RLS-restricted, no admin access |
| `EXPO_PUBLIC_APP_ENV` | Environment flag | ⚪ None — informational |

### Server-Only Variables (Edge Function Secrets)

These are **never** embedded in the mobile app. They are set via `supabase secrets set`.

| Variable | Purpose | Risk if Leaked |
|----------|---------|----------------|
| `SUPABASE_SERVICE_ROLE_KEY` | Bypasses RLS — full DB access | 🔴 **CRITICAL** — full data access |
| `JWT_SECRET` | JWT signing secret | 🔴 **CRITICAL** — auth bypass |
| `GROQ_API_KEY` | Groq LLM API access | 🟠 **HIGH** — billing abuse |
| `GROQ_MODEL` | Groq model name | ⚪ Low — informational |
| `NVIDIA_NIM_API_KEY` | NVIDIA NIM API access | 🟠 **HIGH** — billing abuse |
| `NVIDIA_NIM_BASE_URL` | NVIDIA NIM endpoint | ⚪ Low — informational |
| `NVIDIA_NIM_MODEL` | NVIDIA NIM model name | ⚪ Low — informational |
| `GOOGLE_MAPS_API_KEY` | Server-restricted Maps key | 🟠 **HIGH** — billing abuse |
| `GOOGLE_PLACES_API_KEY` | Places API (server) | 🟠 **HIGH** — billing abuse |
| `GOOGLE_GEOCODING_API_KEY` | Geocoding API | 🟠 **HIGH** — billing abuse |
| `GOOGLE_DISTANCE_MATRIX_API_KEY` | Distance Matrix API | 🟠 **HIGH** — billing abuse |
| `APP_ENV` | Server environment flag | ⚪ Low — informational |

---

## Security Architecture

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

## Enforcement Rules

1. **Expo only bundles `EXPO_PUBLIC_*` variables** — server secrets are architecturally inaccessible from the mobile app
2. **Runtime validation** — both mobile (`validateMobileEnv()`) and server (`validateServerEnv()`) configs validate all required vars on startup
3. **Dev-mode guard** — `devCheckNoServerSecrets()` warns if any server secret is accidentally accessible in the mobile runtime
4. **`.gitignore`** — `.env` files are excluded from version control
5. **Edge Function boundary** — all LLM calls, Google server API calls, and service role operations happen exclusively inside Edge Functions
6. **Google key types** — mobile uses platform-restricted keys (Android/iOS); server uses IP-restricted keys

---

## Runtime Validation

### Mobile (apps/mobile/src/lib/env.ts)

```typescript
// In _layout.tsx (app startup):
import { validateMobileEnv, devCheckNoServerSecrets } from '@/lib/env';

validateMobileEnv();       // Throws if SUPABASE_URL or ANON_KEY missing
devCheckNoServerSecrets(); // Dev-mode: warns if server secrets leak
```

### Server (apps/supabase/functions/_shared/env.ts)

```typescript
// At the top of every Edge Function:
import { validateServerEnv, serverEnv } from '../_shared/env.ts';

validateServerEnv(); // Throws with ALL missing vars listed

// Use typed accessors:
const response = await groqClient(serverEnv.groqApiKey);
```

---

## API Key Segregation

| Key | Location | Restriction Type |
|-----|----------|-----------------|
| SUPABASE_ANON_KEY | Mobile app | RLS-restricted, public-safe |
| SUPABASE_SERVICE_ROLE_KEY | Edge Functions only | Bypasses RLS |
| GROQ_API_KEY | Edge Functions only | Server secret |
| NVIDIA_NIM_API_KEY | Edge Functions only | Server secret |
| GOOGLE_MAPS_KEY (mobile) | Mobile app (future) | Platform-restricted (Android/iOS) |
| GOOGLE_*_API_KEY (server) | Edge Functions only | IP-restricted |

---

## Row Level Security

RLS is enabled on **every** production table. See `apps/supabase/policies/rls_policies.sql` for full policy definitions.

### RLS Policy Summary

| Table | Read | Write | Delete |
|-------|------|-------|--------|
| `profiles` | Own profile only | Own profile only | Admin only |
| `service_categories` | All (public) | Admin only | Admin only |
| `providers` | All active (public) | Own profile only | Admin only |
| `provider_services` | All active (public) | Own provider only | Own provider only |
| `availability_slots` | All available (public) | Own provider only | Own provider only |
| `bookings` | Own bookings only | Via Edge Function | Via Edge Function |
| `reminders` | Own reminders only | Via Edge Function | Via Edge Function |
| `follow_ups` | Own follow-ups only | Via Edge Function | Via Edge Function |
| `agent_traces` | Own traces only | Via Edge Function | None |
| `reviews` | All (public) | After completed booking | Admin only |
| `chat_messages` | Own session only | Own session only | None |

---

## Data Privacy

- Agent traces are sanitized before storage
- No API keys, tokens, or PII in trace logs
- Phone numbers stored only when necessary
- Auth tokens never logged
- Traces may store: service type, general area, provider name, tool used, decision reason

---

## Developer Checklist

Before every commit, verify:

- [ ] No `.env` file in staged changes
- [ ] No server secret names in `apps/mobile/` source files
- [ ] No hardcoded API keys in any source file
- [ ] `EXPO_PUBLIC_*` prefix used for all mobile-side variables
- [ ] Edge Functions import secrets from `_shared/env.ts`
- [ ] New env vars added to `.env.example` with comments
- [ ] RLS policies cover any new tables

---

*See AGENTS.md Sections 7-9 for full security rules.*
*See `.env.example` for the complete variable list.*
