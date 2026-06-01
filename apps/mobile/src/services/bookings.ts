/**
 * apps/mobile/src/services/bookings.ts
 *
 * Booking service — CRUD for bookings via Supabase + Edge Functions.
 * Creates go through the booking-actions Edge Function (server-side validation).
 * Reads go through direct RLS-protected Supabase queries.
 */

import { supabase } from '../lib/supabase';
import type { AvailabilitySlot, Booking } from '../../../../packages/shared/types';

// ─── Types ───────────────────────────────────────────────────────────

export interface BookingsResult {
  data: BookingWithProvider[] | null;
  error: string | null;
}

export interface BookingResult {
  data: BookingWithProvider | null;
  error: string | null;
}

export interface CreateBookingResult {
  data: {
    id: string;
    booking_code: string;
    provider_name: string;
    service_category: string;
    date: string;
    time: string;
    area: string;
    start_time: string;
    end_time: string;
    status: string;
  } | null;
  error: string | null;
}

export interface SlotMutationResult {
  data: AvailabilitySlot | null;
  error: string | null;
}

/** Booking enriched with provider info for display. */
export interface BookingWithProvider extends Booking {
  providers?: {
    business_name: string;
    area: string;
    rating: number;
    trust_score: number;
    verified: boolean;
    profile_image_url?: string;
    service_categories?: {
      name: string;
      icon: string;
    };
  };
}

// ─── Functions ───────────────────────────────────────────────────────

/**
 * Fetch all bookings for the current user.
 * Includes provider details for display.
 * RLS ensures only the user's bookings are returned.
 */
export async function getUserBookings(
  userId: string,
  status?: string,
): Promise<BookingsResult> {
  try {
    let query = supabase
      .from('bookings')
      .select(`
        *,
        providers (
          id,
          user_id,
          business_name,
          area,
          rating,
          trust_score,
          verified,
          profile_image_url,
          service_categories (name, icon),
          profiles:user_id (
            phone,
            full_name
          )
        )
      `)
      .eq('customer_id', userId)
      .order('booking_date', { ascending: false })
      .order('start_time', { ascending: false });

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      console.warn('[BookingService] getUserBookings error:', error.message);
      return { data: null, error: 'Failed to load bookings.' };
    }

    return { data: (data || []) as BookingWithProvider[], error: null };
  } catch (e) {
    console.warn('[BookingService] getUserBookings exception:', e);
    return { data: null, error: 'Failed to load bookings.' };
  }
}

/**
 * Fetch a single booking by ID with provider details.
 */
export async function getBookingById(bookingId: string): Promise<BookingResult> {
  try {
    const { data, error } = await supabase
      .from('bookings')
      .select(`
        *,
        providers (
          id,
          user_id,
          business_name,
          area,
          rating,
          trust_score,
          verified,
          profile_image_url,
          service_categories (name, icon),
          profiles:user_id (
            phone,
            full_name
          )
        )
      `)
      .eq('id', bookingId)
      .single();

    if (error) {
      console.warn('[BookingService] getBookingById error:', error.message);
      return { data: null, error: 'Booking not found.' };
    }

    return { data: data as BookingWithProvider, error: null };
  } catch (e) {
    return { data: null, error: 'Failed to load booking.' };
  }
}

/**
 * Create a booking via the booking-actions Edge Function.
 * AGENTS.md Section 11: Server-side validation is mandatory.
 */
export async function createBooking(params: {
  providerId: string;
  slotId: string;
  serviceType: string;
  date: string;
  time: string;
  area?: string;
  locationText?: string;
  userRequest?: string;
}): Promise<CreateBookingResult> {
  try {
    const { data, error } = await supabase.functions.invoke('booking-actions', {
      body: {
        action: 'create',
        ...params,
      },
    });

    if (error) {
      console.warn('[BookingService] createBooking edge error:', error.message);
      return { data: null, error: 'Failed to create booking. Please try again.' };
    }

    if (data?.error) {
      return { data: null, error: data.error };
    }

    return { data: data?.booking || null, error: null };
  } catch (e) {
    console.warn('[BookingService] createBooking exception:', e);
    return { data: null, error: 'Booking service unavailable. Please try again.' };
  }
}

/**
 * Block or mark a provider slot as an offline/manual booking.
 * Conflict checks run in the Edge Function so app users cannot double-book it.
 */
export async function createManualBooking(params: {
  providerId: string;
  slotId?: string;
  date: string;
  startTime: string;
  endTime: string;
  customerName?: string;
  customerPhone?: string;
  notes?: string;
  source?: 'manual' | 'offline';
}): Promise<SlotMutationResult> {
  try {
    const { data, error } = await supabase.functions.invoke('booking-actions', {
      body: {
        action: 'manual_book_slot',
        ...params,
      },
    });

    if (error) {
      console.warn('[BookingService] createManualBooking edge error:', error.message);
      return { data: null, error: 'Failed to block this slot.' };
    }

    if (data?.error) {
      return { data: null, error: data.error };
    }

    return { data: (data?.slot || null) as AvailabilitySlot | null, error: null };
  } catch (e) {
    console.warn('[BookingService] createManualBooking exception:', e);
    return { data: null, error: 'Manual booking service unavailable.' };
  }
}

/**
 * Edit an available provider slot. Booked/manual slots are locked server-side.
 */
export async function updateProviderSlot(params: {
  providerId: string;
  slotId: string;
  date: string;
  startTime: string;
  endTime: string;
}): Promise<SlotMutationResult> {
  try {
    const { data, error } = await supabase.functions.invoke('booking-actions', {
      body: {
        action: 'update_slot',
        ...params,
      },
    });

    if (error) {
      console.warn('[BookingService] updateProviderSlot edge error:', error.message);
      return { data: null, error: 'Failed to update slot.' };
    }

    if (data?.error) {
      return { data: null, error: data.error };
    }

    return { data: (data?.slot || null) as AvailabilitySlot | null, error: null };
  } catch (e) {
    console.warn('[BookingService] updateProviderSlot exception:', e);
    return { data: null, error: 'Slot update service unavailable.' };
  }
}

/**
 * Cancel a booking via the booking-actions Edge Function.
 */
export async function cancelBooking(bookingId: string): Promise<{ error: string | null }> {
  try {
    const { data, error } = await supabase.functions.invoke('booking-actions', {
      body: {
        action: 'cancel',
        bookingId,
      },
    });

    if (error) {
      console.warn('[BookingService] cancelBooking edge error:', error.message);
      return { error: 'Failed to cancel booking.' };
    }

    if (data?.error) {
      return { error: data.error };
    }

    return { error: null };
  } catch (e) {
    return { error: 'Cancellation service unavailable.' };
  }
}

/**
 * Get bookings assigned to a provider (for Provider Portal).
 */
export async function getProviderBookings(
  providerId: string,
  status?: string,
): Promise<BookingsResult> {
  try {
    let query = supabase
      .from('bookings')
      .select(`
        *,
        profiles:customer_id (
          full_name,
          phone,
          avatar_url
        ),
        providers (
          id,
          user_id,
          business_name,
          area,
          rating,
          trust_score,
          verified,
          service_categories (name, icon)
        )
      `)
      .eq('provider_id', providerId)
      .order('booking_date', { ascending: true })
      .order('start_time', { ascending: true });

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      console.warn('[BookingService] getProviderBookings error:', error.message);
      return { data: null, error: 'Failed to load bookings.' };
    }

    return { data: (data || []) as BookingWithProvider[], error: null };
  } catch (e) {
    return { data: null, error: 'Failed to load bookings.' };
  }
}
