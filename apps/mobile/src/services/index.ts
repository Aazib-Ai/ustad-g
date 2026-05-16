/**
 * apps/mobile/src/services/index.ts
 * 
 * API service layer — all communication with Supabase and Edge Functions.
 * 
 * Planned services:
 *   supabase.ts           — Supabase client initialization
 *   auth.service.ts       — Auth operations (login, register, logout, session)
 *   profile.service.ts    — Profile CRUD
 *   categories.service.ts — Fetch service categories
 *   providers.service.ts  — Provider search and detail fetch
 *   booking.service.ts    — Create, update, cancel bookings
 *   agent.service.ts      — Call Edge Functions for AI workflow
 *   trace.service.ts      — Fetch agent trace logs
 *   chat.service.ts       — Chat message operations
 * 
 * Rules:
 *   - Never call Groq, NVIDIA, or Google server APIs directly from here.
 *   - All AI operations go through Supabase Edge Functions.
 *   - Always handle errors and return typed responses.
 */

// TODO: Export all services from here
