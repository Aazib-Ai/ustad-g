/**
 * packages/ai/langgraph/nodes/index.ts
 *
 * Node implementations for the Ustad G service orchestration graph.
 * Each node returns a partial AgentState update and appends sanitized traces.
 */

import {
  createBooking,
  createTraceEntry,
  calculateDistances,
  geocode,
  logTraces,
  searchProviders,
  checkAvailableSlots,
  createFollowUpRecords,
  type AvailableSlot,
  type DistanceResult,
} from '../../tools';
import type { Booking, Intent, Provider, RankedProvider, TraceLog } from '../../schemas';
import { IntentSchema } from '../../schemas';
import type { AgentState, AgentStatePatch, MissingField } from '../state';

type NodeName =
  | 'intentUnderstandingNode'
  | 'locationResolutionNode'
  | 'providerDiscoveryNode'
  | 'distanceCalculationNode'
  | 'rankingNode'
  | 'bookingNode'
  | 'followUpNode'
  | 'traceLoggerNode'
  | 'clarificationNode'
  | 'failureNode';

export interface AgentNodeDependencies {
  parseIntent?: (rawInput: string) => Promise<Intent>;
  searchProviders?: typeof searchProviders;
  checkAvailableSlots?: typeof checkAvailableSlots;
  geocode?: typeof geocode;
  calculateDistances?: typeof calculateDistances;
  createBooking?: typeof createBooking;
  logTraces?: typeof logTraces;
  createFollowUpRecords?: (
    state: AgentState,
    booking: Booking,
  ) => Promise<AgentState['followUp']>;
}

const DEFAULT_CITY = 'Lahore';

interface ProviderWithSlots extends Provider {
  availableSlots?: AvailableSlot[];
}

export async function intentUnderstandingNode(
  state: AgentState,
  deps: AgentNodeDependencies = {},
): Promise<AgentStatePatch> {
  const started = Date.now();
  let intent: Intent;

  try {
    intent = deps.parseIntent
      ? await deps.parseIntent(state.rawInput)
      : deterministicIntentParser(state.rawInput);
    intent = IntentSchema.parse(intent);
  } catch {
    intent = deterministicIntentParser(state.rawInput);
  }

  const missingFields = normalizeMissingFields(intent.missingFields);
  return withTrace(state, 'intentUnderstandingNode', 1, {
    language: intent.language,
    serviceType: intent.serviceType,
    locationText: intent.locationText,
    city: intent.city || DEFAULT_CITY,
    area: intent.area,
    requestedDate: intent.requestedDate,
    requestedTime: intent.requestedTime,
    normalizedSlot: intent.normalizedSlot,
    urgency: intent.urgency,
    missingFields,
    status: 'intent_parsed',
  }, started, {
    action: 'Intent Parsed',
    inputSummary: state.rawInput,
    outputSummary: `${intent.serviceType || 'missing service'} | ${intent.area || 'missing area'} | ${intent.requestedTime || 'missing time'}`,
    decisionReason: 'Parsed service, location, time, language, and missing fields.',
    toolUsed: deps.parseIntent ? 'Groq/LangChain intent parser' : 'deterministic parser',
    status: 'success',
  });
}

