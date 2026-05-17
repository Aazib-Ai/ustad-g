/**
 * apps/mobile/src/services/categories.ts
 *
 * Service categories — fetches from service_categories table.
 * Categories are cached locally since they rarely change.
 */

import { supabase } from '../lib/supabase';
import type { ServiceCategory } from '../../../../packages/shared/types';

// ─── Types ───────────────────────────────────────────────────────────

export interface CategoriesResult {
  data: ServiceCategory[] | null;
  error: string | null;
}

// ─── In-memory cache ─────────────────────────────────────────────────

let cachedCategories: ServiceCategory[] | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

// ─── Functions ───────────────────────────────────────────────────────

/**
 * Fetch all active service categories.
 * Returns cached data if available and not expired.
 */
export async function getCategories(forceRefresh = false): Promise<CategoriesResult> {
  // Return cached data if still valid
  if (!forceRefresh && cachedCategories && Date.now() - cacheTimestamp < CACHE_TTL_MS) {
    return { data: cachedCategories, error: null };
  }

  try {
    const { data, error } = await supabase
      .from('service_categories')
      .select('*')
      .eq('is_active', true)
      .order('name');

    if (error) {
      console.warn('[CategoriesService] getCategories error:', error.message);
      // Return cache if available even on error
      if (cachedCategories) return { data: cachedCategories, error: null };
      return { data: null, error: 'Failed to load categories.' };
    }

    // Update cache
    cachedCategories = (data || []) as ServiceCategory[];
    cacheTimestamp = Date.now();

    return { data: cachedCategories, error: null };
  } catch (e) {
    console.warn('[CategoriesService] getCategories exception:', e);
    if (cachedCategories) return { data: cachedCategories, error: null };
    return { data: null, error: 'Failed to load categories.' };
  }
}

/**
 * Get a single category by ID.
 */
export async function getCategoryById(categoryId: string): Promise<{ data: ServiceCategory | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('service_categories')
      .select('*')
      .eq('id', categoryId)
      .single();

    if (error) {
      return { data: null, error: 'Category not found.' };
    }

    return { data: data as ServiceCategory, error: null };
  } catch (e) {
    return { data: null, error: 'Failed to load category.' };
  }
}

/**
 * Clear the category cache. Call when you know categories may have changed.
 */
export function clearCategoryCache(): void {
  cachedCategories = null;
  cacheTimestamp = 0;
}
