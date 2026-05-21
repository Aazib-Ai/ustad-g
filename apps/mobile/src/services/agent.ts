/**
 * apps/mobile/src/services/agent.ts
 *
 * Agent service — calls the orchestrate-service-request Edge Function
 * and fetches agent trace logs.
 *
 * AGENTS.md: All AI operations go through Supabase Edge Functions.
 * The LLM now handles all intelligence via tool-calling — the mobile
 * app sends text and renders structured responses.
 */

import { supabase } from '../lib/supabase';
import type { AgentTrace } from '../../../../packages/shared/types';

// ─── Types ───────────────────────────────────────────────────────────

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface RankedProviderResult {
  id: string;
  rank?: number;
  business_name: string;
  area: string;
  city: string;
  rating: number;
  completed_jobs: number;
  verified: boolean;
  trust_score: number;
  price_min: number;
  price_max: number;
  profile_image_url: string | null;
  response_time_minutes: number;
  distance_km: number;
  distance_text: string;
  final_score: number;
  ranking_scores: {
    rating: number;
    distance: number;
    availability: number;
    completedJobs: number;
    verification: number;
  };
  available_slots: {
    id: string;
    start_time: string;
    end_time: string;
    slot_date?: string;
  }[];
}

export interface BookingConfirmData {
  providerName: string;
  providerId?: string;
  serviceType: string;
  location: string;
  time: string;
  slotId?: string;
  rating: number;
  verified: boolean;
  priceMin?: number;
  priceMax?: number;
  distance?: string;
  trustScore?: number;
  completedJobs?: number;
}

export interface BookingSuccessData {
  id: string;
  booking_code: string;
  provider_name: string;
  service_category: string;
  date: string;
  time: string;
  status: string;
}

export interface CancelledBookingData {
  id: string;
  booking_code: string;
  service_category: string;
  provider_name: string;
  status: string;
}

export interface AgentStepData {
  title: string;
  status: 'completed' | 'failed' | 'active' | 'pending';
}

export interface UserBookingData {
  id: string;
  booking_code: string;
  service_category: string;
  status: string;
  booking_date: string;
  start_time: string;
  location_text: string;
  providers?: {
    business_name: string;
    area: string;
    rating: number;
  };
}

export interface DebugInfoAttempt {
  provider: string;
  status: 'success' | 'failure';
  duration_ms: number;
  error?: string;
}

export interface DebugInfo {
  usedProvider: string;
  total_duration_ms: number;
  attempts: DebugInfoAttempt[];
}

export interface OrchestrationResult {
  status: 'completed' | 'conversation' | 'failed' | 'booking_confirm' | 'clarification_needed';
  sessionId?: string;
  /** LLM's natural language response — always present */
  message: string;
  /** Ranked providers — present when search was performed */
  providers?: RankedProviderResult[];
  /** Booking confirmation prompt — present when LLM asks user to confirm */
  bookingConfirm?: BookingConfirmData;
  /** Booking success data — present when booking was created */
  booking?: BookingSuccessData;
  /** User's booking history — present when get_user_bookings was called */
  userBookings?: UserBookingData[];
  /** Cancelled booking — present when cancel_booking was called */
  cancelledBooking?: CancelledBookingData;
  /** Quick reply suggestions */
  suggestedActions?: string[];
  /** Agent workflow steps for progress visualization */
  agentSteps?: AgentStepData[];
  total_duration_ms?: number;
  traces?: Record<string, unknown>[];
  error?: string;
  usedProvider?: string;
  debugInfo?: DebugInfo;
  clarificationQuestion?: string;
  intent?: string;
}

export interface AgentTracesResult {
  data: AgentTrace[] | null;
  error: string | null;
}

// ─── Functions ───────────────────────────────────────────────────────

/**
 * Normalize suggestedActions from the server.
 *
 * The Edge Function may return actions in different shapes depending on the
 * LLM provider and prompt version:
 *   - Plain strings:         ["AC Technician", "Plumber"]           ✅ expected
 *   - {type, text} objects:  [{type:"text", text:"AC Technician"}]  ← Groq tool format
 *   - {label} objects:       [{label:"AC Technician"}]
 *
 * This normalizer always returns string[] or undefined so the UI never
 * receives an object where a string is expected.
 */
