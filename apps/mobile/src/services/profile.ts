/**
 * apps/mobile/src/services/profile.ts
 *
 * Profile service layer — CRUD operations for user profiles.
 * All operations go through RLS-protected Supabase queries.
 */

import { supabase } from '../lib/supabase';
import type { Profile } from '../../../../packages/shared/types';

// ─── Types ───────────────────────────────────────────────────────────

export interface ProfileResult<T> {
  data: T | null;
  error: string | null;
}

export type UserRole = 'customer' | 'provider' | 'admin';

export interface CreateProfileInput {
  id: string;
  full_name: string;
  phone?: string;
  role: UserRole;
  city?: string;
  area?: string;
  avatar_url?: string;
}

export interface UpdateProfileInput {
  full_name?: string;
  phone?: string;
  role?: UserRole;
  city?: string;
  area?: string;
  latitude?: number;
  longitude?: number;
  avatar_url?: string;
  saved_locations?: any[];
}

// ─── Profile Functions ───────────────────────────────────────────────

/**
 * Get the profile for a specific user.
 * RLS ensures users can only read their own profile (unless admin).
 */
export async function getProfile(userId: string): Promise<ProfileResult<Profile>> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return { data: null, error: null }; // Profile not found (new user)
      }
      return { data: null, error: 'Failed to load profile.' };
    }

    return { data: data as Profile, error: null };
  } catch (e) {
    return { data: null, error: 'Failed to load profile.' };
  }
}

/**
 * Create or update a profile for the current user.
 * Uses upsert so it works whether or not the DB trigger
 * (handle_new_user) already created the profile row.
 * RLS ensures id must match auth.uid().
 */
export async function createProfile(
  input: CreateProfileInput
): Promise<ProfileResult<Profile>> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .upsert(input, { onConflict: 'id' })
      .select()
      .single();

    if (error) {
      console.warn('[ProfileService] createProfile error:', error.code, error.message);
      return { data: null, error: 'Failed to create profile.' };
    }

    return { data: data as Profile, error: null };
  } catch (e) {
    console.warn('[ProfileService] createProfile exception:', e);
    return { data: null, error: 'Failed to create profile.' };
  }
}

/**
 * Update the current user's profile.
 * RLS ensures users can only update their own profile.
 */
export async function updateProfile(
  userId: string,
  input: UpdateProfileInput
): Promise<ProfileResult<Profile>> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update(input)
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      return { data: null, error: 'Failed to update profile.' };
    }

    return { data: data as Profile, error: null };
  } catch (e) {
    return { data: null, error: 'Failed to update profile.' };
  }
}
