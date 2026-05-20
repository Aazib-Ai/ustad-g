/**
 * apps/mobile/src/services/agentBookingFlow.ts
 *
 * Simplified booking flow — most intelligence now lives server-side
 * in the LLM agent with tool-calling.
 *
 * This file retains only:
 *   - Type definitions for client-side state tracking
 *   - The executeBooking function (called when LLM creates a booking)
 *   - Debug logging helpers
 */

import type { RankedProviderResult } from './agent';
import { createBooking } from './bookings';

// ─── Types ───────────────────────────────────────────────────────────

export type SelectionMethod = 'ordinal' | 'name' | 'nearest' | 'best_rated' | 'ai_selected';

export interface BookingFlowState {
  /** Flow stage — simplified since LLM handles most logic */
  stage: 'idle' | 'done' | 'error';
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

// ─── Initial State ───────────────────────────────────────────────────

export function createInitialBookingState(): BookingFlowState {
  return {
    stage: 'idle',
    bookingResult: null,
    errorMessage: null,
  };
}

// ─── Booking Execution ──────────────────────────────────────────────

/**
 * Execute the actual booking creation.
 * Used as a fallback if the LLM's create_booking tool needs
 * to be called from the client side.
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

  // Pick the first available slot
  const slot = provider.available_slots?.[0];
  if (!slot) {
    return {
      success: false,
      error: 'This provider has no available slots right now.',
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

  return formatDate(now);
}

function resolveBookingTime(timeStr: string, slotTime: string): string {
  if (slotTime) return slotTime;

  const lower = timeStr.toLowerCase();
  if (lower.includes('morning') || lower.includes('subah')) return '09:00';
  if (lower.includes('afternoon') || lower.includes('dopahar')) return '14:00';
  if (lower.includes('evening') || lower.includes('shaam')) return '18:00';
  if (lower.includes('now') || lower.includes('asap') || lower.includes('abhi') || lower.includes('jaldi')) {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }
  return '10:00';
}

function formatDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
