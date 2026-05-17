/**
 * notifications/index.ts — Reminder and follow-up scheduling
 *
 * POST /notifications
 * Body: { action: "schedule-reminder"|"schedule-followup"|"check-due", ...params }
 *
 * MVP: In-app reminders only. No external channels.
 */

import { createClient } from 'npm:@supabase/supabase-js@2';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { getUser } from '../_shared/auth.ts';

Deno.serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);

  const user = await getUser(req);
  if (!user) return errorResponse('Unauthorized', 401, 'AUTH_REQUIRED');

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  try {
    const body = await req.json();
    const action = body.action as string;

    switch (action) {
      case 'schedule-reminder': {
        const { bookingId, reminderTime, message } = body;
        if (!bookingId) return errorResponse('bookingId is required');

        // Verify booking belongs to user
        const { data: booking } = await admin
          .from('bookings').select('id, customer_id, booking_date, start_time, provider_id')
          .eq('id', bookingId).single();
        if (!booking || booking.customer_id !== user.id) return errorResponse('Booking not found', 404);

        // Default reminder: 30 minutes before booking
        const rTime = reminderTime || defaultReminderTime(booking.booking_date, booking.start_time);
        const rMessage = message || `Reminder: Your service is scheduled at ${booking.start_time}`;

        const { data: reminder, error } = await admin.from('reminders').insert({
          booking_id: bookingId,
          reminder_time: rTime,
          channel: 'in_app',
          status: 'scheduled',
          message: rMessage,
        }).select().single();

        if (error) return errorResponse('Failed to schedule reminder', 500);

        // Log trace
        await admin.from('agent_traces').insert({
          session_id: crypto.randomUUID(),
          user_id: user.id,
          booking_id: bookingId,
          agent_name: 'ustad-g-agent',
          node_name: 'followUpNode',
          action: 'Reminder scheduled',
          input: { bookingId, reminderTime: rTime },
          output: { reminderId: reminder.id },
          decision_reason: 'Auto-scheduled 30min before booking',
          status: 'success',
        });

        return jsonResponse({ success: true, reminder });
      }

      case 'schedule-followup': {
        const { bookingId, followUpTime, message } = body;
        if (!bookingId) return errorResponse('bookingId is required');

        const { data: booking } = await admin
          .from('bookings').select('id, customer_id, booking_date')
          .eq('id', bookingId).single();
        if (!booking || booking.customer_id !== user.id) return errorResponse('Booking not found', 404);

        // Default follow-up: 2 hours after booking date
        const fTime = followUpTime || defaultFollowUpTime(booking.booking_date);
        const fMessage = message || 'How was the service? Please rate your experience.';

        const { data: followUp, error } = await admin.from('follow_ups').insert({
          booking_id: bookingId,
          follow_up_time: fTime,
          status: 'pending',
          message: fMessage,
        }).select().single();

        if (error) return errorResponse('Failed to schedule follow-up', 500);

        return jsonResponse({ success: true, followUp });
      }

      case 'check-due': {
        // Find due reminders (scheduled + time has passed)
        const now = new Date().toISOString();
        const { data: dueReminders } = await admin
          .from('reminders')
          .select('id, booking_id, message, reminder_time')
          .eq('status', 'scheduled')
          .lte('reminder_time', now)
          .limit(20);

        // Mark as sent
        if (dueReminders?.length) {
          const ids = dueReminders.map((r: { id: string }) => r.id);
          await admin.from('reminders').update({ status: 'sent' }).in('id', ids);
        }

        // Find due follow-ups
        const { data: dueFollowUps } = await admin
          .from('follow_ups')
          .select('id, booking_id, message, follow_up_time')
          .eq('status', 'pending')
          .lte('follow_up_time', now)
          .limit(20);

        if (dueFollowUps?.length) {
          const ids = dueFollowUps.map((f: { id: string }) => f.id);
          await admin.from('follow_ups').update({ status: 'completed' }).in('id', ids);
        }

        return jsonResponse({
          reminders: dueReminders || [],
          followUps: dueFollowUps || [],
        });
      }

      default:
        return errorResponse(`Unknown action: ${action}. Use: schedule-reminder, schedule-followup, check-due`);
    }
  } catch (e) {
    console.error(`[Ustad G] notifications error: ${(e as Error).message}`);
    return errorResponse('Notification service error', 500, 'NOTIFICATION_ERROR');
  }
});

function defaultReminderTime(bookingDate: string, startTime: string): string {
  const dt = new Date(`${bookingDate}T${startTime}`);
  dt.setMinutes(dt.getMinutes() - 30);
  return dt.toISOString();
}

function defaultFollowUpTime(bookingDate: string): string {
  const dt = new Date(`${bookingDate}T18:00:00`);
  return dt.toISOString();
}
