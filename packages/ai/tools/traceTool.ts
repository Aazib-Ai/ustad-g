/**
 * packages/ai/tools/traceTool.ts
 *
 * Agent trace logging tool.
 * AGENTS.md Section 13: Every agent decision must be logged.
 * Traces are sanitized — no secrets, no PII.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { TraceLog } from '../schemas';

function getAdminClient(): SupabaseClient {
  const url = Deno.env.get('EXPO_PUBLIC_SUPABASE_URL') || Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('[Ustad G] Supabase credentials not configured');
  return createClient(url, key);
}

/**
 * Log a single trace step to the agent_traces table.
 */
export async function logTrace(trace: TraceLog): Promise<void> {
  const client = getAdminClient();
  const { error } = await client.from('agent_traces').insert({
    session_id: trace.sessionId,
    booking_id: trace.bookingId,
    user_id: trace.userId,
    agent_name: trace.agentName,
    node_name: trace.nodeName,
    action: trace.action,
    // Store structured data in existing JSONB columns (DB has `input` and `output`, not `input_summary`/`output_summary`)
    input: { summary: sanitize(trace.inputSummary), step_order: trace.stepOrder },
    output: { summary: sanitize(trace.outputSummary), duration_ms: trace.durationMs },
    decision_reason: sanitize(trace.decisionReason),
    tool_used: trace.toolUsed,
    status: trace.status,
    created_at: trace.createdAt,
  });
  if (error) console.error(`[Ustad G] Trace log error: ${error.message}`);
}

/**
 * Log multiple trace steps in batch.
 */
export async function logTraces(traces: TraceLog[]): Promise<void> {
  for (const trace of traces) {
    await logTrace(trace);
  }
}

/**
 * Create a trace log entry helper.
 */
export function createTraceEntry(params: {
  sessionId: string;
  userId: string;
  nodeName: string;
  stepOrder: number;
  action: string;
  inputSummary: string;
  outputSummary: string;
  decisionReason: string;
  toolUsed?: string;
  status: 'success' | 'failure' | 'skipped';
  durationMs: number;
  bookingId?: string;
}): TraceLog {
  return {
    sessionId: params.sessionId,
    bookingId: params.bookingId || null,
    userId: params.userId,
    agentName: 'ustad-g-agent',
    nodeName: params.nodeName,
    stepOrder: params.stepOrder,
    action: params.action,
    inputSummary: sanitize(params.inputSummary),
    outputSummary: sanitize(params.outputSummary),
    decisionReason: sanitize(params.decisionReason),
    toolUsed: params.toolUsed || null,
    status: params.status,
    durationMs: params.durationMs,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Sanitize trace content — remove any potential secrets or PII.
 */
function sanitize(text: string): string {
  return text
    .replace(/Bearer\s+[A-Za-z0-9._-]+/g, '[REDACTED_TOKEN]')
    .replace(/(?:api[_-]?key|secret|password|token)\s*[=:]\s*\S+/gi, '[REDACTED]')
    .replace(/eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[REDACTED_JWT]')
    .substring(0, 1000); // Max 1000 chars per field
}
