/**
 * apps/mobile/src/services/auth.ts
 *
 * Authentication service layer for the mobile app.
 * All functions return { data, error } pattern for consistent handling.
 *
 * SECURITY: Uses anon key + RLS only. No service role key.
 */

import { AuthError, Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

// ─── Types ───────────────────────────────────────────────────────────

export interface AuthResult<T> {
  data: T | null;
  error: string | null;
}

// ─── Auth Functions ──────────────────────────────────────────────────

/**
 * Sign up a new user with email and password.
 */
export async function signUp(
  email: string,
  password: string
): Promise<AuthResult<{ user: User | null; session: Session | null }>> {
  try {
    console.log('[AUTH] signUp called with email:', email);
    const { data, error } = await supabase.auth.signUp({ email, password });

    console.log('[AUTH] signUp response — error:', error?.message ?? 'none');
    console.log('[AUTH] signUp response — user:', data?.user?.id ?? 'null');
    console.log('[AUTH] signUp response — session:', data?.session ? 'YES' : 'NULL');

    if (error) {
      console.log('[AUTH] signUp error code:', error.status, error.name);
      return { data: null, error: formatAuthError(error) };
    }

    return {
      data: { user: data.user, session: data.session },
      error: null,
    };
  } catch (e) {
    console.log('[AUTH] signUp EXCEPTION:', e);
    return { data: null, error: 'An unexpected error occurred. Please try again.' };
  }
}

/**
 * Sign in with email and password.
 */
export async function signIn(
  email: string,
  password: string
): Promise<AuthResult<{ user: User | null; session: Session | null }>> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { data: null, error: formatAuthError(error) };
    }

    return {
      data: { user: data.user, session: data.session },
      error: null,
    };
  } catch (e) {
    return { data: null, error: 'An unexpected error occurred. Please try again.' };
  }
}

/**
 * Sign out the current user.
 */
export async function signOut(): Promise<AuthResult<null>> {
  try {
    const { error } = await supabase.auth.signOut();

    if (error) {
      return { data: null, error: formatAuthError(error) };
    }

    return { data: null, error: null };
  } catch (e) {
    return { data: null, error: 'Failed to sign out. Please try again.' };
  }
}

/**
 * Get the currently authenticated user.
 */
export async function getCurrentUser(): Promise<AuthResult<User>> {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error) {
      return { data: null, error: formatAuthError(error) };
    }

    return { data: user, error: null };
  } catch (e) {
    return { data: null, error: 'Failed to get current user.' };
  }
}

/**
 * Get the current session (if any).
 */
export async function getSession(): Promise<AuthResult<Session>> {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();

    if (error) {
      return { data: null, error: formatAuthError(error) };
    }

    return { data: session, error: null };
  } catch (e) {
    return { data: null, error: 'Failed to get session.' };
  }
}

// ─── Error Formatting ────────────────────────────────────────────────

/**
 * Convert Supabase AuthError to user-friendly message.
 * Never show raw error details to users (AGENTS.md Section 17).
 */
function formatAuthError(error: AuthError): string {
  const message = error.message.toLowerCase();

  if (message.includes('invalid login credentials')) {
    return 'Invalid email or password. Please try again.';
  }
  if (message.includes('email not confirmed')) {
    return 'Please check your email and confirm your account.';
  }
  if (message.includes('user already registered')) {
    return 'An account with this email already exists. Try signing in.';
  }
  if (message.includes('password')) {
    return 'Password must be at least 6 characters long.';
  }
  if (message.includes('rate limit')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (message.includes('network')) {
    return 'Network error. Please check your connection and try again.';
  }

  return 'Something went wrong. Please try again.';
}
