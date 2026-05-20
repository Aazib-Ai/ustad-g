/**
 * utils/traceFormatters.ts
 *
 * Transforms raw agent_traces JSONB data into human-readable display items.
 * Each LangGraph node type gets tailored formatting so the Agent Trace screen
 * can present data in a meaningful way.
 */

import type { AgentTrace } from '../../../../packages/shared/types';

// ─── Display Types ──────────────────────────────────────────────────

export interface DisplayItem {
  label: string;
  value: string;
  icon?: string; // Feather icon name
}

export interface RecapMessage {
  id: string;
  type: 'user' | 'agent' | 'result' | 'error';
  title: string;
  body: string;
  details?: DisplayItem[];
  timestamp?: string;
}

// ─── Node-Specific Input Formatters ─────────────────────────────────

const INPUT_FORMATTERS: Record<string, (input: Record<string, unknown>) => DisplayItem[]> = {
  intentUnderstandingNode: (input) => {
    const items: DisplayItem[] = [];
    const raw = (input.rawInput || input.raw_input || input.userRequest || input.text || '') as string;
    if (raw) items.push({ label: 'User said', value: raw, icon: 'message-circle' });
    const lang = (input.language || input.detectedLanguage) as string;
    if (lang) items.push({ label: 'Language', value: lang, icon: 'globe' });
    return items;
  },
  locationResolutionNode: (input) => {
    const items: DisplayItem[] = [];
    const loc = (input.locationText || input.location_text || input.area || '') as string;
    if (loc) items.push({ label: 'Location text', value: loc, icon: 'map-pin' });
    const city = input.city as string;
    if (city) items.push({ label: 'City', value: city, icon: 'map' });
    return items;
  },
  providerDiscoveryNode: (input) => {
    const items: DisplayItem[] = [];
    const svc = (input.serviceType || input.service_type || input.category || '') as string;
    if (svc) items.push({ label: 'Service type', value: svc, icon: 'tool' });
    const area = (input.area || input.location || '') as string;
    if (area) items.push({ label: 'Search area', value: area, icon: 'search' });
    const lat = input.latitude as number;
    const lng = input.longitude as number;
    if (lat && lng) items.push({ label: 'Coordinates', value: `${lat.toFixed(4)}, ${lng.toFixed(4)}`, icon: 'crosshair' });
    return items;
  },
  distanceCalculationNode: (input) => {
    const items: DisplayItem[] = [];
    const count = (input.providerCount || input.provider_count) as number;
    if (count) items.push({ label: 'Providers to calculate', value: `${count}`, icon: 'users' });
    const origin = input.origin as string;
    if (origin) items.push({ label: 'Origin', value: origin, icon: 'navigation' });
    return items;
  },
  rankingNode: (input) => {
    const items: DisplayItem[] = [];
    const count = (input.providerCount || input.provider_count || input.candidateCount) as number;
    if (count) items.push({ label: 'Candidates', value: `${count} providers`, icon: 'bar-chart-2' });
    return items;
  },
  bookingNode: (input) => {
    const items: DisplayItem[] = [];
    const provider = (input.providerName || input.provider_name || input.selectedProvider) as string;
    if (provider) items.push({ label: 'Provider', value: provider, icon: 'user' });
    const slot = (input.slotTime || input.slot_time || input.startTime || input.time) as string;
    if (slot) items.push({ label: 'Time slot', value: slot, icon: 'clock' });
    const date = (input.date || input.bookingDate || input.booking_date) as string;
    if (date) items.push({ label: 'Date', value: date, icon: 'calendar' });
    return items;
  },
  followUpNode: (input) => {
    const items: DisplayItem[] = [];
    const bookingId = (input.bookingId || input.booking_id) as string;
    if (bookingId) items.push({ label: 'Booking', value: bookingId.slice(0, 8) + '…', icon: 'bookmark' });
    return items;
  },
  clarificationNode: (input) => {
    const items: DisplayItem[] = [];
    const missing = (input.missingFields || input.missing_fields) as string[];
    if (missing?.length) items.push({ label: 'Missing info', value: missing.join(', '), icon: 'help-circle' });
    return items;
  },
  failureNode: (input) => {
    const items: DisplayItem[] = [];
    const err = (input.error || input.message || input.reason) as string;
    if (err) items.push({ label: 'Error', value: err, icon: 'alert-triangle' });
    return items;
  },
};

