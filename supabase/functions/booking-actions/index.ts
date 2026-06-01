/**
 * booking-actions/index.ts - Server-side booking mutations.
 *
 * POST /booking-actions
 * Body: { action: "create"|"cancel"|"complete"|"manual_book_slot"|"update_slot", ...params }
 *
 * AGENTS.md Section 11: Every app booking creates a real DB state change.
 */

import { createClient } from 'npm:@supabase/supabase-js@2';
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts';
import { getUser } from '../_shared/auth.ts';

function isValidDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isValidTime(value: unknown): value is string {
  return typeof value === 'string' && /^\d{2}:\d{2}(:\d{2})?$/.test(value);
}

function normalizeTime(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}

function cleanText(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

function overlaps(
  candidateStart: string,
  candidateEnd: string,
  existingStart: string,
  existingEnd: string,
): boolean {
  return candidateStart < existingEnd && candidateEnd > existingStart;
}

Deno.serve(async (req: Request) => {
  const corsRes = handleCors(req);
  if (corsRes) return corsRes;
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405);

  const user = await getUser(req);
  if (!user) return errorResponse('Unauthorized', 401, 'AUTH_REQUIRED');

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  try {
    const body = await req.json();
    const action = body.action as string;

    switch (action) {
      case 'create': {
        const { providerId, slotId, serviceType, date, time, area, locationText, userRequest } = body;
        if (!providerId || !slotId || !serviceType || !date || !time) {
          return errorResponse('Missing required fields: providerId, slotId, serviceType, date, time');
        }

        const { data: provider, error: pErr } = await admin
          .from('providers')
          .select('id, status, business_name')
          .eq('id', providerId)
          .single();
        if (pErr || !provider) return errorResponse('Provider not found', 404, 'PROVIDER_NOT_FOUND');
        if (provider.status === 'offline') return errorResponse('Provider is currently offline', 400, 'PROVIDER_OFFLINE');

        const { data: slot, error: sErr } = await admin
          .from('availability_slots')
          .select('id, provider_id, slot_date, status, start_time, end_time')
          .eq('id', slotId)
          .single();
        if (sErr || !slot) return errorResponse('Slot not found', 404, 'SLOT_NOT_FOUND');
        if (slot.provider_id !== providerId) {
          return errorResponse('Slot does not belong to this provider', 400, 'SLOT_PROVIDER_MISMATCH');
        }
        if (slot.status !== 'available') {
          return errorResponse('This slot is already booked. Please choose another time.', 409, 'SLOT_TAKEN');
        }

        const { data: claimedSlot, error: claimErr } = await admin
          .from('availability_slots')
          .update({
            status: 'booked',
            booking_source: 'app',
            booked_by_user_id: user.id,
            manual_customer_name: null,
            manual_customer_phone: null,
            notes: null,
          })
          .eq('id', slotId)
          .eq('status', 'available')
          .select('id, slot_date, start_time, end_time')
          .single();
        if (claimErr || !claimedSlot) {
          return errorResponse('This slot is already booked. Please choose another time.', 409, 'SLOT_TAKEN');
        }

        const year = new Date().getFullYear();
        const random = Math.floor(Math.random() * 999999).toString().padStart(6, '0');
        const bookingCode = `UG-${year}-${random}`;
        const bookingId = crypto.randomUUID();

        const { error: iErr } = await admin.from('bookings').insert({
          id: bookingId,
          booking_code: bookingCode,
          customer_id: user.id,
          provider_id: providerId,
          slot_id: slotId,
          service_category: serviceType,
          user_request: userRequest || null,
          location_text: locationText || area || null,
          booking_date: claimedSlot.slot_date || date,
          start_time: claimedSlot.start_time || time,
          end_time: claimedSlot.end_time,
          status: 'confirmed',
          booking_source: 'app',
          confirmation_message: `Booking confirmed with ${provider.business_name}. Code: ${bookingCode}`,
        });
        if (iErr) {
          await admin.from('availability_slots').update({
            status: 'available',
            booking_source: null,
            booked_by_user_id: null,
          }).eq('id', slotId);
          console.error(`[Ustad G] Booking insert error: ${iErr.message}`);
          return errorResponse('Failed to create booking', 500, 'BOOKING_FAILED');
        }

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
            date: claimedSlot.slot_date || date,
            time: claimedSlot.start_time || time,
            area,
            slot_id: slotId,
            booking_source: 'app',
            start_time: claimedSlot.start_time,
            end_time: claimedSlot.end_time,
            status: 'confirmed',
          },
        });
      }

      case 'manual_book_slot': {
        const {
          providerId,
          slotId,
          date,
          startTime,
          endTime,
          customerName,
          customerPhone,
          notes,
          source,
        } = body;

        if (!providerId || !isValidDate(date) || !isValidTime(startTime) || !isValidTime(endTime)) {
          return errorResponse('Missing required fields: providerId, date, startTime, endTime', 400, 'INVALID_INPUT');
        }

        const normalizedStart = normalizeTime(startTime);
        const normalizedEnd = normalizeTime(endTime);
        if (normalizedStart >= normalizedEnd) {
          return errorResponse('End time must be after start time', 400, 'INVALID_TIME_RANGE');
        }

        const { data: provider, error: providerErr } = await admin
          .from('providers')
          .select('id, user_id')
          .eq('id', providerId)
          .single();
        if (providerErr || !provider) return errorResponse('Provider not found', 404, 'PROVIDER_NOT_FOUND');
        if (provider.user_id !== user.id) return errorResponse('Access denied', 403, 'ACCESS_DENIED');

        const manualPayload = {
          status: 'booked',
          booking_source: source === 'offline' ? 'offline' : 'manual',
          booked_by_user_id: null,
          manual_customer_name: cleanText(customerName, 100),
          manual_customer_phone: cleanText(customerPhone, 30),
          notes: cleanText(notes, 300),
        };

        if (slotId) {
          const { data: existingSlot, error: slotErr } = await admin
            .from('availability_slots')
            .select('id, provider_id, status')
            .eq('id', slotId)
            .single();
          if (slotErr || !existingSlot) return errorResponse('Slot not found', 404, 'SLOT_NOT_FOUND');
          if (existingSlot.provider_id !== providerId) {
            return errorResponse('Slot does not belong to this provider', 400, 'SLOT_PROVIDER_MISMATCH');
          }
          if (existingSlot.status !== 'available') return errorResponse('This slot is already booked.', 409, 'SLOT_TAKEN');

          const { data: updatedSlot, error: updateErr } = await admin
            .from('availability_slots')
            .update(manualPayload)
            .eq('id', slotId)
            .eq('status', 'available')
            .select('*')
            .single();
          if (updateErr || !updatedSlot) return errorResponse('This slot is already booked.', 409, 'SLOT_TAKEN');
          return jsonResponse({ success: true, slot: updatedSlot });
        }

        const { data: existingSlots, error: existingErr } = await admin
          .from('availability_slots')
          .select('id, status, start_time, end_time')
          .eq('provider_id', providerId)
          .eq('slot_date', date);
        if (existingErr) return errorResponse('Failed to check slot conflicts', 500, 'SLOT_CHECK_FAILED');

        const conflictingSlot = (existingSlots || []).find((s) => (
          !['cancelled', 'unavailable'].includes(s.status) &&
          overlaps(normalizedStart, normalizedEnd, normalizeTime(s.start_time), normalizeTime(s.end_time))
        ));
        if (conflictingSlot) {
          return errorResponse('This time conflicts with an existing slot.', 409, 'SLOT_CONFLICT');
        }

        const { data: insertedSlot, error: insertErr } = await admin
          .from('availability_slots')
          .insert({
            provider_id: providerId,
            slot_date: date,
            start_time: normalizedStart,
            end_time: normalizedEnd,
            ...manualPayload,
          })
          .select('*')
          .single();
        if (insertErr || !insertedSlot) {
          console.error(`[Ustad G] Manual slot insert error: ${insertErr?.message}`);
          return errorResponse('Failed to block this slot', 500, 'MANUAL_SLOT_FAILED');
        }

        return jsonResponse({ success: true, slot: insertedSlot });
      }

      case 'update_slot': {
        const { providerId, slotId, date, startTime, endTime } = body;
        if (!providerId || !slotId || !isValidDate(date) || !isValidTime(startTime) || !isValidTime(endTime)) {
          return errorResponse('Missing required fields: providerId, slotId, date, startTime, endTime', 400, 'INVALID_INPUT');
        }

        const normalizedStart = normalizeTime(startTime);
        const normalizedEnd = normalizeTime(endTime);
        if (normalizedStart >= normalizedEnd) {
          return errorResponse('End time must be after start time', 400, 'INVALID_TIME_RANGE');
        }

        const { data: provider, error: providerErr } = await admin
          .from('providers')
          .select('id, user_id')
          .eq('id', providerId)
          .single();
        if (providerErr || !provider) return errorResponse('Provider not found', 404, 'PROVIDER_NOT_FOUND');
        if (provider.user_id !== user.id) return errorResponse('Access denied', 403, 'ACCESS_DENIED');

        const { data: slot, error: slotErr } = await admin
          .from('availability_slots')
          .select('id, provider_id, status')
          .eq('id', slotId)
          .single();
        if (slotErr || !slot) return errorResponse('Slot not found', 404, 'SLOT_NOT_FOUND');
        if (slot.provider_id !== providerId) {
          return errorResponse('Slot does not belong to this provider', 400, 'SLOT_PROVIDER_MISMATCH');
        }
        if (slot.status !== 'available') return errorResponse('Only available slots can be edited.', 409, 'SLOT_LOCKED');

        const { data: existingSlots, error: existingErr } = await admin
          .from('availability_slots')
          .select('id, status, start_time, end_time')
          .eq('provider_id', providerId)
          .eq('slot_date', date);
        if (existingErr) return errorResponse('Failed to check slot conflicts', 500, 'SLOT_CHECK_FAILED');

        const conflictingSlot = (existingSlots || []).find((s) => (
          s.id !== slotId &&
          !['cancelled', 'unavailable'].includes(s.status) &&
          overlaps(normalizedStart, normalizedEnd, normalizeTime(s.start_time), normalizeTime(s.end_time))
        ));
        if (conflictingSlot) {
          return errorResponse('This time conflicts with an existing slot.', 409, 'SLOT_CONFLICT');
        }

        const { data: updatedSlot, error: updateErr } = await admin
          .from('availability_slots')
          .update({
            slot_date: date,
            start_time: normalizedStart,
            end_time: normalizedEnd,
            booking_source: null,
            booked_by_user_id: null,
            manual_customer_name: null,
            manual_customer_phone: null,
            notes: null,
          })
          .eq('id', slotId)
          .eq('status', 'available')
          .select('*')
          .single();
        if (updateErr || !updatedSlot) return errorResponse('Failed to update slot', 500, 'SLOT_UPDATE_FAILED');

        return jsonResponse({ success: true, slot: updatedSlot });
      }

      case 'cancel': {
        const { bookingId } = body;
        if (!bookingId) return errorResponse('bookingId is required');

        const { data: booking, error: bErr } = await admin
          .from('bookings')
          .select('id, customer_id, status, slot_id, booking_source')
          .eq('id', bookingId)
          .single();
        if (bErr || !booking) return errorResponse('Booking not found', 404);
        if (booking.customer_id !== user.id) return errorResponse('Access denied', 403);
        if (booking.status === 'cancelled') return errorResponse('Already cancelled', 400);

        await admin.from('bookings').update({ status: 'cancelled' }).eq('id', bookingId);

        if (booking.slot_id && booking.booking_source !== 'manual' && booking.booking_source !== 'offline') {
          await admin.from('availability_slots').update({
            status: 'available',
            booking_source: null,
            booked_by_user_id: null,
          }).eq('id', booking.slot_id).eq('booking_source', 'app');
        }

        return jsonResponse({ success: true, status: 'cancelled' });
      }

      case 'complete': {
        const { bookingId } = body;
        if (!bookingId) return errorResponse('bookingId is required');

        const { data: booking, error: bErr } = await admin
          .from('bookings')
          .select('id, customer_id, status')
          .eq('id', bookingId)
          .single();
        if (bErr || !booking) return errorResponse('Booking not found', 404);
        if (booking.customer_id !== user.id) return errorResponse('Access denied', 403);

        await admin.from('bookings').update({ status: 'completed' }).eq('id', bookingId);
        return jsonResponse({ success: true, status: 'completed' });
      }

      default:
        return errorResponse(`Unknown action: ${action}. Use: create, cancel, complete, manual_book_slot, update_slot`);
    }
  } catch (e) {
    console.error(`[Ustad G] booking-actions error: ${(e as Error).message}`);
    return errorResponse('Booking service error', 500, 'BOOKING_ERROR');
  }
});
