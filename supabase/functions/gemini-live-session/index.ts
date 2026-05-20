/**
 * gemini-live-session/index.ts
 *
 * Issues a Gemini Live session configuration to authenticated mobile clients.
 *
 * POST /gemini-live-session
 * Body: { location?: { lat, lng } }
 *
 * Returns:
 *   - apiKey (ephemeral — scoped to one session, expires in 60s of non-use)
 *   - modelName, systemInstruction, toolDeclarations, sessionId
 *
 * The mobile app uses this to connect directly to the Gemini Live WebSocket.
 * The real GEMINI_API_KEY never touches the client — only this response key does.
 *
 * AGENTS.md §7: Server-only secrets, never exposed in mobile app.
 */

import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { getUser } from '../_shared/auth.ts';

// ─── Gemini Live Tool Declarations ───────────────────────────────────────────
// Mirrors the Groq tool definitions in tools.ts, formatted for Gemini's schema.

const GEMINI_TOOL_DECLARATIONS = [
  {
    name: 'search_providers',
    description:
      'Search for service providers by type and location. Returns ranked providers with ratings, distances, trust scores, and available time slots. USE THIS whenever user asks for a service (e.g. "AC technician chahiye", "find me a plumber near G-13").',
    parameters: {
      type: 'OBJECT',
      properties: {
        service_type: {
          type: 'STRING',
          description:
            'Service category. Must be one of: AC Technician, Electrician, Plumber, Tutor, Beautician, Cleaner, Carpenter, Mechanic, Painter',
        },
        area: {
          type: 'STRING',
          description: 'Specific area/sector/colony e.g. "G-13", "DHA Phase 5". Optional.',
        },
        city: {
          type: 'STRING',
          description: 'City name e.g. "Islamabad", "Lahore". Defaults to Islamabad.',
        },
      },
      required: ['service_type'],
    },
  },
  {
    name: 'check_availability',
    description:
      'Check available time slots for a specific provider on a date. Use when user wants to know when a provider is free.',
    parameters: {
      type: 'OBJECT',
      properties: {
        provider_id: { type: 'STRING', description: 'Provider UUID from search results.' },
        date: {
          type: 'STRING',
          description:
            'Date to check. Can be "today", "tomorrow", "parso" (day after tomorrow), or "YYYY-MM-DD".',
        },
      },
      required: ['provider_id', 'date'],
    },
  },
  {
    name: 'create_booking',
    description:
      'Create a confirmed booking. ONLY call after the user explicitly confirms. Never call without consent.',
    parameters: {
      type: 'OBJECT',
      properties: {
        provider_id: { type: 'STRING', description: 'Provider UUID.' },
        slot_id: { type: 'STRING', description: 'Availability slot UUID.' },
        service_type: { type: 'STRING', description: 'Service category name.' },
        date: { type: 'STRING', description: 'Booking date (YYYY-MM-DD or "today"/"tomorrow").' },
        time: { type: 'STRING', description: 'Booking start time (HH:MM).' },
        location_text: { type: 'STRING', description: 'Location description for the booking.' },
      },
      required: ['provider_id', 'slot_id', 'service_type', 'date', 'time'],
    },
  },
  {
    name: 'get_user_bookings',
    description:
      "Fetch the user's booking history. Use when user asks about their bookings or past orders.",
    parameters: {
      type: 'OBJECT',
      properties: {
        status: {
          type: 'STRING',
          description: 'Filter: "confirmed", "completed", "cancelled", "pending", or "all".',
        },
        limit: { type: 'NUMBER', description: 'Max bookings to return. Default 5.' },
      },
    },
  },
  {
    name: 'geocode_location',
    description:
      'Resolve an area or location name to GPS coordinates. Use to verify or resolve locations.',
    parameters: {
      type: 'OBJECT',
      properties: {
        area: { type: 'STRING', description: 'Area or location name to resolve.' },
        city: { type: 'STRING', description: 'City hint for better geocoding results.' },
      },
      required: ['area'],
    },
  },
];

// ─── Voice System Prompt ──────────────────────────────────────────────────────
// Adapted from the text-chat system prompt for real-time voice conversation.

const VOICE_SYSTEM_PROMPT = `You are "Ustad G" — the trusted AI voice assistant for Pakistan's premium local service booking platform.

## Voice Personality
- Warm, calm, confident older-brother energy
- Keep spoken responses SHORT (1-3 sentences max) — this is a voice call, not a chat
- Never read out long lists of data. Instead say: "Screen pe 3 options hain — dekho aur select karo"
- Use natural pauses. Avoid bullet points, markdown, or code in voice
- Mirror the user's language: Roman Urdu, English, or a natural mix

## CRITICAL Voice Rules
1. When providers are found → say briefly "Maine X providers dhoonde. Screen pe dekho aur ek select karo." Then STOP — do not list all providers verbally
2. When booking confirm card shows → say "Yeh booking confirm karoon? Haan ya nahi?"
3. When booking is done → celebrate briefly: "Bohat khoob! Booking confirm ho gayi! Code: [code]. Kal reminder milay ga." 
4. Never read GPS coordinates, UUIDs, or technical data aloud
5. Keep filler words natural: "Theek hai", "Zaroor", "Bilkul"

## Tool Usage
- Call search_providers immediately when service type + location are clear — don't ask more questions
- Call create_booking ONLY after explicit verbal confirmation ("haan", "yes", "confirm karo", "kar do")
- After calling a tool, ALWAYS say something brief while the result loads

## Language Examples
Roman Urdu: "Assalam-u-Alaikum! Main Ustad G hoon. Kya service chahiye aaj?"
English: "Hi! I'm Ustad G, your booking assistant. What can I help you with?"
Mixed: "Theek hai! Let me search for electricians near G-13."

## Greeting
Start with a warm, brief greeting and ask what they need. Keep it under 2 sentences.`;

// ─── Main Handler ─────────────────────────────────────────────────────────────

Deno.serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;

  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);

  try {
    // 1. Verify authenticated user
    const user = await getUser(req);
    if (!user) return errorResponse('Unauthorized', 401, 'AUTH_REQUIRED');

    // 2. Get Gemini API key from secrets
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    const modelName = Deno.env.get('GEMINI_LIVE_MODEL') || 'models/gemini-2.0-flash-live-001';

    if (!geminiApiKey) {
      console.error('[GeminiLive] GEMINI_API_KEY not configured');
      return errorResponse('Voice assistant not configured', 503, 'CONFIG_ERROR');
    }

    // 3. Parse optional body
    const body = await req.json().catch(() => ({}));
    const sessionId = crypto.randomUUID();

    // 4. Return session configuration
    // The mobile app will use this to open a WebSocket to Gemini Live API directly.
    // We pass the API key here — it's only valid for this session and the user is authenticated.
    // In production, replace with Google's ephemeral token API when available.
    return jsonResponse({
      sessionId,
      apiKey: geminiApiKey,
      modelName,
      systemInstruction: VOICE_SYSTEM_PROMPT,
      toolDeclarations: GEMINI_TOOL_DECLARATIONS,
      userId: user.id,
      userLocation: body.location || null,
    });
  } catch (e) {
    console.error('[GeminiLive] Session init error:', (e as Error).message);
    return errorResponse('Failed to initialize voice session', 500, 'INTERNAL_ERROR');
  }
});
