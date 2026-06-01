/**
 * packages/ai/tools/supabaseTool.ts
 *
 * Supabase tool wrappers for the agent workflow.
 * Handles provider discovery and availability slot queries.
 *
 * AGENTS.md Section 7: Uses SUPABASE_SERVICE_ROLE_KEY inside Edge Functions.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Provider } from '../schemas';

// ──────────────────────────────────────────────────
// Client Factory
// ──────────────────────────────────────────────────

let _adminClient: SupabaseClient | null = null;

/**
 * Get or create admin Supabase client (service role).
 * Only for use inside Edge Functions.
 */
function getAdminClient(): SupabaseClient {
  if (_adminClient) return _adminClient;

  const url = Deno.env.get('EXPO_PUBLIC_SUPABASE_URL') || Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!url || !key) {
    throw new Error(
      '[Ustad G] SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in Edge Function secrets.',
    );
  }

  _adminClient = createClient(url, key);
  return _adminClient;
}

// ──────────────────────────────────────────────────
// Provider Discovery
// ──────────────────────────────────────────────────

/** Input for provider search */
export const ProviderSearchInputSchema = z.object({
  serviceType: z.string().describe('Service category name, e.g. "AC Technician"'),
  city: z.string().default('Lahore'),
  area: z.string().nullable().default(null),
  status: z.enum(['available', 'busy', 'offline']).default('available'),
  limit: z.number().int().min(1).max(50).default(10),
});
export type ProviderSearchInput = z.infer<typeof ProviderSearchInputSchema>;

/**
 * Search for providers matching the service request.
 * Queries providers table joined with service_categories.
 */
export async function searchProviders(
  input: ProviderSearchInput,
): Promise<Provider[]> {
  const client = getAdminClient();

  // Build query — select only required columns (AGENTS.md Section 19)
  let query = client
    .from('providers')
    .select(`
      id, user_id, business_name, category_id, city, area, address,
      latitude, longitude, rating, completed_jobs, verified,
      response_time_minutes, price_min, price_max, status,
      trust_score, profile_image_url,
      service_categories!inner(name, slug)
    `)
    .not('user_id', 'is', null)
    .eq('status', input.status)
    .eq('city', input.city);

  // Filter by service category name
  query = query.eq('service_categories.name', input.serviceType);

  // Optionally filter by area for priority matching
  if (input.area) {
    // Don't hard filter by area — we want providers from nearby areas too
    // Instead, order by area match first
    query = query.order('area', { ascending: true });
  }

  query = query.limit(input.limit);

  const { data, error } = await query;

  if (error) {
    console.error(`[Ustad G] Provider search error: ${error.message}`);
    return [];
  }

  if (!data || data.length === 0) return [];

  // Map to Provider schema
  return data.map((row: Record<string, unknown>) => ({
    id: row.id as string,
    userId: row.user_id as string,
    businessName: row.business_name as string,
    categoryId: row.category_id as string,
    categoryName: (row.service_categories as { name: string })?.name || input.serviceType,
    city: row.city as string,
    area: row.area as string,
    address: row.address as string | null,
    latitude: row.latitude as number,
    longitude: row.longitude as number,
    rating: Number(row.rating) || 0,
    completedJobs: Number(row.completed_jobs) || 0,
    verified: Boolean(row.verified),
    responseTimeMinutes: row.response_time_minutes as number | null,
    priceMin: row.price_min as number | null,
    priceMax: row.price_max as number | null,
    status: row.status as 'available' | 'busy' | 'offline',
    trustScore: Number(row.trust_score) || 0,
    profileImageUrl: row.profile_image_url as string | null,
  }));
}

// ──────────────────────────────────────────────────
// Slot Availability Check
// ──────────────────────────────────────────────────

/** Input for slot check */
export const SlotCheckInputSchema = z.object({
  providerId: z.string().uuid(),
  date: z.string().describe('Date in YYYY-MM-DD format'),
});
export type SlotCheckInput = z.infer<typeof SlotCheckInputSchema>;

/** Slot result */
export interface AvailableSlot {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
}

/**
 * Check available slots for a provider on a specific date.
 */
export async function checkAvailableSlots(
  input: SlotCheckInput,
): Promise<AvailableSlot[]> {
  const client = getAdminClient();

  const { data, error } = await client
    .from('availability_slots')
    .select('id, start_time, end_time, status')
    .eq('provider_id', input.providerId)
    .eq('slot_date', input.date)
    .eq('status', 'available')
    .order('start_time', { ascending: true });

  if (error) {
    console.error(`[Ustad G] Slot check error: ${error.message}`);
    return [];
  }

  return (data || []).map((row: Record<string, unknown>) => ({
    id: row.id as string,
    startTime: row.start_time as string,
    endTime: row.end_time as string,
    status: row.status as string,
  }));
}
