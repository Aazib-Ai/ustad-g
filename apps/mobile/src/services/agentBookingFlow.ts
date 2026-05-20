/**
 * apps/mobile/src/services/agentBookingFlow.ts
 *
 * Handles the intelligent booking flow within the AI chat:
 *   - Provider selection parsing (ordinal, name, nearest, best-rated)
 *   - Booking confirmation detection
 *   - Real booking creation via existing booking-actions Edge Function
 *   - Agent state management for multi-turn conversations
 *
 * Supports both English and Roman Urdu user input.
 */

import type { RankedProviderResult } from './agent';
import { createBooking } from './bookings';

// ─── Types ───────────────────────────────────────────────────────────

export type SelectionMethod = 'ordinal' | 'name' | 'nearest' | 'best_rated';

export interface SelectedProvider {
  provider: RankedProviderResult;
  selectionMethod: SelectionMethod;
  index: number;
}

export interface BookingFlowState {
  /** The last search results displayed to the user */
  lastProviders: RankedProviderResult[];
  /** The selected provider (after user picks one) */
  selectedProvider: RankedProviderResult | null;
  /** How user selected the provider */
  selectionMethod: SelectionMethod | null;
  /** Flow stage */
  stage: 'idle' | 'awaiting_selection' | 'awaiting_confirmation' | 'booking' | 'done' | 'error';
  /** Parsed intent from the search */
  parsedIntent: {
    serviceType: string;
    location: string;
    time: string;
    originalPrompt: string;
  } | null;
  /** The created booking result */
  bookingResult: {
    id: string;
    booking_code: string;
    provider_name: string;
    service_category: string;
    date: string;
    time: string;
    area: string;
    status: string;
  } | null;
  /** Error message if any */
  errorMessage: string | null;
}

export interface BookingDebugLog {
  conversationId: string;
  originalPrompt: string;
  parsedIntent: BookingFlowState['parsedIntent'];
  agentSteps: string[];
  providerSearchResults: number;
  selectedProvider: string | null;
  selectionMethod: SelectionMethod | null;
  bookingPayload: Record<string, unknown> | null;
  bookingStatus: string;
}

// ─── Initial State ───────────────────────────────────────────────────

export function createInitialBookingState(): BookingFlowState {
  return {
    lastProviders: [],
    selectedProvider: null,
    selectionMethod: null,
    stage: 'idle',
    parsedIntent: null,
    bookingResult: null,
    errorMessage: null,
  };
}

// ─── Provider Selection Parsing ──────────────────────────────────────

const ORDINAL_MAP: Record<string, number> = {
  // English
  'first': 0, '1st': 0, 'one': 0, '1': 0,
  'second': 1, '2nd': 1, 'two': 1, '2': 1,
  'third': 2, '3rd': 2, 'three': 2, '3': 2,
  'fourth': 3, '4th': 3, 'four': 3, '4': 3,
  // Roman Urdu
  'pehla': 0, 'pehli': 0, 'pahla': 0, 'pahli': 0,
  'first wala': 0, 'pehla wala': 0, 'pehli wali': 0,
  'dosra': 1, 'dosri': 1, 'doosra': 1, 'doosri': 1,
  'second wala': 1, 'dosra wala': 1,
  'teesra': 2, 'teesri': 2, 'tisra': 2, 'tisri': 2,
  'third wala': 2, 'teesra wala': 2,
  'chotha': 3, 'chothi': 3, 'fourth wala': 3,
};

const NEAREST_KEYWORDS = [
  'nearest', 'near', 'closest', 'nearby',
  'sabse qarib', 'sabse nazdeek', 'qarib', 'nazdeek',
  'jo nearest hai', 'jo qarib hai', 'nearest wala',
  'sabse pass', 'pass wala', 'qareeb',
];

const BEST_RATED_KEYWORDS = [
  'best rated', 'best rating', 'highest rated', 'top rated',
  'best wala', 'sabse acha', 'sabse best', 'highest rating',
  'best one', 'top one', 'recommended',
  'acha wala', 'behtareen',
];