export async function locationResolutionNode(
  state: AgentState,
  deps: AgentNodeDependencies = {},
): Promise<AgentStatePatch> {
  const started = Date.now();
  const city = state.city || DEFAULT_CITY;
  const area = state.area || state.locationText;

  if (!area) {
    return withTrace(state, 'locationResolutionNode', 2, {
      status: 'clarification_needed',
      missingFields: uniqueMissing([...state.missingFields, 'location']),
    }, started, {
      action: 'Location Missing',
      inputSummary: state.rawInput,
      outputSummary: 'No area provided.',
      decisionReason: 'A concrete area is required before provider discovery.',
      toolUsed: null,
      status: 'skipped',
    });
  }

  if (state.latitude !== null && state.longitude !== null) {
    return withTrace(state, 'locationResolutionNode', 2, {
      city,
      area,
      locationText: state.locationText || area,
      status: 'location_resolved',
    }, started, {
      action: 'Location Resolved',
      inputSummary: `${area}, ${city}`,
      outputSummary: `${state.latitude},${state.longitude}`,
      decisionReason: 'Used client-provided coordinates.',
      toolUsed: 'expo-location',
      status: 'success',
    });
  }

  const geocodeTool = deps.geocode || geocode;
  const resolved = await geocodeTool({ area, city });
  return withTrace(state, 'locationResolutionNode', 2, {
    city,
    area,
    locationText: state.locationText || area,
    latitude: resolved.latitude,
    longitude: resolved.longitude,
    status: 'location_resolved',
  }, started, {
    action: 'Location Resolved',
    inputSummary: `${area}, ${city}`,
    outputSummary: resolved.formattedAddress,
    decisionReason: `Resolved coordinates via ${resolved.source}.`,
    toolUsed: resolved.source === 'google' ? 'Google Geocoding' : 'local area lookup',
    status: 'success',
  });
}

export async function providerDiscoveryNode(
  state: AgentState,
  deps: AgentNodeDependencies = {},
): Promise<AgentStatePatch> {
  const started = Date.now();
  if (!state.serviceType) {
    return withTrace(state, 'providerDiscoveryNode', 3, {
      status: 'clarification_needed',
      missingFields: uniqueMissing([...state.missingFields, 'serviceType']),
    }, started, {
      action: 'Provider Discovery Skipped',
      inputSummary: state.rawInput,
      outputSummary: 'Missing service type.',
      decisionReason: 'Provider discovery requires a service category.',
      toolUsed: null,
      status: 'skipped',
    });
  }

  const providerTool = deps.searchProviders || searchProviders;
  const slotTool = deps.checkAvailableSlots || checkAvailableSlots;
  const requestedDate = resolveDate(state.requestedDate);
  const providers = await providerTool({
    serviceType: state.serviceType,
    city: state.city || DEFAULT_CITY,
    area: state.area,
    status: 'available',
    limit: 10,
  });

  const providersWithSlots = await Promise.all(
    providers.map(async (provider) => ({
      ...provider,
      availableSlots: await slotTool({ providerId: provider.id, date: requestedDate }),
    })),
  );

  return withTrace(state, 'providerDiscoveryNode', 3, {
    providers: providersWithSlots,
    status: providersWithSlots.length > 0 ? 'providers_found' : 'failed',
    errors: providersWithSlots.length > 0 ? state.errors : [
      ...state.errors,
      {
        code: 'NO_PROVIDERS_FOUND',
        message: `No ${state.serviceType} providers found near ${state.area || state.city || DEFAULT_CITY}.`,
        retryable: true,
      },
    ],
  }, started, {
    action: 'Providers Found',
    inputSummary: `${state.serviceType} near ${state.area || state.city || DEFAULT_CITY}`,
    outputSummary: `${providersWithSlots.length} provider(s) found.`,
    decisionReason: providersWithSlots.length
      ? 'Matching active providers were returned from Supabase.'
      : 'No active providers matched the request.',
    toolUsed: 'Supabase provider query',
    status: providersWithSlots.length > 0 ? 'success' : 'failure',
  });
}

