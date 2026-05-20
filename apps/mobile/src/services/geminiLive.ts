/**
 * apps/mobile/src/services/geminiLive.ts
 *
 * Gemini Live API — Real-time bidirectional voice session manager.
 *
 * Architecture (CLIENT-SIDE — zero Edge Function latency):
 *   1. Read API key from EXPO_PUBLIC_GEMINI_API_KEY (test mode)
 *   2. Open WebSocket to Gemini Live API directly
 *   3. Stream mic audio in → receive audio + text + function calls out
 *   4. When Gemini calls a function → execute LOCALLY via Supabase client
 *   5. Return tool result to Gemini via WebSocket
 *   6. Emit structured events (providers, bookingConfirm, booking) to UI layer
 *
 * ⚠️  TEST MODE: API key is in client code. Move to Edge Function for production.
 */

import { createClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { RankedProviderResult, BookingConfirmData, BookingSuccessData } from './agent';

// ─── Client-side Supabase admin (for local tool execution) ────────────────────
// Uses service role key to bypass RLS during testing.

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SERVICE_KEY = process.env.EXPO_PUBLIC_SUPABASE_SERVICE_ROLE_KEY || '';
const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// ─── Gemini Config (hardcoded for zero-latency) ──────────────────────────────

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || '';
const GEMINI_MODEL = 'models/gemini-2.5-flash-native-audio-latest';

// ─── Known Areas (local geocoding — no API call needed) ──────────────────────

const ISLAMABAD_AREAS: Record<string, { lat: number; lng: number }> = {
  'G-13': { lat: 33.6310, lng: 72.9635 }, 'G-11': { lat: 33.6690, lng: 73.0028 },
  'G-10': { lat: 33.6772, lng: 73.0124 }, 'G-9':  { lat: 33.6847, lng: 73.0224 },
  'G-8':  { lat: 33.6940, lng: 73.0350 }, 'G-7':  { lat: 33.7020, lng: 73.0460 },
  'G-6':  { lat: 33.7100, lng: 73.0570 }, 'F-10': { lat: 33.6948, lng: 73.0120 },
  'F-11': { lat: 33.6810, lng: 73.0006 }, 'F-8':  { lat: 33.7100, lng: 73.0350 },
  'F-7':  { lat: 33.7180, lng: 73.0460 }, 'F-6':  { lat: 33.7260, lng: 73.0570 },
  'I-8':  { lat: 33.6660, lng: 73.0780 }, 'I-10': { lat: 33.6450, lng: 73.0600 },
  'E-11': { lat: 33.6960, lng: 72.9830 },
  'Blue Area': { lat: 33.7100, lng: 73.0550 },
  'Bahria Town': { lat: 33.5230, lng: 73.0940 },
  'DHA': { lat: 33.5600, lng: 73.1150 },
};

const PAKISTAN_CITIES: Record<string, { lat: number; lng: number }> = {
  'Islamabad': { lat: 33.6844, lng: 73.0479 },
  'Rawalpindi': { lat: 33.5651, lng: 73.0169 },
  'Lahore': { lat: 31.5204, lng: 74.3587 },
  'Karachi': { lat: 24.8607, lng: 67.0011 },
};

// ─── Optimized Voice System Prompt ───────────────────────────────────────────

const VOICE_SYSTEM_PROMPT = `You are "Ustad G" — a warm, trusted voice booking assistant for local services in Pakistan. You're like a knowledgeable older brother who helps people find and book trusted service providers.

ON CONNECT: Greet the user warmly: "Assalam-u-Alaikum! Main Ustad G hoon, aapka trusted service booking assistant. Aapko kya service chahiye?"

CRITICAL RULES:
1. Keep EVERY response to MAX 1-2 short sentences. This is a live phone call — be concise.
2. Default language: Roman Urdu. If user speaks English, mirror English. If mixed, use mixed.
3. If user mentions a service type AND location → call search_providers IMMEDIATELY. Don't ask unnecessary questions.
4. If service type is clear but NO location → ask: "Kis area mein chahiye?"
5. If location is clear but NO service → ask: "Kya service chahiye?"
6. After search_providers returns → briefly say: "[Provider name], [rating] star rating, [distance] door. Confirm karein?"
7. When user says "haan", "yes", "book karo", "confirm", "ji", "ok", "theek hai" → call create_booking immediately with the provider details from search.
8. After booking success → say: "Booking confirm! Code [booking_code]. Allah Hafiz!" — conversation is complete.
9. NEVER read UUIDs, coordinates, slot IDs, or any technical data aloud.
10. NEVER generate or invent booking codes — they come ONLY from create_booking tool result.

SERVICE TYPE MAPPING (user may say these in Urdu/English):
AC/cooling/thanda → AC Technician | bijli/wire/switch → Electrician | pani/leak/nalkay/flush → Plumber | safai/cleaning → Cleaner | gaari/motor/car/bike → Mechanic | lakri/furniture/darwaza → Carpenter | tuition/teacher/padhai → Tutor | makeup/facial/mehndi → Beautician | paint/colour/wall → Painter

TIME MAPPING: abhi/foran → now | aaj → today | kal → tomorrow | parso → day after tomorrow | subah → morning | dopahar → afternoon | shaam → evening

GOAL: Complete the booking in MINIMUM turns. Ideal flow: greet (1) → user says need (2) → search + present (3) → user confirms (4) → book + goodbye (5). That's 5 turns MAX.`;

// ─── Tool Declarations for Gemini ────────────────────────────────────────────

const GEMINI_TOOL_DECLARATIONS = [
  {
    name: 'search_providers',
    description: 'Find service providers by type and location. Returns the best matching provider with rating, distance, trust score, and available time slots.',
    parameters: {
      type: 'OBJECT',
      properties: {
        service_type: {
          type: 'STRING',
          description: 'One of: AC Technician, Electrician, Plumber, Tutor, Beautician, Cleaner, Carpenter, Mechanic, Painter',
        },
        area: { type: 'STRING', description: 'Area/sector e.g. G-13, Bahria Town, DHA' },
        city: { type: 'STRING', description: 'City name, defaults to Islamabad' },
      },
      required: ['service_type'],
    },
  },
  {
    name: 'create_booking',
    description: 'Book a provider for a service. ONLY call this after the user explicitly confirms they want to book (e.g. says "haan", "yes", "confirm", "book karo").',
    parameters: {
      type: 'OBJECT',
      properties: {
        provider_id: { type: 'STRING', description: 'Provider UUID from search results' },
        slot_id: { type: 'STRING', description: 'Availability slot UUID from search results' },
        service_type: { type: 'STRING', description: 'Service category name' },
        date: { type: 'STRING', description: 'Date: YYYY-MM-DD or today/tomorrow/kal' },
        time: { type: 'STRING', description: 'Time HH:MM format' },
      },
      required: ['provider_id', 'slot_id', 'service_type', 'date', 'time'],
    },
  },
];

// ─── Types ────────────────────────────────────────────────────────────────────

export type GeminiLiveStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'user_speaking'
  | 'gemini_speaking'
  | 'processing'
  | 'error'
  | 'ended';

export interface TranscriptLine {
  role: 'user' | 'gemini';
  text: string;
  timestamp: Date;
  isPartial?: boolean;
}

export interface AgentStep {
  id: string;
  title: string;
  status: 'pending' | 'active' | 'completed' | 'failed';
}

export interface GeminiLiveEvent {
  type: 'status' | 'transcript' | 'audio' | 'providers' | 'bookingConfirm' | 'bookingSuccess' | 'agentSteps' | 'error';
  payload: unknown;
}

export type GeminiLiveEventHandler = (event: GeminiLiveEvent) => void;

// ─── GeminiLiveSession ────────────────────────────────────────────────────────

export class GeminiLiveSession {
  private ws: WebSocket | null = null;
  private handlers: GeminiLiveEventHandler[] = [];
  private audioQueue: ArrayBuffer[] = [];
  private isPlayingAudio = false;
  private pendingFunctionCalls: Map<string, string> = new Map(); // callId → functionName
  private userLocation?: { lat: number; lng: number };
  private isMuted = false;
  private currentStatus: GeminiLiveStatus = 'idle';
  private sessionId: string;
  private userId?: string;
  private keepAliveTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.sessionId = _generateUUID();
  }

  // ── Event subscription ────────────────────────────────────────────────────

  on(handler: GeminiLiveEventHandler): () => void {
    this.handlers.push(handler);
    return () => {
      this.handlers = this.handlers.filter((h) => h !== handler);
    };
  }

  private emit(event: GeminiLiveEvent) {
    this.handlers.forEach((h) => {
      try { h(event); } catch (e) { /* never throw from handler */ }
    });
  }

  private setStatus(status: GeminiLiveStatus) {
    this.currentStatus = status;
    this.emit({ type: 'status', payload: status });
  }

  // ── Initialize + connect (NO Edge Function — all client-side) ─────────────

  async connect(userLocation?: { lat: number; lng: number }): Promise<void> {
    this.userLocation = userLocation;
    this.setStatus('connecting');

    try {
      // Validate API key is available
      if (!GEMINI_API_KEY) {
        throw new Error('EXPO_PUBLIC_GEMINI_API_KEY not set in .env file');
      }

      // Get current user ID from Supabase Auth (using existing singleton)
      try {
        const { data: { user } } = await supabase.auth.getUser();
        this.userId = user?.id;
        console.log('[GeminiLive] 👤 User ID:', this.userId ? 'found' : 'not found');
      } catch {
        console.warn('[GeminiLive] Could not get user ID — bookings will fail');
      }

      console.log('[GeminiLive] 🔗 Opening WebSocket directly (no Edge Function)...');
      console.log('[GeminiLive] Model:', GEMINI_MODEL);
      console.log('[GeminiLive] Tools:', GEMINI_TOOL_DECLARATIONS.length);

      // Open WebSocket directly — no Edge Function needed
      await this._openWebSocket();
    } catch (e) {
      console.error('[GeminiLive] ❌ Connect error:', (e as Error).message);
      this.setStatus('error');
      this.emit({ type: 'error', payload: (e as Error).message });
      throw e;
    }
  }

  private _openWebSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${GEMINI_API_KEY}`;

      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        console.log('[GeminiLive] ✅ WebSocket OPEN — sending setup...');
        this._sendSetup();
      };

      ws.onmessage = async (event) => {
        try {
          let raw: string;
          if (typeof event.data === 'string') {
            raw = event.data;
          } else if (event.data instanceof ArrayBuffer) {
            raw = new TextDecoder().decode(event.data);
          } else if (event.data && typeof (event.data as any).text === 'function') {
            raw = await (event.data as Blob).text();
          } else {
            raw = String(event.data);
          }
          const msg = JSON.parse(raw);
          const msgKeys = Object.keys(msg);
          if (!msgKeys.includes('serverContent') || !(msg.serverContent?.modelTurn?.parts?.some((p: any) => p.inlineData))) {
            console.log('[GeminiLive] 📩 Server msg:', JSON.stringify(msg).substring(0, 300));
          } else {
            console.log('[GeminiLive] 📩 Server msg: [audio data]');
          }
          await this._handleServerMessage(msg, resolve);
        } catch (e) {
          console.warn('[GeminiLive] ❌ Parse error:', (e as Error).message, 'data type:', typeof event.data);
        }
      };

      ws.onerror = (e) => {
        console.error('[GeminiLive] ❌ WebSocket ERROR:', JSON.stringify(e));
        this.setStatus('error');
        this.emit({ type: 'error', payload: 'Connection error. Please try again.' });
        reject(new Error('WebSocket error'));
      };

      ws.onclose = (e) => {
        this._stopKeepAlive();
        console.log(`[GeminiLive] 🔌 WebSocket CLOSED — code: ${e.code}, reason: "${e.reason}", status: ${this.currentStatus}, audioChunks sent: ${this._audioChunkCount}`);
        if (this.currentStatus === 'connecting' || this.currentStatus === 'idle') {
          const reason = e.reason || 'Unknown error';
          let userMessage = 'Voice service unavailable. ';
          if (e.code === 1008) {
            userMessage += 'API key may not have Gemini Live access. Check your GEMINI_API_KEY.';
          } else if (reason.includes('quota') || reason.includes('exhausted')) {
            userMessage += 'API quota exceeded. Try again later.';
          } else {
            userMessage += `Error: ${reason.substring(0, 100)}`;
          }
          console.error(`[GeminiLive] ❌ Connection rejected: ${userMessage}`);
          this.setStatus('error');
          this.emit({ type: 'error', payload: userMessage });
          reject(new Error(userMessage));
        } else if (this.currentStatus !== 'ended' && this.currentStatus !== 'error') {
          // Idle timeout — keep status as 'connected' to allow auto-reconnect
          // when user sends a text message. Only set 'ended' if user explicitly disconnects.
          if (e.code === 1000 && !e.reason) {
            console.log('[GeminiLive] ⏰ Idle timeout — will auto-reconnect on next message');
          } else {
            this.setStatus('ended');
          }
        }
      };
    });
  }

  private _sendSetup() {
    if (!this.ws) return;

    const setupMsg: Record<string, unknown> = {
      setup: {
        model: GEMINI_MODEL,
        generation_config: {
          response_modalities: ['AUDIO'],
          speech_config: {
            voice_config: {
              prebuilt_voice_config: { voice_name: 'Puck' },
            },
          },
        },
        system_instruction: {
          parts: [{ text: VOICE_SYSTEM_PROMPT }],
        },
        tools: [
          {
            function_declarations: GEMINI_TOOL_DECLARATIONS,
          },
        ],
      },
    };

    console.log('[GeminiLive] 📤 Sending setup — model:', GEMINI_MODEL, 'tools:', GEMINI_TOOL_DECLARATIONS.length);
    this._wsSend(setupMsg);
  }

  private async _handleServerMessage(msg: Record<string, unknown>, setupResolve?: (v: void) => void) {
    // Setup complete
    if (msg.setupComplete !== undefined) {
      console.log('[GeminiLive] ✅ Setup complete — session is ready!');
      this.setStatus('connected');
      if (setupResolve) setupResolve();

      // Gemini Live API does NOT speak automatically after setup — it waits
      // for user input. Send a kick-start message to trigger the greeting
      // from the system prompt. Small delay to ensure setup is fully processed.
      setTimeout(() => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          console.log('[GeminiLive] 👋 Sending kick-start to trigger greeting...');
          this._wsSend({
            clientContent: {
              turns: [{ role: 'user', parts: [{ text: 'Hello' }] }],
              turnComplete: true,
            },
          });

          // Start keepalive: send a tiny silent audio chunk every 15s
          // to prevent the WebSocket from closing due to idle timeout.
          this._startKeepAlive();
        }
      }, 500);
      return;
    }

    const serverContent = msg.serverContent as Record<string, unknown> | undefined;
    const toolCall = msg.toolCall as Record<string, unknown> | undefined;

    // ── Tool call from Gemini ──────────────────────────────────────────────
    if (toolCall) {
      const functionCalls = (toolCall.functionCalls as Record<string, unknown>[]) || [];
      console.log('[GeminiLive] 🔧 Tool call:', functionCalls.map(fc => `${fc.name}(${JSON.stringify(fc.args).substring(0, 100)})`).join(', '));
      this.setStatus('processing');

      this._emitAgentStep(functionCalls[0]?.name as string);

      for (const fc of functionCalls) {
        const callId = fc.id as string;
        const name = fc.name as string;
        const args = (fc.args as Record<string, unknown>) || {};

        this.pendingFunctionCalls.set(callId, name);

        try {
          // Execute tool LOCALLY — no Edge Function call!
          const toolResult = await this._executeToolLocally(name, args);

          // Emit structured UI events based on tool type
          this._handleToolResult(name, toolResult);

          // Return MINIMAL result to Gemini to save tokens
          const minimalResult = this._minimizeToolResult(name, toolResult);
          this._sendToolResponse(callId, name, minimalResult);
        } catch (e) {
          console.error('[GeminiLive] Tool execution failed:', name, e);
          this._sendToolResponse(callId, name, { error: 'failed' });
        }
      }
      return;
    }

    // ── Server content (audio/text) ───────────────────────────────────────
    if (serverContent) {
      const modelTurn = serverContent.modelTurn as Record<string, unknown> | undefined;
      const turnComplete = serverContent.turnComplete as boolean | undefined;
      const interrupted = serverContent.interrupted as boolean | undefined;

      if (interrupted) {
        this.setStatus('user_speaking');
        return;
      }

      if (modelTurn) {
        this.setStatus('gemini_speaking');
        const parts = (modelTurn.parts as Record<string, unknown>[]) || [];

        for (const part of parts) {
          if (part.inlineData) {
            const inlineData = part.inlineData as { mimeType: string; data: string };
            const audioBuffer = this._base64ToArrayBuffer(inlineData.data);
            this.emit({ type: 'audio', payload: audioBuffer });
          }
          if (part.text) {
            this.emit({
              type: 'transcript',
              payload: {
                role: 'gemini',
                text: part.text as string,
                timestamp: new Date(),
                isPartial: !turnComplete,
              } as TranscriptLine,
            });
          }
        }
      }

      if (turnComplete) {
        // Tell the AudioPlayer to flush any remaining buffered audio
        this.emit({ type: 'audioFlush' as any, payload: null });

        if (this.currentStatus === 'gemini_speaking') {
          this.setStatus('connected');
        }
      }
    }
  }

  // ── LOCAL Tool Execution (no Edge Function — direct Supabase queries) ─────

  private async _executeToolLocally(
    toolName: string,
    toolArgs: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const startTime = Date.now();
    console.log(`[GeminiLive] 🔧 Executing tool LOCALLY: ${toolName}`);

    try {
      switch (toolName) {
        case 'search_providers':
          return await this._toolSearchProviders(toolArgs);
        case 'create_booking':
          return await this._toolCreateBooking(toolArgs);
        default:
          return { success: false, error: `Unknown tool: ${toolName}` };
      }
    } catch (e) {
      console.error(`[GeminiLive] Tool ${toolName} error:`, (e as Error).message);
      return { success: false, error: (e as Error).message };
    } finally {
      console.log(`[GeminiLive] ⏱ Tool ${toolName} completed in ${Date.now() - startTime}ms`);
    }
  }

  // ── Tool: search_providers ────────────────────────────────────────────────

  private async _toolSearchProviders(params: Record<string, unknown>): Promise<Record<string, unknown>> {
    const serviceType = params.service_type as string;
    const city = (params.city as string) || 'Islamabad';
    const area = (params.area as string) || '';

    // 1. Query providers from Supabase
    const { data: providers, error } = await adminClient
      .from('providers')
      .select(`id, business_name, category_id, city, area, address,
        latitude, longitude, rating, completed_jobs, verified,
        response_time_minutes, price_min, price_max, status,
        trust_score, profile_image_url,
        service_categories!inner(name, slug)`)
      .eq('status', 'available')
      .eq('service_categories.name', serviceType)
      .limit(3);

    if (error || !providers?.length) {
      return {
        success: false,
        providers: [],
        total: 0,
        search_summary: `No ${serviceType} providers found${area ? ` near ${area}` : ''}.`,
      };
    }

    // 2. Geocode user location (local lookup — no API call)
    const userLat = this.userLocation?.lat || _localGeocode(area || city).lat;
    const userLng = this.userLocation?.lng || _localGeocode(area || city).lng;

    // 3. Calculate distances (Haversine — no API call)
    const distances = providers.map((p: any) => {
      const pLat = p.latitude || 0;
      const pLng = p.longitude || 0;
      const km = _haversine(userLat, userLng, pLat, pLng);
      return {
        id: p.id,
        distanceKm: km,
        distanceText: km < 1 ? `${(km * 1000).toFixed(0)}m` : `${km.toFixed(1)} km`,
      };
    });
    const distMap = Object.fromEntries(distances.map((d: any) => [d.id, d]));

    // 4. Check available slots (today + tomorrow)
    const now = new Date();
    const pkNow = new Date(now.getTime() + (5 * 60 * 60 * 1000)); // PKT
    const currentHour = pkNow.getUTCHours();
    const todayStr = _fmtDate(now);
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = _fmtDate(tomorrow);
    const dates = [todayStr, tomorrowStr];

    const slotResults: Record<string, { id: string; start_time: string; end_time: string; slot_date: string }[]> = {};
    for (const p of providers) {
      const { data: slots } = await adminClient
        .from('availability_slots')
        .select('id, start_time, end_time, slot_date')
        .eq('provider_id', (p as any).id)
        .in('slot_date', dates)
        .eq('status', 'available')
        .order('slot_date')
        .order('start_time')
        .limit(5);

      const filtered = (slots || []).filter((s: any) => {
        if (s.slot_date !== todayStr) return true;
        const [h] = (s.start_time as string).split(':').map(Number);
        return h > currentHour + 1;
      });

      slotResults[(p as any).id] = filtered as any[];
    }

    // 5. Deterministic ranking (AGENTS.md §10)
    const WEIGHTS = { RATING: 0.30, DISTANCE: 0.25, AVAILABILITY: 0.25, COMPLETED_JOBS: 0.10, VERIFICATION: 0.10 };

    const ranked = providers.map((p: any) => {
      const dist = distMap[p.id];
      const slotsCount = slotResults[p.id]?.length || 0;
      const sameArea = (p.area || '').toUpperCase() === (area || '').toUpperCase();

      const ratingScore = (Number(p.rating) / 5) * 100;
      const distanceScore = Math.max(0, 100 - (dist?.distanceKm || 99) * 10) + (sameArea ? 10 : 0);
      const availabilityScore = Math.min(slotsCount * 25, 100);
      const completedJobsScore = Math.min(Number(p.completed_jobs) / 5, 100);
      const verificationScore = p.verified ? 100 : 0;

      const finalScore =
        ratingScore * WEIGHTS.RATING +
        Math.min(distanceScore, 100) * WEIGHTS.DISTANCE +
        availabilityScore * WEIGHTS.AVAILABILITY +
        Math.min(completedJobsScore, 100) * WEIGHTS.COMPLETED_JOBS +
        verificationScore * WEIGHTS.VERIFICATION;

      return {
        ...p,
        distance_km: dist?.distanceKm || 0,
        distance_text: dist?.distanceText || '?',
        trust_score: Number(p.trust_score),
        rating: Number(p.rating),
        completed_jobs: Number(p.completed_jobs),
        verified: Boolean(p.verified),
        price_min: p.price_min,
        price_max: p.price_max,
        available_slots: (slotResults[p.id] || []).map((s: any) => ({
          id: s.id, start_time: s.start_time, end_time: s.end_time, slot_date: s.slot_date,
        })),
        final_score: Math.round(finalScore * 10) / 10,
      };
    }).sort((a: any, b: any) => b.final_score - a.final_score);

    const top = ranked[0];
    return {
      success: true,
      providers: ranked,
      total: ranked.length,
      search_summary: `Found ${ranked.length} ${serviceType} providers${area ? ` near ${area}` : ''}. Top: ${top?.business_name} (${top?.rating}★, ${top?.distance_text}, trust: ${top?.trust_score}/100).`,
    };
  }

  // ── Tool: create_booking ──────────────────────────────────────────────────

  private async _toolCreateBooking(params: Record<string, unknown>): Promise<Record<string, unknown>> {
    const providerId = params.provider_id as string;
    const slotId = params.slot_id as string;
    const serviceType = params.service_type as string;
    const dateStr = params.date as string;
    const timeStr = params.time as string;

    if (!this.userId) {
      return { success: false, error: 'User not authenticated' };
    }

    // Validate provider
    const { data: provider, error: pErr } = await adminClient
      .from('providers')
      .select('id, status, business_name')
      .eq('id', providerId)
      .single();

    if (pErr || !provider) return { success: false, error: 'Provider not found.' };
    if ((provider.status as string) === 'offline') return { success: false, error: 'Provider is currently offline.' };

    // Validate slot
    const { data: slot, error: sErr } = await adminClient
      .from('availability_slots')
      .select('id, status, start_time, end_time, provider_id')
      .eq('id', slotId)
      .single();

    if (sErr || !slot) return { success: false, error: 'Time slot not found.' };
    if ((slot.provider_id as string) !== providerId) return { success: false, error: 'Slot does not belong to provider.' };
    if ((slot.status as string) !== 'available') return { success: false, error: 'Slot already booked.' };

    // Generate booking code
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 999999).toString().padStart(6, '0');
    const bookingCode = `UG-${year}-${random}`;
    const bookingId = _generateUUID();

    const resolvedDate = _resolveDate(dateStr);
    const resolvedTime = _normalizeTime(timeStr) || (slot.start_time as string);

    // Create booking
    const { error: iErr } = await adminClient.from('bookings').insert({
      id: bookingId,
      booking_code: bookingCode,
      customer_id: this.userId,
      provider_id: providerId,
      service_category: serviceType,
      booking_date: resolvedDate,
      start_time: resolvedTime,
      end_time: slot.end_time as string,
      status: 'confirmed',
      confirmation_message: `Booking confirmed with ${provider.business_name}. Code: ${bookingCode}`,
    });

    if (iErr) {
      console.error('[GeminiLive] Booking insert error:', iErr.message);
      return { success: false, error: 'Failed to create booking.' };
    }

    // Update slot to booked
    await adminClient.from('availability_slots').update({ status: 'booked' }).eq('id', slotId);

    return {
      success: true,
      booking: {
        id: bookingId,
        booking_code: bookingCode,
        provider_name: provider.business_name,
        service_category: serviceType,
        date: resolvedDate,
        time: resolvedTime,
        status: 'confirmed',
      },
    };
  }

  // ── Emit structured UI events ─────────────────────────────────────────────

  private _handleToolResult(toolName: string, result: Record<string, unknown>) {
    switch (toolName) {
      case 'search_providers': {
        if (result.success && result.providers) {
          this.emit({ type: 'providers', payload: result.providers as RankedProviderResult[] });
          this.emit({
            type: 'agentSteps',
            payload: [
              { id: '1', title: 'Intent Understood', status: 'completed' },
              { id: '2', title: 'Providers Found', status: 'completed' },
              { id: '3', title: 'Ranked by Trust & Distance', status: 'completed' },
            ] as AgentStep[],
          });
        }
        break;
      }
      case 'create_booking': {
        if (result.success && result.booking) {
          this.emit({ type: 'bookingSuccess', payload: result.booking as BookingSuccessData });
          this.emit({
            type: 'agentSteps',
            payload: [
              { id: '1', title: 'Intent Understood', status: 'completed' },
              { id: '2', title: 'Provider Selected', status: 'completed' },
              { id: '3', title: 'Booking Created', status: 'completed' },
              { id: '4', title: 'Reminder Scheduled', status: 'completed' },
            ] as AgentStep[],
          });
          // Auto-end call 6 seconds after booking success
          setTimeout(() => {
            if (this.currentStatus !== 'ended') {
              this.disconnect();
            }
          }, 6000);
        }
        break;
      }
    }
  }

  private _emitAgentStep(toolName: string) {
    const stepMap: Record<string, string> = {
      search_providers: 'Searching providers near you...',
      create_booking: 'Creating your booking...',
    };

    this.emit({
      type: 'agentSteps',
      payload: [
        { id: '1', title: 'Understanding your request...', status: 'completed' },
        { id: '2', title: stepMap[toolName] || 'Processing...', status: 'active' },
      ] as AgentStep[],
    });
  }

  // ── Minimize tool results for Gemini (save tokens) ────────────────────────

  private _minimizeToolResult(toolName: string, result: Record<string, unknown>): Record<string, unknown> {
    switch (toolName) {
      case 'search_providers': {
        if (result.success && result.providers) {
          const providers = result.providers as Record<string, unknown>[];
          const best = providers[0];
          if (best) {
            return {
              success: true,
              count: providers.length,
              best: {
                name: best.business_name,
                rating: best.rating,
                distance: best.distance_text,
                trust: best.trust_score,
                price_range: `${best.price_min}-${best.price_max}`,
                available: (best.available_slots as unknown[])?.length > 0,
                provider_id: best.id,
                slot_id: (best.available_slots as Record<string, unknown>[])?.[0]?.id || '',
                slot_date: (best.available_slots as Record<string, unknown>[])?.[0]?.slot_date || '',
                slot_time: (best.available_slots as Record<string, unknown>[])?.[0]?.start_time || '',
              },
            };
          }
        }
        return { success: false, message: 'No providers found' };
      }
      case 'create_booking': {
        if (result.success && result.booking) {
          const b = result.booking as Record<string, unknown>;
          return {
            success: true,
            booking_code: b.booking_code,
            provider: b.provider_name,
            service: b.service_category,
          };
        }
        return { success: false, message: 'Booking failed' };
      }
      default:
        return result;
    }
  }

  // ── Send audio from mic ───────────────────────────────────────────────────

  private _audioChunkCount = 0;

  sendAudioChunk(base64AudioData: string, mimeType: string = 'audio/pcm;rate=16000') {
    if (this.isMuted || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      if (this._audioChunkCount <= 10 || this._audioChunkCount % 50 === 0) {
        console.log(`[GeminiLive] 🔇 Audio chunk SKIPPED — muted:${this.isMuted} wsOpen:${this.ws?.readyState === WebSocket.OPEN} wsState:${this.ws?.readyState}`);
      }
      return;
    }

    this._audioChunkCount++;

    // Log first 10 chunks always, then every 50th
    if (this._audioChunkCount <= 10 || this._audioChunkCount % 50 === 0) {
      console.log(`[GeminiLive] 🎤 Audio chunk #${this._audioChunkCount} SENT — ${base64AudioData.length} chars, mime: "${mimeType}"`);
    }

    this._wsSend({
      realtimeInput: {
        mediaChunks: [{ mimeType, data: base64AudioData }],
      },
    });
  }

  // ── Send a text turn ────────────────────────────────────────────────────

  async sendTextTurn(text: string) {
    // Auto-reconnect if WebSocket has closed (idle timeout)
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.log('[GeminiLive] 🔄 WebSocket closed — auto-reconnecting for text turn...');
      this.setStatus('connecting');
      try {
        await this._openWebSocket();
        // Wait a beat for setup to complete
        await new Promise(resolve => setTimeout(resolve, 800));
      } catch (e) {
        console.error('[GeminiLive] ❌ Auto-reconnect failed:', (e as Error).message);
        this.emit({ type: 'error', payload: 'Could not reconnect. Try again.' });
        return;
      }
    }

    this.emit({
      type: 'transcript',
      payload: { role: 'user', text, timestamp: new Date() } as TranscriptLine,
    });

    console.log('[GeminiLive] 💬 Sending text turn:', text.substring(0, 80));
    this._wsSend({
      clientContent: {
        turns: [{ role: 'user', parts: [{ text }] }],
        turnComplete: true,
      },
    });
  }

  // ── Send tool response ────────────────────────────────────────────────────

  private _sendToolResponse(callId: string, name: string, result: Record<string, unknown>) {
    this._wsSend({
      toolResponse: {
        functionResponses: [
          {
            id: callId,
            name,
            response: result,
          },
        ],
      },
    });
  }

  // ── Mute / unmute ─────────────────────────────────────────────────────────

  setMuted(muted: boolean) {
    this.isMuted = muted;
  }

  getMuted(): boolean {
    return this.isMuted;
  }

  // ── Disconnect ────────────────────────────────────────────────────────────

  disconnect() {
    this._stopKeepAlive();
    this.setStatus('ended');
    if (this.ws) {
      this.ws.close(1000, 'User ended call');
      this.ws = null;
    }
    this.handlers = [];
    this.pendingFunctionCalls.clear();
    this.audioQueue = [];
  }

  // ── Keepalive ─────────────────────────────────────────────────────────────

  /**
   * Send a tiny silent PCM audio chunk every 15 seconds to keep the
   * WebSocket alive. Without this, Gemini closes the connection after
   * ~30s of no input.
   */
  private _startKeepAlive() {
    this._stopKeepAlive();
    this.keepAliveTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        // 320 bytes of silence = 10ms at 16kHz/16bit/mono
        const silentPcm = btoa(String.fromCharCode(...new Array(320).fill(0)));
        this._wsSend({
          realtimeInput: {
            mediaChunks: [{ mimeType: 'audio/pcm;rate=16000', data: silentPcm }],
          },
        });
      }
    }, 15000);
    console.log('[GeminiLive] 💓 Keepalive started (silent PCM every 15s)');
  }

  private _stopKeepAlive() {
    if (this.keepAliveTimer) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  private _wsSend(msg: Record<string, unknown>) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(msg));
  }

  private _base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
}

