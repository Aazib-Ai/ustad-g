/**
 * packages/ai/schemas/serviceRequestSchema.ts
 *
 * Zod schemas for validating ALL LLM input/output in the agentic pipeline.
 * AGENTS.md Section 4: "Never return raw, unvalidated LLM output to the mobile app."
 *
 * These schemas enforce structured, type-safe data flow between
 * LangGraph nodes, LangChain tools, and the mobile client.
 */

import { z } from 'zod';

// ──────────────────────────────────────────────────
// Enums
// ──────────────────────────────────────────────────

export const LanguageEnum = z.enum(['en', 'ur', 'roman_urdu']);
export type Language = z.infer<typeof LanguageEnum>;

export const UrgencyEnum = z.enum(['low', 'medium', 'high', 'asap']);
export type Urgency = z.infer<typeof UrgencyEnum>;

export const BookingStatusEnum = z.enum([
  'pending', 'confirmed', 'in_progress', 'completed', 'cancelled',
]);
export type BookingStatus = z.infer<typeof BookingStatusEnum>;

export const AgentStatusEnum = z.enum([
  'started', 'intent_parsed', 'location_resolved', 'providers_found',
  'providers_ranked', 'booking_created', 'follow_up_scheduled',
  'completed', 'clarification_needed', 'failed',
]);
export type AgentStatus = z.infer<typeof AgentStatusEnum>;

export const TimeSlotEnum = z.enum([
  'early_morning', 'morning', 'afternoon', 'evening', 'night',
]);

// ──────────────────────────────────────────────────
// 1. Intent Schema — Output from intentUnderstandingNode
// ──────────────────────────────────────────────────

export const IntentSchema = z.object({
  serviceType: z.string().nullable().describe('Detected service category, e.g. "AC Technician"'),
  locationText: z.string().nullable().describe('Raw location text, e.g. "G-13"'),
  city: z.string().default('Islamabad').describe('City name'),
  area: z.string().nullable().describe('Area/sector, e.g. "G-13"'),
  requestedDate: z.string().nullable().describe('Requested date, e.g. "tomorrow", "2026-05-16"'),
  requestedTime: z.string().nullable().describe('Requested time, e.g. "morning", "9:00 AM"'),
  normalizedSlot: TimeSlotEnum.nullable().default(null),
  language: LanguageEnum.default('en'),
  urgency: UrgencyEnum.default('medium'),
  missingFields: z.array(z.string()).default([]),
});
export type Intent = z.infer<typeof IntentSchema>;

// ──────────────────────────────────────────────────
// 2. Clarification Schema — Output from clarificationNode
// ──────────────────────────────────────────────────

export const ClarificationSchema = z.object({
  question: z.string().describe('Follow-up question in user\'s language'),
  missingField: z.string().describe('Which field is missing: service, location, time'),
  suggestions: z.array(z.string()).default([]).describe('Suggested options for the user'),
  language: LanguageEnum.default('en'),
});
export type Clarification = z.infer<typeof ClarificationSchema>;

// ──────────────────────────────────────────────────
// 3. Provider Schema — Supabase provider record
// ──────────────────────────────────────────────────

export const ProviderSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  businessName: z.string(),
  categoryId: z.string().uuid(),
  categoryName: z.string().optional(),
  city: z.string(),
  area: z.string(),
  address: z.string().nullable(),
  latitude: z.number(),
  longitude: z.number(),
  rating: z.number().min(0).max(5),
  completedJobs: z.number().int().min(0),
  verified: z.boolean(),
  responseTimeMinutes: z.number().int().nullable(),
  priceMin: z.number().int().nullable(),
  priceMax: z.number().int().nullable(),
  status: z.enum(['available', 'busy', 'offline']),
  trustScore: z.number().int().min(0).max(100),
  profileImageUrl: z.string().nullable(),
});
export type Provider = z.infer<typeof ProviderSchema>;

// ──────────────────────────────────────────────────
// 4. Ranked Provider — After scoring
// ──────────────────────────────────────────────────

export const RankedProviderSchema = ProviderSchema.extend({
  distance: z.number().describe('Distance in km'),
  distanceText: z.string().describe('Human-readable distance, e.g. "0.6 km"'),
  finalScore: z.number().describe('Weighted ranking score 0-100'),
  ratingScore: z.number(),
  distanceScore: z.number(),
  availabilityScore: z.number(),
  completedJobsScore: z.number(),
  verificationScore: z.number(),
  availableSlots: z.array(z.string()).default([]),
  rankExplanation: z.string().optional(),
});
export type RankedProvider = z.infer<typeof RankedProviderSchema>;

// ──────────────────────────────────────────────────
// 5. Booking Schema
// ──────────────────────────────────────────────────

export const BookingSchema = z.object({
  id: z.string().uuid(),
  bookingCode: z.string().regex(/^UG-\d{4}-\d{6}$/, 'Format: UG-YYYY-XXXXXX'),
  userId: z.string().uuid(),
  providerId: z.string().uuid(),
  providerName: z.string(),
  serviceType: z.string(),
  date: z.string(),
  time: z.string(),
  area: z.string(),
  status: BookingStatusEnum,
  createdAt: z.string(),
});
export type Booking = z.infer<typeof BookingSchema>;

// ──────────────────────────────────────────────────
// 6. Follow-up Schema
// ──────────────────────────────────────────────────

export const FollowUpSchema = z.object({
  reminderId: z.string().uuid().optional(),
  followUpId: z.string().uuid().optional(),
  reminderTime: z.string().describe('ISO time for reminder'),
  message: z.string().describe('Reminder message text'),
  channel: z.enum(['in_app', 'push', 'whatsapp', 'sms', 'email']).default('in_app'),
});
export type FollowUp = z.infer<typeof FollowUpSchema>;

// ──────────────────────────────────────────────────
// 7. Trace Log Schema — AGENTS.md Section 13
// ──────────────────────────────────────────────────

export const TraceLogSchema = z.object({
  sessionId: z.string().uuid(),
  bookingId: z.string().uuid().nullable().default(null),
  userId: z.string().uuid(),
  agentName: z.string().default('ustad-g-agent'),
  nodeName: z.string(),
  stepOrder: z.number().int(),
  action: z.string(),
  inputSummary: z.string(),
  outputSummary: z.string(),
  decisionReason: z.string(),
  toolUsed: z.string().nullable().default(null),
  status: z.enum(['success', 'failure', 'skipped']),
  durationMs: z.number().int(),
  createdAt: z.string(),
});
export type TraceLog = z.infer<typeof TraceLogSchema>;

// ──────────────────────────────────────────────────
// 8. Error Response — AGENTS.md Section 18
// ──────────────────────────────────────────────────

export const ErrorResponseSchema = z.object({
  message: z.string().describe('User-friendly error message'),
  code: z.string().describe('Machine-readable error code'),
  suggestions: z.array(z.string()).default([]),
  retryable: z.boolean().default(true),
});
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;

// ──────────────────────────────────────────────────
// 9. Ranking Explanation — Output from NVIDIA NIM
// ──────────────────────────────────────────────────

export const RankingExplanationSchema = z.object({
  providerName: z.string(),
  explanation: z.string().describe('Why this provider was recommended'),
  highlights: z.array(z.string()).describe('Key selling points'),
  language: LanguageEnum.default('en'),
});
export type RankingExplanation = z.infer<typeof RankingExplanationSchema>;
