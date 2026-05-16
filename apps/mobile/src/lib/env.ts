/**
 * apps/mobile/src/lib/env.ts
 *
 * Mobile environment configuration.
 *
 * SECURITY: This file ONLY accesses EXPO_PUBLIC_* variables.
 * These are the ONLY variables safe to embed in the mobile bundle.
 * No server secrets (Groq, NVIDIA, service role, Google server keys)
 * are accessed here.
 *
 * Security is enforced by:
 *   - Supabase Row Level Security (not by hiding anon key)
 *   - Edge Functions for all sensitive operations
 */

// ─── Types ───────────────────────────────────────────────────────────

export type AppEnvironment = 'development' | 'staging' | 'production';

export interface MobileEnv {
  /** Supabase project URL (public, RLS-protected) */
  SUPABASE_URL: string;

  /** Supabase anonymous key (RLS-restricted, no admin access) */
  SUPABASE_ANON_KEY: string;

  /** Current app environment */
  APP_ENV: AppEnvironment;

  /** Whether the app is running in development mode */
  isDevelopment: boolean;

  /** Whether the app is running in production mode */
  isProduction: boolean;
}

// ─── Validation ──────────────────────────────────────────────────────

/**
 * Validate that all required mobile environment variables are set.
 * Call this during app startup (e.g., in _layout.tsx).
 *
 * @throws Error if any required EXPO_PUBLIC_* variable is missing
 */
export function validateMobileEnv(): void {
  const missing: string[] = [];

  if (!process.env.EXPO_PUBLIC_SUPABASE_URL) {
    missing.push('EXPO_PUBLIC_SUPABASE_URL — Supabase project URL');
  }

  if (!process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY) {
    missing.push('EXPO_PUBLIC_SUPABASE_ANON_KEY — Supabase anonymous key');
  }

  if (missing.length > 0) {
    const message =
      `\n` +
      `══════════════════════════════════════════════════════\n` +
      `  ❌ MISSING MOBILE ENVIRONMENT VARIABLES\n` +
      `══════════════════════════════════════════════════════\n` +
      `\n` +
      missing.map((m) => `  • ${m}`).join('\n') +
      `\n\n` +
      `  Steps to fix:\n` +
      `    1. Copy .env.example to .env\n` +
      `    2. Fill in your Supabase project values\n` +
      `    3. Restart the Expo dev server\n` +
      `\n` +
      `══════════════════════════════════════════════════════\n`;

    if (__DEV__) {
      console.error(message);
    }

    throw new Error('Missing required mobile environment variables. See console for details.');
  }
}

// ─── Env Object ──────────────────────────────────────────────────────

/**
 * Typed, validated mobile environment configuration.
 *
 * Usage:
 *   import { mobileEnv } from '@/lib/env';
 *   const client = createClient(mobileEnv.SUPABASE_URL, mobileEnv.SUPABASE_ANON_KEY);
 */
export const mobileEnv: MobileEnv = {
  SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  APP_ENV: (process.env.EXPO_PUBLIC_APP_ENV as AppEnvironment) ?? 'development',

  get isDevelopment() {
    return this.APP_ENV === 'development';
  },

  get isProduction() {
    return this.APP_ENV === 'production';
  },
};

// ─── Guard: Server secrets must NEVER be accessed from mobile ────────

/**
 * List of server-only env var names that must NEVER appear in mobile code.
 * Used for development-time detection of accidental secret access.
 */
const SERVER_ONLY_VARS = [
  'SUPABASE_SERVICE_ROLE_KEY',
  'GROQ_API_KEY',
  'NVIDIA_NIM_API_KEY',
  'GOOGLE_MAPS_API_KEY',
  'GOOGLE_PLACES_API_KEY',
  'GOOGLE_GEOCODING_API_KEY',
  'GOOGLE_DISTANCE_MATRIX_API_KEY',
  'JWT_SECRET',
] as const;

/**
 * Development-only check: warns if any server secret is accidentally
 * accessible in the mobile runtime. This should never happen with Expo
 * (only EXPO_PUBLIC_* vars are bundled), but this is a safety net.
 */
export function devCheckNoServerSecrets(): void {
  if (!__DEV__) return;

  for (const varName of SERVER_ONLY_VARS) {
    if (process.env[varName]) {
      console.warn(
        `⚠️  SERVER SECRET DETECTED IN MOBILE RUNTIME: ${varName}\n` +
        `   This variable should NEVER be accessible from the mobile app.\n` +
        `   Check your environment configuration.`
      );
    }
  }
}
