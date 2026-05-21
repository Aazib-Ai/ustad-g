/**
 * apps/mobile/src/services/providers.ts
 *
 * Provider service — fetches providers, their services, and availability.
 * All queries are RLS-protected (public read on providers table).
 */

import { supabase } from '../lib/supabase';
import type { Provider, ProviderService, AvailabilitySlot } from '../../../../packages/shared/types';

// ─── Types ───────────────────────────────────────────────────────────

export interface ProvidersResult {
  data: Provider[] | null;
  error: string | null;
}

export interface ProviderDetailResult {
  provider: Provider | null;
  services: ProviderService[];
  error: string | null;
}

export interface SlotsResult {
  data: AvailabilitySlot[] | null;
  error: string | null;
}

// ─── Functions ───────────────────────────────────────────────────────

/**
 * Get top-rated providers, optionally filtered by category.
 * Used by HomeScreen for "Top Rated" section.
 */
export async function getTopProviders(
  limit = 5,
  categoryId?: string,
): Promise<ProvidersResult> {
  try {
    let query = supabase
      .from('providers')
      .select('*, service_categories(name, slug, icon)')
      .not('user_id', 'is', null) // Only show registered providers
      .eq('status', 'available')
      .order('trust_score', { ascending: false })
      .order('rating', { ascending: false })
      .limit(limit);

    if (categoryId) {
      query = query.eq('category_id', categoryId);
    }

    const { data, error } = await query;

    if (error) {
      console.warn('[ProviderService] getTopProviders error:', error.message);
      return { data: null, error: 'Failed to load providers.' };
    }

    return { data: (data || []) as Provider[], error: null };
  } catch (e) {
    console.warn('[ProviderService] getTopProviders exception:', e);
    return { data: null, error: 'Failed to load providers.' };
  }
}

/**
 * Get a single provider by ID with their category info.
 */
export async function getProviderById(providerId: string): Promise<ProviderDetailResult> {
  try {
    // Fetch provider with joined profile + category
    const { data: provider, error: pErr } = await supabase
      .from('providers')
      .select('*, service_categories(name, slug, icon), profiles:user_id(phone, full_name)')
      .eq('id', providerId)
      .single();

    if (pErr || !provider) {
      return { provider: null, services: [], error: 'Provider not found.' };
    }

    // Fallback: if RLS blocked the profiles join (phone is null),
    // try fetching the phone from profiles directly
    if (!(provider as any).profiles?.phone && provider.user_id) {
      try {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('phone, full_name')
          .eq('id', provider.user_id)
          .single();

        if (profileData?.phone) {
          (provider as any).profiles = {
            ...(provider as any).profiles,
            phone: profileData.phone,
            full_name: profileData.full_name || (provider as any).profiles?.full_name,
          };
        }
      } catch {
        // Silently continue — phone just won't be available
      }
    }

    // Fetch services
    const { data: services } = await supabase
      .from('provider_services')
      .select('*')
      .eq('provider_id', providerId)
      .order('base_price');

    return {
      provider: provider as Provider,
      services: (services || []) as ProviderService[],
      error: null,
    };
  } catch (e) {
    console.warn('[ProviderService] getProviderById exception:', e);
    return { provider: null, services: [], error: 'Failed to load provider.' };
  }
}

/**
 * Get available slots for a provider on a specific date.
 */
export async function getProviderSlots(
  providerId: string,
  date?: string,
): Promise<SlotsResult> {
  try {
    // Default to tomorrow if no date specified
    const targetDate = date || getTomorrowDate();

    const { data, error } = await supabase
      .from('availability_slots')
      .select('*')
      .eq('provider_id', providerId)
      .eq('slot_date', targetDate)
      .eq('status', 'available')
      .order('start_time');

    if (error) {
      console.warn('[ProviderService] getProviderSlots error:', error.message);
      return { data: null, error: 'Failed to load availability.' };
    }

    return { data: (data || []) as AvailabilitySlot[], error: null };
  } catch (e) {
    return { data: null, error: 'Failed to load availability.' };
  }
}

/**
 * Search providers by category name (for the request flow).
 */
export async function searchProviders(
  categoryName: string,
  area?: string,
  limit = 10,
): Promise<ProvidersResult> {
  try {
    let query = supabase
      .from('providers')
      .select('*, service_categories!inner(name, slug, icon)')
      .not('user_id', 'is', null) // Only show registered providers
      .eq('status', 'available')
      .eq('service_categories.name', categoryName)
      .order('trust_score', { ascending: false })
      .limit(limit);

    if (area) {
      query = query.ilike('area', `%${area}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.warn('[ProviderService] searchProviders error:', error.message);
      return { data: null, error: 'Failed to search providers.' };
    }

    return { data: (data || []) as Provider[], error: null };
  } catch (e) {
    return { data: null, error: 'Failed to search providers.' };
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────

function getTomorrowDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