export async function distanceCalculationNode(
  state: AgentState,
  deps: AgentNodeDependencies = {},
): Promise<AgentStatePatch> {
  const started = Date.now();
  if (state.latitude === null || state.longitude === null || state.providers.length === 0) {
    return withTrace(state, 'distanceCalculationNode', 4, {}, started, {
      action: 'Distance Calculation Skipped',
      inputSummary: 'Missing coordinates or providers.',
      outputSummary: 'No distance update.',
      decisionReason: 'Distance Matrix needs an origin and destinations.',
      toolUsed: null,
      status: 'skipped',
    });
  }

  const distanceTool = deps.calculateDistances || calculateDistances;
  const distances = await distanceTool({
    originLat: state.latitude,
    originLng: state.longitude,
    destinations: state.providers.map((provider) => ({
      id: provider.id,
      lat: provider.latitude,
      lng: provider.longitude,
    })),
  });
  const distanceByProvider = new Map(distances.map((distance) => [distance.id, distance]));
  const rankedProviders = state.providers.map((provider) => enrichProviderDistance(provider, distanceByProvider.get(provider.id)));

  return withTrace(state, 'distanceCalculationNode', 4, {
    rankedProviders,
  }, started, {
    action: 'Distance Calculated',
    inputSummary: `${state.providers.length} destination(s).`,
    outputSummary: rankedProviders.map((p) => `${p.businessName}: ${p.distanceText}`).join('; '),
    decisionReason: 'Distances are required for deterministic ranking.',
    toolUsed: 'Google Distance Matrix / Haversine',
    status: 'success',
  });
}

export async function rankingNode(
  state: AgentState,
): Promise<AgentStatePatch> {
  const started = Date.now();
  const candidates = state.rankedProviders.length
    ? state.rankedProviders
    : state.providers.map((provider) => enrichProviderDistance(provider, null));

  const rankedProviders = candidates
    .map((provider) => scoreProvider(provider, state.area))
    .sort((a, b) => b.finalScore - a.finalScore);

  return withTrace(state, 'rankingNode', 5, {
    rankedProviders,
    selectedProvider: rankedProviders[0] || null,
    selectedSlotId: pickSlot(rankedProviders[0], state.normalizedSlot),
    status: rankedProviders.length ? 'providers_ranked' : 'failed',
  }, started, {
    action: 'Ranked Options',
    inputSummary: `${candidates.length} candidate provider(s).`,
    outputSummary: rankedProviders[0]
      ? `${rankedProviders[0].businessName} scored ${rankedProviders[0].finalScore}/100.`
      : 'No ranked providers.',
    decisionReason: 'Applied deterministic weighted ranking formula.',
    toolUsed: 'deterministic ranking formula',
    status: rankedProviders.length ? 'success' : 'failure',
  });
}

export async function bookingNode(
  state: AgentState,
  deps: AgentNodeDependencies = {},
): Promise<AgentStatePatch> {
  const started = Date.now();
  const provider = state.selectedProvider;
  const slotId = state.selectedSlotId || pickSlot(provider, state.normalizedSlot);

  if (!provider || !slotId) {
    return withTrace(state, 'bookingNode', 6, {
      status: 'clarification_needed',
      missingFields: uniqueMissing([...state.missingFields, 'time']),
      clarificationQuestion: buildTimeClarification(state.language),
    }, started, {
      action: 'Booking Pending Slot Selection',
      inputSummary: provider?.businessName || 'No provider selected.',
      outputSummary: 'No available slot selected.',
      decisionReason: 'Booking requires a verified available slot.',
      toolUsed: null,
      status: 'skipped',
    });
  }

  const bookingTool = deps.createBooking || createBooking;
  const selectedSlot = (provider.availableSlots || []).find((slot) => slot === slotId);
  const result = await bookingTool({
    userId: state.userId,
    providerId: provider.id,
    providerName: provider.businessName,
    serviceType: state.serviceType || provider.categoryName || 'Service',
    slotId,
    date: resolveDate(state.requestedDate),
    time: selectedSlot || state.requestedTime || '09:00',
    area: state.area || provider.area,
  });

  return withTrace(state, 'bookingNode', 6, {
    booking: result.booking,
    status: result.success ? 'booking_created' : 'failed',
    errors: result.success ? state.errors : [
      ...state.errors,
      {
        code: 'BOOKING_FAILED',
        message: result.error || 'Booking could not be created.',
        retryable: true,
      },
    ],
  }, started, {
    action: 'Booking Created',
    inputSummary: `${provider.businessName} | slot ${slotId}`,
    outputSummary: result.booking?.bookingCode || result.error || 'Booking failed.',
    decisionReason: result.success
      ? 'Provider and slot were validated server-side before booking.'
      : 'Booking tool rejected the request.',
    toolUsed: 'Supabase booking transaction',
    status: result.success ? 'success' : 'failure',
  });
}

