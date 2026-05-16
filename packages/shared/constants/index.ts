/**
 * packages/shared/constants/index.ts
 * 
 * Shared constants used across mobile, Edge Functions, and AI packages.
 */

// Booking code format
export const BOOKING_CODE_PREFIX = 'UG';
export const BOOKING_CODE_REGEX = /^UG-\d{4}-\d{6}$/;

// Ranking weights (must match AGENTS.md Section 10)
export const RANKING_WEIGHTS = {
  RATING: 0.30,
  DISTANCE: 0.25,
  AVAILABILITY: 0.25,
  COMPLETED_JOBS: 0.10,
  VERIFICATION: 0.10,
} as const;

// Input limits
export const INPUT_LIMITS = {
  NL_INPUT_MAX: 500,
  NAME_MAX: 100,
  LOCATION_MAX: 200,
  PHONE_MAX: 20,
  COMMENT_MAX: 1000,
} as const;

// Agent node names (for trace logging consistency)
export const AGENT_NODES = {
  INTENT_UNDERSTANDING: 'intentUnderstandingNode',
  LOCATION_RESOLUTION: 'locationResolutionNode',
  PROVIDER_DISCOVERY: 'providerDiscoveryNode',
  DISTANCE_CALCULATION: 'distanceCalculationNode',
  RANKING: 'rankingNode',
  BOOKING: 'bookingNode',
  FOLLOW_UP: 'followUpNode',
  TRACE_LOGGER: 'traceLoggerNode',
  CLARIFICATION: 'clarificationNode',
  FAILURE: 'failureNode',
} as const;

// Supported languages
export const LANGUAGES = ['en', 'ur', 'roman_urdu'] as const;
export type Language = typeof LANGUAGES[number];

// Default city for MVP
export const DEFAULT_CITY = 'Islamabad';

// Edge Function timeout
export const EDGE_FUNCTION_TIMEOUT_MS = 25_000;
