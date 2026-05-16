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
  avatar_url?: string;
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
 * Create a new profile for the current user.
 * RLS ensures id must match auth.uid().
 */
export async function createProfile(
  input: CreateProfileInput
): Promise<ProfileResult<Profile>> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .insert(input)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        return { data: null, error: 'Profile already exists.' };
      }
      return { data: null, error: 'Failed to create profile.' };
    }

    return { data: data as Profile, error: null };
  } catch (e) {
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