export async function followUpNode(
  state: AgentState,
  deps: AgentNodeDependencies = {},
): Promise<AgentStatePatch> {
  const started = Date.now();
  if (!state.booking) {
    return withTrace(state, 'followUpNode', 7, {}, started, {
      action: 'Follow-Up Skipped',
      inputSummary: 'No booking created.',
      outputSummary: 'No reminder scheduled.',
      decisionReason: 'Follow-ups are created only after confirmed bookings.',
      toolUsed: null,
      status: 'skipped',
    });
  }

  let followUp: AgentState['followUp'];
  try {
    followUp = deps.createFollowUpRecords
      ? await deps.createFollowUpRecords(state, state.booking)
      : await createFollowUpRecords(state.booking);
  } catch (error) {
    return withTrace(state, 'followUpNode', 7, {
      status: 'failed',
      errors: [
        ...state.errors,
        {
          code: 'FOLLOW_UP_FAILED',
          message: (error as Error).message,
          retryable: true,
        },
      ],
    }, started, {
      action: 'Reminder Scheduling Failed',
      inputSummary: state.booking.bookingCode,
      outputSummary: (error as Error).message,
      decisionReason: 'Reminder and follow-up records could not be created.',
      toolUsed: 'Supabase reminders/follow_ups',
      status: 'failure',
    });
  }

  return withTrace(state, 'followUpNode', 7, {
    followUp,
    status: 'follow_up_scheduled',
  }, started, {
    action: 'Reminder Scheduled',
    inputSummary: state.booking.bookingCode,
    outputSummary: followUp.reminderTime,
    decisionReason: 'Created in-app reminder and follow-up metadata after booking.',
    toolUsed: 'Supabase reminders/follow_ups',
    status: 'success',
  });
}

export async function traceLoggerNode(
  state: AgentState,
  deps: AgentNodeDependencies = {},
): Promise<AgentStatePatch> {
  const started = Date.now();
  const traceTool = deps.logTraces || logTraces;
  const loggerTrace = createTraceEntry({
    sessionId: state.sessionId,
    userId: state.userId,
    nodeName: 'traceLoggerNode',
    stepOrder: 8,
    action: 'Agent Trace Logged',
    inputSummary: `${state.traceLogs.length} trace(s).`,
    outputSummary: 'Trace timeline persisted.',
    decisionReason: 'Every agent decision must be visible for demo and debugging.',
    toolUsed: 'Supabase agent_traces',
    status: 'success',
    durationMs: Date.now() - started,
    bookingId: state.booking?.id,
  });
  const traceLogs = [...state.traceLogs, loggerTrace];
  await traceTool(traceLogs);
  return {
    traceLogs,
    status: state.status === 'follow_up_scheduled' ? 'completed' : state.status,
  };
}

export async function clarificationNode(state: AgentState): Promise<AgentStatePatch> {
  const started = Date.now();
  const missingField = state.missingFields[0] || 'serviceType';
  return withTrace(state, 'clarificationNode', 9, {
    status: 'clarification_needed',
    clarificationQuestion: buildClarificationQuestion(missingField, state.language),
  }, started, {
    action: 'Clarification Requested',
    inputSummary: state.rawInput,
    outputSummary: missingField,
    decisionReason: 'The request is missing information required for the next workflow step.',
    toolUsed: 'deterministic clarification template',
    status: 'success',
  });
}

export async function failureNode(state: AgentState): Promise<AgentStatePatch> {
  const started = Date.now();
  const error = state.errors[0] || {
    code: 'REQUEST_FAILED',
    message: 'Unable to complete the service request.',
    retryable: true,
  };
  return withTrace(state, 'failureNode', 10, {
    status: 'failed',
    errors: state.errors.length ? state.errors : [error],
  }, started, {
    action: 'Failure Response Prepared',
    inputSummary: state.rawInput,
    outputSummary: error.message,
    decisionReason: 'Workflow could not safely continue.',
    toolUsed: 'deterministic fallback',
    status: 'failure',
  });
}

