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
  /** True when the error is a stale/invalid token — caller should clear stored session. */
  isTokenError?: boolean;
}

// ─── Auth Functions ──────────────────────────────────────────────────

/**
 * Sign up a new user with email and password.
 */
export async function signUp(
  email: string,
  password: string,
  fullName?: string,
  role?: string,
  phone?: string
): Promise<AuthResult<{ user: User | null; session: Session | null }>> {
  try {
    console.log('[AUTH] signUp called with email:', email, '| role:', role, '| phone:', phone);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          ...(fullName ? { full_name: fullName } : {}),
          ...(role ? { role } : {}),
          ...(phone ? { phone } : {}),
        }
      },
    });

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
      const rawMsg = error.message?.toLowerCase() ?? '';
      const isTokenError =
        rawMsg.includes('refresh token') ||
        rawMsg.includes('invalid refresh token') ||
        rawMsg.includes('refresh token not found') ||
        rawMsg.includes('token has expired') ||
        error.name === 'AuthApiError';
      return { data: null, error: formatAuthError(error), isTokenError };
    }

    return { data: session, error: null };
  } catch (e) {
    return { data: null, error: 'Failed to get session.' };
  }
}

/**
 * Verify an OTP.
 */
export async function verifyOtp(
  email: string,
  token: string,
  type: 'signup' | 'recovery' | 'magiclink'
): Promise<AuthResult<{ session: Session | null; user: User | null }>> {
  try {
    const { data, error } = await supabase.auth.verifyOtp({ email, token, type });
    if (error) {
      return { data: null, error: formatAuthError(error) };
    }
    return { data: { session: data.session, user: data.user }, error: null };
  } catch (e) {
    return { data: null, error: 'Invalid OTP. Please try again.' };
  }
}

// ─── Error Formatting ────────────────────────────────────────────────

/**
 * Convert Supabase AuthError to user-friendly message.
 * Never show raw error details to users (AGENTS.md Section 17).
 */
function formatAuthError(error: AuthError): string {
  const message = error.message.toLowerCase();
  const status  = error.status;

  // ── Sign-in errors ────────────────────────────────────────────
  if (message.includes('invalid login credentials') || status === 400) {
    return 'Invalid email or password. Please check and try again.';
  }
  if (message.includes('email not confirmed')) {
    return 'Your email is not confirmed yet. Please check your inbox.';
  }

  // ── Sign-up errors ────────────────────────────────────────────
  if (
    message.includes('user already registered') ||
    message.includes('already registered') ||
    message.includes('already been registered') ||
    message.includes('email already in use') ||
    message.includes('duplicate') ||
    status === 422
  ) {
    return 'An account with this email already exists. Try signing in instead.';
  }

  // ── Password errors ───────────────────────────────────────────
  if (message.includes('password') && message.includes('weak')) {
    return 'Password is too weak. Please use a stronger password.';
  }
  if (message.includes('password')) {
    return 'Password must be at least 8 characters with uppercase, number, and special character.';
  }

  // ── Rate limiting ─────────────────────────────────────────────
  if (message.includes('rate limit') || message.includes('too many') || status === 429) {
    return 'Too many attempts. Please wait a moment and try again.';
  }

  // ── Network / server ──────────────────────────────────────────
  if (message.includes('network') || message.includes('fetch') || message.includes('failed to fetch')) {
    return 'Network error. Please check your internet connection and try again.';
  }
  if (status && status >= 500) {
    return 'Server error. Please try again in a moment.';
  }

  // ── Session / token ───────────────────────────────────────────
  if (message.includes('token') || message.includes('session')) {
    return 'Your session has expired or the token is invalid. Please try again.';
  }
  
  if (message.includes('otp')) {
    return 'Invalid or expired OTP. Please try again.';
  }

  // ── Fallback ──────────────────────────────────────────────────
  return 'Something went wrong. Please try again.';
}
