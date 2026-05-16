/**
 * packages/ai/tools/bookingTool.ts
 *
 * Booking creation tool.
 * AGENTS.md Section 11: Every booking must create a real database state change.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Booking } from '../schemas';

export const CreateBookingInputSchema = z.object({
  userId: z.string().uuid(),
  providerId: z.string().uuid(),
  providerName: z.string(),
  serviceType: z.string(),
  slotId: z.string().uuid(),
  date: z.string(),
  time: z.string(),
  area: z.string(),
});
export type CreateBookingInput = z.infer<typeof CreateBookingInputSchema>;

export interface BookingResult {
  success: boolean;
  booking: Booking | null;
  error: string | null;
}

function getAdminClient(): SupabaseClient {
  const url = Deno.env.get('EXPO_PUBLIC_SUPABASE_URL') || Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('[Ustad G] Supabase credentials not configured');
  return createClient(url, key);
}

function generateBookingCode(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 999999).toString().padStart(6, '0');
  return `UG-${year}-${random}`;
}

/**
 * Create a booking with full server-side validation.
 * Steps: validate provider → validate slot → prevent double booking →
 *        create record → update slot → generate code
 */
export async function createBooking(input: CreateBookingInput): Promise<BookingResult> {
  const client = getAdminClient();
  try {
    // Validate provider
    const { data: provider, error: pErr } = await client
      .from('providers').select('id, status').eq('id', input.providerId).single();
    if (pErr || !provider) return { success: false, booking: null, error: 'Provider not found' };
    if (provider.status === 'offline') return { success: false, booking: null, error: 'Provider offline' };

    // Validate slot (prevent double booking)
    const { data: slot, error: sErr } = await client
      .from('availability_slots').select('id, status').eq('id', input.slotId).single();
    if (sErr || !slot) return { success: false, booking: null, error: 'Slot not found' };
    if (slot.status !== 'available') return { success: false, booking: null, error: 'Slot already booked' };

    const bookingCode = generateBookingCode();
    const bookingId = crypto.randomUUID();

    // Create booking
    const { error: iErr } = await client.from('bookings').insert({
      id: bookingId, booking_code: bookingCode, customer_id: input.userId,
      provider_id: input.providerId, service_type: input.serviceType,
      date: input.date, time: input.time, area: input.area,
      status: 'confirmed', slot_id: input.slotId, created_at: new Date().toISOString(),
    });
    if (iErr) return { success: false, booking: null, error: iErr.message };

    // Update slot to booked
    await client.from('availability_slots').update({ status: 'booked' }).eq('id', input.slotId);

    return {
      success: true, error: null,
      booking: {
        id: bookingId, bookingCode, userId: input.userId, providerId: input.providerId,
        providerName: input.providerName, serviceType: input.serviceType,
        date: input.date, time: input.time, area: input.area,
        status: 'confirmed', createdAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    return { success: false, booking: null, error: (error as Error).message };
  }
}
