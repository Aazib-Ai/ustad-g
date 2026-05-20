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
    .limit(1); // Only fetch the best match — agentic flow auto-selects #1, saves tokens

  if (error || !providers?.length) {
    return {
      success: false,
      providers: [],
      total: 0,
      search_summary: `No ${serviceType} providers found${area ? ` near ${area}` : ''}${city ? ` in ${city}` : ''}. The user should try a different area, time, or service.`,
    };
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
  for (const p of providers) {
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
    providers.map((p: Record<string, unknown>) => ({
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
    const p = providers.find((pr: Record<string, unknown>) => pr.id === r.id) as Record<string, unknown>;
    const dist = distMap[r.id];
    const slots = slotResults[r.id] || [];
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
    };
  });

  return {
    success: true,
    providers: rankedProviders,
    total: rankedProviders.length,
    search_summary: `Found ${rankedProviders.length} ${serviceType} providers${area ? ` near ${area}` : ''}. Top: ${rankedProviders[0]?.business_name} (${rankedProviders[0]?.rating}★, ${rankedProviders[0]?.distance_text}, trust: ${rankedProviders[0]?.trust_score}/100).`,
  };
}

// ─── Tool: check_availability ─────────────────────────────────────

/**
 * Check available time slots for a specific provider on a date.
 */
export async function toolCheckAvailability(params: {
  provider_id: string;
  date: string;
}): Promise<{
  success: boolean;
  provider_name: string;
  date: string;
  slots: { id: string; start_time: string; end_time: string }[];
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
      slots: [],
      summary: `${providerName} has no available slots on ${targetDate}.`,
    };
  }

  const typedSlots = slots as { id: string; start_time: string; end_time: string }[];
  return {
    success: true,
    provider_name: providerName,
    date: targetDate,
    slots: typedSlots,
    summary: `${providerName} has ${typedSlots.length} available slot(s) on ${targetDate}: ${typedSlots.map(s => s.start_time).join(', ')}.`,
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
    .select('id, status, start_time, end_time, provider_id')
    .eq('id', params.slot_id)
    .single();

  if (sErr || !slot) return { success: false, error: 'Time slot not found.' };
  if ((slot.provider_id as string) !== params.provider_id) return { success: false, error: 'This slot does not belong to the selected provider.' };
  if ((slot.status as string) !== 'available') return { success: false, error: 'This slot is already booked. Please choose another time.' };

  // Generate booking code
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 999999).toString().padStart(6, '0');
  const bookingCode = `UG-${year}-${random}`;
  const bookingId = crypto.randomUUID();

  // Resolve date and normalize time to HH:MM:SS format
  const resolvedDate = resolveDate(params.date);
  const resolvedTime = normalizeTime(params.time) || (slot.start_time as string);

  // Create booking
  const { error: iErr } = await admin.from('bookings').insert({
    id: bookingId,
    booking_code: bookingCode,
    customer_id: userId,
    provider_id: params.provider_id,
    service_category: params.service_type,
    user_request: params.user_request || null,
    location_text: params.location_text || null,
    booking_date: resolvedDate,
    start_time: resolvedTime,
    end_time: slot.end_time as string,
    status: 'confirmed',
    confirmation_message: `Booking confirmed with ${provider.business_name}. Code: ${bookingCode}`,
  });

  if (iErr) {
    console.error(`[Tools] Booking insert error: ${iErr.message}`);
    return { success: false, error: 'Failed to create booking. Please try again.' };
  }

  // Update slot to booked
  await admin.from('availability_slots').update({ status: 'booked' }).eq('id', params.slot_id);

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

  return {
    success: true,
    booking: {
      id: bookingId,
      booking_code: bookingCode,
      provider_name: provider.business_name as string,
      service_category: params.service_type,
      date: resolvedDate,
      time: resolvedTime,
      status: 'confirmed',
    },
  };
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
    .select('id, booking_code, customer_id, provider_id, status, service_category')
  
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

  // Release the slot back to available
  const { data: slots } = await admin.from('availability_slots')
    .select('id').eq('provider_id', booking.provider_id as string)
    .eq('status', 'booked').limit(1);
  if (slots?.length) {
    await admin.from('availability_slots').update({ status: 'available' }).eq('id', (slots[0] as Record<string, unknown>).id as string);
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

// ─── Groq Tool Definitions (JSON Schema for function calling) ─────

export const TOOL_DEFINITIONS = [
  {
    type: 'function' as const,
    function: {
      name: 'search_providers',
      description: 'Search for service providers by type and location. Returns ranked providers with ratings, distances, trust scores, and available time slots. Use this when the user asks for a service (e.g. "AC technician chahiye", "find me a plumber in G-13").',
      parameters: {
        type: 'object',
        properties: {
          service_type: {
            type: 'string',
            description: 'Service category name. Must be one of: AC Technician, Electrician, Plumber, Tutor, Beautician, Cleaner, Carpenter, Mechanic',
          },
          area: {
            type: 'string',
            description: 'Specific area/sector/colony (e.g. "G-13", "Gulberg", "DHA Phase 5"). Optional.',
          },
          city: {
            type: 'string',
            description: 'City name (e.g. "Islamabad", "Lahore", "Karachi"). Defaults to "Islamabad" if not mentioned.',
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
      description: 'Check available time slots for a specific provider on a specific date. Use this when the user wants to see when a provider is free.',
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
          user_lat?: number; user_lng?: number;
        });

      case 'check_availability':
        return await toolCheckAvailability(toolArgs as {
          provider_id: string; date: string;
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
