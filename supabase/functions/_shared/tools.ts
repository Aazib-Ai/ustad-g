/**
 * _shared/tools.ts — Server-side tool implementations for LLM function calling
 *
 * These tools are invoked by the Groq LLM via its native tool-calling API.
 * Each tool performs a real action (DB query, API call, booking creation)
 * and returns structured JSON that the LLM can reason about.
 *
 * AGENTS.md: All sensitive operations run inside Supabase Edge Functions.
 */

import { createClient } from 'npm:@supabase/supabase-js@2';
import { geocode, calculateDistances } from './geocode.ts';
import { rankProviders } from './ranking.ts';

// ─── Admin Client ─────────────────────────────────────────────────

let _adminClient: ReturnType<typeof createClient> | null = null;

function getAdmin() {
  if (!_adminClient) {
    _adminClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );
  }
  return _adminClient;
}

// ─── Tool: search_providers ───────────────────────────────────────

/**
 * Search for service providers by type and location.
 * Performs: DB query → geocoding → distance calc → deterministic ranking.
 */
export async function toolSearchProviders(params: {
  service_type: string;
  area?: string;
  city?: string;
  sub_service?: string;
  user_lat?: number;
  user_lng?: number;
}): Promise<{
  success: boolean;
  providers: Record<string, unknown>[];
  total: number;
  search_summary: string;
}> {
  const admin = getAdmin();
  const serviceType = params.service_type;
  const city = params.city || 'Pakistan';
  const area = params.area || '';

  // 1. Query providers
  const { data: providers, error } = await admin
    .from('providers')
    .select(`id, business_name, category_id, city, area, address,
      latitude, longitude, rating, completed_jobs, verified,
      response_time_minutes, price_min, price_max, status,
      trust_score, profile_image_url,
      service_categories!inner(name, slug)`)
    .eq('status', 'available')
    .eq('service_categories.name', serviceType)
    .limit(5); // Fetch top 5 for agentic cycling — user can ask "aur options" to see next

  if (error || !providers?.length) {
    return {
      success: false,
      providers: [],
      total: 0,
      search_summary: `No ${serviceType} providers found${area ? ` near ${area}` : ''}${city ? ` in ${city}` : ''}. The user should try a different area, time, or service.`,
    };
  }

  // 1b. If sub_service is provided, filter providers who offer that specific sub-service
  let matchedSubServices: Record<string, { service_name: string; description: string; base_price: number }[]> = {};
  let filteredProviders = providers;

  if (params.sub_service) {
    const subSvc = params.sub_service.toLowerCase();
    const providerIds = providers.map((p: Record<string, unknown>) => p.id as string);

    // Fetch provider_services for these providers
    const { data: pServices } = await admin
      .from('provider_services')
      .select('provider_id, service_name, description, base_price')
      .in('provider_id', providerIds);

    if (pServices) {
      // Group by provider and find matches
      for (const ps of pServices) {
        const pid = ps.provider_id as string;
        if (!matchedSubServices[pid]) matchedSubServices[pid] = [];

        // Fuzzy match: check if the sub-service name contains the search term or vice versa
        const svcName = (ps.service_name as string).toLowerCase();
        if (svcName.includes(subSvc) || subSvc.includes(svcName) ||
            svcName.split(/\s+/).some((w: string) => subSvc.includes(w) && w.length > 2)) {
          matchedSubServices[pid].push({
            service_name: ps.service_name as string,
            description: ps.description as string || '',
            base_price: ps.base_price as number || 0,
          });
        }
      }

      // Prefer providers who have the matched sub-service, but still include others
      const withMatch = providers.filter((p: Record<string, unknown>) =>
        matchedSubServices[p.id as string]?.length > 0
      );
      const withoutMatch = providers.filter((p: Record<string, unknown>) =>
        !matchedSubServices[p.id as string]?.length
      );

      // If we have providers with the sub-service match, prioritize them
      if (withMatch.length > 0) {
        filteredProviders = [...withMatch, ...withoutMatch];
      }
    }

    console.log(`[Tools] Sub-service filter "${params.sub_service}": ${Object.keys(matchedSubServices).filter(k => matchedSubServices[k].length > 0).length}/${providers.length} providers matched`);
  } else {
    // Even without sub_service filter, fetch all provider_services for context
    const providerIds = providers.map((p: Record<string, unknown>) => p.id as string);
    const { data: pServices } = await admin
      .from('provider_services')
      .select('provider_id, service_name, description, base_price')
      .in('provider_id', providerIds);

    if (pServices) {
      for (const ps of pServices) {
        const pid = ps.provider_id as string;
        if (!matchedSubServices[pid]) matchedSubServices[pid] = [];
        matchedSubServices[pid].push({
          service_name: ps.service_name as string,
          description: ps.description as string || '',
          base_price: ps.base_price as number || 0,
        });
      }
    }
  }

  // 2. Geocode user location
  const locationQuery = area || city;
  const geo = await geocode(locationQuery, city);
  const lat = params.user_lat || geo.latitude;
  const lng = params.user_lng || geo.longitude;

  // 3. Calculate distances
  // Bug fix: providers with null lat/lng should be penalized, not given 0km distance
  const distances = await calculateDistances(lat, lng,
    providers.map((p: Record<string, unknown>) => ({
      id: p.id as string,
      lat: (p.latitude as number) || 0,
      lng: (p.longitude as number) || 0,
    })),
  );
  const distMap = Object.fromEntries(distances.map(d => [d.id, d]));

  // 4. Check available slots (today + tomorrow)
  const now = new Date();
  // Pakistan Standard Time = UTC+5
  const pkNow = new Date(now.getTime() + (5 * 60 * 60 * 1000));
  const currentHour = pkNow.getUTCHours();
  const currentMinute = pkNow.getUTCMinutes();
  const todayStr = fmtDate(now);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = fmtDate(tomorrow);
  const dates = [todayStr, tomorrowStr];

  const slotResults: Record<string, { id: string; start_time: string; end_time: string; slot_date: string }[]> = {};
  for (const p of filteredProviders) {
    const { data: slots } = await admin
      .from('availability_slots')
      .select('id, start_time, end_time, slot_date')
      .eq('provider_id', p.id as string)
      .in('slot_date', dates)
      .eq('status', 'available')
      .order('slot_date')
      .order('start_time')
      .limit(5);

    // Filter out past slots for today
    const filtered = (slots || []).filter((s: any) => {
      if (s.slot_date !== todayStr) return true; // tomorrow's slots are fine
      // Parse start_time (HH:MM:SS or HH:MM)
      const [h, m] = (s.start_time as string).split(':').map(Number);
      // Only keep slots that start at least 1 hour from now
      return (h > currentHour + 1) || (h === currentHour + 1 && m >= currentMinute);
    });

    slotResults[p.id as string] = filtered as { id: string; start_time: string; end_time: string; slot_date: string }[];
  }

  // 5. Deterministic ranking (AGENTS.md Section 10)
  const ranked = rankProviders(
    filteredProviders.map((p: Record<string, unknown>) => ({
      id: p.id as string,
      businessName: p.business_name as string,
      rating: Number(p.rating) || 0,
      completedJobs: Number(p.completed_jobs) || 0,
      verified: Boolean(p.verified),
      trustScore: Number(p.trust_score) || 0,
      distanceKm: distMap[p.id as string]?.distanceKm || 99,
      availableSlotCount: slotResults[p.id as string]?.length || 0,
      sameArea: (p.area as string || '').toUpperCase() === (area || '').toUpperCase(),
    })),
  );

  // 6. Build response
  const rankedProviders = ranked.map((r, idx) => {
    const p = filteredProviders.find((pr: Record<string, unknown>) => pr.id === r.id) as Record<string, unknown>;
    const dist = distMap[r.id];
    const slots = slotResults[r.id] || [];
    const subServices = matchedSubServices[r.id] || [];
    return {
      rank: idx + 1,
      id: r.id,
      business_name: p.business_name,
      area: p.area,
      city: p.city,
      rating: Number(p.rating),
      completed_jobs: Number(p.completed_jobs),
      verified: Boolean(p.verified),
      trust_score: Number(p.trust_score),
      price_min: p.price_min,
      price_max: p.price_max,
      profile_image_url: p.profile_image_url,
      response_time_minutes: p.response_time_minutes,
      distance_km: dist?.distanceKm || 0,
      distance_text: dist?.distanceText || '?',
      final_score: r.finalScore,
      ranking_scores: {
        rating: r.ratingScore, distance: r.distanceScore,
        availability: r.availabilityScore, completedJobs: r.completedJobsScore,
        verification: r.verificationScore,
      },
      available_slots: slots.map(s => ({
        id: s.id, start_time: s.start_time, end_time: s.end_time, slot_date: s.slot_date,
      })),
      // Sub-services offered by this provider (all or matched)
      services_offered: subServices.length > 0 ? subServices : undefined,
      matched_sub_service: params.sub_service || undefined,
    };
  });

  // Add current PKT time context so the agent is time-aware
  const nowPKT = new Date(Date.now() + (5 * 60 * 60 * 1000));
  const currentTimeStr = `${String(nowPKT.getUTCHours()).padStart(2, '0')}:${String(nowPKT.getUTCMinutes()).padStart(2, '0')}`;
  const isLateEvening = nowPKT.getUTCHours() >= 20;
  const timeContext = isLateEvening
    ? `Current time: ${currentTimeStr} PKT (late evening — suggest tomorrow's slots to the user).`
    : `Current time: ${currentTimeStr} PKT.`;

  return {
    success: true,
    providers: rankedProviders,
    total: rankedProviders.length,
    search_summary: `Found ${rankedProviders.length} ${serviceType} providers${area ? ` near ${area}` : ''}. Top: ${rankedProviders[0]?.business_name} (${rankedProviders[0]?.rating}★, ${rankedProviders[0]?.distance_text}, trust: ${rankedProviders[0]?.trust_score}/100). ${timeContext} IMPORTANT: Ask the user when they want the service before creating a booking.`,
  };
}