const CONFIRMATION_POSITIVE = [
  'yes', 'yeah', 'yep', 'yup', 'sure', 'ok', 'okay',
  'confirm', 'confirmed', 'go ahead', 'do it', 'proceed',
  'book it', 'book now', 'submit',
  // Roman Urdu
  'haan', 'han', 'ha', 'ji', 'ji haan', 'thik hai', 'theek hai',
  'bilkul', 'zaroor', 'kar do', 'karo', 'book kar do',
  'book karo', 'confirm kar do', 'confirm karo',
  'haan confirm', 'ji confirm', 'haan book kar do',
  'chalo', 'done', 'ready',
];

const CONFIRMATION_NEGATIVE = [
  'no', 'nope', 'nah', 'cancel', 'stop', 'never mind',
  'nahi', 'nhi', 'na', 'mat karo', 'mat kar do',
  'cancel kar do', 'cancel karo', 'ruko', 'rehne do',
  'chhodo', 'chord do', 'back', 'go back',
];

/**
 * Try to parse a provider selection from user text.
 * Returns the selected provider or null if not a selection message.
 */
export function parseProviderSelection(
  text: string,
  providers: RankedProviderResult[],
): SelectedProvider | null {
  if (!providers.length) return null;
  const lower = text.toLowerCase().trim();

  // 1. Check for "nearest" selection
  for (const kw of NEAREST_KEYWORDS) {
    if (lower.includes(kw)) {
      // Sort by distance and pick closest
      const sorted = [...providers].sort((a, b) => a.distance_km - b.distance_km);
      const idx = providers.indexOf(sorted[0]);
      return { provider: sorted[0], selectionMethod: 'nearest', index: idx };
    }
  }

  // 2. Check for "best rated" selection
  for (const kw of BEST_RATED_KEYWORDS) {
    if (lower.includes(kw)) {
      const sorted = [...providers].sort((a, b) => b.rating - a.rating);
      const idx = providers.indexOf(sorted[0]);
      return { provider: sorted[0], selectionMethod: 'best_rated', index: idx };
    }
  }

  // 3. Check for ordinal selection (longer phrases first)
  const sortedOrdinals = Object.keys(ORDINAL_MAP).sort((a, b) => b.length - a.length);
  for (const ordinal of sortedOrdinals) {
    if (lower.includes(ordinal)) {
      const idx = ORDINAL_MAP[ordinal];
      if (idx < providers.length) {
        return { provider: providers[idx], selectionMethod: 'ordinal', index: idx };
      }
    }
  }

  // 4. Check for provider name match
  for (let i = 0; i < providers.length; i++) {
    const name = providers[i].business_name.toLowerCase();
    if (lower.includes(name) || name.includes(lower)) {
      return { provider: providers[i], selectionMethod: 'name', index: i };
    }
    // Also check partial name match (first word)
    const firstName = name.split(/\s+/)[0];
    if (firstName.length > 3 && lower.includes(firstName)) {
      return { provider: providers[i], selectionMethod: 'name', index: i };
    }
  }

  // 5. Check if user said "book" + ordinal pattern (e.g., "book the first one")
  const bookMatch = lower.match(/book\s+(?:the\s+)?(\w+)/);
  if (bookMatch) {
    const word = bookMatch[1];
    if (word in ORDINAL_MAP) {
      const idx = ORDINAL_MAP[word];
      if (idx < providers.length) {
        return { provider: providers[idx], selectionMethod: 'ordinal', index: idx };
      }
    }
  }

  return null;
}

/**
 * Check if the user's message is a booking confirmation (yes/no).
 */
export function parseConfirmation(text: string): 'confirm' | 'cancel' | null {
  const lower = text.toLowerCase().trim();

  // Check positive first (more specific)
  for (const phrase of CONFIRMATION_POSITIVE) {
    if (lower === phrase || lower.includes(phrase)) {
      return 'confirm';
    }
  }

  // Check negative
  for (const phrase of CONFIRMATION_NEGATIVE) {
    if (lower === phrase || lower.includes(phrase)) {
      return 'cancel';
    }
  }

  return null;
}

