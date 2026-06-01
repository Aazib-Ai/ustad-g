/**
 * packages/ai/langgraph/state.ts
 *
 * Typed LangGraph-compatible state for the Ustad G agent workflow.
 * This is the contract that every node reads from and writes to.
 */

import type {
  AgentStatus,
  Booking,
  FollowUp,
  Language,
  Provider,
  RankedProvider,
  TraceLog,
  Urgency,
} from '../schemas';

export type MissingField = 'serviceType' | 'location' | 'time';

export interface AgentError {
  code: string;
  message: string;
  retryable: boolean;
}

export interface AgentState {
  userId: string;
  sessionId: string;
  rawInput: string;
  language: Language;
  serviceType: string | null;
  locationText: string | null;
  city: string | null;
  area: string | null;
  latitude: number | null;
  longitude: number | null;
  requestedDate: string | null;
  requestedTime: string | null;
  normalizedSlot: string | null;
  urgency: Urgency;
  missingFields: MissingField[];
  providers: Provider[];
  rankedProviders: RankedProvider[];
  selectedProvider: RankedProvider | null;
  selectedSlotId: string | null;
  booking: Booking | null;
  followUp: FollowUp | null;
  traceLogs: TraceLog[];
  status: AgentStatus;
  clarificationQuestion: string | null;
  errors: AgentError[];
}

export type AgentStatePatch = Partial<AgentState>;

export interface ServiceRequestGraphInput {
  userId: string;
  rawInput: string;
  sessionId?: string;
  location?: {
    latitude: number;
    longitude: number;
  };
}

export function createInitialAgentState(input: ServiceRequestGraphInput): AgentState {
  return {
    userId: input.userId,
    sessionId: input.sessionId || crypto.randomUUID(),
    rawInput: input.rawInput.trim(),
    language: 'roman_urdu',
    serviceType: null,
    locationText: null,
    city: null,
    area: null,
    latitude: input.location?.latitude ?? null,
    longitude: input.location?.longitude ?? null,
    requestedDate: null,
    requestedTime: null,
    normalizedSlot: null,
    urgency: 'medium',
    missingFields: [],
    providers: [],
    rankedProviders: [],
    selectedProvider: null,
    selectedSlotId: null,
    booking: null,
    followUp: null,
    traceLogs: [],
    status: 'started',
    clarificationQuestion: null,
    errors: [],
  };
}
