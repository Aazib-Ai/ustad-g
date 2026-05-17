/**
 * booking-actions/index.ts — Server-side booking mutations
 *
 * POST /booking-actions
 * Body: { action: "create"|"cancel"|"complete", ...params }
 *
 * AGENTS.md Section 11: Every booking creates real DB state change.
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
      case 'create': {
        const { providerId, slotId, serviceType, date, time, area, locationText, userRequest } = body;
        if (!providerId || !slotId || !serviceType || !date || !time) {
          return errorResponse('Missing required fields: providerId, slotId, serviceType, date, time');
        }

        // Validate provider exists and is active
        const { data: provider, error: pErr } = await admin
          .from('providers').select('id, status, business_name').eq('id', providerId).single();
        if (pErr || !provider) return errorResponse('Provider not found', 404, 'PROVIDER_NOT_FOUND');
        if (provider.status === 'offline') return errorResponse('Provider is currently offline', 400, 'PROVIDER_OFFLINE');

        // Validate slot is available (prevent double booking)
        const { data: slot, error: sErr } = await admin
          .from('availability_slots').select('id, status, start_time, end_time')
          .eq('id', slotId).single();
        if (sErr || !slot) return errorResponse('Slot not found', 404, 'SLOT_NOT_FOUND');
        if (slot.status !== 'available') return errorResponse('This slot is already booked. Please choose another time.', 409, 'SLOT_TAKEN');

        // Generate booking code: UG-YYYY-XXXXXX
        const year = new Date().getFullYear();
        const random = Math.floor(Math.random() * 999999).toString().padStart(6, '0');
        const bookingCode = `UG-${year}-${random}`;
        const bookingId = crypto.randomUUID();

        // Create booking
        const { error: iErr } = await admin.from('bookings').insert({
          id: bookingId,
          booking_code: bookingCode,
          customer_id: user.id,
          provider_id: providerId,
          service_category: serviceType,
          user_request: userRequest || null,
          location_text: locationText || area || null,
          booking_date: date,
          start_time: time,
          end_time: slot.end_time,
          status: 'confirmed',
          confirmation_message: `Booking confirmed with ${provider.business_name}. Code: ${bookingCode}`,
        });
        if (iErr) {
          console.error(`[Ustad G] Booking insert error: ${iErr.message}`);
          return errorResponse('Failed to create booking', 500, 'BOOKING_FAILED');
        }

        // Update slot to booked
        await admin.from('availability_slots').update({ status: 'booked' }).eq('id', slotId);

        // Log trace
        await admin.from('agent_traces').insert({
          session_id: crypto.randomUUID(),
          user_id: user.id,
          booking_id: bookingId,
          agent_name: 'ustad-g-agent',
          node_name: 'bookingNode',
          action: 'Booking created',
          input: { provider: providerId, slot: slotId },
          output: { bookingCode, status: 'confirmed' },
          decision_reason: `Confirmed ${serviceType} with ${provider.business_name}`,
          status: 'success',
        });

        return jsonResponse({
          success: true,
          booking: {
            id: bookingId,
            booking_code: bookingCode,
            provider_name: provider.business_name,
            service_category: serviceType,
            date, time, area,
            start_time: slot.start_time,
            end_time: slot.end_time,
            status: 'confirmed',
          },
        });
      }

      case 'cancel': {
        const { bookingId } = body;
        if (!bookingId) return errorResponse('bookingId is required');

        // Verify booking belongs to user
        const { data: booking, error: bErr } = await admin
          .from('bookings').select('id, customer_id, status, provider_id')
          .eq('id', bookingId).single();
        if (bErr || !booking) return errorResponse('Booking not found', 404);
        if (booking.customer_id !== user.id) return errorResponse('Access denied', 403);
        if (booking.status === 'cancelled') return errorResponse('Already cancelled', 400);

        // Cancel booking
        await admin.from('bookings').update({ status: 'cancelled' }).eq('id', bookingId);

        // Release slot — find and update the slot back to available
        const { data: slots } = await admin
          .from('availability_slots')
          .select('id')
          .eq('provider_id', booking.provider_id)
          .eq('status', 'booked')
          .limit(1);
        if (slots?.length) {
          await admin.from('availability_slots').update({ status: 'available' }).eq('id', slots[0].id);
        }

        return jsonResponse({ success: true, status: 'cancelled' });
      }

      case 'complete': {
        const { bookingId } = body;
        if (!bookingId) return errorResponse('bookingId is required');

        const { data: booking, error: bErr } = await admin
          .from('bookings').select('id, customer_id, status')
          .eq('id', bookingId).single();
        if (bErr || !booking) return errorResponse('Booking not found', 404);
        if (booking.customer_id !== user.id) return errorResponse('Access denied', 403);

        await admin.from('bookings').update({ status: 'completed' }).eq('id', bookingId);
        return jsonResponse({ success: true, status: 'completed' });
      }

      default:
        return errorResponse(`Unknown action: ${action}. Use: create, cancel, complete`);
    }
  } catch (e) {
    console.error(`[Ustad G] booking-actions error: ${(e as Error).message}`);
    return errorResponse('Booking service error', 500, 'BOOKING_ERROR');
  }
});