// ─── Tool: check_availability ─────────────────────────────────────

/**
 * Check available time slots for a specific provider on a date.
 * Optionally filter by time preference (morning/afternoon/evening).
 * Automatically filters out past slots for today.
 */
export async function toolCheckAvailability(params: {
  provider_id: string;
  date: string;
  time_preference?: string;
}): Promise<{
  success: boolean;
  provider_name: string;
  date: string;
  current_time_pkt: string;
  slots: { id: string; start_time: string; end_time: string; period: string }[];
  summary: string;
}> {
  const admin = getAdmin();

  // Get provider name
  const { data: provider } = await admin
    .from('providers')
    .select('business_name')
    .eq('id', params.provider_id)
    .single();

  const providerName = (provider?.business_name as string) || 'Provider';

  // Resolve date
  const targetDate = resolveDate(params.date);

  // Get current PKT time for filtering
  const nowPKT = new Date(Date.now() + (5 * 60 * 60 * 1000));
  const currentHour = nowPKT.getUTCHours();
  const currentMinute = nowPKT.getUTCMinutes();
  const currentTimeStr = `${String(currentHour).padStart(2, '0')}:${String(currentMinute).padStart(2, '0')}`;
  const todayStr = fmtDate(new Date());
  const isToday = targetDate === todayStr;

  const { data: slots, error } = await admin
    .from('availability_slots')
    .select('id, start_time, end_time')
    .eq('provider_id', params.provider_id)
    .eq('slot_date', targetDate)
    .eq('status', 'available')
    .order('start_time')
    .limit(10);

  if (error || !slots?.length) {
    return {
      success: false,
      provider_name: providerName,
      date: targetDate,
      current_time_pkt: currentTimeStr,
      slots: [],
      summary: `${providerName} has no available slots on ${targetDate}. Ask the user if they'd like to try tomorrow or another day.`,
    };
  }

  // Classify each slot into period and filter past slots for today
  const classifyPeriod = (startTime: string): string => {
    const [h] = startTime.split(':').map(Number);
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    return 'evening';
  };

  let typedSlots = (slots as { id: string; start_time: string; end_time: string }[]).map(s => ({
    ...s,
    period: classifyPeriod(s.start_time),
  }));

  // Filter out past slots if checking today
  if (isToday) {
    typedSlots = typedSlots.filter(s => {
      const [h, m] = s.start_time.split(':').map(Number);
      // Only keep slots that start at least 1 hour from now
      return (h > currentHour + 1) || (h === currentHour + 1 && m >= currentMinute);
    });
  }

  // Filter by time preference if provided
  if (params.time_preference) {
    const pref = params.time_preference.toLowerCase();
    let prefPeriod = '';
    if (pref.includes('morning') || pref.includes('subah')) prefPeriod = 'morning';
    else if (pref.includes('afternoon') || pref.includes('dopahar')) prefPeriod = 'afternoon';
    else if (pref.includes('evening') || pref.includes('shaam')) prefPeriod = 'evening';

    if (prefPeriod) {
      const filtered = typedSlots.filter(s => s.period === prefPeriod);
      // Only filter if we have matches — otherwise show all and tell user
      if (filtered.length > 0) {
        typedSlots = filtered;
      }
    }
  }

  if (typedSlots.length === 0) {
    const isLate = currentHour >= 18;
    return {
      success: false,
      provider_name: providerName,
      date: targetDate,
      current_time_pkt: currentTimeStr,
      slots: [],
      summary: isToday && isLate
        ? `${providerName} ke aaj ke slots khatam ho gaye hain (abhi ${currentTimeStr} PKT hai). Kal ke liye check karein?`
        : `${providerName} has no available ${params.time_preference || ''} slots on ${targetDate}. Try a different time or day.`,
    };
  }

  // Group summary by period
  const morningSlots = typedSlots.filter(s => s.period === 'morning');
  const afternoonSlots = typedSlots.filter(s => s.period === 'afternoon');
  const eveningSlots = typedSlots.filter(s => s.period === 'evening');

  const parts: string[] = [];
  if (morningSlots.length) parts.push(`Subah: ${morningSlots.map(s => s.start_time).join(', ')}`);
  if (afternoonSlots.length) parts.push(`Dopahar: ${afternoonSlots.map(s => s.start_time).join(', ')}`);
  if (eveningSlots.length) parts.push(`Shaam: ${eveningSlots.map(s => s.start_time).join(', ')}`);

  return {
    success: true,
    provider_name: providerName,
    date: targetDate,
    current_time_pkt: currentTimeStr,
    slots: typedSlots,
    summary: `${providerName} ke ${targetDate} ke available slots (${typedSlots.length}): ${parts.join(' | ')}. Present these to the user and let them choose which slot they prefer. Do NOT auto-select a slot.`,
  };
}