/**
 * Check if user is asking to book (used to detect if a message
 * is a selection attempt vs general chat).
 */
export function isBookingRelatedMessage(text: string): boolean {
  const lower = text.toLowerCase().trim();
  const bookingKeywords = [
    'book', 'select', 'choose', 'pick', 'want',
    'first', 'second', 'third', '1st', '2nd', '3rd',
    'pehla', 'dosra', 'teesra',
    'nearest', 'best', 'closest',
    'book kar', 'book karo', 'book kar do',
    'wala', 'wali', 'chahiye',
    'yes', 'no', 'confirm', 'cancel', 'haan', 'nahi',
    ...Object.keys(ORDINAL_MAP),
  ];
  return bookingKeywords.some((kw) => lower.includes(kw));
}

// ─── Booking Execution ──────────────────────────────────────────────

/**
 * Execute the actual booking creation.
 * Uses the booking-actions Edge Function via the existing createBooking service.
 */
export async function executeBooking(params: {
  provider: RankedProviderResult;
  serviceType: string;
  location: string;
  time: string;
  originalPrompt: string;
}): Promise<{
  success: boolean;
  booking?: {
    id: string;
    booking_code: string;
    provider_name: string;
    service_category: string;
    date: string;
    time: string;
    area: string;
    status: string;
    start_time: string;
    end_time: string;
  };
  error?: string;
}> {
  const { provider, serviceType, location, time, originalPrompt } = params;

  // Pick the first available slot, if any
  const slot = provider.available_slots?.[0];
  if (!slot) {
    return {
      success: false,
      error: 'This provider has no available slots right now. Would you like to book the next nearest provider?',
    };
  }

  // Determine booking date from time string
  const bookingDate = resolveBookingDate(time);
  const bookingTime = resolveBookingTime(time, slot.start_time);

  try {
    const result = await createBooking({
      providerId: provider.id,
      slotId: slot.id,
      serviceType,
      date: bookingDate,
      time: bookingTime,
      area: location,
      locationText: location,
      userRequest: originalPrompt,
    });

    if (result.error) {
      return { success: false, error: result.error };
    }

    if (result.data) {
      return { success: true, booking: result.data };
    }

    return { success: false, error: 'Unknown error creating booking.' };
  } catch (e) {
    console.error('[AgentBookingFlow] executeBooking error:', e);
    return { success: false, error: 'Booking service unavailable. Please try again.' };
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────

function resolveBookingDate(timeStr: string): string {
  const now = new Date();
  const lower = timeStr.toLowerCase();

  if (lower.includes('tomorrow') || lower.includes('kal')) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return formatDate(tomorrow);
  }

  // Default to today for anything else
  return formatDate(now);
}

function resolveBookingTime(timeStr: string, slotTime: string): string {
  // If we have a slot time, use that
  if (slotTime) return slotTime;

  const lower = timeStr.toLowerCase();
  if (lower.includes('morning') || lower.includes('subah')) return '09:00';
  if (lower.includes('afternoon') || lower.includes('dopahar')) return '14:00';
  if (lower.includes('evening') || lower.includes('shaam')) return '18:00';
  if (lower.includes('now') || lower.includes('asap') || lower.includes('abhi') || lower.includes('jaldi')) {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }
  return '10:00'; // Default
}

function formatDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ─── Debug Logging ───────────────────────────────────────────────────

export function createDebugLog(
  conversationId: string,
  state: BookingFlowState,
  steps: string[],
): BookingDebugLog {
  return {
    conversationId,
    originalPrompt: state.parsedIntent?.originalPrompt || '',
    parsedIntent: state.parsedIntent,
    agentSteps: steps,
    providerSearchResults: state.lastProviders.length,
    selectedProvider: state.selectedProvider?.business_name || null,
    selectionMethod: state.selectionMethod,
    bookingPayload: state.selectedProvider ? {
      providerId: state.selectedProvider.id,
      serviceType: state.parsedIntent?.serviceType,
      location: state.parsedIntent?.location,
      time: state.parsedIntent?.time,
    } : null,
    bookingStatus: state.stage,
  };
}