// ─── Node-Specific Output Formatters ────────────────────────────────

const OUTPUT_FORMATTERS: Record<string, (output: Record<string, unknown>) => DisplayItem[]> = {
  intentUnderstandingNode: (output) => {
    const items: DisplayItem[] = [];
    const svc = (output.serviceType || output.service_type || output.service) as string;
    if (svc) items.push({ label: 'Service', value: svc, icon: 'tool' });
    const loc = (output.locationText || output.location_text || output.location || output.area) as string;
    if (loc) items.push({ label: 'Location', value: loc, icon: 'map-pin' });
    const time = (output.requestedTime || output.requested_time || output.time || output.timeSlot) as string;
    if (time) items.push({ label: 'Time', value: time, icon: 'clock' });
    const lang = (output.language || output.detectedLanguage) as string;
    if (lang) items.push({ label: 'Language', value: lang, icon: 'globe' });
    const urgency = (output.urgency) as string;
    if (urgency) items.push({ label: 'Urgency', value: urgency, icon: 'zap' });
    return items;
  },
  locationResolutionNode: (output) => {
    const items: DisplayItem[] = [];
    const addr = (output.resolvedAddress || output.address || output.formatted_address) as string;
    if (addr) items.push({ label: 'Resolved address', value: addr, icon: 'map' });
    const lat = output.latitude as number;
    const lng = output.longitude as number;
    if (lat && lng) items.push({ label: 'Coordinates', value: `${lat.toFixed(4)}, ${lng.toFixed(4)}`, icon: 'crosshair' });
    const conf = output.confidence as number;
    if (conf) items.push({ label: 'Confidence', value: `${(conf * 100).toFixed(0)}%`, icon: 'check-circle' });
    return items;
  },
  providerDiscoveryNode: (output) => {
    const items: DisplayItem[] = [];
    const count = (output.providerCount || output.provider_count || output.count) as number;
    const providers = output.providers as unknown[];
    const total = count || providers?.length || 0;
    if (total) items.push({ label: 'Providers found', value: `${total}`, icon: 'users' });
    const names = (output.providerNames || output.provider_names) as string[];
    if (names?.length) items.push({ label: 'Names', value: names.slice(0, 3).join(', '), icon: 'list' });
    return items;
  },
  distanceCalculationNode: (output) => {
    const items: DisplayItem[] = [];
    const closest = (output.closestProvider || output.nearest) as string;
    if (closest) items.push({ label: 'Nearest provider', value: closest, icon: 'navigation' });
    const dist = (output.minDistance || output.closest_distance) as string | number;
    if (dist) items.push({ label: 'Closest distance', value: typeof dist === 'number' ? `${dist.toFixed(1)} km` : dist, icon: 'map-pin' });
    return items;
  },
  rankingNode: (output) => {
    const items: DisplayItem[] = [];
    const top = (output.topProvider || output.winner || output.recommended) as string;
    if (top) items.push({ label: 'Top ranked', value: top, icon: 'award' });
    const score = (output.topScore || output.finalScore || output.score) as number;
    if (score) items.push({ label: 'Score', value: `${typeof score === 'number' ? score.toFixed(1) : score}/100`, icon: 'star' });
    const trust = (output.trustScore || output.trust_score) as number;
    if (trust) items.push({ label: 'Trust score', value: `${trust}/100`, icon: 'shield' });
    return items;
  },
  bookingNode: (output) => {
    const items: DisplayItem[] = [];
    const code = (output.bookingCode || output.booking_code) as string;
    if (code) items.push({ label: 'Booking code', value: code, icon: 'hash' });
    const status = (output.status || output.bookingStatus) as string;
    if (status) items.push({ label: 'Status', value: status, icon: 'check-circle' });
    const provider = (output.providerName || output.provider_name) as string;
    if (provider) items.push({ label: 'Provider', value: provider, icon: 'user' });
    return items;
  },
  followUpNode: (output) => {
    const items: DisplayItem[] = [];
    const reminder = (output.reminderTime || output.reminder_time) as string;
    if (reminder) items.push({ label: 'Reminder set', value: reminder, icon: 'bell' });
    const channel = (output.channel) as string;
    if (channel) items.push({ label: 'Channel', value: channel, icon: 'send' });
    return items;
  },
  clarificationNode: (output) => {
    const items: DisplayItem[] = [];
    const question = (output.question || output.clarificationQuestion || output.message) as string;
    if (question) items.push({ label: 'Question', value: question, icon: 'help-circle' });
    return items;
  },
  failureNode: (output) => {
    const items: DisplayItem[] = [];
    const msg = (output.message || output.error || output.suggestion) as string;
    if (msg) items.push({ label: 'Message', value: msg, icon: 'alert-circle' });
    const suggestion = (output.suggestion || output.alternative) as string;
    if (suggestion && suggestion !== msg) items.push({ label: 'Suggestion', value: suggestion, icon: 'info' });
    return items;
  },
};

