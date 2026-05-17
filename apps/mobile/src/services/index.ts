/**
 * apps/mobile/src/services/index.ts
 * 
 * API service layer — all communication with Supabase and Edge Functions.
 * 
 * Services:
 *   auth.ts           — Auth operations (login, register, logout, session)
 *   profile.ts        — Profile CRUD
 *   categories.ts     — Fetch service categories (cached)
 *   providers.ts      — Provider search and detail fetch
 *   bookings.ts       — Create, update, cancel bookings
 *   agent.ts          — Call Edge Functions for AI workflow + trace logs
 * 
 * Rules:
 *   - Never call Groq, NVIDIA, or Google server APIs directly from here.
 *   - All AI operations go through Supabase Edge Functions.
 *   - Always handle errors and return typed responses.
 */

export * from './auth';
export * from './profile';
export * from './categories';
export * from './providers';
export * from './bookings';
export * from './agent';