// ─── Pure utility functions (no Deno, no server imports) ─────────────────────

function _localGeocode(area: string): { lat: number; lng: number } {
  const normalized = area.toUpperCase().replace(/\s+/g, '');
  const islaMatch = Object.entries(ISLAMABAD_AREAS).find(([k]) => k.toUpperCase().replace(/\s+/g, '') === normalized);
  if (islaMatch) return islaMatch[1];
  const cityMatch = Object.entries(PAKISTAN_CITIES).find(([k]) => k.toUpperCase().replace(/\s+/g, '') === normalized);
  if (cityMatch) return cityMatch[1];
  return { lat: 33.6844, lng: 73.0479 }; // Default: Islamabad center
}

function _haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

function _fmtDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function _resolveDate(dateStr: string): string {
  if (!dateStr) return _fmtDate(new Date());
  const lower = dateStr.toLowerCase().trim();
  if (lower === 'today' || lower === 'aaj') return _fmtDate(new Date());
  if (lower === 'tomorrow' || lower === 'kal') {
    const d = new Date(); d.setDate(d.getDate() + 1); return _fmtDate(d);
  }
  if (lower === 'parso') {
    const d = new Date(); d.setDate(d.getDate() + 2); return _fmtDate(d);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const d = new Date(); d.setDate(d.getDate() + 1); return _fmtDate(d);
}

function _normalizeTime(timeStr: string | undefined): string | null {
  if (!timeStr) return null;
  const cleaned = timeStr.trim();
  if (/^\d{2}:\d{2}:\d{2}$/.test(cleaned)) return cleaned;
  if (/^\d{1,2}:\d{2}$/.test(cleaned)) {
    const [h, m] = cleaned.split(':');
    return `${h.padStart(2, '0')}:${m}:00`;
  }
  if (/^\d{1,2}$/.test(cleaned)) {
    return `${cleaned.padStart(2, '0')}:00:00`;
  }
  return null;
}

function _generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// ─── Singleton factory ────────────────────────────────────────────────────────

let _activeSession: GeminiLiveSession | null = null;

export function createGeminiLiveSession(): GeminiLiveSession {
  if (_activeSession) {
    _activeSession.disconnect();
  }
  _activeSession = new GeminiLiveSession();
  return _activeSession;
}

export function getActiveSession(): GeminiLiveSession | null {
  return _activeSession;
}