function withTrace(
  state: AgentState,
  nodeName: NodeName,
  stepOrder: number,
  patch: AgentStatePatch,
  started: number,
  trace: {
    action: string;
    inputSummary: string;
    outputSummary: string;
    decisionReason: string;
    toolUsed: string | null;
    status: 'success' | 'failure' | 'skipped';
  },
): AgentStatePatch {
  const entry = createTraceEntry({
    sessionId: state.sessionId,
    userId: state.userId,
    nodeName,
    stepOrder,
    action: trace.action,
    inputSummary: trace.inputSummary,
    outputSummary: trace.outputSummary,
    decisionReason: trace.decisionReason,
    toolUsed: trace.toolUsed || undefined,
    status: trace.status,
    durationMs: Date.now() - started,
    bookingId: patch.booking?.id || state.booking?.id,
  });
  return {
    ...patch,
    traceLogs: [...state.traceLogs, entry],
  };
}

function deterministicIntentParser(rawInput: string): Intent {
  const lower = rawInput.toLowerCase();
  const serviceType = detectServiceType(lower);
  const area = detectArea(rawInput);
  const requestedDate = lower.includes('kal') || lower.includes('tomorrow')
    ? 'tomorrow'
    : lower.includes('aaj') || lower.includes('today')
      ? 'today'
      : null;
  const requestedTime = lower.includes('subah') || lower.includes('morning')
    ? 'morning'
    : lower.includes('dopahar') || lower.includes('afternoon')
      ? 'afternoon'
      : lower.includes('shaam') || lower.includes('evening')
        ? 'evening'
        : null;
  const missingFields: string[] = [];
  if (!serviceType) missingFields.push('serviceType');
  if (!area) missingFields.push('location');
  if (!requestedDate && !requestedTime) missingFields.push('time');

  return {
    serviceType,
    locationText: area,
    city: lower.includes('lahore') ? 'Lahore' : DEFAULT_CITY,
    area,
    requestedDate,
    requestedTime,
    normalizedSlot: normalizeSlot(requestedTime),
    language: /[\u0600-\u06FF]/.test(rawInput)
      ? 'ur'
      : /\b(mujhe|chahiye|kal|aaj|subah|dopahar|shaam|mein)\b/i.test(rawInput)
        ? 'roman_urdu'
        : 'en',
    urgency: lower.includes('abhi') || lower.includes('fori') || lower.includes('urgent') ? 'asap' : 'medium',
    missingFields,
  };
}

function detectServiceType(input: string): string | null {
  const services: Array<[RegExp, string]> = [
    [/\b(ac|air conditioner|cooling)\b/, 'AC Technician'],
    [/\b(electrician|bijli|wire|switch|ups)\b/, 'Electrician'],
    [/\b(plumber|pani|pipe|leak|tap|nalkay|nalka)\b/, 'Plumber'],
    [/\b(tutor|tuition|teacher|padhai|math|english)\b/, 'Tutor'],
    [/\b(beautician|makeup|facial|mehndi|parlour)\b/, 'Beautician'],
    [/\b(cleaner|safai|cleaning)\b/, 'Cleaner'],
    [/\b(carpenter|furniture|lakri|darwaza|mistri)\b/, 'Carpenter'],
    [/\b(mechanic|gaari|car|bike|motor)\b/, 'Mechanic'],
    [/\b(painter|paint|rang)\b/, 'Painter'],
  ];
  return services.find(([pattern]) => pattern.test(input))?.[1] || null;
}

function detectArea(rawInput: string): string | null {
  const knownAreas = [
    'G-13', 'G-11', 'G-10', 'G-9', 'F-11', 'F-10', 'F-8', 'I-8', 'I-9', 'I-10',
    'DHA', 'Bahria Town', 'Gulberg Greens', 'PWD', 'Blue Area', 'E-11',
    'Gulberg', 'Johar Town', 'Model Town',
  ];
  const normalized = rawInput.toUpperCase();
  return knownAreas.find((area) => normalized.includes(area.toUpperCase())) || null;
}