// ─── Tool: create_booking ─────────────────────────────────────────

/**
 * Create a confirmed booking for a user.
 * AGENTS.md Section 11: Server-side validation, double-booking prevention.
 */
export async function toolCreateBooking(params: {
  provider_id: string;
  slot_id: string;
  service_type: string;
  date: string;
  time: string;
  location_text?: string;
  user_request?: string;
}, userId: string): Promise<{
  success: boolean;
  booking?: {
    id: string;
    booking_code: string;
    provider_name: string;
    service_category: string;
    date: string;
    time: string;
    slot_id?: string;
    booking_source?: string;
    status: string;
  };
  error?: string;
}> {
  const admin = getAdmin();

  // Validate provider
  const { data: provider, error: pErr } = await admin
    .from('providers')
    .select('id, status, business_name')
    .eq('id', params.provider_id)
    .single();

  if (pErr || !provider) return { success: false, error: 'Provider not found.' };
  if ((provider.status as string) === 'offline') return { success: false, error: 'Provider is currently offline.' };

  // Validate slot (prevent double booking)
  // Bug fix: also verify slot belongs to the correct provider
  const { data: slot, error: sErr } = await admin
    .from('availability_slots')
    .select('id, status, slot_date, start_time, end_time, provider_id')
    .eq('id', params.slot_id)
    .single();

  if (sErr || !slot) return { success: false, error: 'Time slot not found.' };
  if ((slot.provider_id as string) !== params.provider_id) return { success: false, error: 'This slot does not belong to the selected provider.' };
  if ((slot.status as string) !== 'available') return { success: false, error: 'This slot is already booked. Please choose another time.' };

  const { data: claimedSlot, error: claimErr } = await admin
    .from('availability_slots')
    .update({
      status: 'booked',
      booking_source: 'app',
      booked_by_user_id: userId,
      manual_customer_name: null,
      manual_customer_phone: null,
      notes: null,
    })
    .eq('id', params.slot_id)
    .eq('status', 'available')
    .select('id, slot_date, start_time, end_time')
    .single();

  if (claimErr || !claimedSlot) {
    return { success: false, error: 'This slot is already booked. Please choose another time.' };
  }

  // Generate booking code
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 999999).toString().padStart(6, '0');
  const bookingCode = `UG-${year}-${random}`;
  const bookingId = crypto.randomUUID();

  // Resolve date and normalize time to HH:MM:SS format
  const resolvedDate = (claimedSlot.slot_date as string) || resolveDate(params.date);
  const resolvedTime = (claimedSlot.start_time as string) || normalizeTime(params.time) || (slot.start_time as string);

  // Create booking
  const { error: iErr } = await admin.from('bookings').insert({
    id: bookingId,
    booking_code: bookingCode,
    customer_id: userId,
    provider_id: params.provider_id,
    slot_id: params.slot_id,
    service_category: params.service_type,
    user_request: params.user_request || null,
    location_text: params.location_text || null,
    booking_date: resolvedDate,
    start_time: resolvedTime,
    end_time: claimedSlot.end_time as string,
    status: 'confirmed',
    booking_source: 'app',
    confirmation_message: `Booking confirmed with ${provider.business_name}. Code: ${bookingCode}`,
  });

  if (iErr) {
    await admin.from('availability_slots').update({
      status: 'available',
      booking_source: null,
      booked_by_user_id: null,
    }).eq('id', params.slot_id);
    console.error(`[Tools] Booking insert error: ${iErr.message}`);
    return { success: false, error: 'Failed to create booking. Please try again.' };
  }

  // Log trace
  await admin.from('agent_traces').insert({
    session_id: crypto.randomUUID(),
    user_id: userId,
    booking_id: bookingId,
    agent_name: 'ustad-g-agent',
    node_name: 'bookingNode',
    action: 'Booking created via AI agent',
    input: { provider: params.provider_id, slot: params.slot_id },
    output: { bookingCode, status: 'confirmed' },
    decision_reason: `Confirmed ${params.service_type} with ${provider.business_name}`,
    status: 'success',
  });

  const followUpResult = await createPostBookingFollowUps({
    bookingId,
    serviceType: params.service_type,
    providerName: provider.business_name as string,
    bookingDate: resolvedDate,
    startTime: resolvedTime,
  });

  await admin.from('agent_traces').insert({
    session_id: crypto.randomUUID(),
    user_id: userId,
    booking_id: bookingId,
    agent_name: 'ustad-g-agent',
    node_name: 'followUpNode',
    action: 'Reminder and follow-up scheduled',
    input: { bookingCode, bookingDate: resolvedDate, startTime: resolvedTime },
    output: followUpResult,
    decision_reason: 'Every confirmed booking receives an in-app reminder and follow-up record.',
    tool_used: 'Supabase reminders/follow_ups',
    status: followUpResult.success ? 'success' : 'failure',
  });

  return {
    success: true,
    booking: {
      id: bookingId,
      booking_code: bookingCode,
      provider_name: provider.business_name as string,
      service_category: params.service_type,
      date: resolvedDate,
      time: resolvedTime,
      slot_id: params.slot_id,
      booking_source: 'app',
      status: 'confirmed',
    },
  };
}