// ─── Public API ─────────────────────────────────────────────────────

/**
 * Format trace input data into readable display items.
 */
export function formatTraceInput(nodeName: string, input: Record<string, unknown>): DisplayItem[] {
  const formatter = INPUT_FORMATTERS[nodeName];
  if (formatter) {
    const items = formatter(input);
    if (items.length > 0) return items;
  }
  // Fallback: show raw summary or first few keys
  return formatGenericData(input, 'Input');
}

/**
 * Format trace output data into readable display items.
 */
export function formatTraceOutput(nodeName: string, output: Record<string, unknown>): DisplayItem[] {
  const formatter = OUTPUT_FORMATTERS[nodeName];
  if (formatter) {
    const items = formatter(output);
    if (items.length > 0) return items;
  }
  return formatGenericData(output, 'Output');
}

/**
 * Build a chat-style conversation recap from the trace list.
 */
export function buildConversationRecap(traces: AgentTrace[]): RecapMessage[] {
  const messages: RecapMessage[] = [];

  // 1. Find the intent node to get the user's request
  const intentTrace = traces.find(t => t.node_name === 'intentUnderstandingNode');
  if (intentTrace) {
    const rawInput = (intentTrace.input?.rawInput || intentTrace.input?.raw_input ||
      intentTrace.input?.userRequest || intentTrace.input?.text || intentTrace.input?.summary || '') as string;
    if (rawInput) {
      messages.push({
        id: 'user-request',
        type: 'user',
        title: 'Your Request',
        body: rawInput,
        timestamp: intentTrace.created_at,
      });
    }

    // Agent's understanding
    const output = intentTrace.output || {};
    const understood: DisplayItem[] = [];
    const svc = (output.serviceType || output.service_type || output.service) as string;
    if (svc) understood.push({ label: 'Service', value: svc, icon: 'tool' });
    const loc = (output.locationText || output.location_text || output.location || output.area) as string;
    if (loc) understood.push({ label: 'Location', value: loc, icon: 'map-pin' });
    const time = (output.requestedTime || output.requested_time || output.time || output.timeSlot) as string;
    if (time) understood.push({ label: 'Time', value: time, icon: 'clock' });
    const lang = (output.language || output.detectedLanguage) as string;
    if (lang) understood.push({ label: 'Language', value: lang, icon: 'globe' });

    if (understood.length > 0) {
      messages.push({
        id: 'agent-understood',
        type: 'agent',
        title: 'Agent Understood',
        body: intentTrace.decision_reason || 'I understood your request. Here\'s what I extracted:',
        details: understood,
        timestamp: intentTrace.created_at,
      });
    }
  }

  // 2. Find provider discovery results
  const providerTrace = traces.find(t => t.node_name === 'providerDiscoveryNode');
  if (providerTrace && providerTrace.status === 'success') {
    const output = providerTrace.output || {};
    const count = (output.providerCount || output.provider_count || output.count ||
      (output.providers as unknown[])?.length) as number;
    if (count) {
      messages.push({
        id: 'providers-found',
        type: 'agent',
        title: 'Providers Found',
        body: providerTrace.decision_reason || `Found ${count} matching service provider${count > 1 ? 's' : ''} in your area.`,
        timestamp: providerTrace.created_at,
      });
    }
  }

  // 3. Find ranking result
  const rankingTrace = traces.find(t => t.node_name === 'rankingNode');
  if (rankingTrace && rankingTrace.status === 'success') {
    const output = rankingTrace.output || {};
    const top = (output.topProvider || output.winner || output.recommended) as string;
    const score = (output.topScore || output.finalScore || output.score) as number;
    if (top) {
      messages.push({
        id: 'ranking-result',
        type: 'agent',
        title: 'Best Match',
        body: rankingTrace.decision_reason || `${top} is the best match${score ? ` with a score of ${typeof score === 'number' ? score.toFixed(1) : score}/100` : ''}.`,
        details: formatTraceOutput('rankingNode', output),
        timestamp: rankingTrace.created_at,
      });
    }
  }

  // 4. Find booking result
  const bookingTrace = traces.find(t => t.node_name === 'bookingNode');
  if (bookingTrace && bookingTrace.status === 'success') {
    const output = bookingTrace.output || {};
    const code = (output.bookingCode || output.booking_code) as string;
    const provider = (output.providerName || output.provider_name) as string;
    messages.push({
      id: 'booking-result',
      type: 'result',
      title: 'Booking Confirmed',
      body: bookingTrace.decision_reason || `Your booking${code ? ` (${code})` : ''}${provider ? ` with ${provider}` : ''} has been confirmed!`,
      details: formatTraceOutput('bookingNode', output),
      timestamp: bookingTrace.created_at,
    });
  }

  // 5. Check for clarification
  const clarifyTrace = traces.find(t => t.node_name === 'clarificationNode');
  if (clarifyTrace) {
    const output = clarifyTrace.output || {};
    const question = (output.question || output.clarificationQuestion || output.message) as string;
    if (question) {
      messages.push({
        id: 'clarification',
        type: 'agent',
        title: 'Clarification Needed',
        body: question,
        timestamp: clarifyTrace.created_at,
      });
    }
  }

  // 6. Check for failure
  const failureTrace = traces.find(t => t.node_name === 'failureNode');
  if (failureTrace) {
    const output = failureTrace.output || {};
    const msg = (output.message || output.error || output.suggestion ||
      failureTrace.decision_reason || 'An error occurred during processing.') as string;
    messages.push({
      id: 'error',
      type: 'error',
      title: 'Error',
      body: msg,
      timestamp: failureTrace.created_at,
    });
  }

  return messages;
}

