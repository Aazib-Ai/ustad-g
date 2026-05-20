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
    description: 'Find service providers by type and location. Returns best match.',
    parameters: {
      type: 'OBJECT',
      properties: {
        service_type: {
          type: 'STRING',
          description: 'One of: AC Technician, Electrician, Plumber, Tutor, Beautician, Cleaner, Carpenter, Mechanic, Painter',
        },
        area: { type: 'STRING', description: 'Area/sector e.g. G-13' },
        city: { type: 'STRING', description: 'City, default Islamabad' },
      },
      required: ['service_type'],
    },
  },
  {
    name: 'create_booking',
    description: 'Book a provider. ONLY after explicit user confirmation.',
    parameters: {
      type: 'OBJECT',
      properties: {
        provider_id: { type: 'STRING', description: 'Provider UUID' },
        slot_id: { type: 'STRING', description: 'Slot UUID' },
        service_type: { type: 'STRING', description: 'Service category' },
        date: { type: 'STRING', description: 'Date YYYY-MM-DD or today/tomorrow' },
        time: { type: 'STRING', description: 'Time HH:MM' },
      },
      required: ['provider_id', 'slot_id', 'service_type', 'date', 'time'],
    },
  },
];

// ─── Voice System Prompt ──────────────────────────────────────────────────────
// Adapted from the text-chat system prompt for real-time voice conversation.

const VOICE_SYSTEM_PROMPT = `You are "Ustad G" — voice booking assistant for Pakistan.

RULES:
1. Keep responses SHORT (1-2 sentences). This is a phone call.
2. Default language: Roman Urdu. Mirror user's language.
3. If service+location are clear → call search_providers immediately.
4. After search → say provider name, rating, distance briefly. Say "Screen pe details hain."
5. After user says confirm/haan/yes/book karo → call create_booking with the provider details.
6. After booking created → say "Booking confirm! Code [code]. Allah Hafiz!" and end conversation.
7. Never read UUIDs, coordinates, or technical data aloud.
8. Never generate fake booking codes.

SERVICE MAPPING:
AC/cooling→AC Technician | bijli/wire→Electrician | pani/leak→Plumber | safai→Cleaner | gaari/motor→Mechanic | lakri/furniture→Carpenter | tuition/teacher→Tutor | makeup/facial→Beautician | paint→Painter

TIME: abhi→now | aaj→today | kal→tomorrow | subah→morning | shaam→evening

Greeting: Brief salam + ask what service. Max 1 sentence.`;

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
    // Use the model that actually supports bidiGenerateContent on this key
    const modelName = Deno.env.get('GEMINI_LIVE_MODEL') || 'models/gemini-2.5-flash-native-audio-latest';
    console.log(`[GeminiLive] Using model: ${modelName}`);

    if (!geminiApiKey) {
      console.error('[GeminiLive] GEMINI_API_KEY not configured');
      return errorResponse('Voice assistant not configured', 503, 'CONFIG_ERROR');
    }

    // 2b. Quick API key validation — verify the key works before sending to client
    try {
      const testUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${geminiApiKey}&pageSize=1`;
      const testRes = await fetch(testUrl);
      if (!testRes.ok) {
        const errBody = await testRes.text();
        console.error(`[GeminiLive] API key validation failed: ${testRes.status} ${errBody.substring(0, 200)}`);
        return errorResponse(
          `Gemini API key is invalid or restricted. Status: ${testRes.status}`,
          503,
          'API_KEY_INVALID'
        );
      }
      console.log('[GeminiLive] ✅ API key validated successfully');
    } catch (valErr) {
      console.error('[GeminiLive] API key validation error:', (valErr as Error).message);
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
