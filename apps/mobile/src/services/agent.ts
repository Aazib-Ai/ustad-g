/**
 * apps/mobile/src/services/agent.ts
 *
 * Agent service — calls the orchestrate-service-request Edge Function
 * and fetches agent trace logs.
 *
 * AGENTS.md: All AI operations go through Supabase Edge Functions.
 * Now supports conversation history for context-aware LLM responses.
 */

import { supabase } from '../lib/supabase';
import type { AgentTrace } from '../../../../packages/shared/types';

// ─── Types ───────────────────────────────────────────────────────────

export interface OrchestrationIntent {
  serviceType: string;
  area: string;
  city: string;
  requestedDate: string;
  requestedTime: string;
  language: string;
  urgency: string;
}

export interface RankedProviderResult {
  id: string;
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
  }[];
}

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface OrchestrationResult {
  status: 'completed' | 'clarification_needed' | 'failed' | 'conversation';
  sessionId?: string;
  intent?: OrchestrationIntent;
  providers?: RankedProviderResult[];
  clarificationQuestion?: string;
  message?: string;
  suggestedActions?: string[];
  total_duration_ms?: number;
  traces?: Record<string, unknown>[];
  error?: string;
}

export interface AgentTracesResult {
  data: AgentTrace[] | null;
  error: string | null;
}

// ─── Functions ───────────────────────────────────────────────────────

/**
 * Call the orchestrate-service-request Edge Function.
 * This triggers either:
 *   - Conversational AI response (for general questions)
 *   - Full agentic workflow (Intent → Location → Providers → Distance → Rank)
 *
 * Now supports conversation history for context-aware responses.
 */
export async function orchestrateRequest(
  rawInput: string,
  location?: { lat: number; lng: number },
  conversationHistory?: ConversationMessage[],
): Promise<OrchestrationResult> {
  try {
    const { data, error } = await supabase.functions.invoke('orchestrate-service-request', {
      body: { rawInput, location, conversationHistory: conversationHistory || [] },
    });

    if (error) {
      console.warn('[AgentService] orchestrateRequest edge error:', error.message);
      return {
        status: 'failed',
        error: 'AI service is temporarily unavailable. Please try again.',
      };
    }

    // The Edge Function returns the result directly
    return data as OrchestrationResult;
  } catch (e) {
    console.warn('[AgentService] orchestrateRequest exception:', e);
    return {
      status: 'failed',
      error: 'Could not connect to AI service. Please check your connection.',
    };
  }
}

/**
 * Fetch agent trace logs for a specific session.
 * Used by AgentTraceScreen to show the 6-step workflow timeline.
 */
export async function getAgentTraces(sessionId: string): Promise<AgentTracesResult> {
  try {
    const { data, error } = await supabase
      .from('agent_traces')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });

    if (error) {
      console.warn('[AgentService] getAgentTraces error:', error.message);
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