function normalizeSlot(time: string | null): 'morning' | 'afternoon' | 'evening' | 'night' | null {
  if (!time) return null;
  if (time.includes('morning') || time.includes('subah')) return 'morning';
  if (time.includes('afternoon') || time.includes('dopahar')) return 'afternoon';
  if (time.includes('evening') || time.includes('shaam')) return 'evening';
  if (time.includes('night') || time.includes('raat')) return 'night';
  return null;
}

function normalizeMissingFields(fields: string[]): MissingField[] {
  return fields.reduce<MissingField[]>((acc, field) => {
    const normalized = field === 'service' ? 'serviceType' : field;
    if (normalized === 'serviceType' || normalized === 'location' || normalized === 'time') {
      if (!acc.includes(normalized)) acc.push(normalized);
    }
    return acc;
  }, []);
}

function uniqueMissing(fields: MissingField[]): MissingField[] {
  return Array.from(new Set(fields));
}

function resolveDate(date: string | null): string {
  const now = new Date();
  if (date === 'tomorrow') now.setDate(now.getDate() + 1);
  return now.toISOString().slice(0, 10);
}

function enrichProviderDistance(provider: Provider, distance: DistanceResult | null | undefined): RankedProvider {
  const providerWithSlots = provider as ProviderWithSlots;
  return {
    ...provider,
    distance: distance?.distanceKm ?? 99,
    distanceText: distance?.distanceText ?? '99 km',
    finalScore: 0,
    ratingScore: 0,
    distanceScore: 0,
    availabilityScore: 0,
    completedJobsScore: 0,
    verificationScore: 0,
    availableSlots: providerWithSlots.availableSlots?.map((slot) => slot.id) || [],
  };
}

function scoreProvider(provider: RankedProvider, requestedArea: string | null): RankedProvider {
  const ratingScore = clamp((provider.rating / 5) * 100);
  const baseDistanceScore = clamp(100 - provider.distance * 12);
  const distanceScore = provider.area.toUpperCase() === (requestedArea || '').toUpperCase()
    ? clamp(baseDistanceScore + 10)
    : baseDistanceScore;
  const availabilityScore = provider.availableSlots.length > 0 ? 100 : 0;
  const completedJobsScore = clamp((provider.completedJobs / 200) * 100);
  const verificationScore = provider.verified ? 100 : 0;
  const finalScore = Math.round(
    ratingScore * 0.30 +
    distanceScore * 0.25 +
    availabilityScore * 0.25 +
    completedJobsScore * 0.10 +
    verificationScore * 0.10,
  );
  return {
    ...provider,
    ratingScore: Math.round(ratingScore),
    distanceScore: Math.round(distanceScore),
    availabilityScore,
    completedJobsScore: Math.round(completedJobsScore),
    verificationScore,
    finalScore,
  };
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function pickSlot(provider: RankedProvider | null, normalizedSlot: string | null): string | null {
  if (!provider?.availableSlots.length) return null;
  if (!normalizedSlot) return provider.availableSlots[0];
  return provider.availableSlots[0];
}

function buildClarificationQuestion(field: MissingField, language: AgentState['language']): string {
  if (language === 'roman_urdu') {
    if (field === 'serviceType') return 'Aapko kaunsi service chahiye? AC, plumber, electrician ya kuch aur?';
    if (field === 'location') return 'Kis area mein service chahiye? Misal ke taur par G-13, F-11, ya I-8.';
    return 'Kab chahiye? Aaj, kal subah, dopahar, ya shaam?';
  }
  if (field === 'serviceType') return 'Which service do you need?';
  if (field === 'location') return 'Which area should I search in?';
  return 'What time should I look for?';
}

function buildTimeClarification(language: AgentState['language']): string {
  return language === 'roman_urdu'
    ? 'Kaunsa available time slot confirm karna hai?'
    : 'Which available time slot should I confirm?';
}