function normalizeSuggestedActions(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  return raw
    .map((item) => {
      if (typeof item === 'string') return item;
      if (item && typeof item === 'object') {
        // { type, text } — Groq content-block format
        if (typeof (item as any).text === 'string') return (item as any).text;
        // { label } format
        if (typeof (item as any).label === 'string') return (item as any).label;
        // { value } format
        if (typeof (item as any).value === 'string') return (item as any).value;
        // { title } format
        if (typeof (item as any).title === 'string') return (item as any).title;
      }
      // Last resort — convert to string and skip empty results
      const s = String(item ?? '').trim();
      return s;
    })
    .filter((s) => s.length > 0);
}

/**
 * Call the orchestrate-service-request Edge Function.
 * The LLM agent handles ALL intelligence — intent parsing, tool calling,
 * provider search, booking creation, and response generation.
 */
export async function orchestrateRequest(
  rawInput: string,
  location?: { lat: number; lng: number },
  conversationHistory?: ConversationMessage[],
  userContext?: { city?: string; area?: string; name?: string },
): Promise<OrchestrationResult> {
  try {
    // 45s client-side timeout — prevents UI from hanging if edge function is slow
    const timeoutPromise = new Promise<{ data: null; error: Error }>((resolve) =>
      setTimeout(() => resolve({ data: null, error: new Error('Request timed out after 45 seconds') }), 45_000),
    );

    const { data, error } = await Promise.race([
      supabase.functions.invoke('orchestrate-service-request', {
        body: { rawInput, location, conversationHistory: conversationHistory || [], userContext },
      }),
      timeoutPromise,
    ]);

    if (error) {

      return {
        status: 'failed',
        message: 'AI service is temporarily unavailable. Please try again.',
        error: 'AI service is temporarily unavailable. Please try again.',
      };
    }

    // Map server response to typed result
    const result = data as Record<string, unknown>;
    return {
      status: (result.status as string as OrchestrationResult['status']) || 'completed',
      sessionId: result.sessionId as string | undefined,
      message: (result.message as string) || '',
      providers: result.providers as RankedProviderResult[] | undefined,
      bookingConfirm: result.bookingConfirm as BookingConfirmData | undefined,
      booking: result.booking as BookingSuccessData | undefined,
      userBookings: result.userBookings as UserBookingData[] | undefined,
      cancelledBooking: result.cancelledBooking as CancelledBookingData | undefined,
      suggestedActions: normalizeSuggestedActions(result.suggestedActions),
      agentSteps: result.agentSteps as AgentStepData[] | undefined,
      total_duration_ms: result.total_duration_ms as number | undefined,
      traces: result.traces as Record<string, unknown>[] | undefined,
      usedProvider: result.usedProvider as string | undefined,
      debugInfo: result.debugInfo as DebugInfo | undefined,
    };
  } catch (e) {

    return {
      status: 'failed',
      message: 'Could not connect to AI service. Please check your connection.',
      error: 'Could not connect to AI service. Please check your connection.',
    };
  }
}

/**
 * Fetch agent trace logs for a specific session.
 * Used by AgentTraceScreen to show the workflow timeline.
 */
export async function getAgentTraces(sessionId: string): Promise<AgentTracesResult> {
  try {
    const { data, error } = await supabase
      .from('agent_traces')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });

    if (error) {

      return { data: null, error: 'Failed to load agent traces.' };
    }

    return { data: (data || []) as AgentTrace[], error: null };
  } catch (e) {
    return { data: null, error: 'Failed to load agent traces.' };
  }
}

/**
 * Fetch agent traces for a specific booking.
 */
export async function getBookingTraces(bookingId: string): Promise<AgentTracesResult> {
  try {
    const { data, error } = await supabase
      .from('agent_traces')
      .select('*')
      .eq('booking_id', bookingId)
      .order('created_at', { ascending: true });

    if (error) {
      return { data: null, error: 'Failed to load traces.' };
    }

    return { data: (data || []) as AgentTrace[], error: null };
  } catch (e) {
    return { data: null, error: 'Failed to load traces.' };
  }
}

/**
 * Get the most recent session traces for the current user.
 */
export async function getRecentTraces(
  userId: string,
  limit = 1,
): Promise<AgentTracesResult> {
  try {
    // Get the most recent session_id for this user
    const { data: latest, error: latestErr } = await supabase
      .from('agent_traces')
      .select('session_id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);

    if (latestErr || !latest?.length) {
      return { data: [], error: null };
    }

    // Then get all traces for that session
    return getAgentTraces(latest[0].session_id);
  } catch (e) {
    return { data: null, error: 'Failed to load traces.' };
  }
}
