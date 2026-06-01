/**
 * packages/ai/tools/followUpTool.ts
 *
 * Creates reminder and follow-up records after a confirmed booking.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Booking, FollowUp } from '../schemas';

function getAdminClient(): SupabaseClient {
  const url = Deno.env.get('EXPO_PUBLIC_SUPABASE_URL') || Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('[Ustad G] Supabase credentials not configured');
  return createClient(url, key);
}

export async function createFollowUpRecords(booking: Booking): Promise<FollowUp> {
  const client = getAdminClient();
  const reminderTime = computeReminderTime(booking.date, booking.time);
  const followUpTime = computeFollowUpTime(booking.date, booking.time);
  const message = `Reminder: ${booking.serviceType} booking ${booking.bookingCode} is coming up.`;

  const { data: reminder, error: reminderError } = await client
    .from('reminders')
    .insert({
      booking_id: booking.id,
      reminder_time: reminderTime,
      channel: 'in_app',
      status: 'scheduled',
      message,
    })
    .select('id')
    .single();
  if (reminderError) throw new Error(`Reminder creation failed: ${reminderError.message}`);

  const { data: followUp, error: followUpError } = await client
    .from('follow_ups')
    .insert({
      booking_id: booking.id,
      follow_up_time: followUpTime,
      status: 'pending',
      message: `How was your ${booking.serviceType} service with ${booking.providerName}?`,
    })
    .select('id')
    .single();
  if (followUpError) throw new Error(`Follow-up creation failed: ${followUpError.message}`);

  return {
    reminderId: reminder.id as string,
    followUpId: followUp.id as string,
    reminderTime,
    message,
    channel: 'in_app',
  };
}

function computeReminderTime(date: string, time: string): string {
  const bookingTime = new Date(`${date}T${normalizeTime(time)}`);
  bookingTime.setMinutes(bookingTime.getMinutes() - 30);
  return bookingTime.toISOString();
}

function computeFollowUpTime(date: string, time: string): string {
  const bookingTime = new Date(`${date}T${normalizeTime(time)}`);
  bookingTime.setHours(bookingTime.getHours() + 3);
  return bookingTime.toISOString();
}

function normalizeTime(time: string): string {
  return time.length === 5 ? `${time}:00` : time;
}
