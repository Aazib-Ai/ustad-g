# Ustad G — Security

> For the complete security model, see [docs/security.md](docs/security.md).

## Quick Summary

- **Mobile app** uses only `EXPO_PUBLIC_*` variables (anon key, restricted Maps key)
- **Server secrets** (Groq, NVIDIA, service role, Google server key) stay in Edge Functions
- **Row Level Security** enabled on all production tables
- **All mutations** validated server-side in Edge Functions
- **Agent traces** sanitized — no secrets or PII stored
- **Double-booking** prevented via slot status checks
- **Input validation** at mobile, Edge Function, and database layers