/**
 * Format duration in ms to a human-readable string.
 */
export function formatDuration(ms: number): string {
  if (!ms || ms <= 0) return '';
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const minutes = Math.floor(ms / 60_000);
  const seconds = ((ms % 60_000) / 1000).toFixed(0);
  return `${minutes}m ${seconds}s`;
}

/**
 * Extract summary text from a trace's output JSONB.
 * Handles both new format (output.summary) and raw output data.
 */
export function getTraceSummary(trace: AgentTrace): string {
  const output = trace.output || {};
  // New format from fixed traceTool
  if (typeof output.summary === 'string') return output.summary;
  // Decision reason
  if (trace.decision_reason) return trace.decision_reason;
  // Action fallback
  return trace.action || '';
}

/**
 * Extract duration from a trace.
 * Handles both old format (trace.duration_ms via any cast) and new (output.duration_ms).
 */
export function getTraceDuration(trace: AgentTrace): number {
  const output = trace.output || {};
  if (typeof output.duration_ms === 'number') return output.duration_ms;
  // Legacy: may exist as top-level property from old writes
  if (typeof (trace as unknown as Record<string, unknown>).duration_ms === 'number') {
    return (trace as unknown as Record<string, unknown>).duration_ms as number;
  }
  return 0;
}

// ─── Internal Helpers ───────────────────────────────────────────────

function formatGenericData(data: Record<string, unknown>, prefix: string): DisplayItem[] {
  if (!data || typeof data !== 'object') return [];

  // If there's a summary string, use it
  if (typeof data.summary === 'string') {
    return [{ label: prefix, value: data.summary }];
  }

  // Show the first few meaningful keys
  const items: DisplayItem[] = [];
  const keys = Object.keys(data).filter(k =>
    !['id', 'session_id', 'user_id', 'created_at', 'updated_at'].includes(k)
  );

  for (const key of keys.slice(0, 4)) {
    const val = data[key];
    if (val === null || val === undefined) continue;
    const displayKey = key.replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').trim();
    const displayVal = typeof val === 'object' ? JSON.stringify(val).slice(0, 100) : String(val).slice(0, 120);
    if (displayVal) {
      items.push({ label: capitalize(displayKey), value: displayVal });
    }
  }

  return items;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