async function createPostBookingFollowUps(params: {
  bookingId: string;
  serviceType: string;
  providerName: string;
  bookingDate: string;
  startTime: string;
}): Promise<{
  success: boolean;
  reminder_id?: string;
  follow_up_id?: string;
  error?: string;
}> {
  const admin = getAdmin();
  const reminderTime = computeReminderTime(params.bookingDate, params.startTime);
  const followUpTime = computeFollowUpTime(params.bookingDate, params.startTime);

  const { data: reminder, error: reminderError } = await admin
    .from('reminders')
    .insert({
      booking_id: params.bookingId,
      reminder_time: reminderTime,
      channel: 'in_app',
      status: 'scheduled',
      message: `Reminder: ${params.serviceType} booking is coming up with ${params.providerName}.`,
    })
    .select('id')
    .single();

  if (reminderError) {
    return { success: false, error: reminderError.message };
  }

  const { data: followUp, error: followUpError } = await admin
    .from('follow_ups')
    .insert({
      booking_id: params.bookingId,
      follow_up_time: followUpTime,
      status: 'pending',
      message: `How was your ${params.serviceType} service with ${params.providerName}?`,
    })
    .select('id')
    .single();

  if (followUpError) {
    return { success: false, reminder_id: reminder.id as string, error: followUpError.message };
  }

  return {
    success: true,
    reminder_id: reminder.id as string,
    follow_up_id: followUp.id as string,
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

// ─── Tool: get_user_bookings ──────────────────────────────────────

/**
 * Fetch the user's booking history.
 */
export async function toolGetUserBookings(params: {
  status?: string;
  limit?: number;
}, userId: string): Promise<{
  success: boolean;
  bookings: Record<string, unknown>[];
  summary: string;
}> {
  const admin = getAdmin();
  const limit = params.limit || 5;

  let query = admin
    .from('bookings')
    .select(`id, booking_code, service_category, status, booking_date, start_time,
      location_text, providers(business_name, area, rating)`)
    .eq('customer_id', userId)
    .order('booking_date', { ascending: false })
    .limit(limit);

  if (params.status && params.status !== 'all') {
    query = query.eq('status', params.status);
  }

  const { data, error } = await query;

  if (error || !data?.length) {
    return {
      success: true,
      bookings: [],
      summary: params.status
        ? `No ${params.status} bookings found.`
        : 'No bookings found. The user hasn\'t made any bookings yet.',
    };
  }

  return {
    success: true,
    bookings: data as Record<string, unknown>[],
    summary: `Found ${data.length} booking(s). Latest: ${(data[0] as Record<string, unknown>).service_category} - ${(data[0] as Record<string, unknown>).status}.`,
  };
}

// ─── Tool: cancel_booking ─────────────────────────────────────────

/**
 * Cancel a user's booking.
 * Validates ownership, updates status, releases the slot.
 */
export async function toolCancelBooking(params: {
  booking_id?: string;
  booking_code?: string;
}, userId: string): Promise<{
  success: boolean;
  cancelledBooking?: {
    id: string;
    booking_code: string;
    service_category: string;
    provider_name: string;
    status: string;
  };
  error?: string;
}> {
  const admin = getAdmin();

  // Find booking by ID or code
  let bookingQuery = admin.from('bookings')
    .select('id, booking_code, customer_id, provider_id, slot_id, booking_source, status, service_category')
  
  if (params.booking_id) {
    bookingQuery = bookingQuery.eq('id', params.booking_id);
  } else if (params.booking_code) {
    bookingQuery = bookingQuery.eq('booking_code', params.booking_code);
  } else {
    return { success: false, error: 'booking_id or booking_code is required.' };
  }

  const { data: booking, error: bErr } = await bookingQuery.single();
  if (bErr || !booking) return { success: false, error: 'Booking not found.' };
  if ((booking.customer_id as string) !== userId) return { success: false, error: 'This booking does not belong to you.' };
  if ((booking.status as string) === 'cancelled') return { success: false, error: 'This booking is already cancelled.' };
  if ((booking.status as string) === 'completed') return { success: false, error: 'Cannot cancel a completed booking.' };

  // Get provider name for response
  const { data: provider } = await admin.from('providers')
    .select('business_name').eq('id', booking.provider_id as string).single();

  // Cancel the booking
  const { error: uErr } = await admin.from('bookings')
    .update({ status: 'cancelled' }).eq('id', booking.id as string);
  if (uErr) return { success: false, error: 'Failed to cancel booking. Please try again.' };

  // Release only the exact app-booked slot connected to this booking.
  const slotId = booking.slot_id as string | undefined;
  const bookingSource = booking.booking_source as string | undefined;
  if (slotId && bookingSource !== 'manual' && bookingSource !== 'offline') {
    await admin.from('availability_slots').update({
      status: 'available',
      booking_source: null,
      booked_by_user_id: null,
    }).eq('id', slotId).eq('booking_source', 'app');
  }

  // Log trace
  await admin.from('agent_traces').insert({
    session_id: crypto.randomUUID(),
    user_id: userId,
    booking_id: booking.id as string,
    agent_name: 'ustad-g-agent',
    node_name: 'cancelBookingNode',
    action: 'Booking cancelled via AI agent',
    input: { booking_id: booking.id, booking_code: booking.booking_code },
    output: { status: 'cancelled' },
    decision_reason: `User requested cancellation of ${booking.service_category}`,
    status: 'success',
  });

  return {
    success: true,
    cancelledBooking: {
      id: booking.id as string,
      booking_code: booking.booking_code as string,
      service_category: booking.service_category as string,
      provider_name: (provider?.business_name as string) || 'Provider',
      status: 'cancelled',
    },
  };
}

// ─── Tool: geocode_location ───────────────────────────────────────

/**
 * Resolve an area/city name to coordinates.
 */
export async function toolGeocodeLocation(params: {
  area: string;
  city?: string;
}): Promise<{
  success: boolean;
  latitude: number;
  longitude: number;
  formatted_address: string;
  source: string;
}> {
  const city = params.city || 'Pakistan';
  const result = await geocode(params.area, city);
  return {
    success: result.latitude !== 0 || result.longitude !== 0,
    latitude: result.latitude,
    longitude: result.longitude,
    formatted_address: result.formattedAddress,
    source: result.source,
  };
}

// ─── Tool: get_provider_services ──────────────────────────────────

/**
 * Get available sub-services for a service category.
 * Used by the agent to ask the user what specific problem they have.
 */
export async function toolGetProviderServices(params: {
  service_type: string;
}): Promise<{
  success: boolean;
  service_type: string;
  sub_services: { name: string; description: string; avg_price: number }[];
  total: number;
}> {
  const admin = getAdmin();
  const serviceType = params.service_type;

  // Query distinct services offered by providers in this category
  const { data: services, error } = await admin
    .from('provider_services')
    .select(`
      service_name,
      description,
      base_price,
      providers!inner(
        status,
        service_categories!inner(name)
      )
    `)
    .eq('providers.status', 'available')
    .eq('providers.service_categories.name', serviceType);

  if (error || !services?.length) {
    console.warn(`[Tools] get_provider_services: no services found for ${serviceType}:`, error?.message);
    return {
      success: false,
      service_type: serviceType,
      sub_services: [],
      total: 0,
    };
  }

  // Deduplicate by service_name and calculate average price
  const serviceMap = new Map<string, { descriptions: string[]; prices: number[]; count: number }>();
  for (const s of services) {
    const name = s.service_name as string;
    const existing = serviceMap.get(name);
    if (existing) {
      if (s.description) existing.descriptions.push(s.description as string);
      existing.prices.push(s.base_price as number);
      existing.count++;
    } else {
      serviceMap.set(name, {
        descriptions: s.description ? [s.description as string] : [],
        prices: [s.base_price as number],
        count: 1,
      });
    }
  }

  const subServices = Array.from(serviceMap.entries()).map(([name, data]) => ({
    name,
    description: data.descriptions[0] || '',
    avg_price: Math.round(data.prices.reduce((a, b) => a + b, 0) / data.prices.length),
  }));

  // Sort by avg_price ascending for user-friendly display
  subServices.sort((a, b) => a.avg_price - b.avg_price);

  console.log(`[Tools] get_provider_services(${serviceType}): found ${subServices.length} sub-services`);

  return {
    success: true,
    service_type: serviceType,
    sub_services: subServices,
    total: subServices.length,
  };
}

// ─── Groq Tool Definitions (JSON Schema for function calling) ─────

export const TOOL_DEFINITIONS = [
  {
    type: 'function' as const,
    function: {
      name: 'search_providers',
      description: 'Search for service providers by type and location. Returns ranked providers with ratings, distances, trust scores, available time slots, and their sub-services. Use this when the user has described their specific problem OR when you already know what service they need.',
      parameters: {
        type: 'object',
        properties: {
          service_type: {
            type: 'string',
            description: 'Service category name. Must be one of: AC Technician, Electrician, Plumber, Tutor, Beautician, Cleaner, Carpenter, Mechanic, Painter',
          },
          area: {
            type: 'string',
            description: 'Specific area/sector/colony (e.g. "G-13", "Gulberg", "DHA Phase 5"). Optional.',
          },
          city: {
            type: 'string',
            description: 'City name (e.g. "Islamabad", "Lahore", "Karachi"). Defaults to "Islamabad" if not mentioned.',
          },
          sub_service: {
            type: 'string',
            description: 'Specific sub-service the user needs (e.g. "Switchboard Installation", "AC Gas Refill", "Pipe Repair"). When provided, providers offering this specific service are prioritized and their pricing for it is shown.',
          },
        },
        required: ['service_type'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'get_provider_services',
      description: 'Get available sub-services for a service category. Use this when the user mentions a service type (e.g. "Electrician chahiye") but has NOT described their specific problem yet. Returns a list of sub-services like "Wiring & Rewiring", "Switchboard Installation", "Fan Installation", etc. Show these as suggested actions so the user can pick their specific need.',
      parameters: {
        type: 'object',
        properties: {
          service_type: {
            type: 'string',
            description: 'Service category name. Must be one of: AC Technician, Electrician, Plumber, Tutor, Beautician, Cleaner, Carpenter, Mechanic, Painter',
          },
        },
        required: ['service_type'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'check_availability',
      description: 'Check available time slots for a specific provider on a date. Use this AFTER showing a provider and the user says they want to book — ask when they want the service, then call this to show available slots. Groups slots by morning/afternoon/evening and filters out past slots automatically.',
      parameters: {
        type: 'object',
        properties: {
          provider_id: {
            type: 'string',
            description: 'The provider UUID from search results.',
          },
          date: {
            type: 'string',
            description: 'Date to check. Can be "today", "tomorrow", "parso" (day after tomorrow), or "YYYY-MM-DD" format.',
          },
          time_preference: {
            type: 'string',
            description: 'Optional time preference: "morning"/"subah", "afternoon"/"dopahar", or "evening"/"shaam". Filters slots to the preferred time period.',
          },
        },
        required: ['provider_id', 'date'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'create_booking',
      description: 'Create a confirmed booking for the user with a specific provider and time slot. ONLY call this after the user has explicitly confirmed they want to book. Never call this without clear user consent.',
      parameters: {
        type: 'object',
        properties: {
          provider_id: {
            type: 'string',
            description: 'The provider UUID.',
          },
          slot_id: {
            type: 'string',
            description: 'The specific availability slot UUID to book.',
          },
          service_type: {
            type: 'string',
            description: 'Service category name.',
          },
          date: {
            type: 'string',
            description: 'Booking date (YYYY-MM-DD or "today"/"tomorrow").',
          },
          time: {
            type: 'string',
            description: 'Booking start time (HH:MM format).',
          },
          location_text: {
            type: 'string',
            description: 'Location description for the booking.',
          },
        },
        required: ['provider_id', 'slot_id', 'service_type', 'date', 'time'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'get_user_bookings',
      description: 'Fetch the user\'s bookings. Use for: "show my bookings", "meri bookings dikhao", "booking history", "last booking", "booking status", etc. Use limit=1 for "last booking" / "latest booking". Use status filter for "confirmed bookings", "cancelled bookings", etc.',
      parameters: {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            description: 'Filter by booking status. Use "confirmed" for active bookings, "cancelled" for cancelled ones, "completed" for done ones, "all" for everything.',
            enum: ['confirmed', 'completed', 'cancelled', 'pending', 'all'],
          },
          limit: {
            type: 'number',
            description: 'Number of bookings to return. Use 1 for "last booking" / "latest booking" / "pichli booking". Use 5 for general history. Default 5.',
          },
        },
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'cancel_booking',
      description: 'Cancel a user\'s existing booking. Use when the user says "cancel karo", "booking cancel", or asks to cancel a specific booking. Always confirm with the user before cancelling. Can find booking by ID or booking code.',
      parameters: {
        type: 'object',
        properties: {
          booking_id: {
            type: 'string',
            description: 'The booking UUID to cancel.',
          },
          booking_code: {
            type: 'string',
            description: 'The booking code (format: UG-YYYY-XXXXXX) to cancel. Use this if the user provides a booking code.',
          },
        },
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'geocode_location',
      description: 'Resolve an area or location name to GPS coordinates. Use when you need to verify or resolve a location the user mentioned.',
      parameters: {
        type: 'object',
        properties: {
          area: {
            type: 'string',
            description: 'Area or location name to resolve (e.g. "G-13", "Gulberg", "Bahria Town").',
          },
          city: {
            type: 'string',
            description: 'City hint for better geocoding results.',
          },
        },
        required: ['area'],
      },
    },
  },
];

// ─── Tool Executor ────────────────────────────────────────────────

/**
 * Execute a tool call from the LLM and return the result.
 */
export async function executeTool(
  toolName: string,
  toolArgs: Record<string, unknown>,
  userId: string,
): Promise<Record<string, unknown>> {
  try {
    switch (toolName) {
      case 'search_providers':
        return await toolSearchProviders(toolArgs as {
          service_type: string; area?: string; city?: string;
          sub_service?: string; user_lat?: number; user_lng?: number;
        });

      case 'get_provider_services':
        return await toolGetProviderServices(toolArgs as {
          service_type: string;
        });

      case 'check_availability':
        return await toolCheckAvailability(toolArgs as {
          provider_id: string; date: string; time_preference?: string;
        });

      case 'create_booking':
        return await toolCreateBooking(toolArgs as {
          provider_id: string; slot_id: string; service_type: string;
          date: string; time: string; location_text?: string; user_request?: string;
        }, userId);

      case 'get_user_bookings':
        return await toolGetUserBookings(toolArgs as {
          status?: string; limit?: number;
        }, userId);

      case 'cancel_booking':
        return await toolCancelBooking(toolArgs as {
          booking_id?: string; booking_code?: string;
        }, userId);

      case 'geocode_location':
        return await toolGeocodeLocation(toolArgs as {
          area: string; city?: string;
        });

      default:
        return { success: false, error: `Unknown tool: ${toolName}` };
    }
  } catch (e) {
    console.error(`[Tools] ${toolName} error:`, (e as Error).message);
    return { success: false, error: `Tool execution failed: ${(e as Error).message}` };
  }
}

// ─── Helpers ──────────────────────────────────────────────────────

// Bug fix: use fresh Date copies to avoid mutation side effects
function resolveDate(dateStr: string): string {
  if (!dateStr) return fmtDate(new Date());
  const lower = dateStr.toLowerCase().trim();
  if (lower === 'today' || lower === 'aaj') return fmtDate(new Date());
  if (lower === 'tomorrow' || lower === 'kal') {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return fmtDate(d);
  }
  if (lower === 'parso') {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return fmtDate(d);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  // Default to tomorrow for ambiguous dates
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return fmtDate(d);
}

function fmtDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Normalize time to HH:MM:SS format for PostgreSQL `time` column.
 * LLM may send "09:00" or "9:00" — DB expects "09:00:00".
 */
function normalizeTime(timeStr: string | undefined): string | null {
  if (!timeStr) return null;
  const cleaned = timeStr.trim();
  // Already HH:MM:SS
  if (/^\d{2}:\d{2}:\d{2}$/.test(cleaned)) return cleaned;
  // HH:MM → HH:MM:00
  if (/^\d{1,2}:\d{2}$/.test(cleaned)) {
    const [h, m] = cleaned.split(':');
    return `${h.padStart(2, '0')}:${m}:00`;
  }
  // Just an hour like "9" or "14"
  if (/^\d{1,2}$/.test(cleaned)) {
    return `${cleaned.padStart(2, '0')}:00:00`;
  }
  return null;
}
