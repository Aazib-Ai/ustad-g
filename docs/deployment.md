# Ustad G — Deployment Guide

> How to deploy Ustad G across all environments.

---

## Environments

| Environment | Mobile | Supabase | Purpose |
|-------------|--------|----------|---------|
| Development | Expo Dev Server | Supabase Local | Local development |
| Staging | EAS Preview | Supabase Staging Project | Pre-release QA |
| Production | EAS Build (APK/AAB) | Supabase Production | Live users |

## Prerequisites

- Node.js 18+
- Expo CLI (`npx expo`)
- EAS CLI (`npm install -g eas-cli`)
- Supabase CLI (`npm install -g supabase`)
- Git

## Local Development Setup

```bash
# 1. Clone repository
git clone https://github.com/your-org/ustad-g.git
cd ustad-g

# 2. Install dependencies
cd apps/mobile && npm install

# 3. Copy environment variables
cp ../../.env.example .env
# Fill in your values

# 4. Start Supabase locally
cd ../supabase && supabase start

# 5. Run migrations and seed
supabase db push
supabase db seed

# 6. Deploy Edge Functions locally
supabase functions serve

# 7. Start mobile app
cd ../mobile && npx expo start
```

## Production Deployment

```bash
# 1. Deploy Supabase migrations
supabase db push --linked

# 2. Deploy Edge Functions
supabase functions deploy orchestrate-service-request
supabase functions deploy google-maps
supabase functions deploy booking-actions
supabase functions deploy notifications

# 3. Set Edge Function secrets
supabase secrets set GROQ_API_KEY=xxx NVIDIA_NIM_API_KEY=xxx ...

# 4. Build mobile app
eas build --platform android
eas build --platform ios

# 5. Submit to stores
eas submit --platform android
eas submit --platform ios
```

---

*See AGENTS.md Section 7 for environment variable rules.*
